const districts: Record<string,string> = {
  "Багануур":"бнд baganuur", "Багахангай":"бхд bagakhangai",
  "Баянгол":"бгд bayangol", "Баянзүрх":"бзд bayanzurkh bayanzurh",
  "Налайх":"нд nalaikh nalaih", "Сонгинохайрхан":"схд songinokhairkhan",
  "Сүхбаатар":"сбд sukhbaatar suhbaatar", "Хан-Уул":"худ khan uul khanuul хануул",
  "Чингэлтэй":"чд chingeltei",
  "Архангай аймаг":"arkhangai цэцэрлэг tsetserleg", "Баян-Өлгий аймаг":"bayan ulgii olgii өлгий",
  "Баянхонгор аймаг":"bayankhongor", "Булган аймаг":"bulgan", "Говь-Алтай аймаг":"govi gobi altai",
  "Говьсүмбэр аймаг":"govisumber чойр choir", "Дархан-Уул аймаг":"darkhan uul", "Дорноговь аймаг":"dornogovi сайншанд sainshand",
  "Дорнод аймаг":"dornod чойбалсан choibalsan", "Дундговь аймаг":"dundgovi мандалговь mandalgovi",
  "Завхан аймаг":"zavkhan улиастай uliastai", "Орхон аймаг":"orkhon эрдэнэт erdenet",
  "Өвөрхангай аймаг":"uvurkhangai арвайхээр arvaikheer хархорин kharkhorin", "Өмнөговь аймаг":"umnugovi даланзадгад dalanzadgad",
  "Сүхбаатар аймаг":"sukhbaatar баруун урт baruun urt", "Сэлэнгэ аймаг":"selenge", "Төв аймаг":"tuv зуунмод zuunmod",
  "Увс аймаг":"uvs улаангом ulaangom", "Ховд аймаг":"khovd", "Хөвсгөл аймаг":"khuvsgul мөрөн murun хатгал khatgal", "Хэнтий аймаг":"khentii өндөрхаан",
};

function normalize(text:string) {
  return text.toLowerCase().normalize("NFKC")
    .replace(/[éèê]/g,"e").replace(/[’']/g,"").replace(/[^\p{L}\p{N}]+/gu," ").trim();
}

export function searchIndex(fields:string[], district="") {
  return normalize([...fields, district, districts[district] ?? ""].join(" "));
}

export function matchesSearch(index:string, query:string) {
  return normalize(query).split(" ").every(term=>index.includes(term));
}

export function distanceKm(lat:number,lng:number,origin:Pick<GeolocationCoordinates,"latitude"|"longitude"> | null) {
  if (!origin || !lat || !lng) return Infinity;
  const rad = Math.PI / 180;
  const a = Math.sin((lat-origin.latitude)*rad/2)**2 +
    Math.cos(lat*rad)*Math.cos(origin.latitude*rad)*Math.sin((lng-origin.longitude)*rad/2)**2;
  return 12742*Math.asin(Math.sqrt(Math.min(1,a)));
}
