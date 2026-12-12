import type { Preference } from "./orders";

export const chatOptions = {
  mood: ["挺开心", "想放松", "有点累", "想庆祝", "平常的一天"],
  taste: ["清爽有气泡", "酸甜平衡", "果香浓一点", "微苦草本", "都可以"],
  strength: ["酒感轻一点", "酒感适中", "酒感明显", "你来决定"],
} as const;

export type ChatStep = keyof typeof chatOptions;
export type ChatChoices = Partial<Record<ChatStep, string>>;
export type ChatTurn = { role: "assistant" | "user"; text: string };

export type ChatReply = {
  message: string;
  items: Preference["items"];
  next: ChatStep | null;
  source: "ai" | "local";
  savedInterests?: string[];
};

export const chatGreeting = "来啦，坐。今天过得怎么样？";

export const moodReplies: Record<(typeof chatOptions.mood)[number], string> = {
  挺开心: "哟，有好事？想聊我听着。想挑酒的话，你偏爱哪种味道？",
  想放松: "那就慢慢坐。今天想喝点清爽的，还是带点果香的？",
  有点累: "嗯，先歇会儿。想说说今天的事也行，想翻酒单也行。",
  想庆祝: "好事啊！想用带气泡的碰个杯，还是挑点别的？",
  平常的一天: "嗯，那就随意点。你平时喝东西，喜欢酸一点还是甜一点？",
};

export const tasteReplies: Record<(typeof chatOptions.taste)[number], string> =
  {
    清爽有气泡: "行，找带气泡的。你喜欢酒味淡一点，还是能喝出基酒的味道？",
    酸甜平衡: "酸甜都留一点。酒味呢，轻些还是明显些？",
    果香浓一点: "果香浓点，记下了。想让果味唱主角，还是也想尝到点酒香？",
    微苦草本: "微苦、带草本香，我知道往哪儿找了。酒感要重些吗？",
    都可以: "那味道我来挑。酒感你有偏好吗？",
  };
