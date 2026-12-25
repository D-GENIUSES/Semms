import type { ReactNode } from "react";

/** Compact page title for lecturer workspace routes. */
export function LecturerPageHeader({
  title,
  description,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="workspace-head">
      <div className="min-w-0">
        <h1>{title}</h1>
        {description ? <p>{description}</p> : null}
      </div>
      {actions ? <div className="workspace-head-actions">{actions}</div> : null}
    </div>
  );
}
