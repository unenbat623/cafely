"""Build the nationwide food directory from open data.

    pip install duckdb shapely
    python scripts/places.py <cache-folder> [overture-release]

Sources: OpenStreetMap through Overpass (ODbL) and Overture Maps places
(CDLA-Permissive-2.0 / Apache-2.0). Google Maps content is never copied: its terms
forbid storing it. Delete the cache folder to download fresh data.
Run scripts/media.mjs afterwards for logos, menus and photos.
Writes src/lib/places.json (everything) and public/places.json (search list).
"""
import collections, json, math, pathlib, re, sys, unicodedata, urllib.parse, urllib.request
import duckdb
from shapely import Point, prepare
from shapely.geometry import LineString
from shapely.ops import polygonize, unary_union

cache = pathlib.Path(sys.argv[1]); cache.mkdir(parents=True, exist_ok=True)
release = sys.argv[2] if len(sys.argv) > 2 else "2026-12-16.0"
root = pathlib.Path(__file__).resolve().parent.parent

def overpass(name, query):
    file = cache / name
    if not file.exists():
        req = urllib.request.Request("https://overpass-api.de/api/interpreter",
            urllib.parse.urlencode({"data": query}).encode(), {"User-Agent": "directory-import/1.0"})
        file.write_bytes(urllib.request.urlopen(req, timeout=180).read())
    return json.loads(file.read_text())["elements"]

area = 'area["ISO3166-1"="MN"][admin_level=2]->.a;'
bounds = overpass("bounds.json", f'[out:json][timeout:150];{area}(rel["boundary"="administrative"]["admin_level"="4"](area.a);rel(id:14669140,14669141,14669142,14669143,14669144,14669145,14669146,14669147,14669148););out geom;')
osm = overpass("osm.json", f'[out:json][timeout:150];{area}(nwr["amenity"~"^(cafe|restaurant|fast_food|food_court|ice_cream)$"]["name"](area.a);nwr["shop"~"^(coffee|bakery|pastry|tea)$"]["name"](area.a););out center tags;')

regions = []
for rel in bounds:
    lines = [LineString([(p["lon"], p["lat"]) for p in m["geometry"]]) for m in rel["members"]
             if m["type"] == "way" and m.get("role") != "inner" and len(m.get("geometry", [])) > 1]
    shape = unary_union(list(polygonize(unary_union(lines)))); prepare(shape)
    district = rel["tags"]["admin_level"] == "6"
    name = rel["tags"]["name"].split()[0]
    assert not shape.is_empty, name
    regions.append((shape.area, name if district else name + " аймаг", shape))
regions.sort(key=lambda r: r[0])  # districts and enclaves (Дархан-Уул, Орхон) win over what surrounds them

def region_of(lng, lat):
    found = next((n for _, n, g in regions if g.covers(Point(lng, lat))), None)
    return None if found == "Улаанбаатар аймаг" else found

# ---------------------------------------------------------------- names
LATIN = dict(zip("абвгдеёжзийклмноөпрстуүфхцчшщъыьэюя",
    "a b v g d e yo j z i i k l m n o o p r s t u u f h ts ch sh sh _ i _ e yu ya".replace("_", "-").split()))
LATIN["ъ"] = LATIN["ь"] = ""
GENERIC = set("""coffee cafe caffe kafe kofe coffe restaurant restoran ресторан bakery beikeri beikery beyakeri shop shoppe house
    lounge pub bar grill mongolia mongolian ulaanbaatar ub the and llc hhk hool hoolni gazar zoogiin zoog guanz tsaini tuv salbar solongos
    branch food foods kitchen korean chinese japanese italian indian fast store express joint new shine""".split())

def words(name):
    text = "".join(c for c in unicodedata.normalize("NFKD", name.lower().replace("й", "и")) if not unicodedata.combining(c))
    text = "".join(LATIN.get(c, c) for c in text)
    return re.findall(r"[^\W_]+", re.sub(r"[’'`]", "", text))

def nameless(name):
    return name.lower() in NAMELESS or not any(w not in GENERIC for w in words(name))

def core(name):
    # Text before a separator is the brand; what follows is usually the branch.
    head = re.split(r"\s[-–|/@]\s|[(\[]|,", name)[0]
    kept = [w for w in words(head) if w not in GENERIC and not w.isdigit()]
    return "".join(kept) or "".join(words(name))

FOOD = re.compile(r"coff|café|cafe|caff|коф|кафе|\bkafe|bakery|bake|бейк|бэйк|бакери|bread|талх|espresso|lavazza|barista|roast|tea\b|цай|boba|dessert|cake|бялуу|пиберри|donut|"
    r"restaurant|restoran|ресторан|рестора|хоол|зоог|гуанз|kitchen|food|фүүд|bistro|dining|diner|grill|bbq|steak|burger|pizza|пицца|chicken|тахиа|kebab|кебаб|doner|shawarma|шаурма|"
    r"sushi|суши|ramen|рамен|noodle|гоймон|hot ?pot|хот ?пот|хотпот|malatang|малатан|bbq|бууз|хуушуур|pasta|taco|burrito|curry|wok|korean|солонгос|chinese|хятад|italian|"
    r"ice ?cream|зайрмаг|gelato|juice|brunch|canteen|цайны|eatery|tavern|buffet|shabu|kimchi|gimbap|кимбаб|sandwich|сэндвич|subway|kfc|tom n toms|caffe bene|зууш", re.I)
JUNK = re.compile(r"event|hall\b|estate|propert|online|онлайн|karaoke|караок|strip|night ?club|ххк|гурил|e-?sports|gaming|pc ?bang|internet|интернет|wellness|хүргэлт|delivery|hotel|зочид|"
    r"travel|tour|аялал|жуулч|камп|camp\b|resort|ресорт|амралт|сувилал|school|сургууль|academy|сургалт|center for|хивс|clean|цэвэрлэ|supply|equipment|тоног|wholesale|бөөн|market|маркет|"
    r"фитнес|fitness|salon|салон|beauty|studio(?!.*(?:coff|cake))|mongolia llc|түрээс|зарна|catering|кейтеринг|захиалг|hairtai|company|kindergarten|coworking|cargo|карго|хувцас|менежмент|management|компани|group|холбоо|association|билли|billiard|vape|hookah|"
    r"apartment|хотхон|car ?wash|угаалг|ger complex|эмнэлэг|hospital|церковь|vodka|архи|\btest\b|\d{8}", re.I)
NAMELESS = {"кафе", "cafe", "coffee", "coffee shop", "coffeeshop", "кофе шоп", "коффэ шоп", "internet cafe", "restaurant", "ресторан", "зоогийн газар", "хоолны газар",
    "хоол", "гуанз", "цайны газар", "цайны газар гуанз", "bakery", "fast food", "түргэн хоол", "pizza", "талх", "karaoke", "canteen", "kitchen", "food court", "фүүд корт", "бууз", "bar", "pub", "цай", "зоог", "рестораны", "lounge", "tea house", "buffet"}

KINDS = {"coffee": "Кофе шоп", "bakery": "Бейкери", "fast": "Түргэн хоол", "dessert": "Амттан", "restaurant": "Ресторан"}
CUISINE = {"mongolian": "Монгол", "korean": "Солонгос", "chinese": "Хятад", "japanese": "Япон", "sushi": "Суши", "italian": "Итали", "pizza": "Пицца", "indian": "Энэтхэг",
    "burger": "Бургер", "american": "Америк", "european": "Европ", "turkish": "Турк", "kebab": "Кебаб", "vegetarian": "Цагаан хоол", "vegan": "Веган", "chicken": "Тахиа",
    "steak_house": "Стейк", "steakhouse": "Стейк", "barbecue": "BBQ", "bbq": "BBQ", "asian": "Ази", "french": "Франц", "russian": "Орос", "mexican": "Мексик", "thai": "Тайланд",
    "vietnamese": "Вьетнам", "seafood": "Далайн хоол", "german": "Герман", "buffet": "Буфет", "noodle": "Гоймон", "hotpot": "Хот пот", "international": "Олон улсын",
    "kazakh": "Казах", "ukrainian": "Украин", "spanish": "Испани", "indonesian": "Индонез", "mediterranean": "Газрын дундад тэнгисийн", "soup": "Шөл"}

def kind_of(tag, name):
    if re.search(r"bakery|бейкери|бэйкери|бакери|pastry", tag + " " + name, re.I): return "bakery"
    if re.search(r"ice_cream|dessert|donut|bubble|juice|candy", tag): return "dessert"
    if re.search(r"^(cafe|coffee|coffee_shop|tea|tea_room)$", tag): return "coffee"
    if re.search(r"fast_food|burger|pizza|chicken_rest|food_truck|sandwich|food_court", tag): return "fast"
    return "coffee" if re.search(r"coff|коф", name, re.I) and not re.search(r"rest|рест", name, re.I) else "restaurant"

def phones(values):
    out = []
    for v in values:
        for part in re.split(r"[;,/]", v or ""):
            digits = re.sub(r"\D", "", part)
            if digits.startswith("976") and len(digits) == 11: digits = digits[3:]
            if len(digits) == 8 and digits not in out: out.append(digits)
    return out[:2]

def page(value, hosts=None):
    try: u = urllib.parse.urlsplit(value.strip() if "://" in value else "https://" + value.strip())
    except ValueError: return None
    host = (u.hostname or "").lower()
    if u.scheme not in ("http", "https") or "." not in host or u.username or len(value) > 200 or re.search(r"[\s\"<>]", value.strip()): return None
    if hosts and not any(host == h or host.endswith("." + h) for h in hosts): return None
    if not hosts and re.search(r"facebook|fb\.|instagram|google|goo\.gl|bit\.ly", host): return None
    return u.geturl()

DAY = {"Mo": "Да", "Tu": "Мя", "We": "Лх", "Th": "Пү", "Fr": "Ба", "Sa": "Бя", "Su": "Ня"}
def hours(value):
    value = (value or "").strip()
    if value == "24/7": return "24 цаг"
    value = re.sub(r"\s*-\s*(?=\d)", "-", value)                      # 11:00 - 24:00
    value = re.sub(r"(?<!\d)(\d:\d\d)", r"0\1", value)              # 8:00
    value = re.sub(r"(:\d\d) (?=(?:Mo|Tu|We|Th|Fr|Sa|Su))", r"\1; ", value)  # rules without a separator
    if not re.fullmatch(r"(?:(?:(?:Mo|Tu|We|Th|Fr|Sa|Su)(?:[-,] ?)?)+ (?:\d\d:\d\d-\d\d:\d\d|off)(?:[;,] ?|$))+|\d\d:\d\d-\d\d:\d\d", value): return None
    return re.sub("|".join(DAY), lambda m: DAY[m[0]], value).replace("off", "амарна")

DISTRICTS = {"Баянзүрх": r"баянз[үv]рх|bayan ?z[uü]r[kx]?h|\bбзд\b", "Хан-Уул": r"хан[- ]?уул|khan[- ]?uul|\bхуд\b", "Баянгол": r"баянгол|bayan ?gol|\bбгд\b",
    "Сонгинохайрхан": r"сонгино|songino|\bсхд\b", "Чингэлтэй": r"чингэлтэй|chingeltei|\bчд\b", "Сүхбаатар": r"с[үv]хбаатар д|s[uü]kh?baatar d|\bсбд\b", "Налайх": r"налайх|nalaikh"}
def stated_district(address):
    found = [d for d, rule in DISTRICTS.items() if re.search(rule, address, re.I)]
    return found[0] if len(found) == 1 else None

def tidy(text):
    text = re.sub(r"https?://\S+|\\n", " ", text or "")
    text = re.sub(r"\s+", " ", text).strip(" ,.-|")
    return text if 3 < len(text) <= 160 and not re.fullmatch(r"mongolia|монгол( улс)?|ulaanbaatar|улаанбаатар|улан-батор|[\W\d]+", text, re.I) else ""

# ---------------------------------------------------------------- OpenStreetMap
places = []
for e in osm:
    t = e["tags"]; at = e.get("center", e)
    region = region_of(at["lon"], at["lat"])
    name = re.sub(r"\s+", " ", t.get("name:mn") or t["name"]).strip()
    if not region or nameless(name) or re.search(r"internet|интернет|gaming|хувцас", name, re.I): continue
    tag = t.get("amenity") or t["shop"]
    alias = " ".join(dict.fromkeys(v for v in (t["name"], t.get("name:en"), t.get("alt_name")) if v and v != name))
    feats = []
    if t.get("internet_access") in ("wlan", "yes"): feats.append("wifi")
    if t.get("outdoor_seating") == "yes": feats.append("terrace")
    if t.get("wheelchair") == "yes": feats.append("wheelchair")
    if t.get("takeaway") in ("yes", "only"): feats.append("takeaway")
    if t.get("delivery") == "yes": feats.append("delivery")
    if t.get("drive_through") == "yes": feats.append("drive")
    if any(t.get("diet:" + d) in ("yes", "only") for d in ("vegan", "vegetarian")): feats.append("vegetarian")
    if t.get("changing_table") == "yes": feats.append("baby")
    if t.get("smoking") == "no": feats.append("nosmoking")
    if any(t.get("payment:" + p) == "yes" for p in ("visa", "credit_cards", "debit_cards", "cards")): feats.append("card")
    fb = page(t.get("contact:facebook") or t.get("facebook") or "", ["facebook.com"]) if (t.get("contact:facebook") or t.get("facebook")) else None
    website = t.get("website") or t.get("contact:website") or ""
    if not fb and "facebook.com" in website: fb = page(website, ["facebook.com"])
    ig = t.get("contact:instagram") or ""
    if ig and "/" not in ig: ig = "https://www.instagram.com/" + ig.lstrip("@")
    places.append(dict(name=name, alias=alias, region=region, lat=round(at["lat"], 6), lng=round(at["lon"], 6), osm=f'{e["type"]}/{e["id"]}',
        address=tidy(", ".join(t[k] for k in ("addr:district", "addr:street", "addr:housenumber") if k in t)), kind=kind_of(tag, name),
        cuisine=list(dict.fromkeys(CUISINE[c.strip()] for c in t.get("cuisine", "").lower().split(";") if c.strip() in CUISINE)), features=feats,
        phone=phones([t.get("phone"), t.get("contact:phone"), t.get("mobile")]), facebook=fb, instagram=page(ig, ["instagram.com"]) if ig else None,
        website=page(website) if website else None, approx=False, opening=hours(t.get("opening_hours")), branch=t.get("branch") or None))
n_osm = len(places)

# ---------------------------------------------------------------- Overture Maps
db = duckdb.connect(str(cache / f"overture-{release}.db"))
if not db.execute("select count(*) from duckdb_tables() where table_name='p'").fetchone()[0]:
    db.execute("install httpfs;load httpfs;set s3_region='us-west-2'")
    db.execute(f"""create table p as select id,names.primary as name,taxonomy.primary as tag,taxonomy.hierarchy as path,confidence,websites,socials,phones,
        addresses,operating_status,bbox.xmin as lng,bbox.ymin as lat from read_parquet('s3://overturemaps-us-west-2/release/{release}/theme=places/type=place/*.parquet')
        where bbox.xmin between 87.7 and 119.95 and bbox.ymin between 41.5 and 52.2 and names.primary is not null and list_contains(taxonomy.hierarchy,'food_and_drink')""")
extra = []
pins = collections.Counter((round(a, 4), round(b, 4)) for a, b in db.execute("select lat,lng from p").fetchall())
for id, name, tag, path, conf, web, social, phone, addr, status, lng, lat in db.execute("select * from p order by confidence desc, id").fetchall():
    name = re.sub(r"\s+", " ", name).strip()
    food = bool(FOOD.search(name))
    if status and "closed" in status or JUNK.search(name) or nameless(name) or len(name) > 70 or len(core(name)) < 2: continue
    if tag == "internet_cafe": continue
    drinks = re.search(r"bar$|pub$|lounge|brewery|winery|beer|food_and_drink|candy|chocolatier", tag) and tag != "smoothie_juice_bar"
    # Social pages mislabel themselves often: ask for a food word in the name, or a restaurant category with high confidence.
    if conf < (.55 if food else .75) or (drinks and not food) or (not food and tag in ("cafe", "coffee_shop", "restaurant") and conf < .85): continue
    region = region_of(lng, lat)
    if not region: continue
    address = tidy((addr or [{}])[0].get("freeform"))
    # Social pages without an exact pin sit on a default point. Trust the written district and mark the pin approximate.
    said = stated_district(address) if not region.endswith("аймаг") else None
    approx = pins[round(lat, 4), round(lng, 4)] > 5 or bool(said and said != region)
    region = said or region
    fb = next((p for p in (page(s, ["facebook.com"]) for s in social or []) if p), None)
    cuisine = CUISINE.get(re.sub(r"_restaurant$", "", tag))
    extra.append(dict(name=name, alias="", region=region, lat=round(lat, 6), lng=round(lng, 6), osm="ov/" + id, address=address, approx=approx,
        kind=kind_of(tag, name), cuisine=[cuisine] if cuisine else [], features=[], phone=phones(phone or []), facebook=fb,
        instagram=next((p for p in (page(s, ["instagram.com"]) for s in social or []) if p), None),
        website=next((p for p in (page(w) for w in web or []) if p), None), opening=None, branch=None))

# ---------------------------------------------------------------- merge duplicates
def meters(a, b):
    return math.hypot((a["lat"] - b["lat"]) * 111195, (a["lng"] - b["lng"]) * 111195 * math.cos(math.radians(a["lat"])))

def same(a, b):
    d = meters(a, b)
    if d > 400: return False
    x, y = {core(a["name"]), core(a["alias"])} - {""}, {core(b["name"]), core(b["alias"])} - {""}
    if x & y: return True
    if d < 1500 and set(a["phone"]) & set(b["phone"]) and any(p[:5] == q[:5] for p in x for q in y): return True
    return d < 80 and any(len(min(p, q, key=len)) >= 5 and (p.startswith(q) or q.startswith(p)) for p in x for q in y)

# One Facebook page with one address is one place, however far apart its pins are.
def page_key(c): return (c["facebook"], c["address"]) if c["facebook"] and c["address"] else None
pages = {}
extra.sort(key=lambda c: c["approx"])  # exact pins first, so approximate copies fold into them
merged = []; grid = collections.defaultdict(list); dupes = 0
for c in places + extra:
    cell = (int(c["lat"] / .005), int(c["lng"] / .007))
    twin = next((m for i in (-1, 0, 1) for j in (-1, 0, 1) for m in grid[cell[0] + i, cell[1] + j] if same(m, c)), None) or pages.get(page_key(c))
    if twin:
        dupes += 1
        twin["facebook"] = c["facebook"] or twin["facebook"]  # the Overture page id is checked monthly; OSM links go stale
        for k in ("address", "instagram", "website", "opening"): twin[k] = twin[k] or c[k]
        for k in ("phone", "cuisine", "features"): twin[k] = list(dict.fromkeys(twin[k] + c[k]))[:6]
        if c["name"] != twin["name"] and c["name"] not in twin["alias"]: twin["alias"] = (twin["alias"] + " " + c["name"]).strip()[:120]
    else:
        merged.append(c); grid[cell].append(c); twin = c
    if page_key(c): pages.setdefault(page_key(c), twin)

# ---------------------------------------------------------------- branches
keys = collections.Counter(core(c["name"]) for c in merged)
dishes = set("hotpot doner ramen cafe sholondoo sholondo sharsantahia pitstsapatstsa amtat mongol naran buuz huushuur kebab burger pizza sushi park zochin uuliin tsagaan".split())
chains = {k for k, n in keys.items() if n > 1 and len(k) > 2 and k not in dishes}
big = sorted((k for k in chains if keys[k] > 2 and len(k) > 4), key=len)
for c in merged:
    k = core(c["name"])
    c["brand"] = next((b for b in big if k.startswith(b)), k if k in chains else None)
counts = collections.Counter(c["brand"] for c in merged if c["brand"])
for c in merged: c["branches"] = counts[c["brand"]] if c["brand"] else 0

# Best documented places first; the site keeps this order.
def score(c): return 2 * bool(c["facebook"]) - 2 * c["approx"] + sum(bool(c[k]) for k in ("phone", "address", "website", "opening", "features", "cuisine"))
merged.sort(key=lambda c: (-score(c), c["name"].lower(), c["osm"]))
rows = [{k: v for k, v in c.items() if v or k in ("address", "alias")} for c in merged]
write = lambda path, data: (root / path).write_text("[\n" + ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in data) + "\n]\n")
write("src/lib/places.json", rows)
slim = ("name", "alias", "region", "lat", "lng", "osm", "address", "kind", "cuisine", "features", "branches", "facebook", "approx", "opening")
write("public/places.json", [{k: (1 if k in ("facebook", "approx") else v) for k, v in r.items() if k in slim and v} for r in rows])
print("osm", n_osm, "overture", len(extra), "merged away", dupes, "total", len(rows))
print(collections.Counter(c["region"] for c in merged).most_common()); print(collections.Counter(c["kind"] for c in merged))
print({k: sum(bool(c[k]) for c in merged) for k in ("facebook", "phone", "address", "website", "instagram", "opening", "features", "cuisine", "brand")})
print(counts.most_common(45))
