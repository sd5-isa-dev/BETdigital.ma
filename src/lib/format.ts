const RELATIVE_UNITS: { limit: number; divisor: number; unit: Intl.RelativeTimeFormatUnit }[] = [
  { limit: 60, divisor: 1, unit: "second" },
  { limit: 3600, divisor: 60, unit: "minute" },
  { limit: 86400, divisor: 3600, unit: "hour" },
  { limit: 604800, divisor: 86400, unit: "day" },
  { limit: 2629800, divisor: 604800, unit: "week" },
  { limit: 31557600, divisor: 2629800, unit: "month" },
  { limit: Infinity, divisor: 31557600, unit: "year" },
];

const relativeFormatter = new Intl.RelativeTimeFormat("fr", { numeric: "auto" });

/** "il y a 5 min" / "il y a 2 h" / "hier" / "il y a 4 jours" */
export function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate);
  const seconds = (Date.now() - date.getTime()) / 1000;

  if (seconds < 5) return "à l'instant";

  for (const { limit, divisor, unit } of RELATIVE_UNITS) {
    if (seconds < limit) {
      const value = Math.floor(seconds / divisor);
      return relativeFormatter.format(-value, unit);
    }
  }
  return relativeFormatter.format(-Math.floor(seconds / 31557600), "year");
}

const dateFormatter = new Intl.DateTimeFormat("fr-FR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

/** "20 Janv. 2024" */
export function formatDate(isoDate: string | null): string {
  if (!isoDate) return "—";
  return dateFormatter.format(new Date(isoDate));
}

const shortDateFormatter = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short" });

/** "20 JANV." — used for the compact "Échéances à venir" list */
export function formatShortDate(isoDate: string | null): { day: string; month: string } {
  if (!isoDate) return { day: "--", month: "--" };
  const parts = shortDateFormatter.formatToParts(new Date(isoDate));
  const day = parts.find((p) => p.type === "day")?.value ?? "--";
  const month = (parts.find((p) => p.type === "month")?.value ?? "--").replace(".", "").toUpperCase();
  return { day, month };
}

/** 42.6 Go / 200 Go — bytes are stored, UI speaks Go (GB) throughout. */
export function bytesToGo(bytes: number): number {
  return bytes / 1024 ** 3;
}

export function formatGo(bytes: number, fractionDigits = 1): string {
  return `${bytesToGo(bytes).toFixed(fractionDigits)} Go`;
}

/** 3.2 Mo / 8.7 Mo — file rows are typically small enough to read in Mo. */
export function formatFileSize(bytes: number): string {
  if (bytes <= 0) return "—";
  const mb = bytes / 1024 ** 2;
  if (mb < 1) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  if (mb < 1024) return `${mb.toFixed(1)} Mo`;
  return `${(mb / 1024).toFixed(1)} Go`;
}

/** "Amine El K." -> "A" — used for avatar fallbacks */
export function initialsOf(name: string | null | undefined): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return (parts[0]?.[0] ?? "?").toUpperCase();
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("fr-FR").format(value);
}
