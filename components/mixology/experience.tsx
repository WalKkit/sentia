"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { rememberAdultConfirmation } from "@/lib/mixology/adult-confirmation";
import { createArtwork } from "@/lib/mixology/artwork";
import { findDrink } from "@/lib/mixology/drinks";
import { RecommendationSession } from "@/lib/mixology/recommendation-session";
import { parseAnswers } from "@/lib/mixology/recommendation-validation";
import { fallbackDrinks } from "@/lib/mixology/recommendations";
import type {
  Answers,
  Artwork,
  RecommendationBatch,
} from "@/lib/mixology/types";
import { Conversation } from "./conversation";
import { Decorate } from "./decorate";
import { Recommendations } from "./recommendations";
export default function Experience() {
  const [entered, setEntered] = useState(false);
  const [showStudio, setShowStudio] = useState(false);
  const [adult, setAdult] = useState(false);
  const [mode, setMode] = useState<"recommend" | null>(null);
  const [answers, setAnswers] = useState<Partial<Answers>>({});
  const [editing, setEditing] = useState<keyof Answers | null>(null);
  const [batches, setBatches] = useState<RecommendationBatch[]>([]);
  const [loading, setLoading] = useState(false);
  const [fallback, setFallback] = useState<Answers | null>(null);
  const [notice, setNotice] = useState("");
  const [artwork, setArtwork] = useState<Artwork | null>(null);
  const [recipe, setRecipe] = useState<{
    id: string;
    fallback: Answers | null;
  } | null>(null);
  const conversationComplete = Boolean(
    mode === "recommend" &&
      answers.mood &&
      answers.context &&
      answers.taste &&
      answers.strength &&
      !editing,
  );
  const session = useRef(new RecommendationSession());
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  function cancel() {
    session.current.cancel();
    for (const timer of timers.current) clearTimeout(timer);
    timers.current = [];
    setLoading(false);
  }
  useEffect(
    () => () => {
      session.current.cancel();
      for (const timer of timers.current) clearTimeout(timer);
    },
    [],
  );
  function recommend(a: Answers) {
    cancel();
    setFallback(null);
    setNotice("");
    const previous = batches.flatMap((batch) =>
      batch.items.map((item) => item.drinkId),
    );
    const uniqueStyles = new Set(previous.map((id) => id.slice(0, 2)));
    const excluded =
      uniqueStyles.size > 27
        ? (batches.at(-1)?.items.map((item) => item.drinkId) ?? [])
        : previous;
    const selected = fallbackDrinks(a, excluded);
    setBatches((old) => [
      ...old,
      {
        id: crypto.randomUUID(),
        createdAt: Date.now(),
        answersSnapshot: { ...a },
        source: "fallback",
        items: selected.map((drink) => ({ drinkId: drink.id })),
      },
    ]);
  }
  function answer(key: keyof Answers, value: string) {
    cancel();
    setFallback(null);
    const next = { ...answers, [key]: value };
    setAnswers(next);
    setEditing(null);
    try {
      void recommend(parseAnswers(next));
    } catch {}
  }
  function select(id: string) {
    if (
      artwork &&
      artwork.drinkId !== id &&
      !window.confirm(
        "更换饮品将重置杯型、基底和装饰，保留名字与文字。继续吗？",
      )
    )
      return false;
    cancel();
    setFallback(null);
    setShowStudio(true);
    setArtwork((old) =>
      old
        ? {
            ...createArtwork(id),
            name: old.name,
            message: old.message,
            nameInitialized: old.nameInitialized,
            revision: old.revision + 1,
          }
        : createArtwork(id),
    );
    return true;
  }
  if (!entered)
    return (
      <main className="entry-screen">
        <button
          type="button"
          className="entry-start"
          onClick={() => setEntered(true)}
          aria-label="进入 Sentia"
        >
          <span className="entry-center">
            <span className="entry-orbit">
              <span className="entry-icon-tile">
                <Image
                  className="entry-cocktail-icon"
                  src="/mixology/entry/cocktail-icon.png"
                  alt="粉色鸡尾酒杯"
                  width={1024}
                  height={1024}
                  priority
                />
              </span>
            </span>
            <span className="entry-wordmark">Sentia</span>
          </span>
          <span className="entry-prompt" aria-hidden="true">
            <span />
            Tap to Start
            <span />
          </span>
        </button>
      </main>
    );
  if (artwork && showStudio)
    return (
      <main className="mixology-shell">
        <Decorate
          artwork={artwork}
          mood={answers.mood ?? "开心"}
          onChange={setArtwork}
          onBack={() => setShowStudio(false)}
        />
      </main>
    );
  return (
    <main className="mixology-shell chat-reference">
      <section
        className={`chat-panel${conversationComplete ? " is-complete" : ""}`}
      >
        <header className="chat-title">
          <h1>森夏</h1>
        </header>
        <Conversation
          adult={adult}
          answers={answers}
          editing={editing}
          mode={mode}
          onMode={(nextMode) => {
            if (nextMode === null) {
              cancel();
              setFallback(null);
              setEditing(null);
            }
            setMode(nextMode);
          }}
          onAdult={() => {
            rememberAdultConfirmation();
            setAdult(true);
          }}
          onEdit={(key) => {
            cancel();
            setFallback(null);
            setEditing(key);
          }}
          onAnswer={answer}
        />
      </section>
      {loading && <p className="status">森夏正在挑选饮品…</p>}
      {notice && <p className="status">{notice}</p>}
      {mode === "recommend" &&
        batches
          .slice(-1)
          .map((batch) => (
            <Recommendations
              key={batch.id}
              batch={batch}
              onSelect={(id) => setRecipe({ id, fallback: null })}
            />
          ))}
      {mode === "recommend" && fallback && (
        <Recommendations
          batch={{
            id: "fallback",
            createdAt: 0,
            answersSnapshot: fallback,
            source: "fallback",
            items: fallbackDrinks(fallback).map((d) => ({ drinkId: d.id })),
          }}
          onSelect={(id) => setRecipe({ id, fallback })}
        />
      )}
      {adult &&
        mode === "recommend" &&
        Object.keys(answers).length === 4 &&
        !editing && (
          <button
            type="button"
            className="primary"
            disabled={loading}
            onClick={() => void recommend(parseAnswers(answers))}
          >
            {fallback ? "重新推荐" : "换一组推荐"}
          </button>
        )}
      {mode === "recommend" && artwork && (
        <section className="selected-drink">
          <h2>已选择：{findDrink(artwork.drinkId).name}</h2>
          <button type="button" onClick={() => setShowStudio(true)}>
            继续装扮
          </button>
        </section>
      )}
      {mode === "recommend" && recipe && (
        <div className="recipe-overlay" role="presentation">
          <div
            className="recipe-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="饮品配方卡"
          >
            <div className="recipe-card-image">
              <Image
                src={`/mixology/recipe-cards/${recipe.id.replace(/-creative-\d+$/, "")}.png`}
                alt={`${findDrink(recipe.id).name}配方卡`}
                width={1024}
                height={1536}
              />
              <div className="recipe-recommend-actions">
                <button type="button" onClick={() => setRecipe(null)}>
                  ← 返回推荐
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!select(recipe.id)) return;
                    if (recipe.fallback) {
                      const snapshot = recipe.fallback;
                      setBatches((old) => [
                        ...old,
                        {
                          id: crypto.randomUUID(),
                          createdAt: Date.now(),
                          answersSnapshot: snapshot,
                          source: "fallback",
                          items: fallbackDrinks(snapshot).map((drink) => ({
                            drinkId: drink.id,
                          })),
                        },
                      ]);
                    }
                    setRecipe(null);
                  }}
                >
                  继续装扮 →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
