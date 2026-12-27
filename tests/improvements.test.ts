import test from "node:test";
import assert from "node:assert/strict";
import { acceptsSlot } from "../src/lib/booking";
import { openState } from "../src/lib/hours";
import { DEFAULT_SITE, siteSchema } from "../src/lib/types";
import { matchesSearch, searchIndex, distanceKm } from "../src/lib/search";
import { qrDestination } from "../src/lib/qrLinks";
import { attendanceCsv } from "../src/lib/attendance";

test("overnight service uses the previous shift even if the new day is closed",()=>{
  const hours = structuredClone(DEFAULT_SITE.hours);
  hours[0] = {day:0,open:"20:00",close:"02:00",closed:false};
  hours[1].closed = true;
  for (const [time,expected] of [["00:00",true],["01:59",true],["02:00",false],["20:00",false]] as const) {
    const at = new Date("2026-12-21T"+time+":00+08:00");
    const state = openState(hours,at);
    assert.equal(state.today?.day,1);
    assert.equal(state.open,expected);
    assert.equal(acceptsSlot(hours,"2026-12-21",time,0),expected);
  }
});

test("24-hour shifts close at the next opening boundary on a day off",()=>{
  const hours = structuredClone(DEFAULT_SITE.hours);
  hours[0].open = hours[0].close = "08:00";
  hours[1].closed = true;
  assert(acceptsSlot(hours,"2026-12-20","08:00",0));
  assert(acceptsSlot(hours,"2026-12-21","07:59",0));
  assert(!acceptsSlot(hours,"2026-12-21","08:00",0));
  assert(!openState(DEFAULT_SITE.hours,new Date("2026-12-21T22:15+08:00")).label.includes("нээнэ"));
});

test("reject impossible times and duplicate days",()=>{
  const site = structuredClone(DEFAULT_SITE);
  assert(siteSchema.safeParse(site).success);
  site.hours[2].close="24:61";
  assert(!siteSchema.safeParse(site).success);
  site.hours[2].close="22:00";
  site.hours[2].day=1;
  assert(!siteSchema.safeParse(site).success);
});

test("district search handles abbreviations, accents and unordered terms",()=>{
  const index = searchIndex(["Caffé Bene","Зайсан"],"Хан-Уул");
  for(const term of ["ХУД bene","khan-uul CAFFE","зайсан хан уул","ХАНУУЛ"]) assert(matchesSearch(index,term));
  assert(!matchesSearch(index,"сбд"));
  assert.equal(distanceKm(0,0,{latitude:48,longitude:107}),Infinity);
  assert.equal(distanceKm(48,107,{latitude:48,longitude:107}),0);
});

test("QR destinations preserve fragments and replace existing table numbers",()=>{
  assert.equal(qrDestination("https://example.org/a?x=1&table=2#menu",3),"https://example.org/a?x=1&table=3#menu");
  assert.equal(qrDestination("javascript:void(0)"),"");
  assert.equal(qrDestination("https://example.org",1.5),"");
});

test("CSV preserves Cyrillic, quotes and local dates without evaluating names",()=>{
  const started = Date.parse("2026-10-31T16:00Z");
  const text = attendanceCsv([{id:"1",name:'=Бат,"Б"',started,ended:started+61000}]);
  assert(text.includes("'=Бат,"));
  assert(text.includes('""Б""'));
  assert(text.includes("2026-11-01 00:00:00"));
  assert(text.endsWith(",61\r\n"));
});
