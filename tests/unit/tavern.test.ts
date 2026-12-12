import assert from "node:assert/strict";
import test from "node:test";
import {
  defaultBuild,
  initialMenu,
  initialPricing,
  quoteBuild,
  replaceScreenshotMenu,
} from "../../lib/tavern/catalog";
import { isAdultBirthDate } from "../../lib/tavern/customer-profile";
import {
  chatProfileEntries,
  isDrinkPreference,
  onlyAlcoholFree,
  statedInterests,
} from "../../lib/tavern/interests";
import {
  guestOrders,
  localPreference,
  monthlyIntake,
  moveOrder,
  type Order,
} from "../../lib/tavern/orders";

const time = "2026-12-11T17:30:00.000Z";

test("聊天画像只摘取顾客明确说出的喜好和兴趣", () => {
  assert.deepEqual(
    statedInterests(
      "我平时喜欢听爵士，也爱拍街景。我的爱好是散步。我对摄影很感兴趣。我不太喜欢吵闹的音乐。",
    ),
    ["喜欢听爵士", "喜欢拍街景", "散步", "喜欢摄影", "不太喜欢吵闹的音乐"],
  );
  assert.deepEqual(
    statedInterests(
      "我有点内向。我今天想喝清爽的。我朋友喜欢摄影。我因为分手很伤心。我喜欢父亲去世那天拍的照片。",
    ),
    [],
  );
  assert.deepEqual(statedInterests("我喜欢摄影，因为有意思。我喜欢摄影。"), [
    "喜欢摄影",
  ]);
});

test("口味画像只接收当前顾客明确提到的长期饮酒偏好", () => {
  const entries = chatProfileEntries(
    "我平时喜欢微苦，我喝不惯太烈的酒，今天想喝偏甜的，我喜欢摄影。",
    ["我平时喜欢微苦", "今天想喝偏甜的", "喜欢金酒"],
  );
  assert.deepEqual(entries.filter(isDrinkPreference), [
    "喜欢微苦",
    "我喝不惯太烈的酒",
  ]);
  assert.equal(onlyAlcoholFree(["我只喝无酒精的"]), true);
  assert.equal(onlyAlcoholFree(["我不喝酒感重的"]), false);
  assert.deepEqual(
    chatProfileEntries("我用气泡做摄影道具，我通常喝酒偏清淡", [
      "我通常喝酒偏清淡",
    ]).filter(isDrinkPreference),
    ["我通常喝酒偏清淡"],
  );
});

test("注册年龄按上海时间计算，并拒绝无效出生日期", () => {
  const now = new Date(time);
  assert.equal(isAdultBirthDate("2008-12-12", now), true);
  assert.equal(isAdultBirthDate("2008-12-13", now), false);
  assert.equal(isAdultBirthDate("2004-02-29", now), true);
  assert.equal(isAdultBirthDate("2004-02-30", now), false);
});

function exampleOrder(): Order {
  return {
    id: "order",
    requestId: "retry",
    customer: "buyer",
    table: "01",
    placedAt: time,
    status: "pending",
    items: [
      {
        id: "one",
        kind: "menu",
        menuId: "01-mojito",
        name: "莫吉托",
        tags: ["清爽清淡", "气泡"],
        drinker: "buyer",
        claimCode: "code",
        price: 4800,
        alcoholMl: 18,
      },
      {
        id: "two",
        kind: "custom",
        name: "风味示例",
        tags: [],
        drinker: "guest",
        price: 4200,
        cost: 1400,
        alcoholMl: null,
        consumed: 0.25,
        rating: { score: 3, tags: [], note: "有果香", at: time },
      },
    ],
  };
}

test("旧版 DIY 配方沿用统一售价，拒绝售罄或放不下的组合", () => {
  const quote = quoteBuild(defaultBuild, initialPricing);
  assert.equal(quote.cost, 1600);
  assert.equal(quote.price, initialPricing.diyPrice);
  assert.equal(quote.alcoholMl, 16);
  assert.equal(
    quoteBuild(defaultBuild, { ...initialPricing, diyPrice: 6200 }).price,
    6200,
  );
  assert.throws(
    () => quoteBuild({ ...defaultBuild, glass: "马天尼杯" }, initialPricing),
    /放不下/,
  );
  assert.throws(
    () =>
      quoteBuild(defaultBuild, {
        ...initialPricing,
        ice: { ...initialPricing.ice, 大方冰: null },
      }),
    /售罄/,
  );
});

test("吧台接单后才能出品，出品后的重试保持原时间", () => {
  const order = exampleOrder();
  assert.throws(() => moveOrder(order, "served", time), /已更新/);
  moveOrder(order, "accepted", time);
  moveOrder(order, "served", time);
  moveOrder(order, "served", "2027-01-01");
  assert.equal(order.servedAt, time);
  assert.throws(() => moveOrder(order, "cancelled", time), /已更新/);
});

test("认领后评分、饮用量和原料成本不会暴露给代点人", () => {
  const order = exampleOrder();
  const [buyer] = guestOrders([order], "buyer");
  const [guest] = guestOrders([order], "guest");
  assert.equal(buyer.total, 9000);
  assert.equal(guest.total, 4200);
  assert.equal(guest.items.length, 1);
  assert.equal(guest.items[0].rating?.score, 3);
  assert.equal(buyer.items[1].rating, undefined);
  assert.equal(buyer.items[1].consumed, undefined);
  assert.equal("cost" in guest.items[0], false);
  assert.deepEqual(guestOrders([order], "stranger"), []);
});

test("摄入统计只计自己确认喝过的份量，酒精数据缺失单独计数", () => {
  const order = exampleOrder();
  moveOrder(order, "accepted", time);
  moveOrder(order, "served", time);
  assert.equal(
    monthlyIntake(guestOrders([order], "buyer"), "2026-12").portions,
    0,
  );
  order.items[0].consumed = 0.5;
  const intake = monthlyIntake(guestOrders([order], "buyer"), "2026-12");
  assert.equal(intake.portions, 0.5);
  assert.equal(intake.days, 1);
  assert.equal(intake.grams, 9 * 0.789);
  assert.equal(intake.records[0].day, "2026-12-12");
  assert.equal(
    monthlyIntake(guestOrders([order], "guest"), "2026-12").unknown,
    1,
  );
});

test("本地推荐根据实际评价调整排序，排除停售酒款", () => {
  const mojito = initialMenu.find((item) => item.englishName === "Gin Fizz");
  const negroni = initialMenu.find((item) => item.englishName === "Negroni");
  assert.ok(mojito && negroni);
  const menu = [mojito, negroni];
  assert.equal(localPreference(menu, [], "").items[0].id, mojito.id);
  const result = localPreference(
    menu,
    [
      {
        name: negroni.name,
        tags: negroni.tags,
        rating: { score: 5, tags: ["喜欢微苦"], note: "", at: time },
      },
    ],
    "",
  );
  assert.equal(result.items[0].id, negroni.id);
  assert.match(result.profile, /偏苦/);
  assert.equal(
    localPreference([{ ...negroni, available: false }], [], "").items.length,
    0,
  );
});

test("本地口味融合聊天喜好与五星短评", () => {
  const fizzy = initialMenu.find((item) => item.englishName === "Gin Fizz");
  const fruity = initialMenu.find((item) => item.englishName === "Sea Breeze");
  assert.ok(fizzy && fruity);
  const drinks = [fruity, fizzy];
  const preferences = ["喜欢气泡"];
  assert.equal(
    localPreference(drinks, [], "", preferences).items[0].id,
    fizzy.id,
  );
  const result = localPreference(
    drinks,
    [
      {
        name: fizzy.name,
        tags: fizzy.tags,
        rating: { score: 1, tags: ["太甜"], note: "果香很喜欢", at: time },
      },
    ],
    "",
    preferences,
  );
  assert.equal(result.items[0].id, fruity.id);
  assert.match(result.profile, /果香.+减少推荐偏甜/u);
});

test("截图酒单迁移替换旧菜单且保留经营价格，图片与配方完整", () => {
  assert.equal(initialMenu.length, 76);
  assert.ok(initialMenu.every((item) => item.name !== "三叶草俱乐部"));
  assert.equal(new Set(initialMenu.map((item) => item.id)).size, 76);
  assert.ok(
    initialMenu.every(
      (item) =>
        item.name &&
        item.ingredients &&
        item.image.startsWith("/mixology/tavern-menu/"),
    ),
  );
  const saved = { ...initialMenu[0], price: 7200, available: false };
  const next = replaceScreenshotMenu([saved]);
  assert.equal(next.length, 76);
  assert.equal(next[0].price, 7200);
  assert.equal(next[0].available, false);
  assert.equal(next[0].alcoholMl, null);
});
