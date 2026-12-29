import { listedPlaces } from "@/lib/mapReviews";
import { KINDS, type Kind } from "@/lib/places";

const WIDTH = 1200, HEIGHT = 520, WEST = 106.79, EAST = 106.97, MIDDLE = 47.9155;
const scale = WIDTH/(EAST-WEST);
/** Ulaanbaatar drawn only from the places in the directory, one path per type. */
const paths = (Object.keys(KINDS) as Kind[]).map(kind=>[kind,listedPlaces.filter(c=>c.kind===kind && !c.approx).map(c=>[
  Math.round((c.lng-WEST)*scale), Math.round(HEIGHT/2-(c.lat-MIDDLE)*scale/Math.cos(MIDDLE*Math.PI/180))])
  .filter(([x,y])=>x>0 && x<WIDTH && y>0 && y<HEIGHT).map(([x,y])=>`M${x} ${y}h0`).join("")] as const);

export default function CityLights() {
  return <svg aria-hidden="true" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMidYMid slice" className="city-lights absolute inset-0 h-full w-full" strokeLinecap="round" fill="none">
    {paths.map(([kind,d])=><g key={kind} style={{stroke:`var(--light-${kind})`}}><path d={d} strokeWidth="20" opacity=".16"/><path d={d} strokeWidth="6"/></g>)}
  </svg>;
}
