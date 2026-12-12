import type { Answers } from "./types";
export class RecommendationSession {
  private sequence = 0;
  private active: {
    id: number;
    startedAt: number;
    controller: AbortController;
  } | null = null;
  start(answers: Answers, now = Date.now()) {
    this.cancel();
    const controller = new AbortController();
    const id = ++this.sequence;
    this.active = { id, startedAt: now, controller };
    return { id, answersSnapshot: { ...answers }, signal: controller.signal };
  }
  cancel() {
    this.active?.controller.abort();
    this.active = null;
  }
  accepts(id: number) {
    return this.active?.id === id && !this.active.controller.signal.aborted;
  }
  status(now = Date.now()): "idle" | "loading" | "fallback" | "timeout" {
    if (!this.active) return "idle";
    const elapsed = now - this.active.startedAt;
    if (elapsed >= 30000) {
      this.cancel();
      return "timeout";
    }
    return elapsed >= 10000 ? "fallback" : "loading";
  }
  finish(id: number) {
    if (!this.accepts(id)) return false;
    this.active = null;
    return true;
  }
}
