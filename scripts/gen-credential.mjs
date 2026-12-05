// Generates the admin PIN + server secrets into a chmod-600 file OUTSIDE the repo. Never commit or print the PIN.
import crypto from "node:crypto";
import fs from "node:fs";
const out = process.argv[2] || "../ADMIN-CREDENTIAL.txt";
if (fs.existsSync(out) && !process.argv.includes("--force")) { console.error("Credential file exists; pass --force to rotate."); process.exit(1); }
const pin = Array.from({ length: 8 }, () => crypto.randomInt(0, 10)).join("");
const salt = crypto.randomBytes(16).toString("hex");
const hash = crypto.scryptSync(pin, Buffer.from(salt, "hex"), 32).toString("hex");
const secret = crypto.randomBytes(32).toString("hex");
fs.writeFileSync(out, [
  "Shilpa Dasari — Studio Admin", "Keep private. Do not commit or paste into chat.", "",
  "Admin URL: https://shilpa-dasari.vercel.app/admin", "PIN: " + pin,
  "Generated (IST): " + new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }), "",
  "Vercel env (Production + Preview):", "ADMIN_PIN_SALT=" + salt, "ADMIN_PIN_HASH=" + hash, "SESSION_SECRET=" + secret, "",
  "Rotate: node scripts/gen-credential.mjs ../ADMIN-CREDENTIAL.txt --force, then update the three env vars on Vercel and redeploy.", "",
].join("\n"), { mode: 0o600 });
fs.chmodSync(out, 0o600);
console.log("Wrote", out, "(PIN not printed)");
