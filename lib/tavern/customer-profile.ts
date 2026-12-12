export const customerGenders = [
  "女性",
  "男性",
  "非二元",
  "其他",
  "不便透露",
] as const;

export function isAdultBirthDate(birthDate: string, now = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return false;
  const date = new Date(birthDate);
  if (
    birthDate.startsWith("0000") ||
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== birthDate
  )
    return false;

  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = parts.find((part) => part.type === "month")?.value;
  const day = parts.find((part) => part.type === "day")?.value;
  return birthDate <= `${year - 18}-${month}-${day}`;
}
