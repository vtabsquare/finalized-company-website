import test from "node:test";
import assert from "node:assert/strict";
import approval from "../api/packages/studio/access/approval.js";
test("Delivery uses a server-configured recipient and requires an accepted message ID", async (t) => {
  const previous = { ...process.env };
  t.after(() => {
    process.env = previous;
  });
  const calls = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (url, { headers, body, redirect }) => {
      assert.equal(url, "https://api.resend.com/emails");
      assert.equal(redirect, "error");
      assert.equal(headers.Authorization, "Bearer mock");
      assert.equal(headers["User-Agent"], "VTAB-SpaceWalk/1.0");
      calls.push(JSON.parse(body));
      return {
        ok: true,
        json: async () => (calls.length === 1 ? { id: "mock-message" } : {}),
      };
    },
  );
  delete process.env.ADMIN_APPROVER;
  delete process.env.RESEND_API_KEY;
  await assert.rejects(approval.send({}));
  process.env.RESEND_API_KEY = "mock";
  process.env.ADMIN_APPROVER = "invalid";
  await assert.rejects(approval.send({}));
  assert.equal(calls.length, 0);
  process.env.ADMIN_APPROVER = "test.owner@gmail.com";
  await approval.send({ to: ["ignored@example.org"] });
  assert.deepEqual(calls[0].to, ["test.owner@gmail.com"]);
  await assert.rejects(approval.send({}));
});
