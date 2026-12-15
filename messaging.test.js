import { test } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { messages } from "./messaging.js";
import { once } from "node:events";
const env = {
  GEMINI_API_KEY: "test",
  RESEND_API_KEY: "test",
  CONTACT_TO: "owner@example.org",
  CONTACT_FROM: "studio@example.org",
};
const message = "Can we discuss your deployment workflow?",
  email = "visitor@example.org";
async function start(t, config, provider) {
  const app = express();
  app.use(messages(config, provider));
  const s = app.listen(0, "127.0.0.1");
  await once(s, "listening");
  t.after(() => s.close());
  return (path, body) =>
    fetch(
      "http://127.0.0.1:" + s.address().port + "/" + path,
      body
        ? {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }
        : {},
    );
}
const review = (valid = true) =>
  Response.json({
    candidates: [
      {
        content: {
          parts: [
            {
              text: JSON.stringify({
                valid,
                refined: "Could we discuss your deployment workflow?",
                reason: "Please clarify.",
              }),
            },
          ],
        },
      },
    ],
  });
test("unconfigured provider cannot imply delivery", async (t) => {
  const request = await start(t, {}, () => assert.fail());
  assert.equal((await request("send", {})).status, 503);
});
test("bad address, rejected review, provider outage and unknown tokens fail closed", async (t) => {
  let count = 0;
  const request = await start(t, env, async () =>
    count++ === 0 ? review(false) : new Response(null, { status: 503 }),
  );
  assert.equal(
    (await request("review", { email: "bad", message })).status,
    400,
  );
  assert.equal((await request("review", { email, message })).status, 422);
  assert.equal((await request("review", { email, message })).status, 502);
  assert.equal(
    (await request("send", { token: "x", version: "original" })).status,
    400,
  );
  assert.equal(count, 2);
});
for (const version of ["original", "refined"])
  test(
    "explicit " + version + " approval, idempotency and status changes",
    async (t) => {
      let sends = 0,
        event = "sent";
      const request = await start(t, env, async (url, options) => {
        if (url.includes("googleapis")) {
          assert.ok(!options.body.includes(email));
          return review();
        }
        if (options.method === "POST") {
          sends++;
          const body = JSON.parse(options.body);
          assert.deepEqual(body.to, [env.CONTACT_TO]);
          assert.equal(body.reply_to, email);
          assert.equal(body.text.startsWith(message), version === "original");
          return Response.json({ id: "test-id" });
        }
        return Response.json({ last_event: event });
      });
      const { token } = await (
        await request("review", { email, message })
      ).json();
      assert.equal(sends, 0);
      for (let i = 0; i < 2; i++)
        assert.equal(
          (
            await (
              await request("send", { token, version, to: "other@example.org" })
            ).json()
          ).status,
          "queued",
        );
      assert.equal(sends, 1);
      for (const [input, expected] of [
        ["sent", "sent"],
        ["delivery_delayed", "delayed"],
        ["delivered", "delivered"],
        ["bounced", "failed"],
      ]) {
        event = input;
        assert.equal(
          (await (await request("status/" + token)).json()).status,
          expected,
        );
      }
    },
  );
test("a send-only key never implies delivery", async (t) => {
  const request = await start(t, env, async (url, options) => {
    if (url.includes("googleapis")) return review();
    if (options.method === "POST") return Response.json({ id: "receipt" });
    return new Response(null, { status: 403 });
  });
  const { token } = await (await request("review", { email, message })).json();
  await request("send", { token, version: "original" });
  assert.equal(
    (await (await request("status/" + token)).json()).status,
    "accepted",
  );
});
