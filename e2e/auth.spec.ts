import { expect, test } from "@playwright/test";
import { lastResetToken, login, register, uniqueUser } from "./helpers";

test.describe("Autentikasi", () => {
  test("halaman privat mengarahkan ke login, lalu kembali setelah masuk", async ({ page }) => {
    await page.goto("/transactions");
    await expect(page).toHaveURL(/\/login$/);
    const u = uniqueUser("redir");
    await register(page, u);
    await page.getByRole("button", { name: "Keluar" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/budgets");
    await expect(page).toHaveURL(/\/login$/);
    // isi form di halaman hasil redirect (jangan navigasi ulang, state tujuan akan hilang)
    await page.getByLabel("Email").fill(u.email);
    await page.getByLabel("Password").fill(u.password);
    await page.getByRole("button", { name: "Masuk" }).click();
    await expect(page).toHaveURL(/\/budgets$/);
  });

  test("validasi form daftar & email ganda", async ({ page }) => {
    await page.goto("/register");
    await page.getByRole("button", { name: "Daftar" }).click();
    await expect(page.getByText("Nama wajib diisi")).toBeVisible();
    await expect(page.getByText("Email tidak valid")).toBeVisible();
    await expect(page.getByText("Password minimal 8 karakter")).toBeVisible();

    const u = uniqueUser("dupe");
    await register(page, u);
    await page.getByRole("button", { name: "Keluar" }).click();
    await page.goto("/register");
    await page.getByLabel("Nama").fill("Lain");
    await page.getByLabel("Email").fill(u.email);
    await page.getByLabel("Password").fill("password123");
    await page.getByRole("button", { name: "Daftar" }).click();
    await expect(page.getByRole("alert")).toContainText("Email sudah terdaftar");
  });

  test("login salah menampilkan pesan, sesi bertahan setelah reload", async ({ page }) => {
    const u = uniqueUser("login");
    await register(page, u);
    await page.getByRole("button", { name: "Keluar" }).click();
    await login(page, u.email, "salah-salah-1");
    await expect(page.getByRole("alert")).toContainText("Email atau password salah");
    await login(page, u.email, u.password);
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await expect(page.getByText(u.email)).toBeVisible();
  });

  test("lupa password → reset → login dengan password baru", async ({ page }) => {
    const u = uniqueUser("reset");
    await register(page, u);
    await page.getByRole("button", { name: "Keluar" }).click();
    await page.goto("/login");
    await page.getByRole("link", { name: "Lupa password?" }).click();
    await page.getByLabel("Email").fill(u.email);
    await page.getByRole("button", { name: "Kirim tautan" }).click();
    await expect(page.getByRole("status")).toContainText("tautan untuk mengatur ulang password sudah dikirim");

    const token = lastResetToken(u.email);
    await page.goto(`/reset-password?token=${token}`);
    await page.getByLabel(/^Password baru/).fill("passwordbaru99");
    await page.getByLabel("Ulangi password baru").fill("passwordbaru99");
    await page.getByRole("button", { name: "Simpan password" }).click();
    await expect(page).toHaveURL(/\/login$/);

    await login(page, u.email, u.password);
    await expect(page.getByRole("alert")).toContainText("Email atau password salah");
    await login(page, u.email, "passwordbaru99");
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

    // tautan hanya sekali pakai
    await page.getByRole("button", { name: "Keluar" }).click();
    await page.goto(`/reset-password?token=${token}`);
    await page.getByLabel(/^Password baru/).fill("passwordlain77");
    await page.getByLabel("Ulangi password baru").fill("passwordlain77");
    await page.getByRole("button", { name: "Simpan password" }).click();
    await expect(page.getByRole("alert")).toContainText("tidak valid atau sudah kedaluwarsa");
  });
});
