import { test,expect } from "@playwright/test";

test("UB search, saved cafes, shared filters and proximity", async ({page,context})=>{
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({latitude:47.91322, longitude:106.913548});
  await page.setViewportSize({width:320,height:800});
  await page.goto("/?q=220&district=Сүхбаатар");
  const search = page.getByRole("searchbox");
  await expect(search).toHaveValue("220");
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.getByRole("button",{name:"220 Cafe хадгалах"}).click();
  await page.reload();
  await expect(page.getByRole("button",{name:"220 Cafe хадгалах"})).toHaveAttribute("aria-pressed","true");
  await page.getByText("Шүүлт арилгах").click();
  await page.getByLabel(/Хадгалсан/).check();
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.getByLabel(/Хадгалсан/).uncheck();
  await search.fill("сбд 220");
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.getByText("Шүүлт арилгах").click();
  await page.getByText("Надад ойр").click();
  await expect(page.getByRole("article").first()).toContainText("0.0 км");
  await expect(page.getByRole("article").first()).toContainText("220 Cafe");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByLabel("Дүүрэг",{exact:true}).selectOption("Налайх");
  await expect(page.getByText("Тохирох газар олдсонгүй.")).toBeVisible();
  expect((await page.request.get("/dashboard/any/attendance/export?month=2030-01")).status()).toBe(401);
});
