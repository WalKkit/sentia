import assert from "node:assert/strict";
import test from "node:test";
import { RecommendationSession } from "../../lib/mixology/recommendation-session";
import type { Answers } from "../../lib/mixology/types";

const answers: Answers = {
  mood: "开心",
  context: "休息放空",
  taste: "偏甜",
  strength: "无酒精",
};
test("10 秒备用、30 秒终止，答案快照独立", () => {
  const session = new RecommendationSession();
  const a = { ...answers };
  const request = session.start(a, 0);
  a.mood = "难过";
  assert.equal(request.answersSnapshot.mood, "开心");
  assert.equal(session.status(9999), "loading");
  assert.equal(session.status(10000), "fallback");
  assert.equal(session.status(30000), "timeout");
  assert.equal(session.accepts(request.id), false);
  assert.equal(request.signal.aborted, true);
});
test("重试与选备用取消旧请求，旧响应丢弃", () => {
  const session = new RecommendationSession();
  const first = session.start(answers, 0);
  const second = session.start(answers, 1);
  assert.equal(session.accepts(first.id), false);
  assert.equal(first.signal.aborted, true);
  assert.equal(session.accepts(second.id), true);
  session.cancel();
  assert.equal(session.accepts(second.id), false);
});
