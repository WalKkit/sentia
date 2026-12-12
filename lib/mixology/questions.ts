import { contexts, moods, strengths, tastes } from "./types";
export const questions = [
  { key: "mood", title: "今天的心情如何？", options: moods },
  { key: "context", title: "此刻的你，更接近哪种状态？", options: contexts },
  { key: "taste", title: "今天最想要哪种口感？", options: tastes },
  {
    key: "strength",
    title: "今天想来点什么强度？",
    options: strengths.filter((value) => value !== "无酒精"),
  },
] as const;
