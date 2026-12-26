"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
export default function AutoRefresh(){
  const router=useRouter();
  useEffect(()=>{
    const reload=()=>{if(!document.hidden) router.refresh();};
    const interval=setInterval(reload,10000);
    document.addEventListener("visibilitychange",reload);
    return ()=>{ clearInterval(interval); document.removeEventListener("visibilitychange",reload); };
  },[router]);
  return null;
}
