import type { Timestamp } from "firebase/firestore";

export function fmtDate(t?: Timestamp | null, withTime = false) {
  if (!t?.toDate) return "—";
  const d = t.toDate();
  return d.toLocaleString("en-IN", withTime
    ? { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }
    : { day: "numeric", month: "short", year: "numeric" });
}

export function timeAgo(t?: Timestamp | null) {
  if (!t?.toMillis) return "—";
  const s = Math.round((Date.now() - t.toMillis()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} d ago`;
  return fmtDate(t);
}

export const nf = (n: number) => n.toLocaleString("en-IN");
