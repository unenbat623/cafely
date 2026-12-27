"use client";

import { useRef, useState } from "react";
import { ImageIcon } from "lucide-react";

/** Meta's own page plugin. It loads only on request, so visitors are not tracked by default. */
export default function FacebookPage({url,name}:{url:string;name:string}) {
  const box = useRef<HTMLElement>(null);
  const [width, show] = useState(0);
  const shown = width>0;
  const src = "https://www.facebook.com/plugins/page.php?"+new URLSearchParams({
    href:url, tabs:"timeline", width:String(width), height:"640", adapt_container_width:"true", show_facepile:"false"});
  return <section ref={box} className="card p-5">
    <h2 className="text-xl font-bold">Зураг, шинэ мэдээ</h2>
    {shown ? <iframe src={src} width={width} title={name+" · Facebook хуудас"} className="mt-4 h-[640px] max-w-full rounded-xl bg-white" allow="encrypted-media; picture-in-picture; web-share"/> : <>
      <p className="mt-2 text-sm muted-text">Газрын өөрийн Facebook хуудаснаас дотор орчин, хоолны зургийг эндээс үзнэ. Дарахад Facebook ачаална.</p>
      <button className="btn btn-gradient mt-4" onClick={()=>show(Math.max(180,Math.min(500,(box.current?.clientWidth ?? 380)-40)))}><ImageIcon size={17}/>Зургийг үзэх</button>
    </>}
    <p className="mt-4 text-sm"><a className="text-brand underline" href={url} target="_blank" rel="noopener noreferrer">Facebook дээр нээх ↗</a>{shown && <span className="muted-text"> · Хоосон эсвэл алдаа харагдвал энэ холбоосоор орно уу.</span>}</p>
  </section>;
}
