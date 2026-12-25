import type { StudentItem } from "@semms/api";

/** `dirty` marks a change the account has not confirmed yet. */
export type LocalItem<D> = StudentItem<D> & { dirty?: boolean };

/** Takes the account's list, but keeps anything typed on this device while the save was on its way. */
export function mergeItems<D>(local: LocalItem<D>[], sent: LocalItem<D>[], account: StudentItem<D>[]): LocalItem<D>[] {
  const sentAt = new Map(sent.map((item) => [item.id, item.updated]));
  const newer = local.filter((item) => item.dirty && sentAt.get(item.id) !== item.updated);
  const ids = new Set(newer.map((item) => item.id));
  return [...account.filter((item) => !ids.has(item.id)), ...newer];
}
