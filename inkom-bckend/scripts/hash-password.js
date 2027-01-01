import { randomBytes, pbkdf2Sync } from "node:crypto";
import { createInterface } from "node:readline/promises";

const terminal = createInterface({
  input: process.stdin,
  output: process.stdout,
});

const password = await terminal.question("Enter your admin password: ");

const salt = randomBytes(16).toString("hex");

const hash = pbkdf2Sync(password, salt, 310000, 32, "sha256").toString("hex");

console.log("\nYour password hash:");
console.log(`${salt}:${hash}`);

terminal.close();
