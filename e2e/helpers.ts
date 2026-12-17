import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import { MAIL_LOG } from "../playwright.config";

let seq = 0;
export const uniqueUser = (prefix = "user") => ({
  name: `Tester ${prefix}`,
  email: `${prefix}-${Date.now()}-${++seq}@e2e.test`,
  password: "rahasia12345",
});

export async function register(page: Page, u: ReturnType<typeof uniqueUser>) {
  await page.goto("/register");
  await page.getByLabel("Nama").fill(u.name);
  await page.getByLabel("Email").fill(u.email);
  await page.getByLabel("Password").fill(u.password);
  await page.getByRole("button", { name: "Daftar" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
}

export async function login(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Masuk" }).click();
}

export async function addWallet(page: Page, name: string, balance: string, type = "Bank") {
  await page.goto("/wallets");
  await page.getByRole("button", { name: "Tambah dompet" }).first().click();
  const d = page.getByRole("dialog", { name: "Tambah dompet" });
  await d.getByLabel("Nama dompet").fill(name);
  await d.getByLabel("Tipe").selectOption({ label: type });
  await d.getByLabel("Saldo awal").fill(balance);
  await d.getByRole("button", { name: "Simpan" }).click();
  await expect(d).toBeHidden();
  await expect(page.getByTestId("wallet-card").filter({ hasText: name })).toBeVisible();
}

export interface Tx { type?: "Pengeluaran" | "Pemasukan" | "Transfer"; amount: string; category?: string; wallet?: string; toWallet?: string; note?: string; date?: string }

export async function addTx(page: Page, t: Tx) {
  await page.getByRole("button", { name: "Tambah transaksi" }).first().click();
  const d = page.getByRole("dialog", { name: "Tambah transaksi" });
  if (t.type && t.type !== "Pengeluaran") await d.getByRole("radio", { name: t.type }).click();
  await d.getByLabel("Nominal").fill(t.amount);
  if (t.category) await d.getByLabel("Kategori").selectOption({ label: t.category });
  if (t.wallet) await d.getByLabel(t.type === "Transfer" ? /^Dari dompet/ : /^Dompet/).selectOption({ label: t.wallet });
  if (t.toWallet) await d.getByLabel("Ke dompet").selectOption({ label: t.toWallet });
  if (t.date) await d.getByLabel("Tanggal").fill(t.date);
  if (t.note) await d.getByLabel("Catatan").fill(t.note);
  await d.getByRole("button", { name: "Simpan transaksi" }).click();
  await expect(d).toBeHidden();
}

/** Ambil token reset dari log email terakhir untuk penerima tertentu. */
export function lastResetToken(email: string): string {
  const mails = readFileSync(MAIL_LOG, "utf8").trim().split("\n").map((l) => JSON.parse(l) as { to: string; text: string });
  const m = [...mails].reverse().find((x) => x.to === email);
  if (!m) throw new Error("Email reset tidak ditemukan");
  return /token=([\w-]+)/.exec(m.text)![1];
}

export const stat = (page: Page, label: string) => page.locator("section[aria-label='Ringkasan'] > *").filter({ hasText: label });
