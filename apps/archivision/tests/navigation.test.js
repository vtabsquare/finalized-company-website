import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

// Model a browser in which location.replace("/") is still pending when
// reload is called. Only a synchronous route change survives that reload.
const script = readFileSync("public/access.js", "utf8");
function page(hash, admin) {
  let url = "/" + hash,
    reloaded;
  const elements = {};
  const location = {
    hostname: "localhost",
    hash,
    replace() {},
    reload() {
      reloaded = url;
    },
  };
  const window = { addEventListener() {} };
  window.top = window.self = window;
  const document = {
    addEventListener() {},
    getElementById(id) {
      return (elements[id] ??= {
        classList: { add() {} },
        insertAdjacentHTML() {},
      });
    },
    querySelector() {
      return { insertAdjacentHTML() {} };
    },
  };
  const context = {
    window,
    document,
    location,
    AbortSignal,
    setInterval() {},
    history: {
      replaceState(_state, _title, route) {
        url = route;
      },
    },
    async fetch(_endpoint, { body }) {
      const { op } = JSON.parse(body);
      if (op === "users") assert.ok(admin);
      return {
        ok: true,
        status: 200,
        json: async () =>
          op === "users"
            ? { users: [] }
            : { admin, login: "tester", rotate: false },
      };
    },
  };
  return {
    ready: runInNewContext(script, context),
    elements,
    route: () => reloaded,
  };
}
for (const admin of [true, false]) {
  for (const hash of ["#account", "#admin"]) {
    test(`Open studio clears ${hash} before reload for ${admin ? "administrator" : "client"}`, async () => {
      const p = page(hash, admin);
      await p.ready;
      assert.equal(
        /Manage users|User management/.test(p.elements.screen.innerHTML),
        admin,
      );
      p.elements.home.onclick();
      assert.equal(p.route(), "/");
    });
  }
}
