/** Зураггүй бүтээгдэхүүнд нэрнээс нь тохирох эможи сонгоно */
const RULES: Array<[RegExp, string]> = [
  [/эспрессо|espresso|американо|americano|кофе|coffee|мокка|mocha/i, "☕"],
  [/латте|latte|капучино|cappuccino|макиато|macchiato|флэт|flat white/i, "🥛"],
  [/айс|iced|хүйтэн|cold|фраппе|frappe|смузи|smoothie/i, "🧊"],
  [/матча|matcha/i, "🍵"],
  [/цай|tea/i, "🍵"],
  [/шүүс|juice|лимонад|lemonade/i, "🧃"],
  [/ус|water|сод|soda|кола|cola/i, "🥤"],
  [/дарс|wine|шампан|champagne/i, "🍷"],
  [/пиво|beer|шар айраг/i, "🍺"],
  [/коктейл|cocktail/i, "🍸"],
  [/бургер|burger/i, "🍔"],
  [/пицц|pizza/i, "🍕"],
  [/паст|pasta|карбонара|carbonara|спагетти|spaghetti|нүдэл|noodle/i, "🍝"],
  [/салат|salad/i, "🥗"],
  [/шөл|soup|бууз|buuz|банш/i, "🍲"],
  [/стейк|steak|мах|meat|beef|хуушуур/i, "🥩"],
  [/тахиа|chicken/i, "🍗"],
  [/загас|fish|суши|sushi/i, "🍣"],
  [/өндөг|egg|омлет|omelet/i, "🍳"],
  [/тост|toast|сэндвич|sandwich/i, "🥪"],
  [/панкейк|pancake|вафл|waffle/i, "🥞"],
  [/круассан|croissant|боов|pastry|талх|bread/i, "🥐"],
  [/чизкейк|cheesecake|бялуу|cake|тирамису|tiramisu/i, "🍰"],
  [/дон[её]р|donut|пончик/i, "🍩"],
  [/зайрмаг|ice cream|гелато|gelato/i, "🍨"],
  [/шоколад|chocolate|брауни|brownie/i, "🍫"],
  [/жимс|fruit|берри|berry/i, "🍓"],
  [/авокадо|avocado/i, "🥑"],
];

export function glyphFor(name: string, tags: string[] = []): string {
  const hay = `${name} ${tags.join(" ")}`;
  for (const [re, glyph] of RULES) if (re.test(hay)) return glyph;
  return "🍽️";
}
