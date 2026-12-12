"use client";

import { ArrowRight, Check, Minus, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  type Build,
  defaultBuild,
  garnishOptions,
  glassOptions,
  iceOptions,
  money,
} from "@/lib/tavern/catalog";
import { type MaterialGroup, materialGroups } from "@/lib/tavern/materials";
import {
  type BuildOptions,
  type QuotedDrink,
  tavernApi,
} from "@/lib/tavern/transport";

export function DiyStudio({
  options,
  add,
  cartIds,
  visible,
  submittedQuotes,
  showDock,
  openCart,
}: {
  options: BuildOptions;
  add: (item: QuotedDrink) => void;
  cartIds: string[];
  visible: boolean;
  submittedQuotes: string[];
  showDock: boolean;
  openCart: () => void;
}) {
  const [build, setBuild] = useState<Build>(() => ({
    ...defaultBuild,
    base: "",
    mixer: "",
    ingredients: [],
    glass:
      glassOptions.find((item) => options.glasses[item]) ?? defaultBuild.glass,
    ice: options.ice.includes(defaultBuild.ice) ? defaultBuild.ice : "不放",
    garnish: options.garnishes.includes(defaultBuild.garnish)
      ? defaultBuild.garnish
      : "不放",
  }));
  const [groupId, setGroupId] = useState<MaterialGroup>("base");
  const [quote, setQuote] = useState<QuotedDrink>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const request = useRef(0);
  const locked = useRef(false);
  const result = useRef<HTMLDivElement>(null);
  const group =
    materialGroups.find((item) => item.id === groupId) ?? materialGroups[0];
  const selectedIds = build.ingredients ?? [];
  const selected = options.materials.filter((item) =>
    selectedIds.includes(item.id),
  );
  const ready =
    selected.some((item) => item.unit === "ml") &&
    Object.values(options.glasses).some(Boolean);

  useEffect(
    () => () => {
      request.current++;
    },
    [],
  );
  useEffect(() => {
    if (visible && quote && result.current)
      result.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [quote, visible]);

  useEffect(() => {
    if (quote && submittedQuotes.includes(quote.id)) setQuote(undefined);
  }, [quote, submittedQuotes]);

  function choose(id: string) {
    if (locked.current) return;
    const material = options.materials.find((item) => item.id === id);
    if (!material?.available) return;
    let next = selectedIds.filter((saved) => saved !== id);
    if (!selectedIds.includes(id)) {
      const limit =
        materialGroups.find((item) => item.id === material.group)?.limit ?? 1;
      const matching = selected.filter((item) => item.group === material.group);
      if (limit === 1)
        next = selectedIds.filter(
          (saved) => !matching.some((item) => item.id === saved),
        );
      else if (matching.length >= limit) {
        setError(`${group.label}最多选 ${limit} 种，先移除一种再试。`);
        return;
      } else next = selectedIds;
      if (next.length >= 10) {
        setError("一杯最多搭配 10 种材料，先移除一种再试。");
        return;
      }
      next = [...next, id];
    }
    setBuild((current) => ({ ...current, ingredients: next }));
    setQuote(undefined);
    setError("");
  }

  function changeServing(field: "glass" | "ice" | "garnish", value: string) {
    if (locked.current) return;
    setBuild((current) => ({ ...current, [field]: value }));
    setQuote(undefined);
    setError("");
  }

  async function generate() {
    if (!ready || locked.current) return;
    locked.current = true;
    const current = ++request.current;
    setBusy(true);
    setQuote(undefined);
    setError("");
    try {
      const response = await tavernApi<QuotedDrink>("", {
        action: "quote",
        build,
      });
      if (current === request.current) setQuote(response);
    } catch (failure) {
      if (current === request.current) setError((failure as Error).message);
    } finally {
      if (current === request.current) setBusy(false);
      locked.current = false;
    }
  }

  return (
    <section className="tv-panel tv-diy">
      <p className="tv-kicker">MIX YOUR OWN</p>
      <h1>自调一杯</h1>
      <p className="tv-diy-intro">
        挑选材料，吱吱帮你配比例，再看看这杯的风味和价格。
      </p>
      <div className="tv-diy-layout">
        <div className="tv-diy-pantry">
          <nav className="tv-diy-categories" aria-label="调酒材料分类">
            {materialGroups.map((part) => {
              const count = selected.filter(
                (item) => item.group === part.id,
              ).length;
              return (
                <button
                  key={part.id}
                  type="button"
                  aria-current={groupId === part.id ? "true" : undefined}
                  onClick={() => {
                    setGroupId(part.id);
                    setError("");
                  }}
                >
                  <span>{part.label}</span>
                  {count > 0 && <b>{count}</b>}
                </button>
              );
            })}
          </nav>
          <div className="tv-diy-group">
            <div className="tv-section-heading">
              <h2>{group.label}</h2>
              <span>
                {group.limit === 1 ? "可选一种" : `最多 ${group.limit} 种`}
              </span>
            </div>
            <p>{group.hint}</p>
            <div className="tv-diy-materials">
              {options.materials
                .filter((item) => item.group === groupId)
                .map((item) => {
                  const chosen = selectedIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      className="tv-diy-material"
                      type="button"
                      aria-pressed={chosen}
                      disabled={busy || !item.available}
                      onClick={() => choose(item.id)}
                    >
                      <span>
                        {item.label}
                        <small>
                          {item.available
                            ? item.tags.slice(0, 2).join(" · ")
                            : "暂时售罄"}
                        </small>
                      </span>
                      <span className="tv-diy-check">
                        {chosen ? <Check size={17} /> : <span />}
                      </span>
                    </button>
                  );
                })}
            </div>
            {selected.some((item) => item.group === groupId) && (
              <button
                className="tv-diy-skip"
                type="button"
                disabled={busy}
                onClick={() => {
                  setBuild((current) => ({
                    ...current,
                    ingredients: (current.ingredients ?? []).filter(
                      (id) =>
                        !options.materials.some(
                          (item) => item.id === id && item.group === groupId,
                        ),
                    ),
                  }));
                  setQuote(undefined);
                  setError("");
                }}
              >
                <Minus size={14} /> 这类不加
              </button>
            )}
          </div>
          <fieldset className="tv-diy-serving">
            <legend>杯型、冰块与装饰</legend>
            <label className="tv-field">
              杯型
              <select
                disabled={busy}
                value={build.glass}
                onChange={(event) => changeServing("glass", event.target.value)}
              >
                {glassOptions
                  .filter((item) => options.glasses[item])
                  .map((item) => (
                    <option key={item}>{item}</option>
                  ))}
              </select>
            </label>
            <label className="tv-field">
              冰块
              <select
                disabled={busy}
                value={build.ice}
                onChange={(event) => changeServing("ice", event.target.value)}
              >
                {iceOptions
                  .filter((item) => options.ice.includes(item))
                  .map((item) => (
                    <option key={item}>{item}</option>
                  ))}
              </select>
            </label>
            <label className="tv-field">
              装饰
              <select
                disabled={busy}
                value={build.garnish}
                onChange={(event) =>
                  changeServing("garnish", event.target.value)
                }
              >
                {garnishOptions
                  .filter((item) => options.garnishes.includes(item))
                  .map((item) => (
                    <option key={item}>{item}</option>
                  ))}
              </select>
            </label>
          </fieldset>
        </div>
        <aside className="tv-diy-sheet">
          <div className="tv-section-heading">
            <h2>你的调配台</h2>
            <span>{selected.length} / 10 种</span>
          </div>
          {selected.length ? (
            <div className="tv-diy-selected">
              {selected.map((item) => (
                <button
                  className="tv-chip"
                  key={item.id}
                  type="button"
                  aria-label={`移除${item.label}`}
                  disabled={busy}
                  onClick={() => choose(item.id)}
                >
                  {item.label}
                  <X size={13} />
                </button>
              ))}
            </div>
          ) : (
            <p className="tv-empty">先选一种喜欢的材料，接着试试别的风味。</p>
          )}
          <p className="tv-diy-serving-note">
            {build.glass} · {build.ice} ·{" "}
            {build.garnish === "不放" ? "不加装饰" : build.garnish}
          </p>
          {error && (
            <p className="tv-error" role="alert">
              {error}
            </p>
          )}
          <button
            type="button"
            className="tv-primary"
            disabled={busy || !ready}
            onClick={() => void generate()}
          >
            <Sparkles size={17} />
            {busy
              ? "吱吱正在调配…"
              : quote
                ? "再请吱吱调一次"
                : "请吱吱调配这杯"}
          </button>
          {!ready && (
            <small className="tv-caption">
              选择至少一种液体材料，就可以开始调配。
            </small>
          )}
          {quote && (
            <div ref={result} className="tv-diy-result">
              <div className="tv-diy-result-title">
                <h2>{quote.custom.review.name}</h2>
                <strong>{money(quote.price)}</strong>
              </div>
              <p className="tv-caption">
                {quote.custom.review.source === "ai"
                  ? "吱吱建议配方"
                  : "起始配方 · 本地建议"}
              </p>
              <dl className="tv-diy-recipe">
                {quote.custom.lines?.map((line) => (
                  <div key={line.id}>
                    <dt>{line.label}</dt>
                    <dd>
                      {line.amount} {line.unit}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="tv-diy-review">
                <strong>
                  {quote.custom.review.score}
                  <small>
                    {" "}
                    / 100 ·{" "}
                    {quote.custom.review.source === "ai"
                      ? "吱吱风味评分"
                      : "本地风味评分"}
                  </small>
                </strong>
                <p>{quote.custom.review.comment}</p>
              </div>
              {quote.custom.method && (
                <div className="tv-diy-method">
                  <h3>怎么调</h3>
                  <p>{quote.custom.method}</p>
                </div>
              )}
              {quote.custom.warnings?.map((warning) => (
                <p className="tv-diy-warning" key={warning}>
                  {warning}
                </p>
              ))}
              <details className="tv-diy-cost">
                <summary>原料成本 {money(quote.cost ?? 0)}</summary>
                <dl>
                  {quote.breakdown?.map((line) => (
                    <div key={line.id}>
                      <dt>
                        {line.label} · {line.amount} {line.unit}
                      </dt>
                      <dd>{money(line.cost)}</dd>
                    </div>
                  ))}
                  {quote.extras
                    ?.filter((line) => line.cost > 0)
                    .map((line) => (
                      <div key={line.label}>
                        <dt>{line.label}</dt>
                        <dd>{money(line.cost)}</dd>
                      </div>
                    ))}
                </dl>
              </details>
              <button
                className="tv-primary"
                type="button"
                disabled={cartIds.includes(quote.id)}
                onClick={() => add(quote)}
              >
                {cartIds.includes(quote.id)
                  ? "已加入点单"
                  : `加入点单 · ${money(quote.price)}`}
                <ArrowRight size={17} />
              </button>
            </div>
          )}
        </aside>
      </div>
      {showDock && selected.length > 0 && (
        <div className="tv-action-dock">
          <div>
            <strong>已选 {selected.length} 种材料</strong>
            {quote && (
              <small>
                {quote.custom.review.name} · {money(quote.price)}
              </small>
            )}
          </div>
          {quote ? (
            <button
              className="tv-primary"
              type="button"
              onClick={() =>
                cartIds.includes(quote.id) ? openCart() : add(quote)
              }
            >
              {cartIds.includes(quote.id) ? "查看点单" : "加入点单"}{" "}
              <ArrowRight size={16} />
            </button>
          ) : (
            <button
              className="tv-primary"
              type="button"
              disabled={busy || !ready}
              onClick={() => void generate()}
            >
              {busy ? "吱吱正在调配…" : "请吱吱调配"} <Sparkles size={16} />
            </button>
          )}
        </div>
      )}
    </section>
  );
}
