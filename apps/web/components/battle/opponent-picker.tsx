"use client";

import type { FriendPerson } from "@semms/api";
import { OnlineAvatar } from "@/components/ui/online-avatar";

export function opponentBattleBusyLabel(busy: FriendPerson["battle_busy"]): string | null {
  if (busy === "battle") return "In a battle";
  if (busy === "queue") return "Finding an opponent";
  return null;
}

export function OpponentPickerOption({
  person,
  selected,
  disabled,
  onChoose,
}: {
  person: FriendPerson;
  selected: boolean;
  disabled?: boolean;
  onChoose: () => void;
}) {
  const busyLabel = opponentBattleBusyLabel(person.battle_busy);
  const unavailable = Boolean(person.battle_busy);
  return (
    <button
      type="button"
      disabled={disabled || unavailable}
      aria-pressed={selected}
      className="row"
      onClick={onChoose}
    >
      <OnlineAvatar name={person.display_name} path={person.avatar_path} size={40} online={person.online} />
      <span className="row-copy">
        <span className="row-title">{person.display_name}</span>
        <span className="row-sub">{busyLabel ?? (person.online ? "Online now" : `@${person.username}`)}</span>
      </span>
      <span className={unavailable ? "row-value" : "row-value row-value-strong"}>{unavailable ? "Busy" : selected ? "Chosen" : "Choose"}</span>
    </button>
  );
}
