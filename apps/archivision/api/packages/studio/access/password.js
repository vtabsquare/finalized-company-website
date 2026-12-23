const {
  scrypt,
  randomBytes,
  timingSafeEqual,
  createHash,
} = require("node:crypto");
const derive = require("node:util").promisify(scrypt);
const token = () => randomBytes(32).toString("hex");
const digest = (str) => createHash("sha256").update(str).digest("hex");
async function hash(password, salt = token()) {
  const value = await derive(password, salt, 64, {
    N: 32768,
    r: 8,
    p: 3,
    maxmem: 64 * 1024 * 1024,
  });
  return salt + ":" + value.toString("hex");
}
async function verify(password, record) {
  const result = await hash(password, record.split(":")[0]);
  return (
    result.length === record.length &&
    timingSafeEqual(Buffer.from(result), Buffer.from(record))
  );
}
module.exports = { hash, verify, token, digest };
