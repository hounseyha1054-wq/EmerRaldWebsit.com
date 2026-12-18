/**
 * The bot's command menu: the list Telegram shows when a customer types "/".
 *
 * Telegram only shows the list; it is registered once with
 * `npm run telegram:set-webhook`. When a customer picks a command, Telegram
 * sends it to us as a normal message such as "/menu".
 */

export const WELCOME =
  "Hello! Welcome to Emerald Bistro. I can show you the menu, take your order, or book a table. What would you like?";

const HELP = [
  "Here is what I can do:",
  "",
  "/menu - see the menu and prices",
  "/order - order food",
  "/reserve - book a table",
  "/start - start a new conversation",
  "",
  "You can also just write to me in Khmer or English, for example: I want 2 Pepsi.",
].join("\n");

/**
 * Each command either answers with fixed text (`reply`) or hands a sentence
 * to the AI agent (`ask`), exactly as if the customer had typed it.
 */
const COMMANDS = {
  start: { description: "Start a new conversation", reply: WELCOME, reset: true },
  menu: { description: "See the menu and prices", ask: "Show me the menu." },
  order: { description: "Order food", ask: "I want to order food." },
  reserve: { description: "Book a table", ask: "I want to book a table." },
  help: { description: "What this bot can do", reply: HELP },
};

/** The list in Telegram's format, for the setMyCommands API method. */
export const BOT_COMMANDS = Object.entries(COMMANDS).map(([command, { description }]) => ({
  command,
  description,
}));

/**
 * Work out what a message means.
 *
 * @returns {{ reply: string, reset?: boolean } | { ask: string }}
 *   `reply`: send this fixed text (and forget the conversation if `reset`).
 *   `ask`:   send this text to the AI agent.
 */
export const resolveMessage = (text) => {
  // In groups Telegram adds the bot's name: "/menu@my_bot". Anything after
  // the command ("/order 2 Pepsi") is kept and sent to the agent.
  const match = /^\/([a-z_]+)(?:@\w+)?(?:\s+(.*))?$/is.exec(text);
  if (!match) return { ask: text };

  const command = COMMANDS[match[1].toLowerCase()];
  if (!command) return { reply: `I don't know that command.\n\n${HELP}` };
  if (command.reply) return { reply: command.reply, reset: Boolean(command.reset) };

  const extra = (match[2] || "").trim();
  return { ask: extra ? `${command.ask} ${extra}` : command.ask };
};
