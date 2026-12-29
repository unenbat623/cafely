import { test,expect } from "@playwright/test";

test("UB search, saved cafes, shared filters and proximity", async ({page,context})=>{
  expect(await (await page.request.get("/sitemap.xml")).text()).toContain("/business</loc>");
  expect(await (await page.request.get("/robots.txt")).text()).toContain("Disallow: /dashboard");
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({latitude:47.91322, longitude:106.913548});
  await page.setViewportSize({width:320,height:800});
  await page.goto("/?q=220+cafe&district=Сүхбаатар");
  const search = page.getByRole("searchbox");
  await expect(search).toHaveValue("220 cafe");
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.getByRole("button",{name:"220 Cafe хадгалах"}).click();
  await page.reload();
  await expect(page.getByRole("button",{name:"220 Cafe хадгалах"})).toHaveAttribute("aria-pressed","true");
  await page.getByText("Шүүлт арилгах").click();
  await page.getByRole("button",{name:/^Хадгалсан/}).click();
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.getByRole("button",{name:/^Хадгалсан/}).click();
  await search.fill("сбд 220 cafe");
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.getByText("Шүүлт арилгах").click();
  await page.getByText("Надад ойр").click();
  await expect(page.getByRole("article").first()).toContainText("0 м");
  await expect(page.getByRole("article").first()).toContainText("220 Cafe");
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByLabel("Байршил",{exact:true}).selectOption("Багахангай");
  await expect(page.getByText("Тохирох газар олдсонгүй.")).toBeVisible();
  await page.getByLabel("Байршил",{exact:true}).selectOption("Дархан-Уул аймаг");
  await expect(page.getByRole("article").first()).toContainText("Дархан-Уул аймаг");
  await page.getByRole("button",{name:"Түргэн хоол"}).click();
  await expect(page.getByRole("article").first()).toContainText("Түргэн хоол");
  expect((await page.request.get("/dashboard/any/attendance/export?month=2030-01")).status()).toBe(401);
});

test("a place page shows the map, branches and photos on request", async ({page})=>{
  // Third-party frames stay out of the test run.
  await page.route(/facebook\.com|google\.com/, route=>route.fulfill({contentType:"text/html",body:"ok"}));
  await page.setViewportSize({width:320,height:800});
  await page.goto("/?q=tom+n+toms+tower&kind=coffee");
  await expect(page.getByRole("article").first()).toContainText("салбар");
  await page.getByRole("article").first().getByRole("heading").getByRole("link").click();
  await expect(page).toHaveURL(/\/p\//);
  await expect(page.getByRole("heading",{name:/Ижил нэртэй салбарууд/})).toBeVisible();
  await expect(page.locator('iframe[src^="https://www.google.com/maps"]')).toHaveCount(1);
  await expect(page.locator('iframe[src*="facebook.com"]')).toHaveCount(0);
  await page.getByRole("button",{name:"Зургийг үзэх"}).click();
  await expect(page.locator('iframe[src^="https://www.facebook.com/plugins/page.php"]')).toHaveCount(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect((await page.request.get("/p/node-1")).status()).toBe(404);
});

test("filters survive the back button, and the map and random pick show a place", async ({page})=>{
  // Map pictures stay out of the test run; the dots are ours.
  await page.route(/tile\.openstreetmap\.org|openfreemap\.org/, route=>route.abort());
  await page.setViewportSize({width:390,height:844});
  await page.goto("/");
  await page.getByRole("searchbox").pressSequentially("pizza");
  await page.getByRole("button",{name:"Ресторан",exact:true}).click();
  await page.getByLabel("Байршил",{exact:true}).selectOption("Улаанбаатар");
  await expect(page).toHaveURL(/(?=.*q=pizza)(?=.*kind=restaurant)(?=.*district=)/);
  await page.getByText("Цааш үзэх").click();
  await expect.poll(()=>page.getByRole("article").count()).toBeGreaterThan(12);
  const heading = await page.getByRole("heading",{level:2}).first().innerText();
  await page.getByRole("article").last().getByRole("heading").getByRole("link").click();
  await expect(page).toHaveURL(/\/p\//);
  await page.goBack();
  await expect(page.getByRole("heading",{level:2}).first()).toHaveText(heading);
  await expect(page.getByRole("searchbox")).toHaveValue("pizza");
  await expect.poll(()=>page.getByRole("article").count()).toBeGreaterThan(12);
  await page.getByText("Шүүлт арилгах").click();
  await page.getByText("Надад сонгоод өг").click();
  await expect(page.getByRole("region",{name:"Санал болгосон газар"}).getByRole("article")).toHaveCount(1);
  await page.getByRole("button",{name:"Газрын зураг",exact:true}).click();
  await expect(page.getByRole("region",{name:"Газрын зураг"}).locator("canvas")).toHaveCount(1);
  await expect(page.getByRole("article")).toHaveCount(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
