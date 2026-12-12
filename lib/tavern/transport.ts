import type { Ingredient, MenuItem, Pricing } from "./catalog";
import type { DiyMaterial, RecipeLine } from "./materials";
import type {
  CustomDrink,
  DiyCreation,
  GuestOrder,
  Order,
  OrderItem,
} from "./orders";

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
  creations: DiyCreation[];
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

export class TavernRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export async function tavernApi<T>(
  query = "",
  action?: Record<string, unknown>,
  username?: string,
): Promise<T> {
  const headers = new Headers();
  if (username) headers.set("X-Sentia-Account", username);
  if (action) headers.set("Content-Type", "application/json");
  const response = await fetch(`/api/tavern${query}`, {
    headers,
    method: action ? "POST" : "GET",
    body: action ? JSON.stringify(action) : undefined,
    keepalive: action?.action === "start-diy-photo",
  });
  const data = await response.json();
  if (!response.ok)
    throw new TavernRequestError(
      data.message || "请求失败，请重试。",
      response.status,
    );
  return data as T;
}
