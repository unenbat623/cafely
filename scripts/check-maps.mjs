// Run explicitly with an OSM id or --all. Never save or auto-approve matches.
import cafes from "../src/lib/cafes.json" with { type: "json" };

const key = process.env.GOOGLE_PLACES_API_KEY;
const target = process.argv[2];
const rows = cafes.filter(c => target === "--all" || c.osm === target);
if (!rows.length || !key) {
  console.error("GOOGLE_PLACES_API_KEY тохируулж npm run maps:check -- <OSM ID эсвэл --all> гэж ажиллуулна уу.");
  process.exit(1);
}

for (const cafe of rows) {
  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": "places.displayName,places.location,places.businessStatus,places.googleMapsUri,places.attributions"
    },
    body: JSON.stringify({
      textQuery: cafe.name+", Ulaanbaatar, Mongolia",
      locationBias: {circle:{center:{latitude:cafe.lat,longitude:cafe.lng},radius:250}},
      pageSize:3
    }),
    signal: AbortSignal.timeout(15000)
  });
  if (!res.ok) throw Error("Google Maps · HTTP "+res.status+" · "+cafe.osm);
  const {places=[]} = await res.json();
  console.log("\n© OpenStreetMap contributors ·",cafe.osm,cafe.name,cafe.region);
  if (!places.length) console.log("Google Maps · Илэрцгүй");
  for (const place of places) {
    const p = place.location;
    const meters = p ? Math.round(Math.hypot((p.latitude-cafe.lat)*111195,
      (p.longitude-cafe.lng)*111195*Math.cos(cafe.lat*Math.PI/180))) : null;
    console.log("Google Maps ·",place.displayName?.text,place.businessStatus ?? "Тодорхойгүй",
      meters===null ? "Зай тодорхойгүй" : meters+" м",place.googleMapsUri);
    for (const a of place.attributions ?? []) console.log(a.provider,a.providerUri);
  }
}
