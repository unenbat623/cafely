"use client";
import { useEffect, useRef } from "react";

/** Show waiting orders in the tab title and chime when a new one arrives. */
export default function NewOrderAlert({ waiting, latest }: { waiting: number; latest: number }) {
  const seen = useRef(latest);
  useEffect(() => {
    const base = document.title.replace(/^\(\d+\) /, "");
    document.title = waiting ? `(${waiting}) ${base}` : base;
    if (latest > seen.current) {
      seen.current = latest;
      try {
        const audio = new AudioContext();
        const tone = audio.createOscillator();
        const gain = audio.createGain();
        tone.frequency.value = 880;
        gain.gain.setValueAtTime(0.15, audio.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.6);
        tone.connect(gain).connect(audio.destination);
        tone.start();
        tone.stop(audio.currentTime + 0.6);
        tone.onended = () => void audio.close();
      } catch { /* Audio is optional; browsers may block it until the page is clicked. */ }
      navigator.vibrate?.(200);
    }
    // Only strip our prefix: by cleanup time the next page may already have set its own title.
    return () => { document.title = document.title.replace(/^\(\d+\) /, ""); };
  }, [waiting, latest]);
  return null;
}
