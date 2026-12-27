"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
/** Kitchen screens pass `background`: orders must keep arriving while the tab is hidden. */
export default function AutoRefresh({background=false}:{background?:boolean}){
  const router=useRouter();
  useEffect(()=>{
    const reload=()=>{if(background || !document.hidden) router.refresh();};
    const interval=setInterval(reload,10000);
    document.addEventListener("visibilitychange",reload);
    return ()=>{ clearInterval(interval); document.removeEventListener("visibilitychange",reload); };
  },[router,background]);
  return null;
}
