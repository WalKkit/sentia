import assert from "node:assert/strict";
import test from "node:test";
import { drinks } from "../../lib/mixology/drinks";
import {
  parseRecommendationInput,
  validateRecommendations,
} from "../../lib/mixology/recommendation-validation";
import { candidates, fallbackDrinks } from "../../lib/mixology/recommendations";
import { type Answers, strengths, tastes } from "../../lib/mixology/types";

const answers: Answers = {
  mood: "难过",
  context: "工作／学习中",
  taste: "偏甜",
  strength: "无酒精",
};
for (const taste of tastes)
  for (const strength of strengths)
    test(`${taste}/${strength} 至少三种风格且备用强度不变`, () => {
      const a = { ...answers, taste, strength };
      const list = candidates(a, []);
      assert.ok(new Set(list.map((d) => d.style)).size >= 3);
      assert.ok(
        list.every(
          (d) => d.strength === strength && d.tasteTags.includes(taste),
        ),
      );
      assert.ok(fallbackDrinks(a).every((d) => d.strength === strength));
      assert.equal(
        candidates(
          a,
          list.map((d) => d.id),
        ).length,
        0,
      );
    });
test("ID 唯一，无酒精改编独立标识", () => {
  assert.equal(new Set(drinks.map((d) => d.id)).size, drinks.length);
  assert.ok(
    drinks
      .filter((d) => d.strength === "无酒精")
      .every((d) => d.alcoholFreeAdaptation && d.name.includes("无酒精改编")),
  );
});
test("重新推荐与修改答案时优先选择未展示过的酒款", () => {
  const first = fallbackDrinks({ ...answers, strength: "轻一点" });
  const next = fallbackDrinks(
    { ...answers, strength: "浓郁一点", mood: "开心" },
    first.map((drink) => drink.id),
  );
  assert.equal(next.length, 3);
  assert.ok(
    next.every(
      (drink) =>
        !first.some((old) => old.id.slice(0, 2) === drink.id.slice(0, 2)),
    ),
  );
});
test("输入拒绝非法枚举及 ID，排除列表去重", () => {
  assert.throws(() =>
    parseRecommendationInput({
      answers: { ...answers, strength: "烈酒" },
      excludedDrinkIds: [],
    }),
  );
  assert.throws(() =>
    parseRecommendationInput({ answers, excludedDrinkIds: ["fake"] }),
  );
  assert.equal(
    parseRecommendationInput({
      answers,
      excludedDrinkIds: [drinks[0].id, drinks[0].id],
    }).excludedDrinkIds.length,
    1,
  );
});
test("模型结果必须恰好三款、唯一、合格且理由合法", () => {
  const pool = candidates(answers, []);
  const items = pool
    .slice(0, 3)
    .map((d) => ({ drinkId: d.id, reason: "清新的果香呼应你选择的口味。" }));
  assert.equal(validateRecommendations({ items }, pool).length, 3);
  for (const bad of [
    { items: items.slice(1) },
    { items: [items[0], items[0], items[2]] },
    { items: [...items.slice(1), { drinkId: "fake", reason: "清新" }] },
    { items: items.map((x) => ({ ...x, reason: "喝酒能治愈你的难过" })) },
  ])
    assert.throws(() => validateRecommendations(bad, pool));
});
