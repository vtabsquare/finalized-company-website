// Only public login assets and rendering dependencies go to the static host.
// The function serves the studio entry module after checking the session.
import fs from "node:fs";
import { gzipSync } from "node:zlib";
const html = fs.readFileSync("dist/index.html", "utf8");
const entry = html.match(/src="(\/assets\/index-[^"]+\.js)"/)[1];
const js = fs
  .readFileSync("dist" + entry, "utf8")
  .replaceAll('import("./', 'import(location.origin+"/assets/')
  .replaceAll("import.meta.url", 'location.origin+"/"');
const artifact = {
  body: html.split("<body>")[1].split("</body>")[0],
  css: html.match(/href="(\/assets\/[^"]+\.css)"/)[1],
  code: gzipSync(js).toString("base64"),
};
fs.writeFileSync(
  "api/packages/studio/access/studio.json",
  JSON.stringify(artifact),
);
fs.unlinkSync("dist" + entry);
fs.copyFileSync("login.html", "dist/index.html");
fs.copyFileSync(
  "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  "dist/inter.woff2",
);
