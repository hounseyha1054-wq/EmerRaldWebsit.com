/**
 * Tests for the agent loop. They use a fake Claude client and fake tools, so
 * they need no API key, no database and no internet:  npm test
 */
import test from "node:test";
import assert from "node:assert/strict";
import { runAgent } from "../agent/agent.js";
import { chat, resetSession } from "../agent/sessions.js";
import { TOOLS, executeTool } from "../agent/tools.js";

/** A fake client that returns the given responses one after another. */
const fakeClient = (responses) => {
  const requests = [];
  return {
    requests,
    beta: {
      messages: {
        create: async (request) => {
          // Copy the messages: the agent keeps adding to the same array.
          requests.push({ ...request, messages: structuredClone(request.messages) });
          const next = responses.shift();
          if (!next) throw new Error("The fake client has no more responses.");
          if (next instanceof Error) throw next;
          return next;
        },
      },
    },
  };
};

const text = (value) => ({ stop_reason: "end_turn", content: [{ type: "text", text: value }] });
const toolCall = (id, name, input) => ({
  stop_reason: "tool_use",
  content: [{ type: "tool_use", id, name, input }],
});

test("answers directly when the model does not ask for a tool", async () => {
  const client = fakeClient([text("Hello!")]);
  const messages = [{ role: "user", content: "hi" }];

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
  const messages = [{ role: "user", content: "menu?" }];

  const reply = await runAgent({ messages, system: "s", context, client, execute });

  assert.equal(reply.text, "We have Amok for $6.");
  assert.equal(reply.steps, 2);
  assert.deepEqual(calls.map((call) => call.name), ["get_menu"]);
  assert.equal(calls[0].context, context);

  // The second request must contain the model's tool request and our result.
  const secondRequest = client.requests[1].messages;
  assert.equal(secondRequest[1].role, "assistant");
  assert.deepEqual(secondRequest[2], {
    role: "user",
    content: [
      {
        type: "tool_result",
        tool_use_id: "call_1",
        content: JSON.stringify({ ok: true, dishes: [{ name: "Amok", price_usd: 6 }] }),
        is_error: false,
      },
    ],
  });
});

test("returns every tool result in one message when the model calls two tools", async () => {
  const client = fakeClient([
    {
      stop_reason: "tool_use",
      content: [
        { type: "tool_use", id: "a", name: "get_menu", input: {} },
        { type: "tool_use", id: "b", name: "get_menu", input: {} },
      ],
    },
    text("done"),
  ]);
  const messages = [{ role: "user", content: "x" }];

  await runAgent({ messages, system: "s", context: {}, client, execute: async () => ({ ok: true }) });

  const results = client.requests[1].messages[2].content;
  assert.deepEqual(results.map((result) => result.tool_use_id), ["a", "b"]);
});

test("marks a failed tool as an error so the model can recover", async () => {
  const client = fakeClient([toolCall("call_1", "create_order", {}), text("Sorry, try again.")]);
  const messages = [{ role: "user", content: "order" }];

  await runAgent({
    messages,
    system: "s",
    context: {},
    client,
    execute: async () => ({ ok: false, error: "Invalid items." }),
  });

  assert.equal(client.requests[1].messages[2].content[0].is_error, true);
});

test("stops after the step limit instead of looping forever", async () => {
  const endless = Array.from({ length: 20 }, (_, i) => toolCall(`call_${i}`, "get_menu", {}));
  const client = fakeClient(endless);

  const reply = await runAgent({
    messages: [{ role: "user", content: "x" }],
    system: "s",
    context: {},
    client,
    execute: async () => ({ ok: true }),
  });

  assert.equal(reply.steps, 8);
  assert.equal(client.requests.length, 8);
  assert.match(reply.text, /trouble/);
});

test("gives a safe reply when the model refuses", async () => {
  const client = fakeClient([{ stop_reason: "refusal", content: [] }]);

  const reply = await runAgent({
    messages: [{ role: "user", content: "x" }],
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
    ["user", "assistant", "user"],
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

test("every tool definition has a strict, closed input schema", () => {
  for (const tool of TOOLS) {
    assert.equal(tool.strict, true, tool.name);
    assert.equal(tool.input_schema.additionalProperties, false, tool.name);
    assert.deepEqual(
      [...tool.input_schema.required].sort(),
      Object.keys(tool.input_schema.properties).sort(),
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
