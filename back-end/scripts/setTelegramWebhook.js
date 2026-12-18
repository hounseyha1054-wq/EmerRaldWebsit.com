/**
 * Tell Telegram where to send customer messages, and which commands to show
 * when a customer types "/". Run once after deploying, and again whenever
 * the command list in agent/commands.js changes:
 *
 *   npm run telegram:set-webhook
 *
 * Needs TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET and PUBLIC_API_URL
 * (the public HTTPS address of this back end) in the environment.
 */
import "dotenv/config";
import { BOT_COMMANDS } from "../agent/commands.js";

const { TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET, PUBLIC_API_URL } = process.env;

if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_WEBHOOK_SECRET || !PUBLIC_API_URL) {
  console.error("Set TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET and PUBLIC_API_URL first.");
  process.exit(1);
}
if (!/^[A-Za-z0-9_-]{1,256}$/.test(TELEGRAM_WEBHOOK_SECRET)) {
  console.error("TELEGRAM_WEBHOOK_SECRET may only contain letters, numbers, _ and -.");
  process.exit(1);
}

const url = `${PUBLIC_API_URL.replace(/\/$/, "")}/api/telegram/webhook`;
const response = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setWebhook`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    url,
    secret_token: TELEGRAM_WEBHOOK_SECRET,
    allowed_updates: ["message"],
  }),
});
const result = await response.json();
console.log(result.ok ? `Webhook set to ${url}` : `Telegram refused: ${result.description}`);

// The command menu shown when a customer types "/".
const commandsResponse = await fetch(
  `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setMyCommands`,
  {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ commands: BOT_COMMANDS }),
  },
);
const commandsResult = await commandsResponse.json();
console.log(
  commandsResult.ok
    ? `Command menu set: ${BOT_COMMANDS.map((item) => `/${item.command}`).join(" ")}`
    : `Telegram refused the command menu: ${commandsResult.description}`,
);

process.exit(result.ok && commandsResult.ok ? 0 : 1);
