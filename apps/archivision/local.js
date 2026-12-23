// Loopback only. Disposable in-memory development database.
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import { preview } from "vite";
import auth from "./api/packages/studio/access/index.js";
import passwords from "./api/packages/studio/access/password.js";
const db = new PGlite();
await db.exec(
  "CREATE ROLE av_app;" + fs.readFileSync("api/schema.sql", "utf8"),
);
const pw = passwords.token().slice(0, 22);
await db.query(
  "INSERT INTO av_accounts(login,password_hash,admin,vault) VALUES ($1,$2,true,$3)",
  ["local-admin", await passwords.hash(pw), passwords.token()],
);
const sql = async (parts, ...values) =>
  (
    await db.query(
      parts.reduce((q, s, i) => q + (i ? "$" + i : "") + s, ""),
      values,
    )
  ).rows;
const instance = await preview({
  preview: { host: "127.0.0.1", port: 4173, strictPort: true },
  plugins: [
    {
      name: "local-session",
      configurePreviewServer(s) {
        s.middlewares.use("/api/studio/access", async (req, res) => {
          if (req.headers.origin !== "http://127.0.0.1:4173") {
            res.writeHead(403).end();
            return;
          }
          let body = "";
          for await (const data of req) body += data.toString();
          const {
            statusCode,
            headers,
            body: payload,
          } = await auth.handle(
            {
              body,
              headers: {
                ...req.headers,
                origin: "https://archivision.vtabsquare.com",
              },
              method: req.method,
            },
            sql,
            async (mail) => {
              const link = mail.text.match(/#review=[a-f0-9]{64}/)[0];
              console.log(
                "Local approval link (development only) http://127.0.0.1:4173/" +
                  link,
              );
            },
          );
          res.writeHead(statusCode, headers).end(JSON.stringify(payload));
        });
      },
    },
  ],
});
instance.printUrls();
console.log("Disposable development admin: local-admin", pw);
