import { drinks } from "./drinks";
import type { Answers } from "./types";
export function candidates(answers: Answers, excluded: string[]) {
  return drinks.filter(
    (d) =>
      d.strength === answers.strength &&
      d.tasteTags.includes(answers.taste) &&
      !excluded.includes(d.id),
  );
}
// 相对强度是依据现有单杯配方的粗略分组，不表示精确酒精度。
const light = new Set([
  "01",
  "08",
  "09",
  "10",
  "11",
  "12",
  "13",
  "15",
  "17",
  "18",
  "19",
  "21",
  "22",
  "23",
  "29",
]);
const strong = new Set([
  "02",
  "03",
  "04",
  "05",
  "06",
  "14",
  "16",
  "24",
  "25",
  "27",
  "28",
  "30",
]);
function level(id: string) {
  const number = id.slice(0, 2);
  return light.has(number) ? 0 : strong.has(number) ? 2 : 1;
}
export function fallbackDrinks(answers: Answers, excluded: string[] = []) {
  const wanted =
    answers.strength === "轻一点" ? 0 : answers.strength === "浓郁一点" ? 2 : 1;
  const scene = ["刚下班／刚放学", "工作／学习中"].includes(answers.context)
    ? 0
    : ["休息放空", "宅家独处"].includes(answers.context)
      ? 2
      : ["开心", "想庆祝"].includes(answers.mood)
        ? 2
        : 1;
  const previouslyShown = new Set(excluded.map((id) => id.slice(0, 2)));
  return drinks
    .filter((d) => d.strength === answers.strength)
    .sort((a, b) => {
      const score = (id: string, match: boolean) =>
        (previouslyShown.has(id.slice(0, 2)) ? -100 : 0) +
        (match ? 20 : 0) -
        Math.abs(level(id) - wanted) * 5 -
        Math.abs(level(id) - scene);
      return (
        score(b.id, b.tasteTags.includes(answers.taste)) -
        score(a.id, a.tasteTags.includes(answers.taste))
      );
    })
    .slice(0, 3);
}
