// Creates the admin password hash and session secret. The password itself is never stored.
// Usage: npm run admin:setup            (asks for a password, prints the variables for your host)
//        npm run admin:setup -- --write (also adds them to .env.local, with CONTENT_STORE=file)
import { randomBytes, scryptSync } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";

const rl = createInterface({ input: process.stdin, output: process.stdout });
const password = process.env.ADMIN_SETUP_PASSWORD ?? (await rl.question("Choose an admin password (12+ characters): "));
rl.close();
if (password.length < 12) {
  console.error("Use at least 12 characters.");
  process.exit(1);
}
const salt = randomBytes(16);
const vars = {
  ADMIN_PASSWORD_HASH: `${salt.toString("hex")}:${scryptSync(password, salt, 64).toString("hex")}`,
  ADMIN_SESSION_SECRET: randomBytes(32).toString("hex"),
};
if (process.argv.includes("--write")) {
  const file = ".env.local";
  const old = existsSync(file) ? readFileSync(file, "utf8") : "";
  const kept = old.split("\n").filter((l) => l.trim() && !/^ADMIN_(PASSWORD_HASH|SESSION_SECRET)=/.test(l));
  if (!kept.some((l) => l.startsWith("CONTENT_STORE="))) kept.push("CONTENT_STORE=file");
  writeFileSync(file, [...kept, ...Object.entries(vars).map(([k, v]) => `${k}=${v}`)].join("\n") + "\n", { mode: 0o600 });
  console.log("Saved to .env.local. Restart the server, then sign in at /admin.");
} else {
  console.log("\nAdd these to your hosting provider's environment variables:\n");
  for (const [k, v] of Object.entries(vars)) console.log(`${k}=${v}`);
}
