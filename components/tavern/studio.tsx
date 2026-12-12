"use client";

import { ArrowRight, Check, Plus, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  type Build,
  defaultBuild,
  garnishOptions,
  glassOptions,
  iceOptions,
  money,
} from "@/lib/tavern/catalog";
import {
  drinkNameLimit,
  fitRecipeAmounts,
  formatAbv,
  measureRecipe,
  portionLimit,
  portionStep,
  recipeCapacity,
} from "@/lib/tavern/diy";
import {
  type DiyMaterial,
  type MaterialGroup,
  materialGroups,
  type RecipeAmount,
} from "@/lib/tavern/materials";
import {
  type BuildOptions,
  type QuotedDrink,
  tavernApi,
} from "@/lib/tavern/transport";
import { TavernPet, type TavernPetCue } from "./chat-pet";

const opening = "今天想调什么？挑一种材料放进杯里，我陪你试试。";
const groupTips: Record<MaterialGroup, string> = {
  base: "它会定下这杯的主调，比例高了，酒感也会更明显。",
  flavor: "先试着给它留一点空间，香气就能慢慢出来。",
  acid: "少量就能把酸度提起来，甜味也会更清爽。",
  sweet: "甜味会更圆润，可以配一点酸味找平衡。",
  fruit: "这杯会多一层果香，也可以试试留一点茶香在尾段。",
  sparkling: "多兑一些，入口会更轻盈。",
  creamy: "可以让这杯多一层香气，试试少量加入。",
  fresh: "这类香气少量就够，试着闻闻杯口。",
};
const materialTips: Record<string, string> = {
  vodka: "不错的选择。伏特加的味道干净，用量一多，酒感就会明显起来。",
  mezcal: "这杯会有烟熏香。可以配一点香柚，让尾段更清爽。",
  "elderflower-liqueur": "会多一点花香和甜味，搭青柠或荔枝都合适。",
  "yuzu-juice": "香柚的酸香很醒神，先试少量。",
  "oolong-tea": "烘焙茶香会留在尾段，少一点糖也能喝到层次。",
  water: "如果这杯含酒精，多兑一点水，算出来的酒精度就会低一些。",
};

function additionTip(item: Omit<DiyMaterial, "referenceCost">) {
  const tip =
    item.group === "base" && !item.abv
      ? "这项原料的酒精度设置为 0%，可以配点果汁或茶试试。"
      : (materialTips[item.id] ??
        (item.tags.includes("气泡")
          ? "这杯会轻快一点，气泡留到最后再加。"
          : groupTips[item.group]));
  return `加了${item.label}。${tip}`;
}

export function DiyStudio({
  username,
  options,
  add,
  cartIds,
  visible,
  submittedQuotes,
  showDock,
  openCart,
  onSaved,
}: {
  username: string;
  options: BuildOptions;
  add: (item: QuotedDrink, name: string) => void;
  cartIds: string[];
  visible: boolean;
  submittedQuotes: string[];
  showDock: boolean;
  openCart: () => void;
  onSaved: () => void;
}) {
  const [build, setBuild] = useState<Build>(() => ({
    ...defaultBuild,
    base: "",
    mixer: "",
    ingredients: [],
    glass:
      glassOptions.find((item) => options.glasses[item]) ?? defaultBuild.glass,
    ice: options.ice.includes(defaultBuild.ice)
      ? defaultBuild.ice
      : (iceOptions.find((item) => options.ice.includes(item)) ?? "不放"),
    garnish: options.garnishes.includes(defaultBuild.garnish)
      ? defaultBuild.garnish
      : (garnishOptions.find((item) => options.garnishes.includes(item)) ??
        "不放"),
  }));
  const [groupId, setGroupId] = useState<MaterialGroup>("base");
  const [quote, setQuote] = useState<QuotedDrink>();
  const [amounts, setAmounts] = useState<RecipeAmount[]>([]);
  const [name, setName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [pending, setPending] = useState<"suggest" | "finish">();
  const busy = pending !== undefined;
  const [error, setError] = useState<{ message: string; inQuote?: boolean }>();
  const [tip, setTip] = useState(opening);
  const [cue, setCue] = useState<TavernPetCue | null>(null);
  const request = useRef(0);
  const locked = useRef(false);
  const sheet = useRef<HTMLElement>(null);
  const nameStep = useRef<HTMLDivElement>(null);
  const group =
    materialGroups.find((item) => item.id === groupId) ?? materialGroups[0];
  const selectedIds = build.ingredients ?? [];
  const selected = options.materials.filter((item) =>
    selectedIds.includes(item.id),
  );
  const capacity = recipeCapacity(build);
  const recipe = amounts.flatMap((line) => {
    const item = selected.find((material) => material.id === line.id);
    return item ? [{ ...item, amount: line.amount }] : [];
  });
  const { ml, usedVolume, abv } = measureRecipe(selected, amounts);
  const remaining = capacity - usedVolume;
  const available = selected.every((item) => item.available);
  const servingAvailable =
    options.glasses[build.glass] &&
    options.ice.includes(build.ice) &&
    options.garnishes.includes(build.garnish);
  const ready = ml > 0 && remaining >= 0 && available && servingAvailable;
  const alcoholLabel = ml > 0 ? formatAbv(quote?.custom.abv ?? abv) : "—";
  const quoted = quote && cartIds.includes(quote.id);
  const review = quote?.custom.review;

  useEffect(
    () => () => {
      request.current++;
    },
    [],
  );
  useEffect(() => {
    if (visible && quote)
      nameStep.current?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
  }, [quote, visible]);
  useEffect(() => {
    if (quote && submittedQuotes.includes(quote.id)) {
      setQuote(undefined);
      setName("");
    }
  }, [quote, submittedQuotes]);

  function speak(message: string, clip: TavernPetCue["clip"] = "look") {
    setTip(message);
    setCue({ clip });
  }

  function updateBuild(next: Build, message = "") {
    if (locked.current) return;
    const materials = options.materials.filter((item) =>
      next.ingredients?.includes(item.id),
    );
    const capacity = recipeCapacity(next);
    const fitted = fitRecipeAmounts(materials, capacity, amounts);
    if (measureRecipe(materials, fitted).usedVolume > capacity) {
      setError({
        message: "这杯放不下这些材料的最少用量，试试大杯或少放几种材料。",
      });
      return;
    }
    const adjusted = fitted.some(
      ({ id, amount }, index) =>
        amount <
        (amounts.find((line) => line.id === id)?.amount ??
          materials[index].suggested),
    );
    setBuild(next);
    setAmounts(fitted);
    setQuote(undefined);
    setError(undefined);
    if (!materials.length) setName("");
    if (adjusted || message)
      speak(`${message}${adjusted ? "已按杯容量缩减用量。" : ""}`);
  }

  function choose(item: (typeof selected)[number]) {
    if (locked.current) return;
    const chosen = selectedIds.includes(item.id);
    if (!chosen && !item.available) return;
    let next = selectedIds.filter((saved) => saved !== item.id);
    if (!chosen) {
      const category = materialGroups.find((part) => part.id === item.group);
      if (!category) return;
      const matching = selected.filter((entry) => entry.group === item.group);
      if (category.limit === 1)
        next = next.filter((id) => !matching.some((entry) => entry.id === id));
      else if (matching.length >= category.limit) {
        setError({
          message: `${category.label}最多选 ${category.limit} 种，先移除一种再试。`,
        });
        return;
      }
      if (next.length >= 10) {
        setError({ message: "一杯最多搭配 10 种材料，先移除一种再试。" });
        return;
      }
      next.push(item.id);
    }
    updateBuild(
      { ...build, ingredients: next },
      chosen ? `拿掉${item.label}了，看看这杯的新配比。` : additionTip(item),
    );
  }

  function changeAmount(id: string, amount: number) {
    if (locked.current) return;
    setAmounts(
      amounts.map((line) => ({
        id: line.id,
        amount: line.id === id ? amount : line.amount,
      })),
    );
    setQuote(undefined);
    setError(undefined);
  }

  async function finish(suggest: boolean) {
    if (!ready || locked.current) return;
    locked.current = true;
    const current = ++request.current;
    setPending(suggest ? "suggest" : "finish");
    setError(undefined);
    if (suggest) speak("交给我，马上给你调好这杯。");
    try {
      const response = await tavernApi<QuotedDrink>(
        "",
        { action: "quote", build, amounts: suggest ? undefined : amounts },
        username,
      );
      if (current !== request.current) return;
      if (suggest && response.custom.lines) setAmounts(response.custom.lines);
      setQuote(response);
      onSaved();
      speak(
        suggest ? "调好了！给这杯起个名吧。" : "这杯配方定好了，给它起个名吧。",
        "hello",
      );
    } catch (failure) {
      if (current === request.current) {
        setError({ message: (failure as Error).message, inQuote: true });
        speak("这杯暂时没调好，可以检查一下用量再试。");
      }
    } finally {
      if (current === request.current) setPending(undefined);
      locked.current = false;
    }
  }

  function handleQuote() {
    if (!quote) return;
    if (quoted) openCart();
    else add(quote, name.trim());
  }

  async function saveName() {
    const text = name.trim();
    if (!quote || !text || savingName) return;
    const { id } = quote;
    setSavingName(true);
    setError(undefined);
    try {
      await tavernApi(
        "",
        { action: "name-creation", id, name: text },
        username,
      );
      setQuote((current) =>
        current?.id === id
          ? {
              ...current,
              custom: {
                ...current.custom,
                review: { ...current.custom.review, name: text },
              },
            }
          : current,
      );
      onSaved();
    } catch (failure) {
      setError({ message: (failure as Error).message, inQuote: true });
    } finally {
      setSavingName(false);
    }
  }

  return (
    <section className="tv-panel tv-diy">
      <div className="tv-section-heading tv-diy-heading">
        <h1>自调一杯</h1>
        <strong>{money(quote?.price ?? options.diyPrice)} / 杯</strong>
      </div>
      <div className="tv-diy-layout">
        <div className="tv-diy-pantry">
          <div className="tv-diy-host">
            {visible && (
              <TavernPet
                compact
                cue={cue}
                onPet={() =>
                  speak("我在呢。想调淡一点，可以试试苏打水或茶。", "hello")
                }
              />
            )}
            <div className="tv-diy-speech">
              <strong>森下</strong>
              <p aria-live="polite">{tip}</p>
            </div>
          </div>
          <nav className="tv-diy-categories" aria-label="调酒材料分类">
            {materialGroups.map((part) => {
              const count = selected.filter(
                (item) => item.group === part.id,
              ).length;
              return (
                <button
                  key={part.id}
                  type="button"
                  data-group={part.id}
                  aria-current={groupId === part.id ? "true" : undefined}
                  onClick={() => {
                    setGroupId(part.id);
                    if (!error?.inQuote) setError(undefined);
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
                      data-group={item.group}
                      aria-pressed={chosen}
                      disabled={busy || (!item.available && !chosen)}
                      onClick={() => choose(item)}
                    >
                      <span>
                        {item.label}
                        {item.available &&
                          (item.group === "base" ||
                            item.group === "flavor") && (
                            <span className="tv-diy-material-abv">
                              {formatAbv(item.abv)}
                            </span>
                          )}
                        <small>
                          {item.available
                            ? item.tags.slice(0, 2).join(" · ")
                            : "暂时售罄"}
                        </small>
                      </span>
                      <span className="tv-diy-check">
                        {chosen ? <Check size={16} /> : <Plus size={14} />}
                      </span>
                    </button>
                  );
                })}
            </div>
            {error && !error.inQuote && (
              <p className="tv-error tv-diy-error" role="alert">
                {error.message}
              </p>
            )}
          </div>
          <fieldset className="tv-diy-serving">
            <legend>杯型、冰块与装饰</legend>
            <label className="tv-field">
              杯型
              <select
                disabled={busy}
                value={build.glass}
                onChange={(event) =>
                  updateBuild({
                    ...build,
                    glass: event.target.value as Build["glass"],
                  })
                }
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
                onChange={(event) =>
                  updateBuild({
                    ...build,
                    ice: event.target.value as Build["ice"],
                  })
                }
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
                  updateBuild({
                    ...build,
                    garnish: event.target.value as Build["garnish"],
                  })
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
        <aside className="tv-diy-sheet" ref={sheet}>
          <div className="tv-section-heading">
            <h2>杯中配比</h2>
            <span>{selected.length} / 10 种</span>
          </div>
          <div className="tv-diy-meter">
            <div className="tv-diy-metrics">
              <div>
                <span>估算酒精度</span>
                <output aria-label="估算酒精度">{alcoholLabel}</output>
              </div>
              <div>
                <span>液体用量</span>
                <strong>
                  {ml} <small>ml</small>
                </strong>
              </div>
            </div>
            <div className="tv-diy-pour" aria-hidden="true">
              {recipe
                .filter((item) => item.unit === "ml")
                .map((item) => (
                  <span
                    key={item.id}
                    data-group={item.group}
                    style={{
                      width: `${(item.amount / Math.max(capacity, ml)) * 100}%`,
                    }}
                  />
                ))}
            </div>
            <p>
              杯中占用 {usedVolume} / {capacity} ml · 酒精度按冰融前估算
            </p>
          </div>
          {recipe.length > 0 && (
            <ul className="tv-diy-portions">
              {recipe.map((item) => (
                <li key={item.id} data-group={item.group}>
                  <div className="tv-diy-portion">
                    <span>{item.label}</span>
                    <strong>
                      {item.amount} {item.unit}
                    </strong>
                    <button
                      type="button"
                      aria-label={`移除${item.label}`}
                      disabled={busy}
                      onClick={() => choose(item)}
                    >
                      <X size={15} />
                    </button>
                  </div>
                  <input
                    aria-label={`${item.label}用量`}
                    type="range"
                    min={item.min}
                    max={portionLimit(item, remaining)}
                    step={portionStep(item.unit)}
                    value={item.amount}
                    disabled={busy}
                    onChange={(event) =>
                      changeAmount(item.id, event.currentTarget.valueAsNumber)
                    }
                  />
                </li>
              ))}
            </ul>
          )}
          {!available || !servingAvailable ? (
            <p className="tv-error" role="alert">
              有材料或出品选项已停用，请重新选择。
            </p>
          ) : (
            <p className="tv-diy-serving-note">
              {!ml
                ? "选一种液体材料，就能开始调配。"
                : remaining === 0
                  ? "杯量已满，可以减少用量或换大杯。"
                  : `还可加约 ${remaining} ml，拖动滑杆即可调整用量。`}
            </p>
          )}
          {error?.inQuote && (
            <p className="tv-error tv-diy-error" role="alert">
              {error.message}
            </p>
          )}
          {!quote && recipe.length > 0 && (
            <div className="tv-diy-finish-actions">
              <button
                type="button"
                className="tv-primary"
                disabled={busy || !ready}
                onClick={() => void finish(true)}
              >
                <Sparkles size={16} />
                {pending === "suggest" ? "森下正在调配…" : "请森下调配"}
              </button>
              <button
                type="button"
                className="tv-outline"
                disabled={busy || !ready}
                onClick={() => void finish(false)}
              >
                {pending === "finish" ? "正在确认…" : "完成我的配方"}
                <ArrowRight size={16} />
              </button>
            </div>
          )}
          {quote && review && (
            <div className="tv-diy-result">
              <h2>调配完成</h2>
              <p className="tv-caption">
                {review.source === "ai"
                  ? "森下调配"
                  : review.source === "local"
                    ? "森下的本地配方"
                    : "你的自调配方"}
              </p>
              <div className="tv-field tv-diy-name" ref={nameStep}>
                <label htmlFor="diy-drink-name">给这杯起个名</label>
                <input
                  id="diy-drink-name"
                  type="text"
                  maxLength={drinkNameLimit}
                  value={quoted ? name.trim() || review.name : name}
                  placeholder="输入酒名"
                  aria-describedby={quoted ? undefined : "diy-name-hint"}
                  disabled={quoted || savingName}
                  onChange={(event) => setName(event.target.value)}
                />
                {!quoted && (
                  <span id="diy-name-hint">
                    已保存到「我的自调」· {review.name}
                  </span>
                )}
              </div>
              {!quoted && name.trim() && name.trim() !== review.name && (
                <button
                  className="tv-outline"
                  type="button"
                  disabled={savingName}
                  onClick={() => void saveName()}
                >
                  {savingName ? "正在保存…" : "保存酒名"}
                </button>
              )}
              <button
                className="tv-primary"
                type="button"
                disabled={!ready || savingName}
                onClick={handleQuote}
              >
                {quoted ? "查看点单" : `加入点单 · ${money(quote.price)}`}
                <ArrowRight size={17} />
              </button>
              {review.source !== "manual" && (
                <div className="tv-diy-review">
                  <strong>
                    {review.score}
                    <small> / 100 · 森下风味预测</small>
                  </strong>
                  <p>{review.comment}</p>
                </div>
              )}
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
            </div>
          )}
        </aside>
      </div>
      {showDock && selected.length > 0 && (
        <div className="tv-action-dock">
          <div>
            <strong>{ml ? `估算 ${alcoholLabel}` : "还需一种液体"}</strong>
            <small>
              {quote
                ? `${name.trim() || quote.custom.review.name} · ${money(quote.price)}`
                : `已选 ${selected.length} 种材料`}
            </small>
          </div>
          <button
            className="tv-primary"
            type="button"
            onClick={() => {
              if (quoted) openCart();
              else
                (quote ? nameStep.current : sheet.current)?.scrollIntoView({
                  behavior: "smooth",
                  block: "start",
                });
            }}
          >
            {quoted ? "查看点单" : quote ? "起名并点单" : "调杯中用量"}
            <ArrowRight size={16} />
          </button>
        </div>
      )}
    </section>
  );
}
