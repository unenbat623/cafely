import { test, expect } from "@playwright/test";
import { DatabaseSync } from "node:sqlite";
import { PNG } from "pngjs";
import jsQR from "jsqr";

test("owner, QR menu, paid-plan booking fixture and second owner", async ({ page, browser }, info) => {
  const slug = "cafe" + Date.now();
  const dashboard = "/dashboard/" + slug;
  const register = async (p, shop) => {
    await p.goto("/register");
    const password = crypto.randomUUID();
    for (const [key, value] of Object.entries({ shopName: shop, name: "Test Owner", email: shop+"@example.org", password, confirm: password }))
      await p.locator("input[name="+key+"]").fill(value);
    await p.locator("button[type=submit]").click();
    await p.waitForURL("**/dashboard/"+shop+"**", {timeout: 20000});
  };
  const shot = async name => {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(650);
    await page.screenshot({ path: info.outputPath(name+".png"), animations: "disabled" });
  };
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/login");
  await expect(page.locator("input[name=password]")).toBeVisible();
  await page.goto("/example");
  await expect(page.getByText("Эспрессо").first()).toBeVisible();
  await register(page, slug);
  expect((await page.request.get("/admin")).status()).toBe(404);
  expect((await page.request.get("/api/health")).status()).toBe(200);
  await page.goto(dashboard+"/attendance");
  await page.getByLabel("Ажилтны нэр, код").fill("Barista 01");
  await page.getByRole("button",{name:"Ажилтан нэмэх"}).click();
  await page.getByRole("button",{name:"Ирсэн",exact:true}).click();
  await page.getByRole("button",{name:"Явсан",exact:true}).click();
  await expect(page.locator("main summary").filter({hasText:"Barista 01"})).toBeVisible();
  const reportUrl = await page.getByText("CSV татах").getAttribute("href");
  const csv = await page.request.get(reportUrl);
  expect(csv.headers()["cache-control"]).toContain("no-store");
  expect(await csv.text()).toContain("Barista 01");
  await page.goto(dashboard+"/content");
  await page.locator("main input:not([type=hidden])").first().fill("River Coffee");
  await page.locator("main input:not([type=hidden]):not([type=file])").nth(6).fill("River Coffee");
  await page.locator("main input[type=file]").nth(2).setInputFiles("public/demo/hero.jpg");
  await expect(page.locator('main img[src*="/uploads/"]').first()).toBeVisible({timeout:15000});
  await page.getByRole("button",{name:"Хадгалах",exact:true}).click();
  await page.getByRole("button",{name:"Нийтлэх",exact:true}).click({timeout:10000});
  await expect(page.getByText("River Coffee").filter({visible:true}).first()).toBeVisible({timeout:10000});
  await page.goto(dashboard+"/menu");
  const click = name => page.getByRole("button",{name,exact:true}).click({timeout:10000});
  await click("Ангилал");
  await page.locator("input[name=name]").fill("Coffee");
  await click("Хадгалах");
  await expect(page.getByText("Coffee",{exact:true}).first()).toBeVisible();
  await click("Бүтээгдэхүүн нэмэх");
  await page.locator("input[name=name]").fill("Flat White");
  await page.locator("input[name=price]").fill("8500");
  await page.locator("input[type=file]").first().setInputFiles("public/demo/latte.jpg");
  await expect(page.locator("input[name=image]")).toHaveValue(/webp$/, {timeout:15000});
  await click("Хадгалах");
  await expect(page.getByText("Flat White").first()).toBeVisible();
  await page.goto(dashboard+"/theme");
  const preview = page.locator("main [data-preview]");
  const image = preview.getByRole("img",{name:"Flat White"});
  await expect(image).toHaveAttribute("src", /uploads.*webp/);
  const original = await image.getAttribute("src");
  for (const preset of ["Latte","Matcha","Espresso"]) {
    await click(preset);
    await expect(preview).toHaveAttribute("data-preview",preset.toLowerCase());
    await expect(image).toHaveAttribute("src",original);
    await expect(preview).toContainText("8,500₮");
  }
  await page.getByLabel("Жишээ зураг, цэсээр харах").check();
  await expect(preview).toContainText("Капучино");
  await page.getByLabel("Жишээ зураг, цэсээр харах").uncheck();
  await expect(image).toHaveAttribute("src",original);
  await page.setViewportSize({width:1440,height:900});
  await shot("theme1440");
  const menu = new URL("/s/"+slug+"/menu",page.url()).href;
  expect((await page.request.get("/api/qr?data=check&dark=ffffff")).status()).toBe(400);
  const qr = await page.request.get("/api/qr",{ params:{data:menu} });
  const {data,width,height} = PNG.sync.read(await qr.body());
  expect(jsQR(new Uint8ClampedArray(data),width,height)?.data).toBe(menu);
  await page.goto(menu);
  await expect(page.getByText("Flat White").first()).toBeVisible();
  for (const path of ["/dashboard/account","/dashboard/new","/s/"+slug+"/manifest","/s/"+slug+"/app-icon"])
    expect((await page.request.get(path)).status()).toBe(200);
  await page.goto("/s/"+slug);
  await expect(page.locator("#reserve")).toHaveCount(0);
  // A paid tenant fixture only in the isolated browser DB. No payment processing.
  const db = new DatabaseSync("data/browser-test.db");
  expect(db.prepare("UPDATE shops SET plan='basic' WHERE slug=?").run(slug).changes).toBe(1);
  db.close();
  await page.reload();
  await page.locator("#reserve input[name=name]").fill("Guest Test");
  await page.locator("#reserve input[name=phone]").fill("99000001");
  await page.locator("#reserve input[name=date]").fill(new Date(Date.now()+172800000).toISOString().slice(0,10));
  await page.locator("#reserve select[name=time]").selectOption("19:00",{timeout:10000});
  await page.locator("#reserve button[type=submit]").click();
  await expect(page.locator("#reserve input[name=name]")).toHaveValue("");
  await page.goto(dashboard+"/reservations");
  await click("Батлах");
  await expect(page.getByText("Баталгаажсан",{exact:true}).first()).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button",{name:"Батлах",exact:true})).toHaveCount(0);
  const second = await browser.newPage({baseURL:new URL(page.url()).origin});
  await register(second, slug+"b");
  expect((await second.request.get("/api/media?shop="+slug)).status()).toBe(403);
  expect((await second.request.get(reportUrl)).status()).toBe(404);
  await second.goto(dashboard+"/attendance");
  await expect(second).toHaveURL(/\/dashboard$/);
  await expect(second.getByText("Barista 01")).toHaveCount(0);
  await second.goto(dashboard+"/orders");
  await expect(second).toHaveURL(/\/dashboard$/);
  await second.goto(dashboard+"/reservations");
  await expect(second).toHaveURL(/\/dashboard$/);
  await expect(second.getByText("Guest Test")).toHaveCount(0);
  await second.close();
  expect((await page.request.post("/api/billing/callback")).status()).toBe(503);
  for (const route of ["", "/theme","/contact","/qr","/gallery","/settings","/menu","/content","/reservations"]) {
    expect((await page.goto(dashboard+route)).status()).toBe(200);
  }
  for (const [name,route] of Object.entries({landing:"/",dashboard,site:"/s/"+slug,menu,pricing:"/pricing",studio:dashboard+"/qr"})) {
    await page.goto(route);
    if (name === "studio") await expect(page.locator('img[alt="QR"]').first()).toBeVisible({timeout:15000});
    for (const width of [320,375,390,768,1024,1440,1920]) {
      await page.setViewportSize({width,height:900});
      await page.evaluate(()=>document.fonts.ready);
      const actual = await page.evaluate(()=>document.documentElement.scrollWidth);
      if (actual > width) console.log(name,width,await page.evaluate(()=>[...document.querySelectorAll("body *")].filter(x=>x.getBoundingClientRect().right>innerWidth+1).slice(0,5).map(x=>x.outerHTML.slice(0,110))));
      expect.soft(actual,name).toBeLessThanOrEqual(width);
      if ([390,1440].includes(width)) await shot(name+width);
    }
  }
  expect((await page.request.get("/admin/maps")).status()).toBe(404);
  const fixture = new DatabaseSync("data/browser-test.db");
  fixture.prepare("UPDATE users SET role='admin' WHERE email=?").run(slug+"@example.org");
  fixture.close();
  await page.goto("/admin/maps");
  const card = page.locator("main form.card").first();
  const cafe = await card.locator("h2").innerText();
  await card.getByRole("button",{name:"Нуух",exact:true}).click();
  await expect(page.getByText("Нуусан · 1")).toBeVisible();
  await page.getByText("Нуусан · 1").click();
  await expect(card.locator("h2")).toHaveText(cafe);
  await card.getByText("Шалгаагүй төлөвт буцаах").click();
  await expect(page.getByText("Нуусан · 0")).toBeVisible();
  expect(errors).toEqual([]);
});
