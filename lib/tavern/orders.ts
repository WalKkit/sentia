import type { Build, MenuItem } from "./catalog";
import type { RecipeLine } from "./materials";

export const orderLabels = {
  pending: "待吧台确认",
  accepted: "调制中",
  served: "已出品",
  cancelled: "已取消",
} as const;

export type Status = keyof typeof orderLabels;
export type Rating = {
  score: number;
  tags: string[];
  note: string;
  at: string;
};
export type Review =
  | {
      score: number;
      name: string;
      comment: string;
      suggestion?: string;
      source: "ai" | "local";
    }
  | { name: string; source: "manual" };
export type CustomDrink = {
  build: Build;
  recipe: string;
  review: Review;
  color: string;
  lines?: Omit<RecipeLine, "cost">[];
  method?: string;
  warnings?: string[];
  abv?: number;
};

export type DiyPhotoStatus = "pending" | "ready" | "failed";

export type DiyCreation = {
  id: string;
  createdAt: string;
  name: string;
  recipe: string;
  serving: Pick<Build, "glass" | "ice" | "garnish">;
  method?: string;
  photo?: DiyPhotoStatus;
};

export function diyCreation(
  id: string,
  drink: CustomDrink,
  createdAt: string,
): DiyCreation {
  const { glass, ice, garnish } = drink.build;
  return {
    id,
    createdAt,
    name: drink.review.name,
    recipe: drink.recipe,
    serving: { glass, ice, garnish },
    method: drink.method,
  };
}

export type OrderItem = {
  id: string;
  kind: "menu" | "custom";
  menuId?: string;
  drinker: string;
  claimCode?: string;
  name: string;
  image?: string;
  tags: string[];
  price: number;
  cost?: number;
  alcoholMl: number | null;
  custom?: CustomDrink;
  creationId?: string;
  rating?: Rating;
  consumed?: number;
};

export type Order = {
  id: string;
  requestId: string;
  customer: string;
  table: string;
  placedAt: string;
  servedAt?: string;
  status: Status;
  items: OrderItem[];
};

export type GuestItem = Omit<OrderItem, "drinker" | "cost"> & { mine: boolean };
export type GuestOrder = Omit<Order, "customer" | "requestId" | "items"> & {
  total: number;
  items: GuestItem[];
};

export type Preference = {
  profile: string;
  items: { id: string; reason: string }[];
  source: "ai" | "local";
  count: number;
};

export type Tasting = Pick<OrderItem, "name" | "tags" | "menuId"> & {
  rating: Rating;
};

export function recentTastings(orders: Order[], customer: string): Tasting[] {
  return guestOrders(orders, customer)
    .flatMap((order) => order.items)
    .flatMap(({ mine, rating, name, menuId, tags }) =>
      mine && rating ? [{ name, menuId, tags, rating }] : [],
    )
    .sort((a, b) => b.rating.at.localeCompare(a.rating.at))
    .slice(0, 24);
}

export function guestOrders(orders: Order[], customer: string): GuestOrder[] {
  return orders
    .filter(
      (order) =>
        order.customer === customer ||
        order.items.some((item) => item.drinker === customer),
    )
    .map((order) => ({
      id: order.id,
      table: order.table,
      placedAt: order.placedAt,
      servedAt: order.servedAt,
      status: order.status,
      total: (order.customer === customer
        ? order.items
        : order.items.filter((item) => item.drinker === customer)
      ).reduce((sum, item) => sum + item.price, 0),
      items: order.items
        .filter(
          (item) => order.customer === customer || item.drinker === customer,
        )
        .map(({ drinker, claimCode, cost: _cost, ...item }) => ({
          ...item,
          ...(drinker === customer
            ? { claimCode }
            : { rating: undefined, consumed: undefined }),
          mine: drinker === customer,
        })),
    }))
    .reverse();
}

export function moveOrder(order: Order, next: Status, at: string) {
  if (
    (order.status === "pending" &&
      (next === "accepted" || next === "cancelled")) ||
    (order.status === "accepted" && (next === "served" || next === "cancelled"))
  ) {
    order.status = next;
    if (next === "served") order.servedAt = at;
    return;
  }
  if (order.status !== next) throw new Error("该订单已更新，请刷新后重试。");
}

export function localPreference(
  menu: MenuItem[],
  tastings: Tasting[],
  cue: string,
  drinkPreferences: string[] = [],
): Preference {
  const weights = new Map<string, number>();
  const add = (tag: string, weight: number) =>
    weights.set(tag, (weights.get(tag) ?? 0) + weight);
  const addCue = (text: string, strength: number) => {
    for (const phrase of text.split(/[、，,。；;]/u)) {
      const direction =
        /不(?:太|怎么)?(?:喜欢|爱|想喝|喝|要)|受不了|别(?:太|喝|要)/u.test(
          phrase,
        )
          ? -1
          : 1;
      const weight = direction * strength;
      if (
        /不(要|喜欢|想喝)?太?甜|太甜|低甜|少甜|别太甜|少糖|低糖/u.test(phrase)
      )
        add("偏甜", -4 * strength);
      else if (/偏甜|微甜|甜一点|甜味|甜的/u.test(phrase))
        add("偏甜", 3 * weight);
      if (/太酸|少酸|不酸/u.test(phrase)) add("偏酸", -3 * strength);
      else if (/偏酸|微酸|酸一点|酸味|酸的/u.test(phrase))
        add("偏酸", 3 * weight);
      if (/酸甜平衡/u.test(phrase)) {
        add("偏甜", weight);
        add("偏酸", weight);
      }
      if (/清爽|清淡/u.test(phrase)) add("清爽清淡", 3 * weight);
      if (/气泡|起泡/u.test(phrase)) add("气泡", 3 * weight);
      if (/果香/u.test(phrase)) add("果香浓郁", 3 * weight);
      if (/微苦|偏苦|苦味|苦一点|太苦/u.test(phrase))
        add("偏苦", /太苦/u.test(phrase) ? -3 * strength : 2 * weight);
      if (/轻一点|酒感太强|低度/u.test(phrase)) add("酒感明显", -4 * strength);
      if (/酒香|酒感明显|浓烈/u.test(phrase)) add("酒感明显", 2 * weight);
    }
  };
  for (const item of tastings) {
    for (const tag of item.tags) add(tag, item.rating.score - 3);
    addCue([...item.rating.tags, item.rating.note].join("，"), 1);
  }
  for (const text of drinkPreferences) addCue(text, 2);
  const likes = [...weights]
    .filter(([, weight]) => weight > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([tag]) => tag);
  const dislikes = [...weights]
    .filter(([, weight]) => weight < 0)
    .sort((a, b) => a[1] - b[1])
    .slice(0, 2)
    .map(([tag]) => tag);
  const profile =
    !tastings.length && !drinkPreferences.length
      ? "和森夏聊聊你平时爱喝什么，或在历史订单里给喝过的酒打个分。"
      : [
          ...(likes.length ? [`偏好${likes.join("、")}`] : []),
          ...(dislikes.length ? [`减少推荐${dislikes.join("、")}风味`] : []),
        ].join("，") ||
        drinkPreferences.at(-1) ||
        "已记下你的评价，更多反馈会让偏好更清楚。";
  addCue(cue, 3);
  const score = (item: MenuItem) =>
    item.tags.reduce((sum, tag) => sum + (weights.get(tag) ?? 0), 0);
  return {
    profile,
    source: "local",
    count: tastings.length,
    items: menu
      .filter((item) => item.available)
      .sort((a, b) => score(b) - score(a))
      .slice(0, 3)
      .map((item) => ({
        id: item.id,
        reason: `${item.flavor}${item.tags.some((tag) => (weights.get(tag) ?? 0) > 0) ? "，贴近你想找的风味" : ""}。`,
      })),
  };
}

export function monthlyIntake(orders: GuestOrder[], month: string) {
  const time = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const records = orders.flatMap((order) => {
    if (order.status !== "served" || !order.servedAt) return [];
    const day = time.format(new Date(order.servedAt));
    if (!day.startsWith(month)) return [];
    return order.items.flatMap((item) =>
      item.mine && item.consumed !== undefined && item.consumed > 0
        ? [{ day, item, portions: item.consumed }]
        : [],
    );
  });
  return {
    portions: records.reduce((sum, row) => sum + row.portions, 0),
    grams: records.reduce(
      (sum, row) => sum + (row.item.alcoholMl ?? 0) * row.portions * 0.789,
      0,
    ),
    unknown: records.filter((row) => row.item.alcoholMl === null).length,
    days: new Set(records.map((row) => row.day)).size,
    records,
  };
}
