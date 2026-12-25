"use client";

import { Pause, Play, SkipBack, SkipForward, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Lesson } from "@semms/api";
import { splitLessonIntoSteps } from "@/lib/lesson-steps";
import { normalizeNoteBlocks } from "@/lib/lesson-note-blocks";
import { spokenLesson } from "@/lib/spoken-lesson";

const RATES = [1, 1.25, 1.5, 0.8];
const RATE_KEY = "senns:listen-speed";

/** A clear English voice, Nigerian or British first. Null lets the phone choose. */
function pickVoice() {
  const voices = window.speechSynthesis.getVoices().filter((voice) => /^en/i.test(voice.lang));
  for (const lang of ["en-NG", "en-GB"]) {
    const match = voices.find((voice) => voice.lang.replace("_", "-") === lang);
    if (match) return match;
  }
  return voices.find((voice) => voice.default) ?? null;
}

/** Reads the lesson aloud with the device's own voice. No sound files are downloaded. */
export function useLessonVoice(lesson: Lesson) {
  const parts = useMemo(() => spokenLesson(lesson.title, splitLessonIntoSteps(normalizeNoteBlocks(lesson.blocks))), [lesson]);
  const [supported, setSupported] = useState(false);
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [index, setIndex] = useState(0);
  const [rate, setRate] = useState(1);
  const [failed, setFailed] = useState(false);
  // Goes up on every stop, so the end event of a stopped piece is not taken for a finished one.
  const run = useRef(0);

  const stop = useCallback(() => {
    run.current += 1;
    window.speechSynthesis?.cancel();
    setPlaying(false);
  }, []);
  const playFrom = useCallback((from: number, speed: number) => {
    const current = ++run.current;
    window.speechSynthesis.cancel();
    setFailed(false);
    setOpen(true);
    setPlaying(true);
    const say = (at: number) => {
      const part = parts[at];
      if (!part) { setPlaying(false); setIndex(0); return; }
      setIndex(at);
      if (at > from && parts[at - 1]?.page !== part.page) document.getElementById(`reader-page-${part.page}`)?.scrollIntoView();
      const words = new SpeechSynthesisUtterance(part.text);
      const voice = pickVoice();
      if (voice) words.voice = voice;
      words.lang = voice?.lang ?? "en-GB";
      words.rate = speed;
      words.onend = () => { if (run.current === current) say(at + 1); };
      words.onerror = () => { if (run.current === current) { setPlaying(false); setFailed(true); } };
      window.speechSynthesis.speak(words);
    };
    say(from);
  }, [parts]);

  useEffect(() => {
    const has = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
    const timer = window.setTimeout(() => {
      setSupported(has);
      let speed = 1;
      try { speed = RATES.find((item) => item === Number(localStorage.getItem(RATE_KEY))) ?? 1; } catch { /* Normal speed. */ }
      setRate(speed);
      // "Listen" on Home opens the lesson and starts it.
      if (has && new URLSearchParams(location.search).get("listen") === "1") {
        window.history.replaceState(null, "", location.pathname);
        playFrom(0, speed);
      }
    }, 0);
    return () => { window.clearTimeout(timer); run.current += 1; if (has) window.speechSynthesis.cancel(); };
  }, [playFrom]);

  const move = (to: number) => {
    const at = Math.min(Math.max(to, 0), parts.length - 1);
    if (playing) playFrom(at, rate); else setIndex(at);
  };
  return {
    supported, open, playing, failed, rate, index, total: parts.length,
    start: () => playFrom(0, rate),
    toggle: () => { if (playing) stop(); else playFrom(index, rate); },
    back: () => move(index - 1),
    forward: () => move(index + 1),
    close: () => { stop(); setOpen(false); setIndex(0); },
    changeRate: () => {
      const next = RATES[(RATES.indexOf(rate) + 1) % RATES.length] ?? 1;
      setRate(next);
      try { localStorage.setItem(RATE_KEY, String(next)); } catch { /* Used for this visit only. */ }
      if (playing) playFrom(index, next);
    },
  };
}

export function ListenBar({ voice }: { voice: ReturnType<typeof useLessonVoice> }) {
  return <div className="listen-bar" role="group" aria-label="Listen to this lesson">
    <span className="listen-progress" aria-hidden><span style={{ width: `${((voice.index + 1) / Math.max(voice.total, 1)) * 100}%` }} /></span>
    <button type="button" onClick={voice.changeRate} aria-label={`Speed ${voice.rate}. Change speed`} className="listen-speed">{voice.rate}x</button>
    <button type="button" onClick={voice.back} aria-label="Go back a little"><SkipBack size={20} aria-hidden /></button>
    <button type="button" onClick={voice.toggle} aria-label={voice.playing ? "Pause" : "Play"} className="listen-play">{voice.playing ? <Pause size={22} fill="currentColor" aria-hidden /> : <Play size={22} fill="currentColor" aria-hidden />}</button>
    <button type="button" onClick={voice.forward} aria-label="Go forward a little"><SkipForward size={20} aria-hidden /></button>
    <button type="button" onClick={voice.close} aria-label="Stop listening"><X size={20} aria-hidden /></button>
    {voice.failed ? <p role="alert">Your device could not read this aloud. Check that a voice is installed, then press play.</p> : null}
  </div>;
}
