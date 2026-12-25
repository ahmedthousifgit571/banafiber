import type { ReactNode } from "react";
/** Highlights [blanks] in the content file so none goes live by accident. */
export function Blank({ children }: { children: string }): ReactNode {
  return children.split(/(\[[^\]]+\])/).map((t, i) => (t.startsWith("[") ? <mark key={i} className="blank">{t.slice(1, -1)}</mark> : t));
}
