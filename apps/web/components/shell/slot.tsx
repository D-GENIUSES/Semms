"use client";

import { type ReactNode, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

/** A place in a header that a page further down can fill, whichever of the two appears first. */
export function createSlot() {
  let element: HTMLElement | null = null;
  const listeners = new Set<() => void>();
  const register = (next: HTMLElement | null) => {
    element = next;
    listeners.forEach(listener => listener());
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  };
  return {
    Slot({ className }: { className?: string }) {
      return <div ref={register} className={className} />;
    },
    Fill({ children }: { children: ReactNode }) {
      const target = useSyncExternalStore(subscribe, () => element, () => null);
      return target ? createPortal(children, target) : null;
    },
  };
}
