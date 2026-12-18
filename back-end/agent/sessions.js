/**
 * Conversation memory for the agent.
 *
 * The Gemini API does not remember earlier messages: every request must
 * carry the whole conversation. So we keep one "session" per customer
 * (the list of messages so far) and send it again with each new message.
 *
 * Sessions live in the server's memory. That is enough for a demo on one
 * long-running server (Render). They are lost on restart, and a serverless
 * host would need a database (MongoDB or Redis) instead.
 */
import { runAgent, buildSystemPrompt, describeAgentError, userMessage } from "./agent.js";

const IDLE_LIMIT_MS = 30 * 60 * 1000; // a new conversation after 30 minutes of silence
const MAX_MESSAGES = 60; // a new conversation when the history gets long
const MAX_SESSIONS = 500;
const TURN_LIMIT_MS = 100 * 1000; // longest we let one customer message take

const sessions = new Map();

/** Reject if `promise` takes longer than `ms`, so one slow turn cannot block the next. */
const withTimeLimit = (promise, ms) => {
  let timer;
  const limit = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`The agent took longer than ${ms} ms.`)), ms);
  });
  return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
};

const getSession = (customerId) => {
  const now = Date.now();
  let session = sessions.get(customerId);

  // Start again from an empty conversation instead of deleting old messages:
  // the model's replies must be sent back exactly as they were received.
  const expired =
    !session ||
    now - session.updatedAt > IDLE_LIMIT_MS ||
    session.messages.length > MAX_MESSAGES;

  if (expired) {
    if (!session && sessions.size >= MAX_SESSIONS) {
      // Map keeps insertion order, so the first key is the oldest session.
      sessions.delete(sessions.keys().next().value);
    }
    session = { messages: [], system: buildSystemPrompt(), queue: Promise.resolve() };
    sessions.set(customerId, session);
  }
  session.updatedAt = now;
  return session;
};

/**
 * Send one customer message to the agent and get the reply.
 *
 * @param {string} customerId  Stable id of the customer, e.g. "telegram:12345".
 * @param {string} text        What the customer wrote.
 * @param {object} [overrides] Extra options for runAgent (used by tests).
 * @returns {Promise<{ text: string, events: Array }>} The reply, plus events
 *          from the tools (for example "order_created").
 */
export const chat = (customerId, text, overrides = {}) => {
  const session = getSession(customerId);

  // Messages from one customer are handled one at a time, in order. Without
  // this, two quick messages would both edit the same history at once.
  const turn = session.queue.then(async () => {
    const context = { customerId, events: [] };
    const { turnLimitMs = TURN_LIMIT_MS, ...agentOptions } = overrides;

    // Work on a copy of the history and save it only when the turn succeeds.
    // A turn that fails or is abandoned (too slow) leaves the saved
    // conversation exactly as it was, so the next message still works.
    const messages = [...session.messages, userMessage(text)];
    try {
      const reply = await withTimeLimit(
        runAgent({ messages, system: session.system, context, ...agentOptions }),
        turnLimitMs,
      );
      session.messages = messages;
      return { text: reply.text, events: context.events };
    } catch (error) {
      return { text: describeAgentError(error), events: context.events };
    }
  });

  session.queue = turn.catch(() => {});
  return turn;
};

/** Forget a customer's conversation (used by /start and by tests). */
export const resetSession = (customerId) => sessions.delete(customerId);
