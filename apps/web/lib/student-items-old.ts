/** Reads what earlier versions kept only on this device, so it can move to the student's account. */
export type OldItems<D> = {
  read: () => { id: string; data: D }[];
  /** `saved` holds the ids the account has confirmed. Anything else stays on this device. */
  clear: (saved: Set<string>) => void;
};
export type NoteData = { title: string; body: string; written: number };
export type PlannerEntry = { title: string; date: string; kind: "Task" | "Countdown"; done?: boolean };

type OldNote = { id: string; title: string; body: string; updated: number };

const NOTES = "scholau:course-notes:";
const NOTES_LIST = `${NOTES}v2:`;
const LONGEST_NOTE = 50_000;

/** The same words always get the same id, so moving twice adds nothing and two devices never replace each other. */
function contentId(...words: string[]) {
  const text = JSON.stringify(words);
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    a = Math.imul(a ^ code, 2654435761);
    b = Math.imul(b ^ code, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return `old-${(b >>> 0).toString(16).padStart(8, "0")}${(a >>> 0).toString(16).padStart(8, "0")}`;
}

/** The old page had no length limit. A very long note becomes several, so none of it is cut off. */
function splitNote(id: string, title: string, body: string, written: number) {
  const parts: { id: string; data: NoteData }[] = [];
  let start = 0;
  do {
    let end = Math.min(start + LONGEST_NOTE, body.length);
    // Keep the two halves of an emoji together.
    if (end < body.length && /[\uD800-\uDBFF]/.test(body[end - 1] ?? "")) end--;
    const part = parts.length + 1;
    parts.push({ id: part === 1 ? id : `${id}-${part}`, data: { title: part === 1 ? title : `${title} (part ${part})`, body: body.slice(start, end), written } });
    start = end;
  } while (start < body.length);
  return parts;
}

/** Old notes carry no owner, only the course. They move to the first account that opens the app on this device. */
export function oldNotes(offeringId: string): OldItems<NoteData> {
  const listKey = NOTES_LIST + offeringId;
  const firstKey = NOTES + offeringId;
  const read = () => {
    const saved: unknown = JSON.parse(localStorage.getItem(listKey) ?? "null");
    const list = Array.isArray(saved) ? saved.filter((note): note is OldNote => typeof note?.id === "string" && typeof note.title === "string" && typeof note.body === "string") : [];
    const found = list.flatMap((note) => splitNote(note.id, note.title, note.body, note.updated || 0));
    const first = localStorage.getItem(firstKey);
    if (first?.trim() && !list.some((note) => note.body === first)) found.push(...splitNote(contentId(first), "My notes", first, 0));
    return found;
  };
  return {
    read,
    clear: (saved) => {
      if (!read().every((item) => saved.has(item.id))) return;
      localStorage.removeItem(listKey);
      localStorage.removeItem(firstKey);
    },
  };
}

/** The planner was kept under a key for each person, so only its owner can move it. */
export function oldPlanner(owner?: string): OldItems<PlannerEntry> {
  const key = `scholau:planner:${owner}`;
  const read = () => {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    const entries = Array.isArray(saved) ? saved.filter((entry): entry is PlannerEntry => typeof entry?.title === "string" && typeof entry.date === "string") : [];
    // Two entries that are exactly alike become one.
    return [...new Map(entries.map(({ title, date, kind }) => [contentId(title, date, kind), { title, date, kind }]))].map(([id, data]) => ({ id, data }));
  };
  return { read, clear: (saved) => { if (read().every((item) => saved.has(item.id))) localStorage.removeItem(key); } };
}

/** Everything on this device that still has to move to this person's account. */
export function findOldItems(owner: string) {
  const keys = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index) ?? "");
  const courses = new Set(keys.filter((key) => key.startsWith(NOTES)).map((key) => key.slice(key.startsWith(NOTES_LIST) ? NOTES_LIST.length : NOTES.length)));
  return {
    courses: [...courses].filter((id) => id.length > 0 && id.length <= 64 && !id.includes(":")),
    planner: keys.includes(`scholau:planner:${owner}`),
  };
}

/** Whether a signed-out device holds notes or planner entries from anyone, so they can sign in to save them. */
export function hasUnownedItems() {
  const keys = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index) ?? "");
  return keys.some((key) => {
    try {
      if (key.startsWith(NOTES)) return oldNotes(key.slice(key.startsWith(NOTES_LIST) ? NOTES_LIST.length : NOTES.length)).read().length > 0;
      if (key.startsWith("scholau:planner:")) return oldPlanner(key.slice("scholau:planner:".length)).read().length > 0;
      if (!key.startsWith("senns:")) return false;
      const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
      return Array.isArray(saved) && saved.some((item) => item?.dirty);
    } catch { return false; }
  });
}
