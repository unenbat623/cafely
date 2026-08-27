# ☕ Cafely — Ресторан & кофе шопын вэб сайт бүтээгч

**Олон эзэмшигчтэй (multi-tenant) SaaS платформ.** Ресторан, кофе шоп бүр өөрөө
бүртгүүлж, өөрийн хаягтай, өөрийн дизайнтай вэб сайт, QR цэстэй болно.
Бүх зүйл админ панелиас удирдагдана — код бичих шаардлагагүй.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Хаяг | Тайлбар |
|---|---|
| `/` | Cafely-ийн танилцуулга (landing) |
| `/pricing` | Үнийн санал |
| `/register` · `/login` | Бүртгүүлэх / нэвтрэх |
| `/dashboard` | Хэрэглэгчийн бүх дэлгүүр |
| `/dashboard/[slug]/…` | Тухайн дэлгүүрийн админ панель |
| `/s/[slug]` | Дэлгүүрийн нийтийн сайт |
| `/s/[slug]/menu` | QR-аар нээгддэг гар утасны цэс |

**Жишээ бүртгэл:** `demo@cafely.mn` / `demo1234` → жишээ дэлгүүр [`/s/aroma`](http://localhost:3000/s/aroma)

Жишээ дэлгүүр 16 бүтээгдэхүүн, нүүр зураг, зургийн цомогтойгоо **жинхэнэ гэрэл зурагтай**
ирнэ (`public/demo/` — Openverse-ээс сонгосон CC0 / олон нийтийн эзэмшлийн зураг).

## Технологи

| Давхарга | Технологи |
|---|---|
| Framework | **Next.js 16** — App Router, Server Actions, Turbopack, middleware |
| UI | **React 19**, **Tailwind CSS v4**, `motion`, `lucide-react`, `sonner` |
| 3D | **three.js** — landing hero-гийн WebGL дэвсгэр (lazy, зөвхөн тэр хуудсанд) |
| Өгөгдөл | **SQLite** — Node 24-ийн суурилуулагдсан `node:sqlite` (нэмэлт driver шаардахгүй) |
| Хамгаалалт | scrypt hash, httpOnly session cookie, дэлгүүр бүр дээр эзэмшлийн шалгалт |
| Валидаци | **Zod v4** |
| QR | `qrcode` (PNG / SVG сервер талд) |
| Фонт | `next/font` — кирилл дэмждэг 10 фонт |
| Хэл | TypeScript strict |

## Multi-tenant архитектур

```
users ──1:N── shops ──1:N── categories ──1:N── items
                   ├──1:N── reservations
                   └── settings (JSON: theme, brand, hero, hours, social…)
sessions ──N:1── users
```

- Өгөгдлийн хандалт бүр `shop_id`-аар шүүгддэг (`src/lib/data.ts`).
- Бүх server action `requireShop(slug)` дуудаж **эзэмшлийг шалгана** — өөр хүний
  дэлгүүр рүү орох гэвэл `/dashboard` руу буцаана, API 403 өгнө.
- Байршуулсан зураг дэлгүүр тус бүрийн хавтсанд: `public/uploads/<shopId>/`.
- Дэлгүүр устгахад cascade-аар цэс, захиалга, зураг нь бүгд устана.
- **Дэд домэйн**: `ROOT_DOMAIN` тохируулбал `aroma.example.mn` → `/s/aroma` руу
  middleware-ээр rewrite хийнэ.

## Дизайн систем

Бүх өнгө CSS хувьсагчаар (`--brand`, `--bg`, `--surface`, `--text`, `--radius` …)
удирдагддаг. Платформ өөрөө гүн ягаан-хөх палитртай; дэлгүүрийн сайт нээгдэхэд
`/s/[slug]/layout.tsx` тухайн дэлгүүрийн хувьсагчийг wrapper дээр тавьдаг тул
нэг апп дотор олон загвар зэрэгцэн ажиллана.

**12 бэлэн загвар** — Espresso, Latte, Matcha, Noir Gold, Sakura, Ocean, Sunset,
Forest, Berry, Nordic, Vintage, Midnight. Тус бүр өөрийн палитр, фонтын хослолтой.
Дараа нь өнгө бүрийг гараар тааруулж, булангийн дугуйрал, хуудасны өргөн,
hero-гийн загвар (том зурагтай / хоёр талт / энгийн), цэсний харагдац
(хүснэгт / жагсаалт / нягт) сонгоно.

`ShopPreview` компонент нь landing, dashboard карт, загвар сонголт, засварлагч
дөрвүүлэнд ижил урьдчилан харагдацыг үзүүлдэг.

## Landing-ийн WebGL дэвсгэр

Нүүр хуудасны hero дээр three.js-ээр бүтсэн шингэн бөмбөрцөг эргэлдэнэ
([HeroCanvas.tsx](src/components/platform/HeroCanvas.tsx)):

- **Custom GLSL** — simplex noise-оор оройг нь хөдөлгөж, fresnel rim-ээр гэрэлтүүлнэ,
  additive blending-тэй. Ард нь гүнзгийрсэн 900 тоосны талбар.
- **Загварын өнгө дагана** — hero дээр ээлжлэн солигдох 12 загварын үндсэн өнгө рүү
  бөмбөрцөг зөөлөн шилжинэ (frame бүрт `Color.lerp`).
- **Хулганы parallax** — камер зөөлөн дагана (damped).
- **Хэмнэлттэй** — three.js нь тусдаа chunk (эхний HTML-д ороогүй), зөвхөн энэ
  компонент ачаалахад динамикаар татагдана. Дэлгүүрийн сайт, QR цэс, dashboard-д
  огт ачаалагдахгүй.
- **Аюулгүй унал** — `prefers-reduced-motion`, WebGL дэмжихгүй, context үүсэхгүй
  тохиолдолд огт эхлэхгүй бөгөөд доорх CSS gradient давхаргууд хэвээр үлдэнэ.
  Дэлгэцээс гарах болон таб идэвхгүй болоход render зогсоно; жижиг дэлгэцэнд
  чанарыг (detail 24, 420 тоос, DPR 1.5) бууруулна.

## App-like UI/UX (PWA)

Cafely болон дэлгүүр бүрийн сайт нь **утсанд суудаг апп** шиг ажиллана.

- **Суулгаж болно** — `/s/[slug]/manifest` нь дэлгүүр тус бүрд өөрийн нэр, өнгө,
  дүрс, `start_url` (шууд цэс рүү) бүхий manifest үүсгэнэ. Дүрсийг
  `/s/[slug]/app-icon` дэлгүүрийн brand өнгө + эхний үсгээр SVG-ээр зурна
  (энгийн ба maskable хоёр хувилбартай).
- **Нүүр дэлгэцдээ нэмэх урилга** — Android/Chrome дээр `beforeinstallprompt`,
  iOS Safari дээр «Share → Add to Home Screen» заавар. Нэг удаа хаавал дахин гарахгүй.
- **Сүлжээгүй ажиллагаа** — `public/sw.js` нь `_next/static`, `/uploads` -ыг кэш-first,
  хуудсуудыг network-first-ээр авч, тасарвал өмнө үзсэн хуудас эсвэл
  брэндлэсэн `offline.html`-ийг үзүүлнэ. Зөвхөн production-д бүртгэгдэнэ.
- **Доод таб навигаци** — гар утсанд дэлгүүрийн сайт (Нүүр · Цэс · Байршил ·
  Захиалах · Залгах, scroll-spy-тай) болон dashboard (Тойм · Цэс · Дизайн ·
  Захиалга · Илүү → bottom sheet) апп маягийн доод мөртэй.
- **Bottom sheet** — бүх модал цонх гар утсанд доороос гарч ирдэг sheet болно
  (grabber, `max-h-[92svh]`, гүйлгэдэг).
- **Төхөөрөмжид тохирсон** — `env(safe-area-inset-*)` (notch, home indicator),
  44px хамгийн бага товшилтын талбай, iOS дээр input zoom хийхгүй (16px),
  `@media (hover: none)` дээр hover эффект унтарна, `display-mode: standalone`
  горимд зориулсан тохируулга.

## Зураг оруулах

Бүтээгдэхүүний зураг, компанийн лого, нүүр зураг, цомгийн зургийг **таван аргаар** оруулна:
компьютерээс сонгох · **чирж хаях** · **Ctrl+V буулгах** (зураг эсвэл холбоос) ·
гар утсаар **шууд зураг авах** · интернэт дэх **холбоосоор татах** (сервер тал нь татаж
өөрийн санд хадгална, hotlink хийхгүй) · өмнө байршуулсан **зургийн сангаас** сонгох.

**Үнэгүй зураг хайх** — «Үнэгүй зураг» товчоор Openverse-ээс CC0 / олон нийтийн
эзэмшлийн гэрэл зураг хайж, нэг товшилтоор өөрийн санд татаж авна (зохиогчийн нэр
бичих шаардлагагүй). Бүтээгдэхүүн засах үед хайлт нь тухайн барааны нэрээр урьдчилан
бөглөгдөнө. Түлхүүргүй ажиллана (20/мин, 200/өдөр); `OPENVERSE_CLIENT_ID` эсвэл
`UNSPLASH_ACCESS_KEY` тохируулбал хязгаар өснө. Илэрц 30 минут кэшлэгдэнэ.

Байршуулахын өмнө хөтөч дээр нь **автоматаар шахагдана** — 1600px хүртэл жижигрүүлж
WebP болгоно (утасны 8MB зураг ~300KB болно). SVG, GIF хэвээрээ үлдэнэ. JPG, PNG, WEBP,
GIF, SVG, AVIF, BMP дэмжинэ; iPhone-ийн HEIC-ийг Safari автоматаар хөрвүүлэх бөгөөд
хөрвүүлэх боломжгүй үед юу хийхийг зааж өгнө. Кирилл нэртэй файл латинаар галиглагдана
(«Бургер зураг» → `burger-zurag-….webp`).

## Дэлгүүрийн админ панель

| Хэсэг | Юу хийх вэ |
|---|---|
| **Тойм** | Тоон үзүүлэлт, амьд урьдчилан харагдац, «бэлэн байдал» шалгах жагсаалт, сүүлийн захиалгууд |
| **Дизайн & өнгө** | 12 загвар, өнгө/фонт тохируулга, хэлбэрийн тохиргоо, шууд preview |
| **Агуулга** | Брэнд, hero, бидний тухай, онцлогууд, харагдах хэсгүүд, зарлал, SEO |
| **Цэс** | Ангилал ба бүтээгдэхүүн нэмэх/засах/устгах, дараалал, онцлох, «дууссан», хямдрал, шошго, зураг |
| **Зургийн цомог** | 30 зураг зэрэг байршуулах (автомат шахалттай), дараалал, тайлбар, зургийн сан |
| **Холбоо & байршил** | Утас, и-мэйл, хаяг, Google Map (preview-тэй), 7 хоногийн цаг, сошиал |
| **Ширээний захиалга** | Шинэ / баталгаажсан / ирсэн / цуцалсан төлөв, шууд залгах |
| **QR код** | Өнгө, хэмжээ сонгож PNG/SVG татах, ширээний карт хэвлэх |
| **Дэлгүүрийн тохиргоо** | Вэб хаяг солих, багц, JSON нөөцлөлт, дэлгүүр устгах |

## Нийтийн сайт (`/s/[slug]`)

Hero (3 загвар) · онцлогууд · бидний тухай + тоон үзүүлэлт · онцлох бүтээгдэхүүн ·
бүтэн цэс (шүүлт, хайлт, дэлгэрэнгүй цонх) · зургийн цомог · ажиллах цаг
(«яг одоо нээлттэй/хаалттай» автоматаар) · Google Maps + замын заавар ·
ширээ захиалах форм · Facebook / Instagram / TikTok / YouTube / Messenger ·
хөвөгч «Залгах» товч · **Монгол ⇄ Англи** хэл · бүрэн responsive.

## Бүтэц

```
src/
├── app/
│   ├── page.tsx                 # платформын landing
│   ├── pricing/ login/ register/
│   ├── dashboard/
│   │   ├── page.tsx             # дэлгүүрүүдийн жагсаалт
│   │   ├── new/ account/
│   │   └── [slug]/…             # дэлгүүрийн админ
│   ├── s/[slug]/                # нийтийн сайт + /menu
│   └── api/{qr,media}/
├── actions/                     # server actions (auth, shop, menu, media, reservations)
├── components/{platform,dashboard,admin,site,shared}/
├── lib/                         # db, shops, data, auth, theme, fonts, plans, i18n, utils
└── proxy.ts                     # дэд домэйн rewrite (Next 16 proxy convention)
data/app.db                      # SQLite
public/uploads/<shopId>/         # дэлгүүр тус бүрийн зураг
```

## Тохиргооны тэмдэглэл

- **Загвар нэмэх** — `src/lib/theme.ts` доторх `PRESETS`.
- **Фонт нэмэх** — `src/lib/fonts.ts` (кирилл дэмждэг фонт, `subsets: ["latin","cyrillic"]`).
- **Багц/хязгаар** — `src/lib/plans.ts` (`maxItems`, `maxGallery` цэс нэмэхэд шалгагдана).
- **Шошго** — `src/lib/types.ts` доторх `ITEM_TAGS`, `TAG_LABEL`.
- **Нөөцлөгдсөн хаяг** — `src/lib/shops.ts` доторх `RESERVED_SLUGS`.

## Production / Vercel-д байршуулах

Апп нь **хоёр горимтой** тул локал дээр юу ч тохируулахгүйгээр ажиллана, production-д
үүлэн үйлчилгээ рүү шилжинэ:

| | Локал (хөгжүүлэлт) | Production (Vercel) |
|---|---|---|
| Өгөгдлийн сан | `node:sqlite` → `data/app.db` | **Turso / libSQL** (`TURSO_DATABASE_URL`) |
| Зураг | `public/uploads/` | **Vercel Blob** (`BLOB_READ_WRITE_TOKEN`) |

Хувьсагч тохируулаагүй бол автоматаар локал горимд ажиллана — код нэг л хувилбартай.

### 1. GitHub repo

```bash
git init
git add -A
git commit -m "Cafely — restaurant & coffee shop website builder"
gh repo create cafely --public --source=. --push     # эсвэл github.com дээр гараар үүсгээд:
# git remote add origin https://github.com/<хэрэглэгч>/cafely.git
# git branch -M main && git push -u origin main
```

### 2. Turso өгөгдлийн сан

```bash
brew install tursodatabase/tap/turso     # эсвэл: curl -sSfL https://get.tur.so/install.sh | bash
turso auth signup
turso db create cafely
turso db show cafely --url                # → TURSO_DATABASE_URL
turso db tokens create cafely             # → TURSO_AUTH_TOKEN
```

Хүснэгтүүд анх ажиллахад **автоматаар үүснэ** — migration файл гараар ажиллуулах шаардлагагүй.

### 3. Vercel

1. [vercel.com/new](https://vercel.com/new) → GitHub repo-гоо импортло (Framework: Next.js, өөр тохиргоо хэрэггүй).
2. Project → **Storage** → **Blob** үүсгэ. `BLOB_READ_WRITE_TOKEN` автоматаар нэмэгдэнэ.
3. Project → **Settings → Environment Variables** дээр нэм:

   | Хувьсагч | Утга |
   |---|---|
   | `TURSO_DATABASE_URL` | `libsql://cafely-<org>.turso.io` |
   | `TURSO_AUTH_TOKEN` | Turso-гийн токен |
   | `SITE_URL` | `https://<төслийн-нэр>.vercel.app` |
   | `DEMO_EMAIL` / `DEMO_PASSWORD` | Жишээ дэлгүүрийн эзний бүртгэл |
   | `SEED_DEMO` | Жишээ дэлгүүр хэрэггүй бол `0` |

4. Deploy. Эхний ачаалалт дээр хүснэгт үүсч, жишээ дэлгүүр `/s/aroma` бэлэн болно.

CLI-аар:

```bash
npm i -g vercel
vercel link
vercel env add TURSO_DATABASE_URL production
vercel env add TURSO_AUTH_TOKEN production
vercel --prod
```

### 4. Домэйн (заавал биш)

Vercel → Domains дээр `cafely.mn` нэмээд, дэд домэйн ашиглах бол
`*.cafely.mn` wildcard бичлэг үүсгэж, `ROOT_DOMAIN=cafely.mn` тохируулна.
Тэгвэл `aroma.cafely.mn` → `/s/aroma` руу [proxy.ts](src/proxy.ts) rewrite хийнэ.

### Бусад платформ

VPS, Docker, Railway, Render дээр Turso/Blob-гүйгээр, зүгээр л `data/` болон
`public/uploads/` хавтсуудыг volume болгож байршуулж болно:

```bash
npm run build && npm start
```
