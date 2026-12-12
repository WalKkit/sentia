import assert from "node:assert/strict";
import test from "node:test";
import { countCharacters, limitCharacters } from "../../lib/mixology/text";

test("组合表情和组合重音各计一个可见字符", () => {
  assert.equal(countCharacters("家👨‍👩‍👧‍👦é"), 3);
});
test("截断保留完整字素且保留主动清空", () => {
  assert.equal(limitCharacters("👨‍👩‍👧‍👦你好", 2), "👨‍👩‍👧‍👦你");
  assert.equal(limitCharacters("", 10), "");
  assert.equal(countCharacters(limitCharacters("森".repeat(51), 50)), 50);
});

import {
  createArtwork,
  exportFields,
  updateArtwork,
} from "../../lib/mixology/artwork";
import { drinks } from "../../lib/mixology/drinks";
import {
  gameGarnishes,
  gameGlasses,
  gameIce,
} from "../../lib/mixology/game-assets";

test("新的酒杯、冰块和装饰可分别选用并导出", () => {
  assert.equal(Object.keys(gameGlasses).length, 6);
  assert.equal(Object.keys(gameIce).length, 6);
  assert.equal(Object.keys(gameGarnishes).length, 13);
  const artwork = updateArtwork(createArtwork(drinks[0].id), {
    gameGlass: "马天尼杯",
    ice: "球冰",
    garnish: "橄榄串",
  });
  const exported = exportFields(artwork);
  assert.equal(exported.gameGlass, "马天尼杯");
  assert.equal(exported.ice, "球冰");
  assert.equal(exported.garnish, "橄榄串");
  assert.throws(() =>
    updateArtwork(artwork, { ice: "无效" as typeof artwork.ice }),
  );
});

test("作品修改递增版本，清空保留，导出白名单排除进度字段", () => {
  const a = createArtwork(drinks[0].id);
  const b = updateArtwork(a, { name: "小春日", message: "今天" });
  assert.equal(b.revision, a.revision + 1);
  const c = updateArtwork(b, { name: "" });
  assert.equal(c.name, "");
  assert.equal(c.nameInitialized, true);
  assert.throws(() => updateArtwork(c, { name: "森".repeat(11) }));
  assert.throws(() => updateArtwork(c, { message: "森".repeat(51) }));
  assert.deepEqual(
    Object.keys(exportFields(c)).sort(),
    [
      "base",
      "decoration",
      "drinkId",
      "fruit",
      "glass",
      "gameGlass",
      "ice",
      "garnish",
      "message",
      "name",
    ].sort(),
  );
});
