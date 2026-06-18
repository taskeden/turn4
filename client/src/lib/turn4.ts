/** Frontend Turn4 helpers + brand asset references. */

export const LOGO_URL = "/manus-storage/logo_mark_813848eb.png";
export const HERO_BG_URL = "/manus-storage/hero_bg_e2b02f69.png";

/** Convert a stored image key into a servable URL. */
export function storageUrl(key?: string | null): string | null {
  if (!key) return null;
  if (key.startsWith("/manus-storage/") || key.startsWith("http")) return key;
  return `/manus-storage/${key}`;
}

export function initials(name?: string | null): string {
  if (!name) return "T4";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function timeAgo(date: Date | string | number): string {
  const d = new Date(date).getTime();
  const diff = Date.now() - d;
  const s = Math.floor(diff / 1000);
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function formatEventDate(date: Date | string | number): string {
  return new Date(date).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function countdownParts(target: Date | string | number) {
  const diff = Math.max(0, new Date(target).getTime() - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, done: diff === 0 };
}
