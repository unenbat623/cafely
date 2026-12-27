let audio: AudioContext | null = null;

/** Two short tones. Browsers stay silent until the page has been clicked once. */
export async function chime() {
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") await audio.resume();
    [880, 1175].forEach((frequency, i) => {
      const at = audio!.currentTime + i * 0.25;
      const tone = audio!.createOscillator();
      const gain = audio!.createGain();
      tone.frequency.value = frequency;
      gain.gain.setValueAtTime(0.3, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.6);
      tone.connect(gain).connect(audio!.destination);
      tone.start(at);
      tone.stop(at + 0.6);
    });
  } catch { /* Audio is optional. */ }
}
