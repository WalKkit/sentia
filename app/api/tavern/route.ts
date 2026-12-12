import { randomBytes, randomUUID } from "node:crypto";
import { networkInterfaces } from "node:os";
import { after, type NextRequest, NextResponse } from "next/server";
import QRCode from "qrcode";
import { readInput } from "@/lib/requesty/http";
import {
  chatWithHost,
  reviewBuild,
  suggestRecipe,
  tavernPreference,
} from "@/lib/tavern/ai";
import {
  type Build,
  feedbackTags,
  garnishOptions,
  glassOptions,
  iceOptions,
  quoteBuild,
  tables,
} from "@/lib/tavern/catalog";
import { chatOptions } from "@/lib/tavern/chat";
import {
  customerCookie,
  customerSessionSeconds,
  endCustomerSession,
  getCustomer,
  startCustomerSession,
} from "@/lib/tavern/customer-auth";
import {
  customerGenders,
  isAdultBirthDate,
} from "@/lib/tavern/customer-profile";
import { DiyError, drinkNameLimit } from "@/lib/tavern/diy";
import {
  finishDiyPhoto,
  readDiyPhoto,
  startDiyPhoto,
} from "@/lib/tavern/diy-photos";
import {
  chatProfileEntries,
  type InterestProfile,
  interestLength,
  isDrinkPreference,
} from "@/lib/tavern/interests";
import type { RecipeAmount } from "@/lib/tavern/materials";
import {
  diyCreation,
  guestOrders,
  localPreference,
  moveOrder,
  type OrderItem,
  recentTastings,
  type Status,
} from "@/lib/tavern/orders";
import {
  checkStaffKey,
  editTavern,
  isStaff,
  readTavern,
  staffToken,
  type Tavern,
} from "@/lib/tavern/store";

const staffCookie = "sentia_staff";
const noCache = { "Cache-Control": "no-store" };
const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
class InputError extends Error {}

function invalid(message = "请检查输入后重试。"): never {
  throw new InputError(message);
}

function obj(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) invalid();
  return value as Record<string, unknown>;
}

function short(value: unknown, max: number) {
  if (typeof value !== "string" || value.length > max) invalid();
  return value.trim();
}

function integer(value: unknown, min: number, max: number) {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < min ||
    value > max
  )
    invalid();
  return value;
}

function numberWithin(value: unknown, min: number, max: number) {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < min ||
    value > max
  )
    invalid();
  return value;
}

function oneOf<T extends string>(value: unknown, choices: readonly T[]): T {
  const selected = choices.find((option) => option === value);
  if (selected === undefined) invalid();
  return selected;
}

function respond(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: noCache });
}

function signInRequired() {
  return respond({ message: "请先登录酒馆账号。" }, 401);
}

function matchesAccount(request: NextRequest, username: string) {
  const expected = request.headers.get("x-sentia-account");
  return !expected || expected === username;
}

function fail(error: unknown) {
  if (
    error instanceof InputError ||
    error instanceof DiyError ||
    (error instanceof Error &&
      (error.message === "INVALID_INPUT" ||
        /^(有材料|当前杯型|该订单已更新)/.test(error.message)))
  ) {
    return respond(
      {
        message:
          error instanceof InputError || error.message !== "INVALID_INPUT"
            ? error.message
            : "请检查输入后重试。",
      },
      400,
    );
  }
  console.error("Sentia 酒馆请求失败", error);
  return respond({ message: "酒馆服务暂时不可用，请重试。" }, 500);
}

function tableOrigin(request: NextRequest) {
  const configured = process.env.SENTIA_TABLE_ORIGIN?.trim();
  if (configured) return new URL(configured).origin;
  const requested = request.headers.get("host");
  const url = new URL(request.nextUrl.origin);
  if (requested && /^[\w.:[\]-]+$/.test(requested)) url.host = requested;
  if (["localhost", "127.0.0.1", "0.0.0.0"].includes(url.hostname)) {
    const addresses = Object.values(networkInterfaces())
      .flat()
      .filter(
        (address) => address && address.family === "IPv4" && !address.internal,
      );
    const lan = addresses.find(
      (address) =>
        address &&
        /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(address.address),
    );
    if (lan) url.hostname = lan.address;
  }
  return url.origin;
}

function guestView(tavern: Tavern, customer: string) {
  const { pricing } = tavern;
  const creations = tavern.creations
    .filter((entry) => entry.customer === customer)
    .map(({ customer: _customer, photoTask: _photoTask, ...entry }) => entry);
  const known = new Set(creations.map((entry) => entry.id));
  for (const order of tavern.orders) {
    if (order.customer !== customer) continue;
    for (const item of order.items) {
      if (!item.custom || (item.creationId && known.has(item.creationId)))
        continue;
      const entry = diyCreation(item.id, item.custom, order.placedAt);
      creations.push({ ...entry, name: item.name });
    }
  }
  const ingredient = ({
    id,
    label,
    ml,
    color,
    available,
  }: Tavern["pricing"]["bases"][number]) => ({
    id,
    label,
    ml,
    color,
    available,
  });
  return {
    menu: tavern.menu.filter((item) => item.available),
    options: {
      diyPrice: pricing.diyPrice,
      materials: pricing.materials.map(
        ({ referenceCost: _cost, ...item }) => item,
      ),
      bases: pricing.bases.map(ingredient),
      mixers: pricing.mixers.map(ingredient),
      glasses: pricing.glasses,
      ice: iceOptions.filter((name) => pricing.ice[name] !== null),
      garnishes: garnishOptions.filter(
        (name) => pricing.garnishes[name] !== null,
      ),
    },
    orders: guestOrders(tavern.orders, customer),
    creations: creations.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
}

function customerInterests(tavern: Tavern, customer: string) {
  return tavern.interests
    .filter((entry) => entry.customer === customer)
    .map((entry) => entry.text);
}

function interestProfile(tavern: Tavern, customer: string): InterestProfile {
  const interests = customerInterests(tavern, customer);
  return {
    interests,
    taste: localPreference(
      tavern.menu,
      recentTastings(tavern.orders, customer),
      "",
      interests.filter(isDrinkPreference).slice(-12),
    ).profile,
  };
}

function session(
  request: NextRequest,
  response: NextResponse,
  name: string,
  value: string,
  maxAge: number,
) {
  const secure =
    request.nextUrl.protocol === "https:" ||
    request.headers.get("x-forwarded-proto") === "https";
  response.cookies.set(name, value, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge,
  });
  return response;
}

export async function GET(request: NextRequest) {
  try {
    const kind = request.nextUrl.searchParams.get("view");
    if (
      kind &&
      !["qr", "bar", "customer", "profile", "guest", "diy-photo"].includes(kind)
    )
      return respond({ message: "该页面入口已停用。" }, 404);
    if (kind === "qr" || kind === "bar") {
      if (!isStaff(request.cookies.get(staffCookie)?.value))
        return respond({ message: "请先登录吧台。" }, 401);
      if (kind === "qr") {
        const table = oneOf(request.nextUrl.searchParams.get("table"), tables);
        const svg = await QRCode.toString(
          `${tableOrigin(request)}/table/${table}`,
          {
            type: "svg",
            margin: 2,
            width: 240,
            errorCorrectionLevel: "M",
          },
        );
        return new NextResponse(svg, {
          headers: { ...noCache, "Content-Type": "image/svg+xml" },
        });
      }
      const { menu, pricing, orders } = readTavern();
      return respond({
        menu,
        pricing,
        orders: orders.map(({ id, table, placedAt, status, items }) => ({
          id,
          table,
          placedAt,
          status,
          items: items.map(({ id: itemId, name, price, cost, custom }) => ({
            id: itemId,
            name,
            price,
            cost,
            custom,
          })),
        })),
        tableOrigin: tableOrigin(request),
      });
    }
    const token = request.cookies.get(customerCookie)?.value;
    if (!token)
      return kind === "customer"
        ? respond({ username: null })
        : signInRequired();
    const data = readTavern();
    const account = getCustomer(data, token);
    if (kind === "customer")
      return respond({ username: account?.username ?? null });
    if (!account || !matchesAccount(request, account.username))
      return signInRequired();
    if (kind === "diy-photo") {
      const id = request.nextUrl.searchParams.get("id") ?? "";
      const photo = uuid.test(id)
        ? await readDiyPhoto(data, account.id, id)
        : undefined;
      return photo
        ? new NextResponse(photo.bytes, {
            headers: { ...noCache, "Content-Type": photo.mime },
          })
        : respond({ message: "这张照片无法查看。" }, 404);
    }
    return respond(
      kind === "profile"
        ? interestProfile(data, account.id)
        : guestView(data, account.id),
    );
  } catch (error) {
    return fail(error);
  }
}

function buildInput(input: unknown): Build {
  const raw = obj(input);
  if (
    raw.ingredients !== undefined &&
    (!Array.isArray(raw.ingredients) || raw.ingredients.length > 10)
  )
    invalid("最多选择 10 种材料。");
  return {
    ingredients:
      raw.ingredients === undefined
        ? undefined
        : (raw.ingredients as unknown[]).map((id) => short(id, 60)),
    base: short(raw.base ?? "", 30),
    mixer: short(raw.mixer ?? "", 30),
    glass: oneOf(raw.glass, glassOptions),
    ice: oneOf(raw.ice, iceOptions),
    garnish: oneOf(raw.garnish, garnishOptions),
  };
}

function recipeAmounts(input: unknown): RecipeAmount[] {
  if (!Array.isArray(input) || input.length < 1 || input.length > 10)
    invalid("请选择 1–10 种材料并填写用量。");
  return input.map((entry) => {
    const { id, amount } = obj(entry);
    return { id: short(id, 60), amount: numberWithin(amount, 0, 500) };
  });
}

function updateBar(action: string, input: Record<string, unknown>) {
  return editTavern((data) => {
    if (action === "status") {
      const next = oneOf<Status>(input.status, [
        "accepted",
        "served",
        "cancelled",
      ]);
      const order = data.orders.find((entry) => entry.id === input.id);
      if (!order) invalid("订单不存在。");
      moveOrder(order, next, new Date().toISOString());
    } else if (action === "menu") {
      const drink = data.menu.find((entry) => entry.id === input.id);
      if (!drink || typeof input.available !== "boolean") invalid();
      drink.price = integer(input.price, 100, 100_000);
      drink.available = input.available;
      drink.alcoholMl =
        input.alcoholMl === null ? null : numberWithin(input.alcoholMl, 0, 100);
    } else if (action === "pricing") {
      const price = integer(input.diyPrice ?? input.minimum, 0, 100_000);
      if (data.pricing.diyPrice !== price) {
        data.pricing.diyPrice = price;
        data.revision++;
      }
    } else if (action === "ingredient") {
      const group = oneOf(input.group, ["bases", "mixers"]);
      const ingredient = data.pricing[group].find(
        (entry) => entry.id === input.id,
      );
      if (!ingredient || typeof input.available !== "boolean") invalid();
      ingredient.cost = integer(input.cost, 0, 50_000);
      ingredient.available = input.available;
      ingredient.abv = numberWithin(input.abv, 0, 80);
      data.revision++;
      const current = data.pricing.materials.find(
        (item) => item.id === ingredient.id,
      );
      if (current) {
        current.referenceAmount = ingredient.ml;
        current.referenceCost = ingredient.cost;
        current.available = ingredient.available;
        current.abv = ingredient.abv;
      }
    } else if (action === "diy-material") {
      const item = data.pricing.materials.find(
        (entry) => entry.id === input.id,
      );
      if (!item || typeof input.available !== "boolean") invalid();
      item.referenceCost = integer(input.cost, 0, 50_000);
      item.abv = numberWithin(input.abv, 0, 80);
      if (item.group !== "base" && item.group !== "flavor" && item.abv !== 0)
        invalid("此材料按无酒精原料管理。");
      item.available = input.available;
      const old = [...data.pricing.bases, ...data.pricing.mixers].find(
        (entry) => entry.id === item.id,
      );
      if (old) {
        old.cost = Math.round(
          (item.referenceCost * old.ml) / item.referenceAmount,
        );
        old.available = item.available;
        old.abv = item.abv;
      }
      data.revision++;
    } else if (action === "material") {
      const group = oneOf(input.group, ["glasses", "ice", "garnishes"]);
      if (group === "glasses") {
        if (typeof input.available !== "boolean") invalid();
        data.pricing.glasses[oneOf(input.id, glassOptions)] = input.available;
      } else if (group === "ice") {
        data.pricing.ice[oneOf(input.id, iceOptions)] =
          input.cost === null ? null : integer(input.cost, 0, 50_000);
        data.pricing.ice.不放 = 0;
      } else {
        data.pricing.garnishes[oneOf(input.id, garnishOptions)] =
          input.cost === null ? null : integer(input.cost, 0, 50_000);
        data.pricing.garnishes.不放 = 0;
      }
      data.revision++;
    } else invalid();
    return { ok: true };
  });
}

function customDrinkName(value: unknown) {
  const name = short(value === undefined ? "" : value, drinkNameLimit);
  if (/[\r\n]/.test(name)) invalid("酒名请写在一行内。");
  return name;
}

function placeOrder(input: Record<string, unknown>, customer: string) {
  const table = oneOf(input.table, tables);
  const requestId = short(input.requestId, 36);
  if (!uuid.test(requestId)) invalid();
  const lines = input.lines;
  if (!Array.isArray(lines) || !lines.length || lines.length > 12)
    invalid("请先选择饮品。");
  return editTavern((data) => {
    const previous = data.orders.find(
      (order) => order.customer === customer && order.requestId === requestId,
    );
    if (previous) return { id: previous.id };
    const items: OrderItem[] = [];
    const usedDrafts = new Set<string>();
    for (const raw of lines) {
      const line = obj(raw);
      if (line.kind === "menu") {
        const drink = data.menu.find(
          (entry) => entry.id === line.id && entry.available,
        );
        if (!drink) invalid("有酒款已售罄，请刷新酒单。");
        if (drink.price !== line.price)
          invalid("有酒款价格已更新，请从酒单重新加入。");
        const count = integer(line.quantity, 1, 12);
        for (let i = 0; i < count; i++) {
          items.push({
            id: randomUUID(),
            drinker: customer,
            claimCode: randomBytes(16).toString("hex"),
            kind: "menu",
            menuId: drink.id,
            name: drink.name,
            image: drink.image,
            tags: drink.tags,
            price: drink.price,
            alcoholMl: drink.alcoholMl,
          });
        }
      } else if (line.kind === "custom") {
        const draft = data.drafts.find(
          (entry) => entry.id === line.id && entry.customer === customer,
        );
        if (
          !draft ||
          draft.expiresAt <= Date.now() ||
          draft.revision !== data.revision ||
          draft.price !== data.pricing.diyPrice ||
          usedDrafts.has(draft.id)
        )
          invalid("自调配方已失效，请在调配台重新完成后加入点单。");
        const name =
          customDrinkName(line.customName) || draft.custom.review.name;
        const creation = data.creations.find(
          (entry) => entry.id === draft.id && entry.customer === customer,
        );
        if (creation) creation.name = name;
        usedDrafts.add(draft.id);
        items.push({
          id: randomUUID(),
          drinker: customer,
          claimCode: randomBytes(16).toString("hex"),
          kind: "custom",
          creationId: draft.id,
          name,
          tags: draft.tags,
          price: draft.price,
          cost: draft.cost,
          alcoholMl: draft.alcoholMl,
          custom: {
            ...draft.custom,
            review: { ...draft.custom.review, name },
          },
        });
      } else invalid();
    }
    if (items.length > 12) invalid("一笔订单最多提交 12 杯。");
    data.drafts = data.drafts.filter(
      (entry) => !usedDrafts.has(entry.id) && entry.expiresAt > Date.now(),
    );
    const id = randomUUID();
    data.orders.push({
      id,
      table,
      requestId,
      customer,
      placedAt: new Date().toISOString(),
      status: "pending",
      items,
    });
    return { id };
  });
}

export async function POST(request: NextRequest) {
  try {
    const input = obj(await readInput(request));
    const action = short(input.action, 25);
    const token = request.cookies.get(customerCookie)?.value;
    if (action === "customer-logout") {
      if (token && request.headers.has("x-sentia-account")) {
        const account = getCustomer(readTavern(), token);
        if (account && !matchesAccount(request, account.username))
          return signInRequired();
      }
      endCustomerSession(token);
      return session(request, respond({ ok: true }), customerCookie, "", 0);
    }
    if (action === "customer-login" || action === "customer-register") {
      const username = short(input.username, 24).toLowerCase();
      if (!/^[a-z0-9_]{3,24}$/.test(username))
        invalid("用户名须为 3 到 24 位英文字母、数字或下划线。");
      if (
        typeof input.password !== "string" ||
        !input.password.length ||
        input.password.length > 128
      )
        invalid("请输入密码，最多 128 个字符。");
      if (input.adult !== true) invalid("请阅读并确认酒馆条款。");
      let registration: { gender: string; birthDate: string } | undefined;
      if (action === "customer-register") {
        if (input.password.length < 8) invalid("注册密码至少需要 8 个字符。");
        const gender = oneOf(input.gender, customerGenders);
        const birthDate = short(input.birthDate, 10);
        if (!isAdultBirthDate(birthDate))
          invalid("请填写有效的出生日期，年满 18 岁才能注册。");
        registration = { gender, birthDate };
      }
      const result = await startCustomerSession(
        username,
        input.password,
        registration,
        token,
      );
      if (result.status === "limited")
        return respond({ message: "尝试次数过多，请稍后再试。" }, 429);
      if (result.status === "taken")
        return respond({ message: "这个用户名已被使用。" }, 409);
      if (result.status === "invalid")
        return respond({ message: "用户名或密码不正确。" }, 401);
      return session(
        request,
        respond({ username }),
        customerCookie,
        result.token,
        customerSessionSeconds,
      );
    }
    if (action === "login") {
      if (!checkStaffKey(short(input.key, 256)))
        return respond({ message: "吧台密钥不正确。" }, 401);
      return session(
        request,
        respond({ ok: true }),
        staffCookie,
        staffToken(),
        12 * 3600,
      );
    }
    if (
      [
        "status",
        "menu",
        "pricing",
        "ingredient",
        "diy-material",
        "material",
        "logout",
      ].includes(action)
    ) {
      if (!isStaff(request.cookies.get(staffCookie)?.value))
        return respond({ message: "请先登录吧台。" }, 401);
      if (action === "logout")
        return session(request, respond({ ok: true }), staffCookie, "", 0);
      return respond(updateBar(action, input));
    }
    const tavern = token ? readTavern() : undefined;
    const account = tavern && getCustomer(tavern, token);
    if (!tavern || !account || !matchesAccount(request, account.username))
      return signInRequired();
    const customer = account.id;
    if (action === "order") return respond(placeOrder(input, customer));
    if (action === "start-diy-photo" || action === "check-diy-photo") {
      const id = short(input.id, 36);
      if (!uuid.test(id)) invalid();
      const photo =
        action === "start-diy-photo"
          ? await startDiyPhoto(
              tavern,
              customer,
              id,
              customDrinkName(input.name),
            )
          : tavern.creations.find(
              (entry) => entry.customer === customer && entry.id === id,
            )?.photo;
      if (!photo) return respond({ message: "这杯自调配方无法查看。" }, 404);
      if (photo === "pending") after(() => finishDiyPhoto(customer, id));
      return respond({ photo });
    }
    if (action === "forget-interest") {
      const interest = short(input.interest, interestLength);
      return respond(
        editTavern((data) => {
          data.interests = data.interests.filter(
            (entry) => entry.customer !== customer || entry.text !== interest,
          );
          return interestProfile(data, customer);
        }),
      );
    }
    if (action === "name-creation") {
      const name = customDrinkName(input.name);
      if (!name) invalid("请填写酒名。");
      return respond(
        editTavern((data) => {
          const creation = data.creations.find(
            (entry) => entry.id === input.id && entry.customer === customer,
          );
          if (!creation) invalid("这杯自调配方无法查看。");
          creation.name = name;
          const draft = data.drafts.find(
            (entry) => entry.id === creation.id && entry.customer === customer,
          );
          if (draft) draft.custom.review.name = name;
          return { ok: true };
        }),
      );
    }
    if (action === "recommend" || action === "chat") {
      const { menu, orders } = tavern;
      const interests = customerInterests(tavern, customer);
      const drinkPreferences = interests.filter(isDrinkPreference).slice(-12);
      const tastings = recentTastings(orders, customer);
      if (action === "recommend") {
        return respond(
          await tavernPreference(
            menu,
            tastings,
            short(input.cue ?? "", 120),
            drinkPreferences,
          ),
        );
      }

      if (
        !Array.isArray(input.turns) ||
        !input.turns.length ||
        input.turns.length > 8
      )
        invalid("这段对话无法发送。");

      const turns = input.turns.map((value) => {
        const turn = obj(value);
        return {
          role: oneOf(turn.role, ["assistant", "user"] as const),
          text: short(turn.text, 360),
        };
      });
      const last = turns.at(-1);
      if (last?.role !== "user" || !last.text)
        invalid("请输入想和森夏说的话。");

      const selections = obj(input.choices ?? {});
      const choices = {
        mood:
          selections.mood === undefined
            ? undefined
            : oneOf(selections.mood, chatOptions.mood),
        taste:
          selections.taste === undefined
            ? undefined
            : oneOf(selections.taste, chatOptions.taste),
        strength:
          selections.strength === undefined
            ? undefined
            : oneOf(selections.strength, chatOptions.strength),
      };

      const guided = input.guided === true;
      const { tasteQuotes, ...reply } = await chatWithHost(
        menu,
        tastings,
        turns,
        choices,
        guided,
        drinkPreferences,
      );
      const reported = guided ? [] : chatProfileEntries(last.text, tasteQuotes);
      const newInterests = reported.filter((text) => !interests.includes(text));
      const savedInterests = newInterests.length
        ? editTavern((data) => {
            const added = newInterests.filter(
              (text) =>
                !data.interests.some(
                  (entry) => entry.customer === customer && entry.text === text,
                ),
            );
            data.interests.push(...added.map((text) => ({ customer, text })));
            return added;
          })
        : [];
      return respond({ ...reply, savedInterests });
    }
    if (action === "quote") {
      const build = buildInput(input.build);
      const amounts =
        input.amounts === undefined ? undefined : recipeAmounts(input.amounts);
      const referenceAmounts =
        input.referenceAmounts === undefined
          ? undefined
          : recipeAmounts(input.referenceAmounts);
      if ((amounts || referenceAmounts) && !build.ingredients) invalid();
      const { pricing, revision } = readTavern();
      const suggestion = build.ingredients
        ? await suggestRecipe(build, pricing, amounts, referenceAmounts)
        : null;
      const quote = suggestion?.quote ?? quoteBuild(build, pricing);
      const custom = suggestion
        ? {
            build,
            review: suggestion.review,
            color: "#e6c99d",
            recipe: suggestion.quote.recipe,
            lines: suggestion.quote.lines.map(
              ({ cost: _cost, ...line }) => line,
            ),
            method: suggestion.method,
            warnings: suggestion.quote.warnings,
            abv: suggestion.quote.abv,
          }
        : await (async () => {
            const old = quoteBuild(build, pricing);
            return {
              build,
              review: await reviewBuild(old),
              color: old.mixer.color,
              recipe: `${old.base.label} ${old.base.ml} ml + ${old.mixer.label} ${old.mixer.ml} ml`,
            };
          })();
      const id = randomUUID();
      editTavern((data) => {
        if (data.revision !== revision)
          invalid("吧台设置已更新，请重新完成调配。");
        data.drafts = data.drafts.filter(
          (entry) => entry.expiresAt > Date.now(),
        );
        data.drafts.push({
          id,
          customer,
          revision,
          expiresAt: Date.now() + 30 * 60_000,
          cost: quote.cost,
          price: quote.price,
          alcoholMl: quote.alcoholMl,
          tags: quote.tags,
          custom,
        });
        data.creations.push({
          ...diyCreation(id, custom, new Date().toISOString()),
          customer,
        });
      });
      return respond({
        id,
        price: quote.price,
        cost: quote.cost,
        custom,
        breakdown: suggestion?.quote.lines,
        extras: suggestion?.quote.extras,
      });
    }
    if (action === "claim" || action === "rating" || action === "consume") {
      const result = editTavern((data) => {
        const order = data.orders.find((entry) =>
          entry.items.some(
            (item) =>
              item.id === input.id ||
              (action === "claim" &&
                item.claimCode === input.code &&
                typeof input.code === "string"),
          ),
        );
        if (!order || order.status === "cancelled")
          invalid("该杯酒已取消或无法查看。");
        if (action === "claim") {
          const item = order.items.find(
            (entry) =>
              typeof input.code === "string" && entry.claimCode === input.code,
          );
          if (!item || item.rating || item.consumed !== undefined)
            invalid("这杯酒已经认领或记录过。");
          item.drinker = customer;
          delete item.claimCode;
        } else {
          const item = order.items.find(
            (entry) => entry.id === input.id && entry.drinker === customer,
          );
          if (!item || order.status !== "served")
            invalid("吧台出品后即可记录或评分。");
          if (action === "rating") {
            const tags = input.tags;
            if (!Array.isArray(tags) || tags.length > feedbackTags.length)
              invalid();
            item.rating = {
              score: integer(input.score, 1, 5),
              tags: [...new Set(tags.map((tag) => oneOf(tag, feedbackTags)))],
              note: short(input.note ?? "", 160),
              at: new Date().toISOString(),
            };
          } else if (input.portions === null) {
            delete item.consumed;
          } else {
            const portions = numberWithin(input.portions, 0, 1);
            if (portions * 4 !== Math.round(portions * 4))
              invalid("请选择实际喝掉的份量。");
            item.consumed = portions;
          }
        }
        return guestView(data, customer);
      });
      return respond(result);
    }
    invalid();
  } catch (error) {
    return fail(error);
  }
}
