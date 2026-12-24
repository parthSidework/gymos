const IST_TIME_ZONE = "Asia/Kolkata";

export function getISTDateParts(date: Date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value])
  );

  return {
    year: Number(values.year),
    month: Number(values.month) - 1,
    day: Number(values.day),
  };
}

export function getISTDateString(date: Date = new Date()) {
  const { year, month, day } = getISTDateParts(date);

  return [
    year,
    String(month + 1).padStart(2, "0"),
    String(day).padStart(2, "0"),
  ].join("-");
}

export function getISTMonthDateString(
  monthOffset: number = 0,
  date: Date = new Date()
) {
  const { year, month } = getISTDateParts(date);

  return new Date(
    Date.UTC(year, month + monthOffset, 1)
  )
    .toISOString()
    .slice(0, 10);
}