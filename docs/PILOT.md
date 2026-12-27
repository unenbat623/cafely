# Туршилтын кафед бэлтгэх

`feature/pilot-ready` нь сонголттой цэс, гал тогооны мэдэгдэл, нууц үг сэргээлт, QPay, борлуулалтын тайланг нэмнэ.

## Гаргах дараалал

1. D1-ийг нөөцөлнө: `npx wrangler d1 export cafely --remote --output backup.sql`.
2. `npm run cf:migrate` (0002–0004 нь зөвхөн хүснэгт, trigger нэмнэ). Код гаргахаас **өмнө** ажиллуулна.
3. `npm run keys | npx wrangler secret bulk` гэж VAPID болон `CREDENTIAL_KEY`-г **нэг удаа** тохируулна.
   Дахин ажиллуулбал төхөөрөмжүүд мэдэгдлээ, кафенууд QPay-гээ дахин холбох шаардлагатай болно.
4. `npm run cf:deploy`, дараа нь `/api/health` нь `ready` буцаахыг шалгана.
5. `/register`-ээр бүртгүүлсэн платформын админд эрх өгнө:
   `npx wrangler d1 execute cafely --remote --command "UPDATE users SET role='admin' WHERE email='…'"`.
6. `/admin/maps` дээр газруудыг тулгаж, хаагдсаныг нууна. Тулгаагүй газар «баталгаажуулаагүй» гэсэн тайлбартай харагдана.

## Гадны үйлчилгээ

| Боломж | Шаардлага | Тохируулаагүй үед |
|---|---|---|
| Сэргээх и-мэйл | Email Service-д бүртгүүлсэн домэйн, `MAIL_FROM` | `/admin` дээрээс 1 цагийн нэг удаагийн холбоос |
| Зочны QPay | Кафе бүрийн мерчант данс, **Төлбөр & багц** хэсэгт холбоно | Касс дээр төлнө |
| Google зураг | `GOOGLE_PLACES_API_KEY` (Places API (New)-д хязгаарласан). Сард 900 зургаар хязгаарлана, `GOOGLE_PHOTOS_MONTHLY`-ээр өөрчилнө | Facebook хуудас, Google Maps холбоос |
| Багцын төлбөр | `QPAY_USERNAME`, `QPAY_PASSWORD`, `QPAY_INVOICE_CODE` | Багц худалдахгүй |

QPay-г зөвхөн дуурайлган туршсан. `QPAY_BASE=https://merchant-sandbox.qpay.mn` дээр нэхэмжлэх, төлөлт, callback-ийг
шалгахаас өмнө бодит мөнгө авахгүй. Буцаалтыг кафе өөрөө QPay-ээс хийнэ.
