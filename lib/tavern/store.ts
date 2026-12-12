import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import {
  initialMenu,
  initialPricing,
  type MenuItem,
  menuVersion,
  type Pricing,
  replaceScreenshotMenu,
} from "./catalog";
import { diyVersion, initialDiyMaterials } from "./materials";
import type { CustomDrink, DiyCreation, Order } from "./orders";
import type { TableShareMatch, TableShareRequest } from "./table-share";

export type Draft = {
  id: string;
  customer: string;
  expiresAt: number;
  revision: number;
  cost: number;
  price: number;
  alcoholMl: number;
  tags: string[];
  custom: CustomDrink;
};

export type CustomerAccount = {
  id: string;
  username: string;
  passwordHash: string;
  gender: string;
  birthDate: string;
};

type CustomerSession = {
  customer: string;
  tokenHash: string;
  expiresAt: number;
};

export type Tavern = {
  menuVersion?: string;
  diyVersion?: string;
  menu: MenuItem[];
  pricing: Pricing;
  revision: number;
  orders: Order[];
  drafts: Draft[];
  creations: (DiyCreation & { customer: string })[];
  interests: { customer: string; text: string }[];
  tableShareRequests: TableShareRequest[];
  tableShareMatches: TableShareMatch[];
  accounts: CustomerAccount[];
  sessions: CustomerSession[];
};

const directory = join(process.cwd(), ".sentia");
const filename = join(directory, "tavern.json");

export function readTavern(): Tavern {
  if (existsSync(filename)) {
    const data = JSON.parse(readFileSync(filename, "utf8")) as Tavern;
    data.accounts ??= [];
    data.sessions ??= [];
    data.creations ??= [];
    data.interests ??= [];
    data.tableShareRequests ??= [];
    data.tableShareMatches ??= [];
    const pricing = data.pricing as Pricing & { minimum?: number };
    const previousMinimum = pricing.minimum ?? 0;
    pricing.diyPrice ??=
      previousMinimum > 0 ? previousMinimum : initialPricing.diyPrice;
    if (data.menuVersion !== menuVersion) {
      data.menu = replaceScreenshotMenu(data.menu);
      data.menuVersion = menuVersion;
    }
    if (data.diyVersion !== diyVersion) {
      const saved = data.pricing.materials;
      if (data.diyVersion === "ingredients-v1") {
        data.pricing.materials = initialDiyMaterials.map(
          (item) => saved.find((entry) => entry.id === item.id) ?? { ...item },
        );
      } else {
        const legacy = [...data.pricing.bases, ...data.pricing.mixers];
        data.pricing.materials = initialDiyMaterials.map((item) => {
          const old = legacy.find((entry) => entry.id === item.id);
          return old
            ? {
                ...item,
                referenceAmount: old.ml,
                referenceCost: old.cost,
                available: old.available,
                abv: old.abv,
              }
            : { ...item };
        });
        data.revision++;
        data.drafts = [];
      }
      data.diyVersion = diyVersion;
    }
    return data;
  }
  return {
    menuVersion,
    diyVersion,
    menu: structuredClone(initialMenu),
    pricing: structuredClone(initialPricing),
    revision: 0,
    orders: [],
    drafts: [],
    creations: [],
    interests: [],
    tableShareRequests: [],
    tableShareMatches: [],
    accounts: [],
    sessions: [],
  };
}

// 本地演示由一个 Next.js 进程写入。读、修改与原子替换在同一个同步步骤完成。
export function editTavern<T>(edit: (data: Tavern) => T): T {
  const data = readTavern();
  const result = edit(data);
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const temporary = `${filename}.tmp`;
  writeFileSync(temporary, JSON.stringify(data), { mode: 0o600 });
  renameSync(temporary, filename);
  return result;
}

function staffKey() {
  const configured = process.env.SENTIA_BAR_KEY?.trim();
  if (configured) return configured;
  const path = join(directory, "bar-key");
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  if (!existsSync(path)) {
    try {
      writeFileSync(path, `${randomBytes(9).toString("base64url")}\n`, {
        flag: "wx",
        mode: 0o600,
      });
    } catch (error) {
      if (
        !(error instanceof Error && "code" in error && error.code === "EEXIST")
      )
        throw error;
    }
  }
  return readFileSync(path, "utf8").trim();
}

function sameSecret(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function checkStaffKey(key: string) {
  return sameSecret(key, staffKey());
}

export function staffToken() {
  return createHmac("sha256", staffKey())
    .update("sentia-bar-session")
    .digest("hex");
}

export function isStaff(token?: string) {
  const expected = staffToken();
  return token ? sameSecret(token, expected) : false;
}
