import assert from "node:assert/strict";
import test from "node:test";
import {
  answerTableShare,
  cancelTableShareRequest,
  commonInterests,
  startTableShare,
  type TableShareRequest,
  tableShareView,
} from "../../lib/tavern/table-share";

const now = 1_000_000;

function state(): Parameters<typeof startTableShare>[0] {
  return {
    tableShareRequests: [],
    tableShareMatches: [],
    interests: [
      { customer: "a", text: "喜欢听爵士" },
      { customer: "a", text: "喜欢拍街景" },
      { customer: "b", text: "爵士乐" },
      { customer: "b", text: "黑胶唱片" },
      { customer: "c", text: "喜欢摄影和听爵士乐" },
      { customer: "d", text: "手冲咖啡" },
    ],
  };
}

function request(
  customer: string,
  table = "01",
  size: TableShareRequest["size"] = 3,
): TableShareRequest {
  return { customer, nickname: customer, table, size, requestedAt: now };
}

test("拼桌用共同兴趣筛选，合并同义表达，排除明确不喜欢的兴趣", () => {
  assert.equal(
    commonInterests(
      ["喜欢听爵士", "喜欢街拍", "不太喜欢徒步", "喜欢看展"],
      ["爵士乐、摄影、徒步和展览"],
    ),
    3,
  );
  const store = state();
  startTableShare(store, request("d"), false, "unused");
  startTableShare(store, request("a", "02"), false, "unused");
  startTableShare(store, request("b"), false, "unused");
  const offer = startTableShare(store, request("c"), false, "group");
  assert.equal(offer.phase, "offered");
  if (offer.phase !== "offered") throw new Error("未匹配");
  assert.deepEqual(
    offer.guests.map((guest) => guest.nickname),
    ["a", "b"],
  );
  assert.equal(tableShareView(store, "d", now).phase, "waiting");
  assert.equal(cancelTableShareRequest(store, "d", now).phase, "idle");
});

test("拼桌各自接受后可以看已授权的兴趣，拒绝后失去访问权限", () => {
  const store = state();
  startTableShare(store, request("a", "02"), false, "unused");
  startTableShare(store, request("b"), false, "unused");
  const offer = startTableShare(store, request("c"), false, "group");
  if (offer.phase !== "offered") throw new Error("缺少邀请");
  assert(offer.guests.every((guest) => !("interests" in guest)));
  assert.equal(offer.table, undefined);
  assert.equal(answerTableShare(store, "x", "group", true, now).phase, "idle");
  assert.equal(
    answerTableShare(store, "c", "stale", true, now).phase,
    "offered",
  );

  const accepted = answerTableShare(store, "c", "group", true, now);
  if (accepted.phase !== "accepted") throw new Error("未接受");
  assert.equal(accepted.ready, false);
  assert.equal(accepted.table, "02");
  assert.deepEqual(accepted.guests[1].interests, ["爵士乐", "黑胶唱片"]);
  const stillWaiting = tableShareView(store, "b", now);
  if (stillWaiting.phase !== "offered") throw new Error("缺少邀请");
  assert(stillWaiting.guests.every((guest) => !guest.interests));

  assert.equal(
    answerTableShare(store, "b", "group", false, now).phase,
    "closed",
  );
  assert.equal(tableShareView(store, "c", now).phase, "closed");
});

test("四人真实拼桌可在一位顾客拒绝后凑成三人", () => {
  const store = state();
  store.interests.push({ customer: "d", text: "喜欢爵士乐" });
  for (const [customer, table] of [
    ["a", "01"],
    ["b", "02"],
    ["c", "03"],
    ["d", "04"],
  ]) {
    startTableShare(store, request(customer, table, 4), false, "group");
  }
  answerTableShare(store, "a", "group", false, now);
  answerTableShare(store, "b", "group", true, now);
  answerTableShare(store, "c", "group", true, now);
  const accepted = answerTableShare(store, "d", "group", true, now);
  if (accepted.phase !== "accepted") throw new Error("未接受");
  assert.equal(accepted.ready, true);
  assert.equal(accepted.table, "02");
  assert.deepEqual(
    accepted.guests.map((guest) => guest.nickname),
    ["b", "c"],
  );
});

test("排队取消与入组同时发生时，仍会撤回本人的邀请", () => {
  const store = state();
  startTableShare(store, request("a"), false, "unused");
  startTableShare(store, request("b"), false, "unused");
  startTableShare(store, request("c"), false, "group");
  assert.equal(cancelTableShareRequest(store, "a", now).phase, "closed");
  assert.equal(tableShareView(store, "b", now).phase, "closed");
});

test("模拟可选四人并标明身份，拒绝后会换一组模拟顾客", () => {
  const store = state();
  const first = startTableShare(store, request("a", "04", 4), true, "first");
  if (first.phase !== "offered") throw new Error("缺少模拟邀请");
  assert(first.simulated);
  assert.equal(first.guests.length, 3);
  assert.equal(first.guests[0].common, 2);
  answerTableShare(store, "a", "first", false, now);

  const next = startTableShare(store, request("a", "04", 4), true, "next");
  if (next.phase !== "offered") throw new Error("缺少模拟邀请");
  assert(
    next.guests.every(
      (guest) =>
        !first.guests.some((previous) => previous.nickname === guest.nickname),
    ),
  );
  const accepted = answerTableShare(store, "a", "next", true, now);
  if (accepted.phase !== "accepted") throw new Error("未接受");
  assert.equal(accepted.ready, true);
  assert.equal(accepted.guests.length, 3);
  assert(accepted.guests.every((guest) => guest.interests?.length));
});
