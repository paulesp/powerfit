/**
 * Fechas en la zona horaria del negocio (Ecuador, UTC-5 sin horario de verano).
 * Las "claves de día" son strings 'YYYY-MM-DD' en hora de Ecuador.
 */
export const TZ = "America/Guayaquil";

const keyFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export const timeFmt = new Intl.DateTimeFormat("es-EC", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: TZ,
});

const DOW = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MON = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

export function ecDateKey(d: Date | string | number): string {
  return keyFmt.format(new Date(d));
}

export function todayKey(): string {
  return ecDateKey(new Date());
}

function parseKey(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return { y, m, d };
}

export function isDayKey(v: unknown): v is string {
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
}

export function addDays(key: string, n: number): string {
  const { y, m, d } = parseKey(key);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** 0 = domingo … 6 = sábado */
export function dayOfWeek(key: string): number {
  const { y, m, d } = parseKey(key);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** Límites [desde, hasta) del día, en ISO UTC. */
export function dayBounds(key: string) {
  return {
    from: new Date(`${key}T00:00:00-05:00`).toISOString(),
    to: new Date(`${addDays(key, 1)}T00:00:00-05:00`).toISOString(),
  };
}

/** Próximos `count` días de clases (lun–sáb) empezando hoy. */
export function upcomingDayKeys(count = 14): string[] {
  const out: string[] = [];
  let k = todayKey();
  while (out.length < count) {
    if (dayOfWeek(k) !== 0) out.push(k);
    k = addDays(k, 1);
  }
  return out;
}

export function dayLabel(key: string) {
  const { m, d } = parseKey(key);
  return { dow: DOW[dayOfWeek(key)], day: String(d), month: MON[m - 1] };
}

/** "viernes, 28 de agosto" */
export function longDay(key: string): string {
  const { y, m, d } = parseKey(key);
  return new Intl.DateTimeFormat("es-EC", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d, 12)));
}

export function fmtTime(iso: string): string {
  return timeFmt.format(new Date(iso));
}

/** Convierte fecha 'YYYY-MM-DD' + hora 'HH:MM' (hora de Ecuador) a ISO UTC. */
export function ecToIso(dayKey: string, hhmm: string): string {
  return new Date(`${dayKey}T${hhmm}:00-05:00`).toISOString();
}

/** Instante actual en ISO (helper para páginas del servidor). */
export function nowIso(): string {
  return new Date().toISOString();
}

/** Instante dentro de `n` días, en ISO. */
export function inDaysIso(n: number): string {
  return new Date(Date.now() + n * 86400000).toISOString();
}
