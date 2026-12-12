import type { Ingredient, MenuItem, Pricing } from "./catalog";
import type { DiyMaterial, RecipeLine } from "./materials";
import type { CustomDrink, GuestOrder, Order, OrderItem } from "./orders";

type GuestIngredient = Pick<
  Ingredient,
  "id" | "label" | "ml" | "available" | "color"
>;
export type BuildOptions = {
  diyPrice: Pricing["diyPrice"];
  materials: Omit<DiyMaterial, "referenceCost">[];
  bases: GuestIngredient[];
  mixers: GuestIngredient[];
  glasses: Pricing["glasses"];
  ice: string[];
  garnishes: string[];
};

export type GuestView = {
  menu: MenuItem[];
  options: BuildOptions;
  orders: GuestOrder[];
};
export type BarView = {
  menu: MenuItem[];
  pricing: Pricing;
  orders: (Pick<Order, "id" | "table" | "placedAt" | "status"> & {
    items: Pick<OrderItem, "id" | "name" | "price" | "cost" | "custom">[];
  })[];
  tableOrigin: string;
};

export type QuotedDrink = {
  id: string;
  price: number;
  custom: CustomDrink;
  cost?: number;
  breakdown?: RecipeLine[];
  extras?: { label: string; cost: number }[];
};

export async function tavernApi<T>(
  query = "",
  action?: Record<string, unknown>,
): Promise<T> {
  const response = await fetch(
    `/api/tavern${query}`,
    action && {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(action),
    },
  );
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || "请求失败，请重试。");
  return data as T;
}
