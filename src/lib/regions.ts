export const districts = [
  "Багануур", "Багахангай", "Баянгол", "Баянзүрх", "Налайх",
  "Сонгинохайрхан", "Сүхбаатар", "Хан-Уул", "Чингэлтэй",
] as const;
export const provinces = [
  "Архангай аймаг", "Баян-Өлгий аймаг", "Баянхонгор аймаг", "Булган аймаг", "Говь-Алтай аймаг",
  "Говьсүмбэр аймаг", "Дархан-Уул аймаг", "Дорноговь аймаг", "Дорнод аймаг", "Дундговь аймаг",
  "Завхан аймаг", "Орхон аймаг", "Өвөрхангай аймаг", "Өмнөговь аймаг", "Сүхбаатар аймаг",
  "Сэлэнгэ аймаг", "Төв аймаг", "Увс аймаг", "Ховд аймаг", "Хөвсгөл аймаг", "Хэнтий аймаг",
] as const;
export const regions = [...districts, ...provinces] as const;
/** Finder-only choice covering every district of the capital. */
export const CAPITAL = "Улаанбаатар";
const city = new Set<string>(districts);
export const inRegion = (region:string, choice:string) =>
  !choice || region===choice || (choice===CAPITAL && city.has(region));
export const isCapital = (region:string) => city.has(region);
