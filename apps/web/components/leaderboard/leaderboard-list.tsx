import type { LeaderboardRow } from "@semms/api";
import { formatNumber, formatXp } from "@semms/core";
import { Row, RowValue } from "@/components/ui/list";
import { OnlineAvatar } from "@/components/ui/online-avatar";

/** Server positions include registration-time tie breaking; never sort a single page locally. */
export function LeaderboardList({ rows, label, readOnly = false }: { rows: LeaderboardRow[]; label: string; readOnly?: boolean }) {
  return (
    <ol aria-label={label} className="leaderboard-rows">
      {rows.map((row, index) => (
        <li key={row.user_id} aria-current={row.is_me ? "true" : undefined}>
          <Row
            href={readOnly ? undefined : `/people/${row.user_id}`}
            highlight={row.is_me}
            lead={<>
              <span className="rank-number" data-top={row.rank <= 3 || undefined}><span className="sr-only">Rank </span>{formatNumber(row.rank)}</span>
              <OnlineAvatar name={row.display_name} path={row.avatar_path} size={40} online={row.online} eager={index < 10} priority={index < 3} />
            </>}
            title={row.is_me ? "You" : row.display_name}
            sub={row.faculty_name ?? undefined}
            trail={<RowValue strong>{formatXp(row.xp_total)}</RowValue>}
          />
        </li>
      ))}
    </ol>
  );
}
