import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import auth from "../api/packages/studio/access/index.js";
import pw from "../api/packages/studio/access/password.js";
import { gunzipSync } from "node:zlib";

test("Access controls and credential lifecycle with PostgreSQL", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(
    "CREATE ROLE av_app;" + fs.readFileSync("api/schema.sql", "utf8"),
  );
  const start = pw.token(),
    permanent = pw.token(),
    temp = pw.token(),
    mine = pw.token();
  await db.query(
    "INSERT INTO av_accounts(login,password_hash,admin,vault) VALUES ($1,$2,true,$3)",
    ["owner", await pw.hash(start), pw.token()],
  );
  await db.exec("SET ROLE av_app");
  const sql = async (parts, ...values) =>
    (
      await db.query(
        parts.reduce((q, s, i) => q + (i ? "$" + i : "") + s, ""),
        values,
      )
    ).rows;
  const call = async (op, cookie = "", data = {}, headers = {}) =>
    auth.handle(
      {
        method: "POST",
        body: JSON.stringify({ op, ...data }),
        headers: {
          origin: "https://archivision.vtabsquare.com",
          "content-type": "application/json",
          "x-av-request": "studio",
          cookie,
          ...headers,
        },
      },
      sql,
    );
  const sid = (r) => {
    assert.equal(r.statusCode, 200);
    assert.match(r.headers["Set-Cookie"], /Secure; HttpOnly; SameSite=Strict/);
    return r.headers["Set-Cookie"].split(";")[0];
  };
  assert.equal((await call("studio")).statusCode, 401);
  assert.equal((await call("users")).statusCode, 401);
  assert.equal(
    (await call("login", "", {}, { origin: "https://example.org" })).statusCode,
    403,
  );
  const owner = sid(
    await call("login", "", { login: "OWNER", password: start }),
  );
  assert.equal((await call("studio", owner)).statusCode, 403);
  assert.equal((await call("users", owner)).statusCode, 403);
  const admin = sid(
    await call("change", owner, { current: start, password: permanent }),
  );
  assert.equal((await call("status", owner)).statusCode, 401);
  assert.equal(
    (await call("login", "", { login: "owner", password: start })).statusCode,
    401,
  );
  const account = { login: "Designer", password: temp, admin: true };
  assert.equal(
    (await call("create", admin, { ...account, password: "short" })).statusCode,
    400,
  );
  assert.equal((await call("create", admin, account)).statusCode, 200);
  assert.equal((await call("create", admin, account)).statusCode, 409);
  const list = (await call("users", admin)).body.users;
  assert.equal(list.length, 2);
  assert.equal(list[1].admin, false);
  assert.ok(!JSON.stringify(list).includes("password_hash"));
  const member = sid(await call("login", "", account));
  const changed = sid(
    await call("change", member, { current: temp, password: mine }),
  );
  for (const op of ["users", "create", "reset", "disable", "enable"])
    assert.equal((await call(op, changed, account)).statusCode, 403);
  const result = await call("studio", changed);
  assert.equal(result.statusCode, 200);
  assert.ok(result.body.studio.code);
  assert.notEqual(result.body.vault, (await call("studio", admin)).body.vault);
  assert.equal((await call("disable", admin, account)).statusCode, 200);
  assert.equal((await call("status", changed)).statusCode, 401);
  assert.equal(
    (await call("login", "", { login: "designer", password: mine })).statusCode,
    401,
  );
  assert.equal((await call("enable", admin, account)).statusCode, 200);
  assert.equal((await call("status", changed)).statusCode, 401);
  const again = sid(
    await call("login", "", { login: "designer", password: mine }),
  );
  assert.equal((await call("reset", admin, account)).statusCode, 200);
  assert.equal((await call("studio", again)).statusCode, 401);
  assert.equal((await call("logout", admin)).statusCode, 200);
  assert.equal((await call("users", admin)).statusCode, 401);
  for (let i = 0; i < 8; i++)
    assert.equal(
      (await call("login", "", { login: "absent", password: mine })).statusCode,
      401,
    );
  assert.equal(
    (await call("login", "", { login: "absent", password: mine })).statusCode,
    429,
  );
});
test("Public build excludes workspace, private module can load dependencies", () => {
  if (!fs.existsSync("dist/index.html")) return;
  assert.ok(!fs.readFileSync("dist/index.html", "utf8").includes('id="world"'));
  const studio = JSON.parse(
    fs.readFileSync("api/packages/studio/access/studio.json"),
  );
  const js = gunzipSync(Buffer.from(studio.code, "base64")).toString();
  assert.ok(js.includes("avStorage"));
  assert.ok(fs.existsSync("dist" + studio.css));
  for (const m of js.matchAll(/"(\/assets\/[^"]+\.js)"/g))
    assert.ok(fs.existsSync("dist" + m[1]));
  for (const path of fs.readdirSync("dist/assets"))
    if (path.endsWith(".js"))
      assert.ok(
        !fs.readFileSync("dist/assets/" + path, "utf8").includes("avStorage"),
      );
});
