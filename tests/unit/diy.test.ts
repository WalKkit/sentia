import assert from "node:assert/strict";
import test from "node:test";
import { defaultBuild, initialPricing } from "../../lib/tavern/catalog";
import {
  defaultAmounts,
  priceRecipe,
  recipeContext,
} from "../../lib/tavern/diy";
import {
  initialDiyMaterials,
  materialGroups,
} from "../../lib/tavern/materials";

test("八类材料都有文字选项，建议量匹配单位且按实际用量计成本", () => {
  assert.equal(materialGroups.length, 8);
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
  assert.equal(quote.price, 4500);
  assert.equal(quote.alcoholMl, 16);
  assert.match(quote.recipe, /汤力水 60 ml/);
  assert.equal(
    priceRecipe(build, initialPricing, [
      { ...amounts[0], amount: 30 },
      ...amounts.slice(1),
    ]).cost,
    quote.cost - 225,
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
  assert.ok(
    Number.isInteger(amounts.find((line) => line.id === "mint-leaves")?.amount),
  );
  assert.equal(quote.lines.length, 3);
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
