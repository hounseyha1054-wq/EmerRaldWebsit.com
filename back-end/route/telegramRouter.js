/**
 * Telegram webhook: connects customers on Telegram to the AI agent.
 *
 * Telegram calls POST /api/telegram/webhook every time someone writes to the
 * bot. We pass the text to the agent and send the agent's reply back.
 *
 * Environment variables:
 *   TELEGRAM_BOT_TOKEN       the bot (the same one that sends owner alerts)
 *   TELEGRAM_WEBHOOK_SECRET  a random string; proves a request is from Telegram
 *   GEMINI_API_KEY           the Gemini API key used by the agent (free tier)
 *   KHQR_IMAGE_URL           optional: public URL of the restaurant's KHQR image
 *
 * Register the webhook once with:  npm run telegram:set-webhook
 */
import crypto from "crypto";
import express from "express";
import mongoose from "mongoose";
import Product from "../model/product.js";
import { MODEL, checkModel } from "../agent/agent.js";
import { chat, resetSession } from "../agent/sessions.js";
import { resolveMessage } from "../agent/commands.js";

const telegramRouter = express.Router();

const MAX_TEXT_LENGTH = 1000;
const MESSAGES_PER_HOUR = 40; // per chat: the free API tier has a daily limit

/** Call a Telegram Bot API method. Never throws. */
const callTelegram = async (method, body) => {
  try {
    const response = await fetch(
      `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10000),
      },
    );
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error(`Telegram ${method} failed [${response.status}]: ${detail.slice(0, 200)}`);
    }
    return response.ok;
  } catch (error) {
    console.error(`Telegram ${method} failed:`, error.name || "Error");
    return false;
  }
};

const sendText = (chatId, text) =>
  // Telegram's limit is 4096 characters per message.
  callTelegram("sendMessage", { chat_id: chatId, text: String(text).slice(0, 4000) });

/** Compare two secrets without leaking where they differ. */
const sameSecret = (a, b) => {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
};

// Simple per-chat limit, so one person cannot use up the free API quota.
const usage = new Map();
const overLimit = (chatId) => {
  const now = Date.now();
  const recent = (usage.get(chatId) || []).filter((time) => now - time < 60 * 60 * 1000);
  if (recent.length >= MESSAGES_PER_HOUR) {
    usage.set(chatId, recent);
    return true;
  }
  recent.push(now);
  usage.set(chatId, recent);
  if (usage.size > 2000) usage.delete(usage.keys().next().value);
  return false;
};

const handleMessage = async (message) => {
  const chatId = message.chat.id;
  const customerId = `telegram:${chatId}`;
  const text = typeof message.text === "string" ? message.text.trim() : "";

  if (!text) {
    await sendText(chatId, "Sorry, I can only read text messages for now.");
    return;
  }
  // A command from the "/" menu, or a normal message? (agent/commands.js)
  const action = resolveMessage(text);
  if (action.reply) {
    if (action.reset) resetSession(customerId);
    await sendText(chatId, action.reply);
    return;
  }
  if (overLimit(chatId)) {
    await sendText(chatId, "You have sent a lot of messages. Please try again later, or contact the restaurant directly.");
    return;
  }

  // Show "typing…" in the chat while the agent works.
  await callTelegram("sendChatAction", { chat_id: chatId, action: "typing" });

  const reply = await chat(customerId, action.ask.slice(0, MAX_TEXT_LENGTH));
  await sendText(chatId, reply.text);

  // The agent created an order: show the restaurant's KHQR code to pay.
  const order = reply.events.find((event) => event.type === "order_created");
  if (order && process.env.KHQR_IMAGE_URL) {
    await callTelegram("sendPhoto", {
      chat_id: chatId,
      photo: process.env.KHQR_IMAGE_URL,
      caption: `Scan to pay $${order.amount.toFixed(2)} by ABA KHQR. Ref: ${order.reference}`,
    });
  }
};

telegramRouter.post("/webhook", (req, res) => {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret || !process.env.TELEGRAM_BOT_TOKEN) {
    return res.status(503).json({ success: false, message: "Telegram agent is not configured." });
  }
  // Telegram sends back the secret we gave it in setWebhook. Anyone else
  // calling this URL does not know it.
  if (!sameSecret(req.get("x-telegram-bot-api-secret-token") || "", secret)) {
    return res.status(401).json({ success: false });
  }

  // Answer Telegram immediately. The agent can take several seconds, and
  // Telegram sends the same update again if we answer slowly.
  res.json({ success: true });

  // Only private chats: the agent must not answer in the owner's alert group.
  const message = req.body?.message;
  if (message?.chat?.type !== "private") return;

  handleMessage(message).catch((error) => {
    console.error("Telegram agent failed:", error?.message || error);
  });
});

/**
 * Status page for the developer:  GET /api/telegram/status
 * Needs the same secret header as the webhook. It makes one real request to
 * Gemini and counts the dishes in the database, so it shows at once which
 * part is broken when the bot does not answer. It never returns a secret.
 */
telegramRouter.get("/status", async (req, res) => {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret || !sameSecret(req.get("x-telegram-bot-api-secret-token") || "", secret)) {
    return res.status(401).json({ success: false });
  }

  let dishes = null;
  try {
    dishes = await Product.countDocuments().maxTimeMS(5000);
  } catch (error) {
    console.error("Status: database check failed:", error.message);
  }

  return res.json({
    success: true,
    configured: {
      GEMINI_API_KEY: Boolean(process.env.GEMINI_API_KEY),
      TELEGRAM_BOT_TOKEN: Boolean(process.env.TELEGRAM_BOT_TOKEN),
      KHQR_IMAGE_URL: Boolean(process.env.KHQR_IMAGE_URL),
    },
    model: MODEL,
    database: { connected: mongoose.connection.readyState === 1, dishes },
    gemini: process.env.GEMINI_API_KEY ? await checkModel() : { ok: false, error: "GEMINI_API_KEY is not set." },
  });
});

export default telegramRouter;
