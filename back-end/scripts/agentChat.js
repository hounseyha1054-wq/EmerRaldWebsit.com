/**
 * Chat with the AI agent in your terminal (no Telegram needed).
 *
 *   npm run agent:chat
 *
 * It uses the real menu in MongoDB and really creates orders, so use your
 * development database. Needs MONGODB_URL and ANTHROPIC_API_KEY in .env.
 */
import "dotenv/config";
import readline from "node:readline/promises";
import mongoose from "mongoose";
import ConnectDb from "../config/mongoDb.js";
import { chat } from "../agent/sessions.js";

await ConnectDb();

const terminal = readline.createInterface({ input: process.stdin, output: process.stdout });
console.log('Emerald Bistro agent. Type a message, or "exit" to stop.\n');

while (true) {
  const text = (await terminal.question("You: ")).trim();
  if (!text) continue;
  if (text.toLowerCase() === "exit") break;

  const reply = await chat("terminal:demo", text);
  console.log(`\nAgent: ${reply.text}\n`);
  for (const event of reply.events) {
    console.log(`[event] ${JSON.stringify(event)}\n`);
  }
}

terminal.close();
await mongoose.disconnect();
