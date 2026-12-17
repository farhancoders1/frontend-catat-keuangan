import { readFileSync, writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { addTx, addWallet, login, register, stat, uniqueUser } from "./helpers";

const MINUS = "\u2212";
const user = uniqueUser("finance");
const todayISO = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
const [y, m, d] = todayISO.split("-");
const todayID = `${d}/${m}/${y}`;

test.describe.serial("Alur keuangan lengkap", () => {
  let page: Page;
  test.beforeAll(async ({ browser }) => { page = await browser.newPage(); });
  test.afterAll(async () => { await page.close(); });

  test("daftar & onboarding dompet", async () => {
    await register(page, user);
    await expect(page.getByText("Selamat datang! Mulai dengan membuat dompet pertama")).toBeVisible();
    await page.getByRole("link", { name: "Buat dompet" }).click();
    await expect(page.getByRole("heading", { name: "Tambahkan dompet pertama" })).toBeVisible();
  });

  test("dompet: tambah, saldo awal, ubah", async () => {
    await addWallet(page, "BCA", "2000000", "Bank");
    await addWallet(page, "Tunai", "100000", "Tunai");
    await expect(page.getByTestId("wallet-card").filter({ hasText: "BCA" })).toContainText("Rp 2.000.000");
    await page.getByRole("button", { name: "Ubah dompet Tunai" }).click();
    const dlg = page.getByRole("dialog", { name: "Ubah dompet" });
    await dlg.getByLabel("Nama dompet").fill("Dompet Tunai");
    await dlg.getByRole("button", { name: "Simpan" }).click();
    await expect(page.getByTestId("wallet-card").filter({ hasText: "Dompet Tunai" })).toBeVisible();
    await page.getByRole("button", { name: "Ubah dompet Dompet Tunai" }).click();
    await page.getByRole("dialog", { name: "Ubah dompet" }).getByLabel("Nama dompet").fill("Tunai");
    await page.getByRole("dialog", { name: "Ubah dompet" }).getByRole("button", { name: "Simpan" }).click();
    await expect(page.getByTestId("wallet-card").filter({ hasText: /^Tunai/ }).or(page.getByTestId("wallet-card").filter({ hasText: "Tunai" })).first()).toBeVisible();
  });

  test("kategori: tambah, ubah, arsip", async () => {
    await page.goto("/categories");
    await expect(page.getByTestId("category-row")).toHaveCount(16);
    await page.getByRole("button", { name: "Tambah kategori" }).click();
    let dlg = page.getByRole("dialog", { name: "Tambah kategori" });
    await dlg.getByLabel("Nama kategori").fill("Kopi");
    await dlg.getByRole("button", { name: "Warna #F97316" }).click();
    await dlg.getByRole("button", { name: "Simpan" }).click();
    await expect(page.getByTestId("category-row").filter({ hasText: "Kopi" })).toBeVisible();
    // duplikat
    await page.getByRole("button", { name: "Tambah kategori" }).click();
    dlg = page.getByRole("dialog", { name: "Tambah kategori" });
    await dlg.getByLabel("Nama kategori").fill("Kopi");
    await dlg.getByRole("button", { name: "Simpan" }).click();
    await expect(dlg).toContainText("sudah ada");
    await dlg.getByRole("button", { name: "Batal" }).click();
    // ubah & arsip kategori sementara
    await page.getByRole("button", { name: "Ubah kategori Kopi" }).click();
    dlg = page.getByRole("dialog", { name: "Ubah kategori" });
    await dlg.getByLabel("Nama kategori").fill("Kopi Sementara");
    await dlg.getByRole("button", { name: "Simpan" }).click();
    await page.getByRole("button", { name: "Arsipkan kategori Kopi Sementara" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Arsipkan" }).click();
    await expect(page.getByTestId("category-row").filter({ hasText: "Kopi Sementara" })).toHaveCount(0);
    // kategori yang dipakai di transaksi
    await page.getByRole("button", { name: "Tambah kategori" }).click();
    await page.getByRole("dialog", { name: "Tambah kategori" }).getByLabel("Nama kategori").fill("Kopi");
    await page.getByRole("dialog", { name: "Tambah kategori" }).getByRole("button", { name: "Simpan" }).click();
    await expect(page.getByTestId("category-row").filter({ hasText: "Kopi" })).toBeVisible();
  });

  test("form transaksi: validasi lalu catat 4 transaksi", async () => {
    await page.goto("/");
    await page.getByRole("button", { name: "Tambah transaksi" }).first().click();
    const dlg = page.getByRole("dialog", { name: "Tambah transaksi" });
    await dlg.getByRole("button", { name: "Simpan transaksi" }).click();
    await expect(dlg.getByText("Nominal wajib diisi")).toBeVisible();
    await expect(dlg.getByRole("alert").filter({ hasText: "Pilih kategori" })).toBeVisible();
    await dlg.getByRole("button", { name: "Batal" }).click();

    await addTx(page, { amount: "45000", category: "Makan & Minum", wallet: "BCA", note: "makan siang" });
    await addTx(page, { amount: "30000", category: "Kopi", wallet: "Tunai", note: "kopi pagi" });
    await addTx(page, { type: "Pemasukan", amount: "5000000", category: "Gaji", wallet: "BCA", note: "gaji bulanan" });
    await addTx(page, { type: "Transfer", amount: "200000", wallet: "BCA", toWallet: "Tunai", note: "isi dompet" });
  });

  test("dashboard & saldo dompet akurat", async () => {
    await page.goto("/");
    await expect(stat(page, "Pemasukan")).toContainText("+Rp 5.000.000");
    await expect(stat(page, "Pengeluaran")).toContainText(`${MINUS}Rp 75.000`);
    await expect(stat(page, "Selisih")).toContainText("Rp 4.925.000");
    await expect(stat(page, "Total saldo")).toContainText("Rp 7.025.000");
    await expect(page.getByRole("heading", { name: "Pengeluaran per kategori" })).toBeVisible();
    await expect(page.getByText("Makan & Minum").first()).toBeVisible();
    await page.goto("/wallets");
    await expect(page.getByTestId("wallet-card").filter({ hasText: "BCA" })).toContainText("Rp 6.755.000");
    await expect(page.getByTestId("wallet-card").filter({ hasText: "Tunai" })).toContainText("Rp 270.000");
  });

  test("daftar transaksi: cari, filter, ubah, hapus & urungkan", async () => {
    await page.goto("/transactions");
    await expect(page.getByTestId("tx-item")).toHaveCount(4);
    await page.getByLabel("Cari catatan").fill("makan");
    await expect(page.getByTestId("tx-item")).toHaveCount(1);
    await page.getByRole("button", { name: "Reset filter" }).click();
    await page.getByLabel("Tipe", { exact: true }).selectOption("TRANSFER");
    await expect(page.getByTestId("tx-item")).toHaveCount(1);
    await page.getByLabel("Tipe", { exact: true }).selectOption("");
    await page.getByLabel("Dompet", { exact: true }).selectOption({ label: "Tunai" });
    await expect(page.getByTestId("tx-item")).toHaveCount(2);
    await page.getByLabel("Dompet", { exact: true }).selectOption("");
    await page.getByLabel("Urutkan").selectOption("amount_desc");
    await expect(page.getByTestId("tx-item").first()).toContainText("Gaji");
    await page.getByLabel("Dari tanggal").fill("2000-01-01");
    await page.getByLabel("Sampai tanggal").fill("2000-01-31");
    await expect(page.getByText("Tidak ada transaksi yang cocok dengan filter.")).toBeVisible();
    await page.getByRole("button", { name: "Reset filter" }).click();

    await page.getByRole("button", { name: "Ubah transaksi Makan & Minum" }).click();
    const dlg = page.getByRole("dialog", { name: "Ubah transaksi" });
    await expect(dlg.getByLabel("Nominal")).toHaveValue("45.000");
    await dlg.getByLabel("Nominal").fill("50000");
    await dlg.getByRole("button", { name: "Simpan transaksi" }).click();
    await expect(page.getByTestId("tx-item").filter({ hasText: "Makan & Minum" })).toContainText(`${MINUS}Rp 50.000`);

    await page.getByRole("button", { name: "Hapus transaksi Makan & Minum" }).click();
    await expect(page.getByText("Transaksi dihapus.")).toBeVisible();
    await expect(page.getByTestId("tx-item")).toHaveCount(3);
    await page.getByRole("button", { name: "Urungkan" }).click();
    await expect(page.getByTestId("tx-item")).toHaveCount(4);
  });

  test("anggaran: atur, status, ubah, navigasi bulan, hapus", async () => {
    await page.goto("/budgets");
    await page.getByRole("button", { name: "Atur anggaran" }).first().click();
    let dlg = page.getByRole("dialog", { name: "Atur anggaran" });
    await dlg.getByRole("button", { name: "Simpan anggaran" }).click();
    await expect(dlg.getByRole("alert")).toContainText("Pilih kategori");
    await dlg.getByLabel("Kategori").selectOption({ label: "Makan & Minum" });
    await dlg.getByLabel("Batas per bulan").fill("60000");
    await dlg.getByRole("button", { name: "Simpan anggaran" }).click();
    const card = page.getByTestId("budget-card").filter({ hasText: "Makan & Minum" });
    await expect(card).toContainText("Hampir habis");
    await expect(card).toContainText("Rp 50.000 dari Rp 60.000 (83%)");

    await page.getByRole("button", { name: "Ubah anggaran Makan & Minum" }).click();
    dlg = page.getByRole("dialog", { name: "Ubah anggaran" });
    await dlg.getByLabel("Batas per bulan").fill("40000");
    await dlg.getByRole("button", { name: "Simpan anggaran" }).click();
    await expect(card).toContainText("Melebihi");
    await expect(card.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "100");

    await page.goto("/");
    await expect(page.getByText("Melebihi")).toBeVisible();

    await page.goto("/budgets");
    await page.getByRole("button", { name: "Bulan berikutnya" }).click();
    await expect(page.getByText("Belum ada anggaran bulan ini")).toBeVisible();
    await page.getByRole("button", { name: "Bulan sebelumnya" }).click();
    await page.getByRole("button", { name: "Hapus anggaran Makan & Minum" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Hapus" }).click();
    await expect(page.getByTestId("budget-card")).toHaveCount(0);
  });

  test("laporan: ringkasan, per kategori, ganti periode, ekspor", async () => {
    await page.goto("/reports");
    await expect(page.getByRole("heading", { name: "Laporan" })).toBeVisible();
    await expect(stat(page, "Pemasukan")).toContainText("+Rp 5.000.000");
    const table = page.getByTestId("category-report");
    await expect(table).toContainText("Makan & Minum");
    await expect(table).toContainText("Kopi");
    await expect(table.locator("tfoot")).toContainText("Rp 80.000");
    await page.getByRole("radio", { name: "Pemasukan" }).click();
    await expect(table).toContainText("Gaji");
    await page.getByLabel("Periode").selectOption("last-month");
    await expect(page.getByText("Tidak ada transaksi pada jenis dan periode ini.")).toBeVisible();
    await page.getByLabel("Periode").selectOption("this-year");
    await expect(table).toContainText("Gaji");
    const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Ekspor XLSX" }).click()]);
    expect(dl.suggestedFilename()).toMatch(/^transaksi-.*\.xlsx$/);
  });

  test("ekspor CSV dengan filter", async () => {
    await page.goto("/import-export");
    await page.getByRole("heading", { name: "Ekspor transaksi" }).scrollIntoViewIfNeeded();
    const card = page.locator("div").filter({ has: page.getByRole("heading", { name: "Ekspor transaksi" }) }).last();
    await card.getByLabel("Tipe").selectOption("EXPENSE");
    await card.getByLabel("Format").selectOption("csv");
    const [dl] = await Promise.all([page.waitForEvent("download"), card.getByRole("button", { name: "Unduh" }).click()]);
    const csv = readFileSync((await dl.path())!, "utf8").replace("\uFEFF", "").trim().split(/\r?\n/);
    expect(csv[0]).toBe("Tanggal,Tipe,Kategori,Dompet,Dompet Tujuan,Nominal,Catatan");
    expect(csv).toHaveLength(3);
    expect(csv.join("\n")).toContain("makan siang");
    expect(csv.join("\n")).not.toContain("gaji bulanan");
  });

  test("impor Excel/CSV: pemetaan, validasi, impor, baris gagal, batalkan", async ({}, testInfo) => {
    const csv = [
      "Tanggal;Tipe;Kategori;Nominal;Catatan",
      `${todayID};Pengeluaran;Transportasi;Rp 25.000;impor-uji ojek`,
      `${todayID};Pengeluaran;Kategori Baru Impor;10.000;impor-uji baru`,
      `${todayID};Pemasukan;Bonus;1.500.000;impor-uji bonus`,
      "bukan-tanggal;Pengeluaran;Belanja;5.000;impor-uji rusak",
      `${todayID};Pengeluaran;Belanja;abc;impor-uji nominal rusak`,
    ].join("\n");
    const file = testInfo.outputPath("impor.csv");
    writeFileSync(file, csv);

    await page.goto("/import-export");
    await page.getByTestId("import-file").setInputFiles(file);
    await expect(page.getByText("5 baris")).toBeVisible();
    // pemetaan otomatis dari nama kolom
    await expect(page.getByLabel(/^Tanggal/)).toHaveValue("Tanggal");
    await expect(page.getByLabel(/^Nominal/)).toHaveValue("Nominal");
    await page.getByLabel(/^Dompet bawaan/).selectOption({ label: "BCA" });
    await page.getByRole("button", { name: "Validasi data" }).click();
    await expect(page.getByTestId("dry-ok")).toHaveText("3");
    await expect(page.getByTestId("dry-fail")).toHaveText("2");
    await expect(page.getByText("Baris 5:")).toBeVisible();

    // dryRun tidak menyimpan apa pun
    await page.goto("/transactions");
    await page.getByLabel("Cari catatan").fill("impor-uji");
    await expect(page.getByText("Tidak ada transaksi yang cocok dengan filter.")).toBeVisible();

    await page.goto("/import-export");
    await page.getByTestId("import-file").setInputFiles(file);
    await page.getByLabel(/^Dompet bawaan/).selectOption({ label: "BCA" });
    await page.getByRole("button", { name: "Validasi data" }).click();
    await page.getByRole("button", { name: /Impor 3 transaksi/ }).click();
    await expect(page.getByTestId("import-summary")).toHaveText("3 berhasil · 2 dilewati");
    const [bad] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Unduh baris gagal" }).click()]);
    const badCsv = readFileSync((await bad.path())!, "utf8");
    expect(badCsv).toContain("Baris,Alasan");
    expect(badCsv).toContain("Tanggal kosong atau formatnya tidak dikenali");

    await page.goto("/transactions");
    await page.getByLabel("Cari catatan").fill("impor-uji");
    await expect(page.getByTestId("tx-item")).toHaveCount(3);
    await page.goto("/categories");
    await expect(page.getByTestId("category-row").filter({ hasText: "Kategori Baru Impor" })).toBeVisible();

    // batalkan impor (rollback) pada impor ulang
    await page.goto("/import-export");
    await page.getByTestId("import-file").setInputFiles(file);
    await page.getByLabel(/^Dompet bawaan/).selectOption({ label: "BCA" });
    await page.getByRole("button", { name: "Validasi data" }).click();
    await page.getByRole("button", { name: /Impor 3 transaksi/ }).click();
    await expect(page.getByTestId("import-summary")).toBeVisible();
    await page.getByRole("button", { name: "Batalkan impor" }).click();
    await expect(page.getByText("3 transaksi dari impor ini dibatalkan.")).toBeVisible();
    await page.goto("/transactions");
    await page.getByLabel("Cari catatan").fill("impor-uji");
    await expect(page.getByTestId("tx-item")).toHaveCount(3);
  });

  test("impor menolak file tidak didukung", async ({}, testInfo) => {
    const f = testInfo.outputPath("a.txt");
    writeFileSync(f, "x");
    await page.goto("/import-export");
    await page.getByTestId("import-file").setInputFiles(f);
    await expect(page.getByRole("alert")).toContainText("Format file harus .csv atau .xlsx");
  });

  test("arsip dompet", async () => {
    await page.goto("/wallets");
    await page.getByRole("button", { name: "Arsipkan dompet Tunai" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Arsipkan" }).click();
    await expect(page.getByTestId("wallet-card").filter({ hasText: "Tunai" })).toHaveCount(0);
    await page.goto("/transactions");
    await expect(page.getByTestId("tx-item").filter({ hasText: "kopi pagi" })).toBeVisible(); // riwayat tetap ada
  });

  test("pengaturan: ubah nama dan password", async () => {
    await page.goto("/settings");
    await page.getByLabel(/^Nama/).fill("Nama Baru");
    await page.getByRole("button", { name: "Simpan profil" }).click();
    await expect(page.getByText("Profil diperbarui.")).toBeVisible();
    await expect(page.getByRole("complementary").getByText("Nama Baru")).toBeVisible();

    await page.getByLabel(/^Password saat ini/).fill("salah-salah");
    await page.getByLabel(/^Password baru/).fill("passwordbaru123");
    await page.getByLabel(/^Ulangi password baru/).fill("passwordbaru123");
    await page.getByRole("button", { name: "Ubah password" }).click();
    await expect(page.getByText("Password saat ini salah.")).toBeVisible();
    await page.getByLabel(/^Password saat ini/).fill(user.password);
    await page.getByRole("button", { name: "Ubah password" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await login(page, user.email, user.password);
    await expect(page.getByRole("alert")).toContainText("Email atau password salah");
    await login(page, user.email, "passwordbaru123");
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  });

  test("tampilan mobile: bottom nav, FAB, quick add", async () => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/");
    await expect(page.getByRole("navigation", { name: "Navigasi utama" })).toBeVisible();
    await expect(page.getByRole("complementary")).toBeHidden();
    await page.getByRole("button", { name: "Tambah transaksi" }).click(); // FAB
    await expect(page.getByRole("dialog", { name: "Tambah transaksi" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await page.getByRole("button", { name: "Lainnya" }).click();
    await page.getByRole("menu").getByRole("link", { name: "Impor/Ekspor" }).click();
    await expect(page.getByRole("heading", { name: "Impor & Ekspor" })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
});
