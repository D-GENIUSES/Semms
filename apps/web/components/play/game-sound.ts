/** Short sounds for the games. They share the sound switch with Arrow maze. */
export type GameSound = "pour" | "cork" | "seed" | "switch" | "card" | "note" | "found";

let context: AudioContext | null = null;
const buffers = new Map<GameSound, Promise<AudioBuffer | null>>();

function open(): AudioContext | null {
  if (typeof window === "undefined" || !window.AudioContext) return null;
  context ??= new AudioContext();
  return context;
}
function muted() {
  try { return localStorage.getItem("scholau:arrows:muted") === "true"; } catch { return false; }
}
function load(audio: AudioContext, name: GameSound) {
  let pending = buffers.get(name);
  if (!pending) {
    pending = fetch(`/sounds/games/${name}.mp3`).then(response => response.ok ? response.arrayBuffer() : Promise.reject(new Error("Sound unavailable"))).then(bytes => audio.decodeAudioData(bytes)).catch(() => { buffers.delete(name); return null; });
    buffers.set(name, pending);
  }
  return pending;
}

export function loadGameSounds(...names: GameSound[]) {
  const audio = open();
  if (audio) for (const name of names) void load(audio, name);
}

/** Browsers only allow sound after a tap, so call this from the tap when the sound itself comes later. */
export function wakeGameSound() { if (!muted()) void open()?.resume().catch(() => {}); }

/** `rate` changes the pitch. With `seconds` the sound fades out by then, sliding to `endRate`. Returns a way to stop it early. */
export function playGameSound(name: GameSound, { volume = 0.5, rate = 1, endRate, seconds }: { volume?: number; rate?: number; endRate?: number; seconds?: number } = {}): () => void {
  const audio = muted() ? null : open();
  if (!audio) return () => {};
  let stopped = false;
  let stop = () => {};
  void Promise.all([load(audio, name), audio.resume()]).then(([buffer]) => {
    if (!buffer || stopped) return;
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    const now = audio.currentTime;
    source.buffer = buffer;
    source.playbackRate.setValueAtTime(rate, now);
    source.start();
    gain.gain.setValueAtTime(volume, now);
    if (seconds) {
      if (endRate) source.playbackRate.linearRampToValueAtTime(endRate, now + seconds);
      gain.gain.setValueAtTime(volume, now + Math.max(0, seconds - 0.12));
      gain.gain.linearRampToValueAtTime(0, now + seconds);
      source.stop(now + seconds + 0.02);
    }
    source.connect(gain).connect(audio.destination);
    source.onended = () => { source.disconnect(); gain.disconnect(); };
    stop = () => { gain.gain.cancelScheduledValues(audio.currentTime); gain.gain.setTargetAtTime(0, audio.currentTime, 0.02); source.stop(audio.currentTime + 0.1); };
  }).catch(() => {});
  return () => { stopped = true; stop(); };
}
