const HOUR_MS = 3_600_000;

export function localTime(ms: number, timeZone: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(ms)
      .map((part) => [part.type, part.value]),
  );

  return {
    day: `${parts.year}-${parts.month}-${parts.day}`,
    hour: Number(parts.hour),
    msIntoHour:
      Number(parts.minute) * 60_000 + Number(parts.second) * 1000 + (ms % 1000),
  };
}

// Cuts a time span at every local hour, which also cuts it at midnight
export function splitByHour(from: number, to: number, timeZone: string) {
  const slices: { day: string; hour: number; ms: number }[] = [];
  let start = from;

  while (start < to) {
    const { day, hour, msIntoHour } = localTime(start, timeZone);
    const end = Math.min(to, start + HOUR_MS - msIntoHour);
    slices.push({ day, hour, ms: end - start });
    start = end;
  }

  return slices;
}
