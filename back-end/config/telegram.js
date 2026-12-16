/**
 * Telegram alerts for the restaurant owner.
 *
 * Set TELEGRAM_BOT_TOKEN (from @BotFather) and TELEGRAM_CHAT_ID (the chat or
 * group that should receive alerts) in the server environment. When either
 * is missing, alerts are skipped silently.
 *
 * Sending never throws: a Telegram outage must not break an order.
 */
const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const money = (value) => `$${Number(value || 0).toFixed(2)}`;

/** Send a message (Telegram HTML formatting). Resolves to true when delivered. */
export const sendTelegramMessage = async (html) => {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return false;

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: html,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      // Log Telegram's reason, never the token
      const detail = await response.text().catch(() => "");
      console.error(`Telegram alert failed [${response.status}]: ${detail.slice(0, 200)}`);
      return false;
    }
    return true;
  } catch (error) {
    console.error("Telegram alert failed:", error.name || "Error");
    return false;
  }
};

const ALERTS = {
  // The customer opened the QR code: the order exists but nothing is paid yet
  started: {
    title: "🕓 <b>Order started — {amount}</b>",
    note: "The customer is looking at the ABA KHQR code. Not paid yet — watch your ABA app.",
  },
  // The customer pressed "I've paid"
  confirmed: {
    title: "✅ <b>Customer says paid — {amount}</b>",
    note: "The customer says they paid by ABA KHQR. Please check your ABA app before preparing the order.",
  },
};

/** Text of an order alert. `kind` is "started" or "confirmed". */
export const formatOrderAlert = (order, kind = "confirmed") => {
  const alert = ALERTS[kind] || ALERTS.confirmed;
  const lines = (order.items || []).map(
    (item) =>
      `• ${item.quantity} × ${escapeHtml(item.name)} — ${money(item.unitPrice * item.quantity)}`,
  );
  const customer = [order.customer?.name, order.customer?.email]
    .filter(Boolean)
    .map(escapeHtml)
    .join(" · ");

  return [
    alert.title.replace("{amount}", money(order.amount)),
    customer ? `👤 ${customer}` : "",
    "",
    ...lines,
    "",
    `Ref: <code>${escapeHtml(order.transactionId)}</code>`,
    alert.note,
  ]
    .filter((line, i, all) => line !== "" || all[i - 1] !== "")
    .join("\n");
};

export const notifyOrderStarted = (order) =>
  sendTelegramMessage(formatOrderAlert(order, "started"));

export const notifyNewOrder = (order) =>
  sendTelegramMessage(formatOrderAlert(order, "confirmed"));
