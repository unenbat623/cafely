"use client";

import { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const DISMISS_KEY = "cafely-install-dismissed";

/**
 * Service worker бүртгэх + "Нүүр дэлгэцдээ нэмэх" урилга.
 * iOS дээр beforeinstallprompt байхгүй тул гарын авлагын зааврыг харуулна.
 */
export default function PwaSetup({ label = "Cafely", scope = "/" }: { label?: string; scope?: string }) {
  const [deferred, setDeferred] = useState<InstallEvent | null>(null);
  const [iosHint, setIosHint] = useState(false);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    const host = window.location.hostname;
    const isLocal = host === "localhost" || host === "127.0.0.1" || host.endsWith(".local");
    const enabled = process.env.NODE_ENV === "production" && !isLocal;

    if (enabled) {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
      return;
    }

    // Хөгжүүлэлтийн орчинд өмнө нь суусан SW хуучирсан хуудас өгч,
    // үйлдлүүд "failed to fetch" болох тул бүрэн цэвэрлэнэ.
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => Promise.all(regs.map((r) => r.unregister())))
      .catch(() => {});
    if ("caches" in window) {
      caches
        .keys()
        .then((keys) => Promise.all(keys.filter((k) => k.startsWith("cafely-")).map((k) => caches.delete(k))))
        .catch(() => {});
    }
  }, []);

  useEffect(() => {
    let dismissed = false;
    try {
      dismissed = window.localStorage.getItem(DISMISS_KEY) === "1";
    } catch {
      dismissed = false;
    }
    if (dismissed) return;

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as { standalone?: boolean }).standalone === true;
    if (standalone) return;

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as InstallEvent);
      setShow(true);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);

    // iOS Safari — гарын авлагын заавар
    const ua = window.navigator.userAgent;
    const isIos = /iPad|iPhone|iPod/.test(ua) && !/CriOS|FxiOS/.test(ua);
    if (isIos) {
      const timer = setTimeout(() => {
        setIosHint(true);
        setShow(true);
      }, 4000);
      return () => {
        clearTimeout(timer);
        window.removeEventListener("beforeinstallprompt", onPrompt);
      };
    }

    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  const close = () => {
    setShow(false);
    try {
      window.localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* private mode */
    }
  };

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice;
    close();
  };

  if (!show) return null;

  return (
    <div
      className="fixed inset-x-3 z-[90] sm:left-auto sm:right-5 sm:w-80"
      style={{ bottom: `calc(env(safe-area-inset-bottom, 0px) + ${scope === "/" ? "1rem" : "5.5rem"})` }}
      role="dialog" aria-label={label + " апп суулгах"}
    >
      <div className="glass-panel flex items-start gap-3 rounded-2xl p-4 shadow-2xl ring-soft">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[linear-gradient(135deg,var(--brand),var(--accent))] text-lg">
          ☕
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{label}-г апп болгон нэмэх</p>
          {iosHint ? (
            <p className="mt-1 flex flex-wrap items-center gap-1 text-xs muted-text">
              Доорх <Share size={12} className="inline" /> товчийг дараад
              <strong className="text-content">«Add to Home Screen»</strong> сонгоно уу.
            </p>
          ) : (
            <p className="mt-1 text-xs muted-text">Нүүр дэлгэцээс шууд нээж болно. Захиалга илгээхэд интернэт шаардлагатай.</p>
          )}

          {!iosHint ? (
            <button type="button" onClick={install} className="btn btn-gradient mt-3 !px-4 !py-2 text-xs">
              <Download size={14} /> Нэмэх
            </button>
          ) : null}
        </div>
        <button type="button" onClick={close} className="tap -m-2 shrink-0 muted-text transition hover:text-content" aria-label="Хаах">
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
