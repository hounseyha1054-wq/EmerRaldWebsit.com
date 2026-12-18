/**
 * Tests for the agent loop. They use a fake Gemini client and fake tools, so
 * they need no API key, no database and no internet:  npm test
 */
import test from "node:test";
import assert from "node:assert/strict";
import { ApiError } from "@google/genai";
import { runAgent } from "../agent/agent.js";
import { chat, resetSession } from "../agent/sessions.js";
import { TOOLS, executeTool } from "../agent/tools.js";
import { BOT_COMMANDS, WELCOME, resolveMessage } from "../agent/commands.js";

/** A fake client that returns the given responses one after another. */
const fakeClient = (responses) => {
  const requests = [];
  return {
    requests,
    models: {
      generateContent: async (request) => {
        // Copy the messages: the agent keeps adding to the same array.
        requests.push({ ...request, messages: structuredClone(request.contents) });
        const next = responses.shift();
        if (!next) throw new Error("The fake client has no more responses.");
        if (next instanceof Error) throw next;
        return next;
      },
    },
  };
};

/** A fake model answer with text only. */
const text = (value) => ({
  candidates: [{ content: { role: "model", parts: [{ text: value }] } }],
  text: value,
  functionCalls: undefined,
});
/** A fake model answer that asks for tools. Each call is [id, name, args]. */
const toolCalls = (...calls) => {
  const functionCalls = calls.map(([id, name, args]) => ({ id, name, args }));
  return {
    candidates: [{ content: { role: "model", parts: functionCalls.map((functionCall) => ({ functionCall })) } }],
    text: undefined,
    functionCalls,
  };
};
const toolCall = (id, name, args) => toolCalls([id, name, args]);
const user = (value) => ({ role: "user", parts: [{ text: value }] });

test("answers directly when the model does not ask for a tool", async () => {
  const client = fakeClient([text("Hello!")]);
  const messages = [user("hi")];

  const reply = await runAgent({ messages, system: "s", context: {}, client, execute: async () => ({}) });

  assert.equal(reply.text, "Hello!");
  assert.equal(reply.steps, 1);
  assert.equal(messages.length, 2);
});

test("runs the requested tool and sends its result back to the model", async () => {
  const client = fakeClient([toolCall("call_1", "get_menu", {}), text("We have Amok for $6.")]);
  const calls = [];
  const execute = async (name, input, context) => {
    calls.push({ name, input, context });
    return { ok: true, dishes: [{ name: "Amok", price_usd: 6 }] };
  };
  const context = { customerId: "test:1", events: [] };
  const messages = [user("menu?")];

  const reply = await runAgent({ messages, system: "s", context, client, execute });

  assert.equal(reply.text, "We have Amok for $6.");
  assert.equal(reply.steps, 2);
  assert.deepEqual(calls.map((call) => call.name), ["get_menu"]);
  assert.equal(calls[0].context, context);

  // The second request must contain the model's tool request and our result.
  const secondRequest = client.requests[1].messages;
  assert.equal(secondRequest[1].role, "model");
  assert.deepEqual(secondRequest[2], {
    role: "user",
    parts: [
      {
        functionResponse: {
          id: "call_1",
          name: "get_menu",
          response: { ok: true, dishes: [{ name: "Amok", price_usd: 6 }] },
        },
      },
    ],
  });
});

test("returns every tool result in one message when the model calls two tools", async () => {
  const client = fakeClient([
    toolCalls(["a", "get_menu", {}], ["b", "get_menu", {}]),
    text("done"),
  ]);
  const messages = [user("x")];

  await runAgent({ messages, system: "s", context: {}, client, execute: async () => ({ ok: true }) });

  const results = client.requests[1].messages[2].parts;
  assert.deepEqual(results.map((result) => result.functionResponse.id), ["a", "b"]);
});

test("sends a failed tool result back so the model can recover", async () => {
  const client = fakeClient([toolCall("call_1", "create_order", {}), text("Sorry, try again.")]);
  const messages = [user("order")];

  await runAgent({
    messages,
    system: "s",
    context: {},
    client,
    execute: async () => ({ ok: false, error: "Invalid items." }),
  });

  assert.deepEqual(client.requests[1].messages[2].parts[0].functionResponse.response, {
    ok: false,
    error: "Invalid items.",
  });
});

test("stops after the step limit instead of looping forever", async () => {
  const endless = Array.from({ length: 20 }, (_, i) => toolCall(`call_${i}`, "get_menu", {}));
  const client = fakeClient(endless);

  const reply = await runAgent({
    messages: [user("x")],
    system: "s",
    context: {},
    client,
    execute: async () => ({ ok: true }),
  });

  assert.equal(reply.steps, 8);
  assert.equal(client.requests.length, 8);
  assert.match(reply.text, /trouble/);
});

test("gives a safe reply when the model returns nothing", async () => {
  const client = fakeClient([{ candidates: [], promptFeedback: { blockReason: "SAFETY" } }]);

  const reply = await runAgent({
    messages: [user("x")],
    system: "s",
    context: {},
    client,
    execute: async () => ({}),
  });

  assert.match(reply.text, /can't help/);
});

test("chat remembers earlier messages of the same customer", async () => {
  resetSession("test:memory");
  const client = fakeClient([text("Hi Dara!"), text("Your name is Dara.")]);
  const overrides = { client, execute: async () => ({}) };

  await chat("test:memory", "I am Dara", overrides);
  const reply = await chat("test:memory", "What is my name?", overrides);

  assert.equal(reply.text, "Your name is Dara.");
  assert.deepEqual(
    client.requests[1].messages.map((message) => message.role),
    ["user", "model", "user"],
  );
});

test("chat keeps the history valid after an API error", async () => {
  resetSession("test:error");
  const client = fakeClient([new Error("network down"), text("Hello again!")]);
  const overrides = { client, execute: async () => ({}) };

  const failed = await chat("test:error", "hi", overrides);
  const reply = await chat("test:error", "hi", overrides);

  assert.match(failed.text, /not available/);
  assert.equal(reply.text, "Hello again!");
  assert.equal(client.requests[1].messages.length, 1); // the failed turn was removed
});

test("chat passes tool events (such as a new order) to the caller", async () => {
  resetSession("test:events");
  const client = fakeClient([toolCall("call_1", "create_order", {}), text("Order placed.")]);
  const execute = async (name, input, context) => {
    context.events.push({ type: "order_created", reference: "123456", amount: 12 });
    return { ok: true };
  };

  const reply = await chat("test:events", "yes, order it", { client, execute });

  assert.deepEqual(reply.events, [{ type: "order_created", reference: "123456", amount: 12 }]);
});

test("every tool definition has a closed input schema with all fields required", () => {
  for (const tool of TOOLS) {
    assert.equal(tool.parameters.additionalProperties, false, tool.name);
    assert.deepEqual(
      [...tool.parameters.required].sort(),
      Object.keys(tool.parameters.properties).sort(),
      tool.name,
    );
  }
});

test("executeTool rejects bad input before touching the database", async () => {
  const context = { customerId: "test:1", events: [] };

  assert.equal((await executeTool("no_such_tool", {}, context)).ok, false);
  assert.equal((await executeTool("create_order", { customer_name: "A", items: [] }, context)).ok, false);
  assert.equal(
    (await executeTool("create_order", { customer_name: "A", items: [{ product_id: "abc", quantity: 1 }] }, context)).ok,
    false,
  );
  assert.equal((await executeTool("confirm_payment", { reference: "abc" }, context)).ok, false);
  assert.equal(
    (
      await executeTool(
        "make_reservation",
        { name: "A", email: "not-an-email", phone: "012345678", date: "2030-01-01", time: "18:00", guests: 2 },
        context,
      )
    ).ok,
    false,
  );
  assert.equal(
    (
      await executeTool(
        "make_reservation",
        { name: "A", email: "a@b.co", phone: "012345678", date: "2000-01-01", time: "18:00", guests: 2 },
        context,
      )
    ).ok,
    false,
  );
  assert.deepEqual(context.events, []);
});

test("commands from the / menu are answered or passed to the agent", () => {
  assert.deepEqual(resolveMessage("/start"), { reply: WELCOME, reset: true });
  assert.deepEqual(resolveMessage("/menu"), { ask: "Show me the menu." });
  assert.deepEqual(resolveMessage("/MENU@emerald_bot"), { ask: "Show me the menu." });
  assert.deepEqual(resolveMessage("/order 2 Pepsi"), { ask: "I want to order food. 2 Pepsi" });
  assert.deepEqual(resolveMessage("/reserve"), { ask: "I want to book a table." });
  assert.ok(resolveMessage("/help").reply.includes("/menu"));
  assert.equal(resolveMessage("/help").reset, false);
  assert.match(resolveMessage("/nothing").reply, /don.t know that command/);
});

test("normal messages go to the agent unchanged", () => {
  assert.deepEqual(resolveMessage("I want 2 Pepsi"), { ask: "I want 2 Pepsi" });
  assert.deepEqual(resolveMessage("1/2 portion please"), { ask: "1/2 portion please" });
});

test("the command list is valid for Telegram", () => {
  assert.deepEqual(BOT_COMMANDS.map((item) => item.command), ["start", "menu", "order", "reserve", "help"]);
  for (const item of BOT_COMMANDS) {
    assert.match(item.command, /^[a-z0-9_]{1,32}$/);
    assert.ok(item.description.length >= 1 && item.description.length <= 256);
  }
});

test("a turn that takes too long is abandoned and does not block the next message", async () => {
  resetSession("test:slow");
  let release;
  const stuck = new Promise((resolve) => { release = resolve; });
  const client = {
    requests: 0,
    models: {
      generateContent: async () => {
        client.requests += 1;
        if (client.requests === 1) await stuck; // the first request hangs
        return text("Hello again!");
      },
    },
  };
  const overrides = { client, execute: async () => ({}), turnLimitMs: 50 };

  const slow = await chat("test:slow", "hi", overrides);
  const next = await chat("test:slow", "hi", overrides);
  release();

  assert.match(slow.text, /not available/);
  assert.equal(next.text, "Hello again!");
});

const busy = () => new ApiError({ status: 429, message: "rate limited" });

test("retries a busy model after a tool has run, then answers", async () => {
  const client = fakeClient([toolCall("call_1", "get_menu", {}), busy(), text("Here is the menu.")]);

  const reply = await runAgent({
    messages: [user("menu")],
    system: "s",
    context: { events: [] },
    client,
    execute: async () => ({ ok: true }),
    retryWaitsMs: [0, 0],
  });

  assert.equal(reply.text, "Here is the menu.");
  assert.equal(client.requests.length, 3);
});

test("tells the customer about a created order even when the model stays busy", async () => {
  resetSession("test:busy");
  const client = fakeClient([toolCall("call_1", "create_order", {}), busy(), busy(), busy(), text("Thanks!")]);
  const execute = async (name, input, context) => {
    context.events.push({ type: "order_created", reference: "123456", amount: 2.5 });
    return { ok: true };
  };
  const overrides = { client, execute, retryWaitsMs: [0, 0] };

  const reply = await chat("test:busy", "yes", overrides);
  const next = await chat("test:busy", "ok", overrides);

  assert.match(reply.text, /Reference: 123456/);
  assert.ok(reply.text.includes("$2.50"));
  assert.equal(reply.events.length, 1);
  // The conversation was saved in a valid order, so the next message works.
  assert.equal(next.text, "Thanks!");
  assert.deepEqual(
    client.requests[4].messages.map((message) => message.role),
    ["user", "model", "user", "model", "user"],
  );
});

test("does not retry when the first request fails, so nothing is done twice", async () => {
  const client = fakeClient([busy(), text("never used")]);

  await assert.rejects(
    runAgent({ messages: [user("hi")], system: "s", context: { events: [] }, client, execute: async () => ({}), retryWaitsMs: [0] }),
    ApiError,
  );
  assert.equal(client.requests.length, 1);
});
