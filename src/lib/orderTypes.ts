export const stages = {
  new:"Шинэ", cooking:"Бэлтгэж байна", ready:"Бэлэн", done:"Олгосон", cancelled:"Цуцалсан"
};
export type Stage = keyof typeof stages;
export const nextStage: Partial<Record<Stage,Stage>> = {new:"cooking", cooking:"ready", ready:"done"};
/** Steps a guest sees on the ticket page, in order. */
export const flow: Stage[] = ["new","cooking","ready","done"];
export type Line = {id:string; name:string; qty:number; price:number; nameEn?:string; options?:string[]; detail?:string; detailEn?:string};
export type Receipt = {ticket:string; status:Stage; total:number; currency:string; destination:string; lines:Line[]};
export type Order = Receipt & {id:string; note:string; created:number};

/** Exact client request. Never reuse its ID for a different payload. */
export type OrderRequest = {
  id: string; destination: string; note: string; currency: string;
  /** price is the unit price including the chosen options. */
  items: { id: string; qty: number; price: number; options?: string[] }[];
};
