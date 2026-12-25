import { Avatar } from "@/components/ui/avatar";

export type VersusPlayer = { name: string; path?: string | null; sub?: string | null; userId?: string | null };

/** Two players side by side. A missing right player shows as a dashed circle. */
export function Versus({ left, right, waiting = "Searching" }: { left: VersusPlayer; right?: VersusPlayer | null; waiting?: string }) {
  return (
    <div className="versus">
      <Player {...left} />
      <span className="versus-mark">vs</span>
      {right ? <Player {...right} anchor /> : <div className="versus-player"><span className="versus-empty" aria-hidden>?</span><strong>{waiting}</strong></div>}
    </div>
  );
}

function Player({ name, path, sub, userId, anchor }: VersusPlayer & { anchor?: boolean }) {
  return (
    <div className="versus-player" id={anchor && userId ? `battle-player-${userId}` : undefined}>
      <Avatar name={name} path={path} size={88} />
      <strong title={name}>{name}</strong>
      {sub ? <span>{sub}</span> : null}
    </div>
  );
}
