import assert from "node:assert/strict";
import test from "node:test";
import { defaultBuild, initialPricing } from "../../lib/tavern/catalog";
import {
  defaultAmounts,
  fitRecipeAmounts,
  formatAbv,
  measureRecipe,
  portionLimit,
  priceRecipe,
  recipeContext,
} from "../../lib/tavern/diy";
import {
  initialDiyMaterials,
  materialGroups,
} from "../../lib/tavern/materials";

test("八类材料都有文字选项，建议量匹配单位且按实际用量计成本", () => {
  assert.equal(materialGroups.length, 8);
  assert.equal(initialDiyMaterials.length, 63);
  for (const group of materialGroups)
    assert.ok(initialDiyMaterials.some((item) => item.group === group.id));
  const build = {
    ...defaultBuild,
    ingredients: ["gin", "tonic", "lime-juice"],
  };
  const amounts = [
    { id: "gin", amount: 40 },
    { id: "tonic", amount: 60 },
    { id: "lime-juice", amount: 10 },
  ];
  const quote = priceRecipe(build, initialPricing, amounts);
  assert.equal(quote.cost, 900 + 225 + 100 + 100 + 150);
  assert.equal(quote.price, initialPricing.diyPrice);
  assert.equal(quote.alcoholMl, 16);
  assert.match(quote.recipe, /汤力水 60 ml/);
  const smaller = priceRecipe(build, initialPricing, [
    { ...amounts[0], amount: 30 },
    ...amounts.slice(1),
  ]);
  assert.equal(smaller.cost, quote.cost - 225);
  assert.equal(smaller.price, quote.price);
  assert.equal(
    priceRecipe(build, { ...initialPricing, diyPrice: 4125 }, amounts).price,
    4125,
  );
});

test("不加基酒也能调配，鲜食的片叶份量为整数", () => {
  const build = {
    ...defaultBuild,
    ingredients: ["apple-juice", "jasmine-tea", "mint-leaves"],
  };
  const amounts = defaultAmounts(build, initialPricing);
  const quote = priceRecipe(build, initialPricing, amounts);
  assert.equal(quote.alcoholMl, 0);
  assert.equal(formatAbv(quote.abv), "0%");
  assert.ok(
    Number.isInteger(amounts.find((line) => line.id === "mint-leaves")?.amount),
  );
  assert.equal(quote.lines.length, 3);
});

test("配方预览与报价使用吧台浓度，兑水后酒精度下降且纯酒精量不变", () => {
  const pricing = structuredClone(initialPricing);
  const vodka = pricing.materials.find((item) => item.id === "vodka");
  assert.ok(vodka);
  vodka.abv = 37.5;
  const build = {
    ...defaultBuild,
    ingredients: ["vodka", "water", "mint-leaves"],
  };
  const amounts = [
    { id: "vodka", amount: 40 },
    { id: "water", amount: 60 },
    { id: "mint-leaves", amount: 4 },
  ];
  const first = priceRecipe(build, pricing, amounts);
  assert.equal(first.alcoholMl, 15);
  assert.equal(first.ml, 100);
  assert.equal(first.abv, 15);
  assert.equal(first.usedVolume, 108);
  assert.equal(first.warnings.length, 0);

  amounts[1].amount = 110;
  const diluted = priceRecipe(build, pricing, amounts);
  const { materials } = recipeContext(build, pricing);
  assert.deepEqual(measureRecipe(materials, amounts), {
    alcoholMl: 15,
    ml: 150,
    abv: 10,
    usedVolume: 158,
  });
  assert.equal(diluted.alcoholMl, 15);
  assert.equal(formatAbv(diluted.abv), "10.0%");
  assert.ok(diluted.cost > first.cost);
  assert.equal(formatAbv(0.02), "<0.1%");
});

test("拒绝缺项、额外材料、重复材料、越界用量与售罄材料", () => {
  const build = { ...defaultBuild, ingredients: ["gin", "tonic"] };
  const valid = defaultAmounts(build, initialPricing);
  assert.throws(
    () => priceRecipe(build, initialPricing, valid.slice(0, 1)),
    /完整匹配/,
  );
  assert.throws(
    () =>
      priceRecipe(build, initialPricing, [
        valid[0],
        { id: "milk", amount: 40 },
      ]),
    /超出/,
  );
  assert.throws(
    () =>
      priceRecipe(build, initialPricing, [
        { id: "gin", amount: 100 },
        valid[1],
      ]),
    /超出/,
  );
  assert.throws(
    () =>
      recipeContext({ ...build, ingredients: ["gin", "gin"] }, initialPricing),
    /选一次/,
  );
  const pricing = {
    ...initialPricing,
    materials: initialPricing.materials.map((item) => ({
      ...item,
      available: item.id !== "tonic",
    })),
  };
  assert.throws(() => recipeContext(build, pricing), /售罄/);
  assert.throws(
    () =>
      recipeContext({ ...build, ingredients: ["gin", "rum"] }, initialPricing),
    /基酒最多/,
  );
});

test("默认配方会适配杯容量，模型超量配方被拒绝，奶酸组合给出提示", () => {
  const build = {
    ...defaultBuild,
    glass: "马天尼杯" as const,
    ingredients: ["gin", "tonic", "lime-juice"],
  };
  const quote = priceRecipe(
    build,
    initialPricing,
    defaultAmounts(build, initialPricing),
  );
  assert.ok(quote.ml <= recipeContext(build, initialPricing).capacity);
  assert.throws(
    () =>
      priceRecipe(build, initialPricing, [
        { id: "gin", amount: 60 },
        { id: "tonic", amount: 120 },
        { id: "lime-juice", amount: 30 },
      ]),
    /杯容量/,
  );
  const creamy = { ...defaultBuild, ingredients: ["milk", "lemon-juice"] };
  const warnings = priceRecipe(
    creamy,
    initialPricing,
    defaultAmounts(creamy, initialPricing),
  ).warnings;
  assert.ok(warnings.some((text) => text.includes("结絮")));
});

test("加料保留已调的用量，换小杯自动压缩，滑杆上限按实际占杯量计算", () => {
  const build = {
    ...defaultBuild,
    ingredients: ["vodka", "water", "mint-leaves"],
  };
  const { materials, capacity } = recipeContext(build, initialPricing);
  const current = [{ id: "vodka", amount: 50 }];
  assert.deepEqual(fitRecipeAmounts(materials, capacity, current), [
    ...current,
    { id: "water", amount: 90 },
    { id: "mint-leaves", amount: 4 },
  ]);

  const small = { ...build, glass: "马天尼杯" as const };
  const smallCapacity = recipeContext(small, initialPricing).capacity;
  const fitted = fitRecipeAmounts(materials, smallCapacity, current);
  assert.ok(fitted[0].amount < current[0].amount);
  const result = priceRecipe(small, initialPricing, fitted);
  assert.ok(result.usedVolume <= smallCapacity);

  const mint = { ...materials[2], amount: fitted[2].amount };
  assert.equal(portionLimit(mint, 1.5), mint.amount);
  assert.equal(portionLimit(mint, 2), mint.amount + 1);
  const maxWater = portionLimit(
    { ...materials[1], amount: fitted[1].amount },
    smallCapacity - result.usedVolume,
  );
  assert.ok(
    priceRecipe(small, initialPricing, [
      fitted[0],
      { id: "water", amount: maxWater },
      fitted[2],
    ]).usedVolume <= smallCapacity,
  );
});
