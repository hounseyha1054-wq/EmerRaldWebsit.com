/**
 * Tools for the Emerald Bistro AI agent.
 *
 * A "tool" has two halves:
 *   1. A DEFINITION (name, description, parameters) that is sent to the model,
 *      so the model knows the tool exists and what inputs it takes.
 *   2. A HANDLER: a normal JavaScript function that our server runs when the
 *      model asks for that tool.
 *
 * The model never touches the database. It can only ask us to run one of
 * these handlers, and every handler checks its inputs first. Prices always
 * come from MongoDB, never from the model.
 */
import Product from "../model/product.js";
import Order from "../model/orderModel.js";
import Reservation from "../model/reservationModel.js";
import {
  validCart,
  buildOrderItems,
  newTransactionId,
} from "../controller/paymentController.js";
import { notifyOrderStarted, notifyNewOrder } from "../config/telegram.js";

/* ── 1. Definitions (what the model sees) ──────────────────────────────── */

// `parameters` is a JSON Schema: it tells the model which inputs a tool takes.

export const TOOLS = [
  {
    name: "get_menu",
    description:
      "Get the restaurant's current menu from the database: each dish's id, name, category, price in USD and description. Call this before answering any question about dishes or prices and before creating an order, because only this tool knows the real menu.",
    parameters: {
      type: "object",
      properties: {},
      required: [],
      additionalProperties: false,
    },
  },
  {
    name: "create_order",
    description:
      "Create an order for the customer and alert the restaurant owner. Only call this when your previous message showed the full list of items with the total and asked whether to place the order, and the customer answered yes. The server looks up the prices itself. Returns the order reference and the total to pay by ABA KHQR.",
    parameters: {
      type: "object",
      properties: {
        customer_name: {
          type: "string",
          description: "The customer's name for the order.",
        },
        items: {
          type: "array",
          description: "The dishes to order.",
          items: {
            type: "object",
            properties: {
              product_id: {
                type: "string",
                description: "The dish id from get_menu.",
              },
              quantity: { type: "integer", description: "From 1 to 20." },
            },
            required: ["product_id", "quantity"],
            additionalProperties: false,
          },
        },
      },
      required: ["customer_name", "items"],
      additionalProperties: false,
    },
  },
  {
    name: "confirm_payment",
    description:
      "Record that the customer says they have paid an order by ABA KHQR, and alert the owner to check it. This does not prove the payment: the owner checks the ABA app. Call it only when the customer's message says they have paid or sent the money. A message such as yes, ok or thanks is not enough.",
    parameters: {
      type: "object",
      properties: {
        reference: {
          type: "string",
          description: "The order reference returned by create_order.",
        },
      },
      required: ["reference"],
      additionalProperties: false,
    },
  },
  {
    name: "make_reservation",
    description:
      "Book a table. Call this only when you have every field from the customer and they have confirmed the details.",
    parameters: {
      type: "object",
      properties: {
        name: { type: "string" },
        email: { type: "string" },
        phone: { type: "string" },
        date: { type: "string", description: "Date as YYYY-MM-DD." },
        time: { type: "string", description: "24-hour time as HH:MM." },
        guests: { type: "integer", description: "Number of guests, 1 to 20." },
      },
      required: ["name", "email", "phone", "date", "time", "guests"],
      additionalProperties: false,
    },
  },
];

/* ── 2. Handlers (what our server runs) ────────────────────────────────── */

// A handler returns a plain object. `fail` is for problems the model can fix
// by itself (wrong id, missing field): it reads the message and tries again.
const fail = (message) => ({ ok: false, error: message });

const getMenu = async () => {
  const products = await Product.find({}).sort({ category: 1, name: 1 }).lean();
  const dishes = products.map((p) => ({
    id: String(p._id),
    name: p.name,
    category: p.category,
    price_usd: Number(p.price),
    description: String(p.description || "").slice(0, 200),
  }));
  return { ok: true, count: dishes.length, dishes };
};

const createOrder = async ({ customer_name, items }, context) => {
  const cart = (Array.isArray(items) ? items : []).map((item) => ({
    productId: String(item?.product_id || ""),
    quantity: item?.quantity,
  }));
  // Same checks as the website checkout: real ids, quantity 1 to 20.
  if (!validCart(cart)) {
    return fail("Invalid items. Use dish ids from get_menu and a quantity from 1 to 20.");
  }

  // One line per dish, in case the model lists the same dish twice.
  const merged = new Map();
  for (const { productId, quantity } of cart) {
    merged.set(productId, (merged.get(productId) || 0) + quantity);
  }
  const uniqueCart = [...merged].map(([productId, quantity]) => ({ productId, quantity }));
  if (!validCart(uniqueCart)) {
    return fail("The quantity of one dish is over 20.");
  }

  const orderItems = await buildOrderItems(uniqueCart);
  if (!orderItems) {
    return fail("A dish is no longer on the menu. Call get_menu again.");
  }

  const amount = Number(
    orderItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0).toFixed(2),
  );
  if (!Number.isFinite(amount) || amount <= 0) {
    return fail("The order total is invalid.");
  }

  const order = await Order.create({
    transactionId: newTransactionId(),
    customer: {
      // Ties the order to this chat, so only this chat can confirm it later.
      id: context.customerId,
      name: String(customer_name || "").slice(0, 80),
      email: "",
    },
    items: orderItems,
    amount,
    currency: "USD",
    payment: { type: "static_khqr", status: "awaiting_payment" },
  });

  await notifyOrderStarted(order); // Telegram alert to the owner

  // Tell the chat layer (Telegram) that it should now show the KHQR code.
  context.events.push({ type: "order_created", reference: order.transactionId, amount });

  return {
    ok: true,
    reference: order.transactionId,
    total_usd: amount,
    items: orderItems.map((item) => ({
      name: item.name,
      quantity: item.quantity,
      unit_price_usd: item.unitPrice,
    })),
    next_step:
      "Tell the customer the reference and total, and ask them to pay by scanning the restaurant's ABA KHQR code, then to tell you when they have paid.",
  };
};

const confirmPayment = async ({ reference }, context) => {
  const transactionId = String(reference || "").trim();
  if (!/^\d{6,30}$/.test(transactionId)) {
    return fail("That is not a valid order reference.");
  }

  // The customer.id filter means a chat can only confirm its own orders.
  // Only the first confirmation changes the order, so the owner gets one alert.
  const order = await Order.findOneAndUpdate(
    {
      transactionId,
      "customer.id": context.customerId,
      "payment.type": "static_khqr",
      "payment.status": "awaiting_payment",
    },
    { $set: { "payment.status": "customer_confirmed" } },
    { new: true },
  );
  if (order) {
    await notifyNewOrder(order);
    return {
      ok: true,
      message:
        "Recorded. The owner has been alerted and will check the payment in the ABA app before preparing the order.",
    };
  }

  const existing = await Order.exists({ transactionId, "customer.id": context.customerId });
  return existing
    ? { ok: true, message: "This order was already confirmed. The owner has been alerted." }
    : fail("No order with that reference was found for this customer.");
};

const makeReservation = async ({ name, email, phone, date, time, guests }) => {
  const clean = (value, max) => String(value ?? "").trim().slice(0, max);
  const booking = {
    name: clean(name, 80),
    email: clean(email, 120),
    phone: clean(phone, 30),
    date: clean(date, 10),
    time: clean(time, 5),
  };

  if (!booking.name) return fail("The name is missing.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(booking.email)) return fail("The email is not valid.");
  if (!/^\+?[\d\s-]{6,20}$/.test(booking.phone)) return fail("The phone number is not valid.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(booking.date) || Number.isNaN(Date.parse(booking.date))) {
    return fail("The date must be YYYY-MM-DD.");
  }
  if (booking.date < todayInPhnomPenh()) return fail("The date is in the past.");
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(booking.time)) return fail("The time must be HH:MM (24-hour).");
  if (!Number.isInteger(guests) || guests < 1 || guests > 20) {
    return fail("Guests must be a whole number from 1 to 20.");
  }

  await Reservation.create({ ...booking, guests: String(guests) });
  return { ok: true, reservation: { ...booking, guests } };
};

/** Today's date in Phnom Penh as YYYY-MM-DD. */
export const todayInPhnomPenh = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Phnom_Penh" }).format(new Date());

const HANDLERS = {
  get_menu: getMenu,
  create_order: createOrder,
  confirm_payment: confirmPayment,
  make_reservation: makeReservation,
};

/**
 * Run the tool the model asked for.
 *
 * `context` is information the model must NOT control: who the customer is
 * (`customerId`) and a list (`events`) the handlers use to tell the chat
 * layer that something happened.
 *
 * Always returns an object; it never throws. If a handler crashes, the model
 * gets a short error and can apologise to the customer.
 */
export const executeTool = async (name, input, context) => {
  const handler = HANDLERS[name];
  if (!handler) return fail(`Unknown tool: ${name}`);
  try {
    return await handler(input || {}, context);
  } catch (error) {
    console.error(`Agent tool ${name} failed:`, error.message);
    return fail("The restaurant system had a problem. Please try again in a moment.");
  }
};
