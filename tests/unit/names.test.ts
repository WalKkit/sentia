import assert from "node:assert/strict";
import test from "node:test";
import { createArtwork, updateArtwork } from "../../lib/mixology/artwork";
import { drinks } from "../../lib/mixology/drinks";
import {
  applyGeneratedName,
  fallbackName,
  parseNameInput,
  parseNameResult,
} from "../../lib/mixology/names";

test("名字请求限制历史数量，结果限制字素且拒绝空白", () => {
  const input = { mood: "开心", drinkId: drinks[0].id, previousNames: [] };
  assert.equal(parseNameInput(input).mood, "开心");
  assert.throws(() =>
    parseNameInput({ ...input, previousNames: Array(6).fill("春") }),
  );
  assert.throws(() => parseNameResult({ name: " " }));
  assert.throws(() => parseNameResult({ name: "春".repeat(11) }));
  assert.equal(parseNameResult({ name: "小春日" }), "小春日");
  assert.notEqual(fallbackName(["小春日"]), "小春日");
});
test("命名迟到不覆盖用户编辑或清空", () => {
  const a = createArtwork(drinks[0].id);
  const cleared = updateArtwork(a, { name: "" });
  assert.equal(applyGeneratedName(cleared, a.revision, "小春日").name, "");
  assert.equal(applyGeneratedName(a, a.revision, "小春日").name, "小春日");
});
