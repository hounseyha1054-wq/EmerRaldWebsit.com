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

/** Text of the alert sent when a customer reports paying for an order. */
export const formatOrderAlert = (order) => {
  const lines = (order.items || []).map(
    (item) =>
      `• ${item.quantity} × ${escapeHtml(item.name)} — ${money(item.unitPrice * item.quantity)}`,
  );
  const customer = [order.customer?.name, order.customer?.email]
    .filter(Boolean)
    .map(escapeHtml)
    .join(" · ");

  return [
    `🔔 <b>New order — ${money(order.amount)}</b>`,
    customer ? `👤 ${customer}` : "",
    "",
    ...lines,
    "",
    `Ref: <code>${escapeHtml(order.transactionId)}</code>`,
    "The customer says they paid by ABA KHQR. Please check your ABA app before preparing the order.",
  ]
    .filter((line, i, all) => line !== "" || all[i - 1] !== "")
    .join("\n");
};

export const notifyNewOrder = (order) => sendTelegramMessage(formatOrderAlert(order));
