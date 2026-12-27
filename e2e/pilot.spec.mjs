import { test, expect } from "@playwright/test";
import { DatabaseSync } from "node:sqlite";

test("option order, English ticket, kitchen alerts, sales and admin recovery", async ({ page, browser }, info) => {
  page.setDefaultTimeout(15000);
  const slug = "pilot" + Date.now(), owner = "/dashboard/" + slug, email = slug + "@example.org";
  const errors = [];
  const guest = await browser.newPage({ baseURL: "http://127.0.0.1:3191", viewport: { width: 375, height: 820 } });
  guest.setDefaultTimeout(15000);
  for (const p of [page, guest]) p.on("pageerror", e => errors.push(e.message));
  const register = async (p, name, mail, password) => {
    await p.goto("/register", { waitUntil: "networkidle" });
    for (const [key, value] of Object.entries({ shopName: name, name: "Chef", email: mail, password, confirm: password })) await p.locator(`input[name=${key}]`).fill(value);
    await p.locator("button[type=submit]").click();
    await p.waitForURL("**/dashboard/" + name + "**", { timeout: 45000 });
  };
  await register(page, slug, email, crypto.randomUUID());
  const click = name => page.getByRole("button", { name, exact: true }).click();
  await page.goto(owner + "/menu", { waitUntil: "networkidle" });
  await click("Ангилал");
  await page.locator("input[name=name]").fill("Кофе");
  await click("Хадгалах");
  await expect(page.getByText("Кофе", { exact: true }).first()).toBeVisible();
  await click("Бүтээгдэхүүн нэмэх");
  await page.locator("input[name=name]").fill("Латте");
  await page.locator("input[name=nameEn]").fill("Latte");
  await page.locator("input[name=price]").fill("8000");
  await click("Сонголтын бүлэг");
  await page.getByLabel("Бүлгийн нэр").fill("Хэмжээ");
  await page.getByLabel("Сонголтын нэр").fill("Жижиг");
  await page.getByText("+ Сонголт нэмэх").click();
  await page.getByLabel("Сонголтын нэр").nth(1).fill("Том");
  await page.getByLabel("Сонголтын англи нэр").nth(1).fill("Large");
  await page.getByLabel("Нэмэлт үнэ").nth(1).fill("2000");
  await page.screenshot({ path: info.outputPath("options-editor.png") });
  await click("Хадгалах");
  await expect(page.getByText("Латте").first()).toBeVisible();
  await page.goto(owner + "/orders", { waitUntil: "networkidle" });
  await click("Захиалга нээх");
  await expect(page.getByText("Захиалга авч байна")).toBeVisible();
  await click("Мэдэгдэл асаах");
  await expect(page.getByText(/Дуут дохио асаалттай/)).toBeVisible();

  await guest.goto("/s/" + slug + "/menu?table=4", { waitUntil: "networkidle" });
  await guest.getByRole("button", { name: "Латте +", exact: true }).click();
  const picker = guest.getByRole("dialog", { name: "Латте" });
  await picker.getByLabel(/Том/).check();
  await guest.screenshot({ path: info.outputPath("picker.png") });
  await picker.getByRole("button", { name: /Сагсанд нэмэх/ }).click();
  await guest.getByText(/Сагс харах/).click();
  await expect(guest.getByRole("dialog").getByText("Том")).toBeVisible();
  await guest.getByText("Захиалга илгээх").click();
  await guest.waitForURL("**/menu/order/*");
  await expect(guest.getByText(/^Нийт/)).toContainText("10,000₮");
  await guest.evaluate(() => localStorage.setItem("cafe-lang", "en"));
  await guest.reload();
  await expect(guest.getByText("1 × Latte")).toBeVisible();
  await expect(guest.getByText("Large")).toBeVisible();
  await guest.screenshot({ path: info.outputPath("ticket-en.png"), fullPage: true });

  // The kitchen page must pick the order up by itself.
  await expect(page.getByText("Ширээ 4")).toBeVisible({ timeout: 20000 });
  await page.screenshot({ path: info.outputPath("kitchen.png"), fullPage: true });
  for (const step of ["Хүлээн авах", "Бэлэн болгох", "Олгох"]) await click(step);
  await expect(page.getByText(/дууссан захиалга · 1/)).toBeVisible();
  await page.goto(owner + "/sales?days=1");
  await expect(page.locator("dd").first()).toHaveText("10,000₮");
  await page.screenshot({ path: info.outputPath("sales.png"), fullPage: true });
  await page.goto(owner + "/payments");
  await expect(page.getByText(/удахгүй идэвхжинэ/)).toBeVisible();
  await page.screenshot({ path: info.outputPath("payments.png"), fullPage: true });

  // Support hands a locked-out owner a one-time link.
  const admin = await browser.newPage({ baseURL: "http://127.0.0.1:3191" });
  await register(admin, slug + "a", "a" + email, crypto.randomUUID());
  const db = new DatabaseSync("data/browser-test.db");
  db.prepare("UPDATE users SET role='admin' WHERE email=?").run("a" + email);
  db.close();
  await admin.goto("/admin", { waitUntil: "networkidle" });
  await admin.getByText(email + " ·").click();
  await admin.locator("details[open]").getByRole("button", { name: "Нууц үг сэргээх холбоос үүсгэх" }).click();
  const link = await admin.getByLabel("Сэргээх холбоос").inputValue();
  await guest.goto("/forgot");
  await expect(guest.getByRole("heading", { level: 1 })).toHaveText("Нууц үг сэргээх");
  await guest.goto("/reset" + link.slice(link.indexOf("#")), { waitUntil: "networkidle" });
  for (const field of ["password", "confirm"]) await guest.locator(`input[name=${field}]`).fill("a brand new password");
  await guest.getByRole("button", { name: "Нууц үг солих" }).click();
  await expect(guest.getByText("Нууц үг солигдлоо", { exact: false })).toBeVisible();
  await page.goto(owner);
  await page.waitForURL("**/login"); // Old sessions end.
  await page.locator("input[name=email]").fill(email);
  await page.locator("input[name=password]").fill("a brand new password");
  await click("Нэвтрэх");
  await page.waitForURL("**/dashboard");
  expect(errors).toEqual([]);
  await guest.close(); await admin.close();
});
