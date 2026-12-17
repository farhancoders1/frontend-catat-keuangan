import { execSync } from "node:child_process";
import { rmSync } from "node:fs";
import { BACKEND_DIR, DATABASE_URL, MAIL_LOG } from "../playwright.config";

export default function setup() {
  const dbName = new URL(DATABASE_URL).pathname.slice(1);
  if (!/e2e|test/i.test(dbName)) throw new Error(`Menolak mengosongkan database "${dbName}": nama harus mengandung "e2e" atau "test".`);
  rmSync(MAIL_LOG, { force: true });
  const opts = { cwd: BACKEND_DIR, stdio: "pipe" as const, env: { ...process.env, DATABASE_URL } };
  execSync("npx prisma migrate deploy", opts);
  // Kosongkan semua data (cascade ke tabel turunan) agar tiap run mulai dari nol.
  execSync("npx prisma db execute --stdin --schema prisma/schema.prisma", { ...opts, input: 'TRUNCATE "User" CASCADE;' });
}
