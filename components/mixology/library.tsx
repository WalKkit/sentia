"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  hasAdultConfirmation,
  rememberAdultConfirmation,
} from "@/lib/mixology/adult-confirmation";
import { createArtwork } from "@/lib/mixology/artwork";
import { drinks } from "@/lib/mixology/drinks";
import type { Artwork } from "@/lib/mixology/types";
import { Conversation } from "./conversation";
import { Decorate } from "./decorate";

export default function Library() {
  const [adult, setAdult] = useState<boolean | null>(null);
  const [artwork, setArtwork] = useState<Artwork | null>(null);
  const [showStudio, setShowStudio] = useState(false);
  const [selectedDrink, setSelectedDrink] = useState<string | null>(null);

  useEffect(() => {
    setAdult(hasAdultConfirmation());
  }, []);

  function select(id: string) {
    if (artwork?.drinkId === id) {
      setSelectedDrink(null);
      setShowStudio(true);
      return;
    }
    if (
      artwork &&
      !window.confirm("更换饮品将重置装扮，保留名字与文字。继续吗？")
    )
      return;
    setArtwork((previous) => ({
      ...createArtwork(id),
      ...(previous && {
        name: previous.name,
        message: previous.message,
        nameInitialized: previous.nameInitialized,
        revision: previous.revision + 1,
      }),
    }));
    setShowStudio(true);
    setSelectedDrink(null);
  }

  if (artwork && showStudio) {
    return (
      <main className="mixology-shell">
        <Decorate
          artwork={artwork}
          mood="开心"
          onChange={setArtwork}
          onBack={() => setShowStudio(false)}
          backLabel="返回酒库"
        />
      </main>
    );
  }

  return (
    <main className="mixology-shell chat-reference library-page">
      <header className="library-header">
        <Link href="/">返回首页</Link>
        <h1>Sentia酒库</h1>
      </header>
      {adult === null && <p>正在打开酒库…</p>}
      {adult === false && (
        <section className="chat-panel">
          <header className="chat-title">
            <h2>森下</h2>
          </header>
          <Conversation
            adult={false}
            answers={{}}
            editing={null}
            mode={null}
            onMode={() => {}}
            onAdult={() => {
              rememberAdultConfirmation();
              setAdult(true);
            }}
            onEdit={() => {}}
            onAnswer={() => {}}
          />
        </section>
      )}
      {adult && (
        <section className="recommendation-batch">
          <div className="drink-list">
            {drinks
              .filter((drink) => drink.alcoholFreeAdaptation)
              .map((drink) => (
                <button
                  type="button"
                  key={drink.id}
                  className="drink-option"
                  onClick={() => setSelectedDrink(drink.id)}
                >
                  <Image
                    src={drink.image}
                    alt={drink.name}
                    width={160}
                    height={180}
                  />
                  <strong>{drink.name.replace(/（.*?）|\(.*?\)/g, "")}</strong>
                  <span>{drink.tasteTags.join(" · ")}</span>
                  <span>
                    {drink.alcoholFreeAdaptation
                      ? "无酒精改编"
                      : drink.strength}
                  </span>
                  <span className="choose">查看配方</span>
                </button>
              ))}
          </div>
        </section>
      )}
      {adult && selectedDrink && (
        <div className="recipe-overlay" role="presentation">
          <div
            className="recipe-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="饮品配方卡"
          >
            <div className="recipe-card-image">
              <Image
                src={`/mixology/recipe-cards/${selectedDrink.replace(/-creative-\d+$/, "")}.png`}
                alt="饮品配方卡"
                width={1024}
                height={1536}
              />
              <div className="recipe-actions">
                <button
                  type="button"
                  aria-label="返回酒库"
                  onClick={() => setSelectedDrink(null)}
                />
                <button
                  type="button"
                  aria-label="选择这款"
                  onClick={() => select(selectedDrink)}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
