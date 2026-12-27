"use client";
import { useEffect, useState } from "react";
import { BellRing, Check } from "lucide-react";
import { subscribePush } from "@/actions/push";
import { chime } from "@/lib/chime";

/** One tap turns on sound, keeps the screen awake and subscribes this device to push. */
export default function KitchenAlerts({ slug, pushKey }: { slug: string; pushKey: string | null }) {
  const [on, setOn] = useState(false);
  const [push, setPush] = useState("");

  useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | undefined, stopped = false;
    // The browser drops the lock whenever the tab is hidden, so take it again on return.
    const hold = () => {
      if (document.hidden) return;
      navigator.wakeLock.request("screen").then(l => { if (stopped) void l.release(); else lock = l; }).catch(() => {});
    };
    hold();
    document.addEventListener("visibilitychange", hold);
    return () => { stopped = true; document.removeEventListener("visibilitychange", hold); void lock?.release(); };
  }, [on]);

  async function enable() {
    setOn(true);
    void chime();
    if (!pushKey) return;
    const failed = "Энэ төхөөрөмж рүү мэдэгдэл илгээх боломжгүй байна. Энэ хуудсыг нээлттэй байлгаарай.";
    try {
      if (!("Notification" in window) || !("PushManager" in window))
        return setPush("iPhone дээр мэдэгдэл авахын тулд Cafely-г нүүр дэлгэцдээ нэмээд тэндээс нээнэ үү.");
      if (await Notification.requestPermission() !== "granted")
        return setPush("Хөтчийн тохиргооноос мэдэгдлийг зөвшөөрвөл хуудас хаалттай үед ч захиалга ирснийг мэднэ.");
      const registration = await navigator.serviceWorker.getRegistration();
      if (!registration) return setPush(failed);
      const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: pushKey });
      setPush(await subscribePush(slug, subscription.endpoint) ? "Хуудас хаалттай үед ч энэ төхөөрөмжид мэдэгдэл ирнэ." : failed);
    } catch { setPush(failed); }
  }

  return (
    <div className="card flex flex-wrap items-center justify-between gap-3 p-4" role="status">
      <p className="min-w-0 flex-1 text-sm">
        {on ? "Дуут дохио асаалттай. Энэ хуудас нээлттэй үед дэлгэц унтрахгүй. " + push
          : "Шинэ захиалга ирэхэд дуугарч, дэлгэц унтрахгүй байлгахын тулд ээлж эхлэх бүрд асаана уу."}
      </p>
      <button type="button" className={"btn " + (on ? "btn-ghost" : "btn-primary")} onClick={() => on ? void chime() : void enable()}>
        {on ? <><Check size={16} /> Дуу шалгах</> : <><BellRing size={16} /> Мэдэгдэл асаах</>}
      </button>
    </div>
  );
}
