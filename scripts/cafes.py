"""python scripts/cafes.py mongolia-latest.osm.pbf > cafes.json (osmium, shapely)."""
import json, sys, re
import osmium
from shapely import from_wkb, prepare, Point

factory = osmium.geom.WKBFactory()
regions = {}
places = []

class Directory(osmium.SimpleHandler):
    def node(self, n):
        if n.tags.get("amenity") == "cafe" and n.tags.get("name"):
            places.append((dict(n.tags), Point(n.location.lon, n.location.lat), f"node/{n.id}"))

    def area(self, a):
        boundary = not a.from_way() and a.orig_id() in range(14669140, 14669149) and a.tags.get("boundary") == "administrative"
        if not boundary and not (a.tags.get("amenity") == "cafe" and a.tags.get("name")):
            return
        geom = from_wkb(factory.create_multipolygon(a))
        if boundary:
            name = a.tags.get("name:mn") or a.tags.get("name","")
            prepare(geom)
            regions[name.split()[0]] = geom
        else:
            kind = "way" if a.from_way() else "relation"
            places.append((dict(a.tags), geom.representative_point(), f"{kind}/{a.orig_id()}"))

Directory().apply_file(sys.argv[1], locations=True)
print(regions.keys(), len(places), file=sys.stderr)
rows = []
for tags, point, osm in places:
    region = next((r for r,g in regions.items() if g.covers(point)), None)
    if not region:
        continue
    name = tags.get("name:mn", tags["name"]).strip()
    alias = " ".join(dict.fromkeys(v for v in (tags["name"], tags.get("name:en")) if v and v != name))
    if not re.search(r"coff|café|cafe|caff|коф|кафе|bakery|бакери|бейк|espresso|lavazza|barista|tea house|boba|dessert|cake|пиберри|жүр үр", name+" "+alias, re.I):
        continue
    if name.lower() in {"кафе", "coffee shop", "кофе шоп", "коффэ шоп", "internet cafe"}:
        continue
    address = ", ".join(tags[k] for k in ["addr:city","addr:district","addr:street","addr:housenumber"] if k in tags)
    rows.append(dict(name=name, alias=alias, address=address, region=region, lat=round(point.y,6), lng=round(point.x,6), osm=osm))
json.dump(sorted(rows,key=lambda c:c["name"].lower()),sys.stdout,ensure_ascii=False,indent=2)
