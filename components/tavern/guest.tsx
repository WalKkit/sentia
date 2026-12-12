"use client";

import {
  ArrowRight,
  BookOpen,
  Check,
  ClipboardList,
  GlassWater,
  LogOut,
  Martini,
  MessagesSquare,
  Minus,
  Plus,
  ShoppingBag,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { categories, type MenuItem, money, tables } from "@/lib/tavern/catalog";
import type { DiyPhotoStatus, Preference } from "@/lib/tavern/orders";
import {
  type GuestView,
  type QuotedDrink,
  TavernRequestError,
  tavernApi,
} from "@/lib/tavern/transport";
import { TavernChat } from "./chat";
import { GuestEntry } from "./guest-entry";
import { DrinkJournal } from "./journal";
import { DiyStudio } from "./studio";
import { DrinkImage, TavernHeader } from "./ui";

type Tab = "menu" | "recommend" | "diy" | "journal";
type CartLine = {
  kind: "menu" | "custom";
  id: string;
  price: number;
  name: string;
  customName?: string;
  quantity: number;
};

const tabs = [
  { id: "menu", label: "Menu", hint: "酒单", icon: Martini },
  { id: "recommend", label: "Talking", hint: "和森夏聊", icon: MessagesSquare },
  { id: "diy", label: "DIY", hint: "自调一杯", icon: GlassWater },
  { id: "journal", label: "My Drink", hint: "我的记录", icon: BookOpen },
] as const;
const tasteCategory = "我的口味";
const menuCategories = ["全部酒款", ...categories, tasteCategory] as const;

function requestKey() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function GuestTavern({ table: scannedTable }: { table?: string }) {
  const [username, setUsername] = useState<string | null>();
  const [checkFailed, setCheckFailed] = useState(false);
  const checkRequest = useRef(0);
  const updateAccount = useCallback((account: string | null) => {
    ++checkRequest.current;
    setUsername(account);
  }, []);
  const checkAccount = useCallback(async () => {
    const request = ++checkRequest.current;
    setCheckFailed(false);
    try {
      const account = await tavernApi<{ username: string | null }>(
        "?view=customer",
      );
      if (request === checkRequest.current) setUsername(account.username);
    } catch {
      if (request === checkRequest.current) setCheckFailed(true);
    }
  }, []);
  const recoverAccount = useCallback(() => {
    updateAccount(null);
    void checkAccount();
  }, [updateAccount, checkAccount]);
  useEffect(() => {
    void checkAccount();
    const refresh = () => void checkAccount();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [checkAccount]);

  if (!username) {
    return (
      <GuestEntry
        table={scannedTable}
        checking={username === undefined && !checkFailed}
        checkFailed={username === undefined && checkFailed}
        retry={() => void checkAccount()}
        signedIn={updateAccount}
      />
    );
  }
  return (
    <TavernVisit
      key={username}
      table={scannedTable}
      username={username}
      onSignOut={updateAccount}
      onSessionLost={recoverAccount}
    />
  );
}

function TavernVisit({
  table: scannedTable,
  username,
  onSignOut,
  onSessionLost,
}: {
  table?: string;
  username: string;
  onSignOut: (username: null) => void;
  onSessionLost: () => void;
}) {
  const [table, setTable] = useState(scannedTable);
  const [tab, setTab] = useState<Tab>("menu");
  const [data, setData] = useState<GuestView>();
  const [loadFailed, setLoadFailed] = useState(false);
  const [submittedQuotes, setSubmittedQuotes] = useState<string[]>([]);
  const [detail, setDetail] = useState<MenuItem>();
  const [category, setCategory] =
    useState<(typeof menuCategories)[number]>("全部酒款");
  const [tasteResponse, setTasteResponse] = useState<{
    revision: number;
    result?: Preference;
    failed?: boolean;
  }>();
  const [tasteRevision, setTasteRevision] = useState(0);
  const taste =
    tasteResponse?.revision === tasteRevision ? tasteResponse : undefined;
  const viewingTaste = tab === "menu" && category === tasteCategory;
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [photoStarts, setPhotoStarts] = useState<
    Partial<Record<string, "pending" | "failed">>
  >({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [claim, setClaim] = useState("");
  const [cartFeedback, setCartFeedback] = useState<{
    id: string;
    name: string;
    quantity: number;
    at: number;
  }>();
  const lastAddition = useRef(new Map<string, number>());

  useEffect(() => {
    if (!cartFeedback) return;
    const timer = window.setTimeout(() => setCartFeedback(undefined), 2400);
    return () => window.clearTimeout(timer);
  }, [cartFeedback]);
  const submission = useRef<string | undefined>(undefined);
  const dataRequest = useRef(0);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("claim");
    if (code && /^[0-9a-f]{32}$/.test(code)) setClaim(code);
  }, []);

  const reload = useCallback(async () => {
    const request = ++dataRequest.current;
    try {
      const latest = await tavernApi<GuestView>("", undefined, username);
      if (request === dataRequest.current) setData(latest);
    } catch (failure) {
      if (failure instanceof TavernRequestError && failure.status === 401) {
        onSessionLost();
        return;
      }
      throw failure;
    }
  }, [onSessionLost, username]);

  const loadMenu = useCallback(() => {
    setLoadFailed(false);
    void reload().catch(() => setLoadFailed(true));
  }, [reload]);

  useEffect(loadMenu, [loadMenu]);

  function refreshTaste() {
    setTasteRevision((current) => current + 1);
  }

  useEffect(() => {
    if (!viewingTaste) return;
    let current = true;
    setTasteResponse(undefined);
    void tavernApi<Preference>("", { action: "recommend" }, username)
      .then((result) => {
        if (current) setTasteResponse({ revision: tasteRevision, result });
      })
      .catch((failure) => {
        if (!current) return;
        if (failure instanceof TavernRequestError && failure.status === 401)
          onSessionLost();
        else setTasteResponse({ revision: tasteRevision, failed: true });
      });
    return () => {
      current = false;
    };
  }, [onSessionLost, tasteRevision, username, viewingTaste]);

  const pendingPhotos =
    data?.creations
      .filter((entry) => entry.photo === "pending")
      .map((entry) => entry.id)
      .join(",") ?? "";
  useEffect(() => {
    if (!pendingPhotos) return;
    let stopped = false;
    let timer: number;
    async function check() {
      try {
        const results = await Promise.all(
          pendingPhotos
            .split(",")
            .map((id) =>
              tavernApi<{ photo: DiyPhotoStatus }>(
                "",
                { action: "check-diy-photo", id },
                username,
              ),
            ),
        );
        if (!stopped && results.some(({ photo }) => photo !== "pending"))
          await reload();
      } catch (error) {
        if (
          !stopped &&
          error instanceof TavernRequestError &&
          error.status === 401
        ) {
          onSessionLost();
          return;
        }
      }
      if (!stopped) timer = window.setTimeout(() => void check(), 4000);
    }
    timer = window.setTimeout(() => void check(), 4000);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [onSessionLost, pendingPhotos, reload, username]);

  useEffect(() => {
    if (
      !data ||
      (!data.orders.some(
        (order) => order.status === "pending" || order.status === "accepted",
      ) &&
        tab !== "journal")
    )
      return;
    const timer = window.setInterval(() => {
      if (!document.hidden) void reload().catch(() => undefined);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [data, reload, tab]);

  async function signOut() {
    setBusy(true);
    setError("");
    try {
      await tavernApi("", { action: "customer-logout" }, username);
      onSignOut(null);
    } catch (failure) {
      setError((failure as Error).message);
      setBusy(false);
    }
  }

  function navigate(next: Tab) {
    setTab(next);
    setNotice("");
    setError("");
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function changeCart(line: CartLine, delta = 1) {
    if (busy) return;
    submission.current = undefined;
    setCart((current) => {
      const found = current.find((item) => item.id === line.id);
      if (!found) return delta > 0 ? [...current, line] : current;
      return current
        .map((item) =>
          item.id === line.id
            ? { ...line, quantity: Math.min(12, found.quantity + delta) }
            : item,
        )
        .filter((item) => item.quantity > 0);
    });
  }

  async function sendOrder() {
    if (!table || !cart.length || busy) return;
    setBusy(true);
    setError("");
    submission.current ??= requestKey();
    try {
      await tavernApi(
        "",
        { action: "order", table, requestId: submission.current, lines: cart },
        username,
      );
      submission.current = undefined;
      setSubmittedQuotes(
        cart.filter((line) => line.kind === "custom").map((line) => line.id),
      );
      setCart([]);
      setCartFeedback(undefined);
      setCartOpen(false);
      navigate("journal");
      setNotice("已送到吧台，确认后会在这里更新。");
      await reload();
    } catch (failure) {
      setError((failure as Error).message);
      void reload().catch(() => undefined);
    } finally {
      setBusy(false);
    }
  }

  async function save(action: Record<string, unknown>) {
    ++dataRequest.current;
    const result = await tavernApi<GuestView>("", action, username);
    ++dataRequest.current;
    setData(result);
    if (action.action === "rating") refreshTaste();
  }

  async function claimDrink() {
    setBusy(true);
    setError("");
    try {
      await save({ action: "claim", code: claim });
      setClaim("");
      window.history.replaceState(null, "", window.location.pathname);
      navigate("journal");
      setNotice("已认领到你的记录。");
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function addMenu(item: MenuItem) {
    const now = performance.now();
    if (busy || now - (lastAddition.current.get(item.id) ?? -Infinity) < 450)
      return;
    const quantity = cart.find((line) => line.id === item.id)?.quantity ?? 0;
    if (quantity >= 12) return;
    lastAddition.current.set(item.id, now);
    changeCart({
      kind: "menu",
      id: item.id,
      price: item.price,
      name: item.name,
      quantity: 1,
    });
    setDetail(undefined);
    setNotice("");
    setCartFeedback({
      id: item.id,
      name: item.name,
      quantity: quantity + 1,
      at: now,
    });
  }

  function addCustom(item: QuotedDrink, name: string) {
    if (busy || cart.some((line) => line.id === item.id)) return;
    changeCart({
      kind: "custom",
      id: item.id,
      price: item.price,
      name,
      customName: name,
      quantity: 1,
    });
    setCartFeedback(undefined);
    void startPhoto(item.id, name);
  }

  function photoFor(id: string) {
    const starting = photoStarts[id];
    if (starting === "pending") return starting;
    return data?.creations.find((entry) => entry.id === id)?.photo ?? starting;
  }

  async function startPhoto(id: string, name = "") {
    const status = photoFor(id);
    const starting = status !== "pending" && status !== "ready";
    if (!starting && !name) return;
    if (starting)
      setPhotoStarts((current) => ({ ...current, [id]: "pending" }));
    try {
      await tavernApi("", { action: "start-diy-photo", id, name }, username);
      await reload();
      if (starting)
        setPhotoStarts((current) => {
          const next = { ...current };
          delete next[id];
          return next;
        });
    } catch (failure) {
      if (failure instanceof TavernRequestError && failure.status === 401) {
        onSessionLost();
        return;
      }
      if (starting)
        setPhotoStarts((current) => ({ ...current, [id]: "failed" }));
    }
  }

  const menu = data?.menu ?? [];
  const recommended = taste?.result?.items ?? [];
  const detailReason = viewingTaste
    ? recommended.find(({ id }) => id === detail?.id)?.reason
    : undefined;
  const filtered = viewingTaste
    ? recommended.flatMap(({ id }) => {
        const item = menu.find((drink) => drink.id === id);
        return item ? [item] : [];
      })
    : category === "全部酒款"
      ? menu
      : menu.filter((item) => item.category === category);
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);
  const total = cart.reduce((sum, line) => sum + line.quantity * line.price, 0);
  function openCart() {
    setError("");
    setCartFeedback(undefined);
    setCartOpen(true);
  }

  return (
    <div
      className={`tv tv-guest${tab === "recommend" ? " tv-guest-chat" : ""}`}
    >
      <TavernHeader
        home={scannedTable ? `/table/${scannedTable}` : "/"}
        navigation={
          <nav className="tv-nav" aria-label="酒馆功能">
            {tabs.map(({ id, label, hint, icon: Icon }) => (
              <button
                type="button"
                key={id}
                aria-label={`${label} · ${hint}`}
                title={hint}
                aria-current={tab === id ? "page" : undefined}
                onClick={() => navigate(id)}
              >
                <Icon size={20} aria-hidden="true" />
                <span lang="en">{label}</span>
              </button>
            ))}
          </nav>
        }
      >
        {scannedTable ? (
          <span className="tv-table">第 {scannedTable} 桌</span>
        ) : (
          <select
            className="tv-table"
            aria-label="所在桌号"
            value={table ?? ""}
            disabled={busy}
            onChange={(event) => {
              submission.current = undefined;
              setTable(event.target.value || undefined);
            }}
          >
            <option value="">选择桌号</option>
            {tables.map((number) => (
              <option key={number} value={number}>
                第 {number} 桌
              </option>
            ))}
          </select>
        )}
        <button className="tv-outline tv-bag" type="button" onClick={openCart}>
          <ShoppingBag size={17} /> 点单{" "}
          <b className="tv-bag-count" key={count}>
            {count}
          </b>
        </button>
        <button
          className="tv-outline tv-sign-out"
          type="button"
          title={`退出 ${username}`}
          aria-label="退出登录"
          disabled={busy}
          onClick={() => void signOut()}
        >
          <LogOut size={17} /> <span>退出</span>
        </button>
      </TavernHeader>
      <main className="tv-main">
        {tab === "menu" && (
          <section className="tv-hero">
            <Image
              className="tv-hero-image"
              src="/tavern/sentia-welcome.webp"
              alt=""
              width={1586}
              height={992}
              preload
              unoptimized
            />
            <div className="tv-hero-copy">
              <h1 lang="en">Welcome Sentia</h1>
              {data && (
                <button
                  type="button"
                  className="tv-outline"
                  onClick={() => navigate("recommend")}
                >
                  森夏推荐 <ArrowRight size={16} />
                </button>
              )}
            </div>
          </section>
        )}
        {!cartOpen && error && (
          <p className="tv-error" role="alert">
            {error}
          </p>
        )}
        {!data && (
          <section className="tv-panel tv-menu-status">
            {loadFailed ? (
              <>
                <p role="alert">酒单暂时没加载出来。</p>
                <button type="button" className="tv-outline" onClick={loadMenu}>
                  重新加载
                </button>
              </>
            ) : (
              <output>正在取酒单…</output>
            )}
          </section>
        )}
        {data && (
          <>
            {claim && (
              <div className="tv-notice">
                有一杯同桌顾客分享给你的酒。{" "}
                <button
                  type="button"
                  className="tv-primary"
                  disabled={busy}
                  onClick={() => void claimDrink()}
                >
                  认领这杯
                </button>
              </div>
            )}
            {notice && <output className="tv-notice">{notice}</output>}
            {tab === "menu" && (
              <>
                <div className="tv-menu-controls">
                  <fieldset className="tv-filters" aria-label="按风味筛选">
                    {menuCategories.map((item) => (
                      <button
                        className="tv-chip"
                        type="button"
                        key={item}
                        aria-pressed={category === item}
                        onClick={() => setCategory(item)}
                      >
                        {item}
                      </button>
                    ))}
                  </fieldset>
                  {viewingTaste ? (
                    filtered.length > 0 && <span>{filtered.length} 款推荐</span>
                  ) : (
                    <span>{filtered.length} 款在售</span>
                  )}
                </div>
                {viewingTaste && (
                  <div className="tv-menu-taste">
                    {taste?.failed ? (
                      <>
                        <p role="alert">暂时没能加载你的推荐。</p>
                        <button
                          type="button"
                          className="tv-outline"
                          onClick={refreshTaste}
                        >
                          重试
                        </button>
                      </>
                    ) : taste?.result ? (
                      <p>{taste.result.profile}</p>
                    ) : (
                      <output>森夏正在按你的口味选酒…</output>
                    )}
                  </div>
                )}
                <div className="tv-drink-grid">
                  {filtered.map((item) => {
                    const reason = viewingTaste
                      ? recommended.find((drink) => drink.id === item.id)
                          ?.reason
                      : undefined;
                    const quantity =
                      cart.find((line) => line.id === item.id)?.quantity ?? 0;
                    return (
                      <article
                        className="tv-drink-card"
                        data-in-cart={quantity > 0}
                        key={item.id}
                      >
                        <button
                          className="tv-drink-visual"
                          type="button"
                          onClick={() => setDetail(item)}
                          aria-label={`查看${item.name}`}
                        >
                          <DrinkImage src={item.image} name={item.name} />
                        </button>
                        <div className="tv-drink-body">
                          <small title={item.englishName}>
                            {item.englishName}
                          </small>
                          <button
                            className="tv-title-button"
                            type="button"
                            onClick={() => setDetail(item)}
                            title={item.name}
                          >
                            {item.name}
                          </button>
                          <p title={item.flavor}>{item.flavor}</p>
                          {reason && (
                            <p className="tv-drink-reason">{reason}</p>
                          )}
                          <div>
                            <strong>{money(item.price)}</strong>
                            <div className="tv-drink-quantity">
                              {quantity > 0 && (
                                <>
                                  <button
                                    className="tv-remove"
                                    type="button"
                                    aria-label={`减少${item.name}`}
                                    disabled={busy}
                                    onClick={() =>
                                      changeCart(
                                        {
                                          kind: "menu",
                                          id: item.id,
                                          price: item.price,
                                          name: item.name,
                                          quantity: 1,
                                        },
                                        -1,
                                      )
                                    }
                                  >
                                    <Minus size={15} />
                                  </button>
                                  <span
                                    className="tv-quantity-count"
                                    key={quantity}
                                    title={`${item.name}已点${quantity}杯`}
                                  >
                                    {quantity}
                                  </span>
                                </>
                              )}
                              <button
                                className="tv-add"
                                type="button"
                                aria-label={`加入${item.name}`}
                                disabled={busy || quantity >= 12}
                                onClick={() => addMenu(item)}
                              >
                                <Plus size={18} />
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
                {!viewingTaste && !filtered.length && (
                  <p className="tv-empty">这个分类暂时没有在售酒款。</p>
                )}
              </>
            )}
            {data && (
              <div hidden={tab !== "recommend"}>
                <TavernChat
                  username={username}
                  menu={menu}
                  visible={tab === "recommend"}
                  onDrink={setDetail}
                  onTasteChange={refreshTaste}
                />
              </div>
            )}
            <div hidden={tab !== "diy"}>
              <DiyStudio
                username={username}
                key={table ?? "unseated"}
                submittedQuotes={submittedQuotes}
                visible={tab === "diy"}
                showDock={tab === "diy" && !cartOpen && !detail}
                options={data.options}
                add={addCustom}
                cartIds={cart.map((line) => line.id)}
                onSaved={() => void reload().catch(() => undefined)}
                photoFor={photoFor}
                retryPhoto={(id, name) => void startPhoto(id, name)}
              />
            </div>
            {tab === "journal" && (
              <DrinkJournal
                orders={data.orders}
                creations={data.creations}
                save={save}
                onMenu={() => navigate("menu")}
                onDiy={() => navigate("diy")}
                photoFor={photoFor}
                retryPhoto={(id) => void startPhoto(id)}
              />
            )}
          </>
        )}
      </main>
      <footer className="tv-footer">
        <span>Sentia 酒馆</span>
        <Link href="/bar">
          吧台工作台 <ArrowRight size={14} />
        </Link>
      </footer>
      {tab === "menu" && count > 0 && !cartOpen && !detail && (
        <div className="tv-action-dock">
          <div>
            <strong>
              已点 {count} 杯 · {money(total)}
            </strong>
            {cartFeedback && <output>{cartFeedback.name}已加入</output>}
          </div>
          <button type="button" className="tv-primary" onClick={openCart}>
            查看点单 <ArrowRight size={16} />
          </button>
        </div>
      )}
      {cartFeedback && !cartOpen && !detail && (
        <output className="tv-cart-feedback" key={cartFeedback.at}>
          <span className="tv-feedback-check">
            <Check size={19} />
          </span>
          <span>
            <strong>{cartFeedback.name}已加入</strong>
            <small>
              这款已点{" "}
              {cart.find((line) => line.id === cartFeedback.id)?.quantity ??
                cartFeedback.quantity}{" "}
              杯
            </small>
          </span>
          <button
            type="button"
            onClick={() => {
              setCartOpen(true);
              setCartFeedback(undefined);
            }}
          >
            查看点单 <ArrowRight size={16} />
          </button>
        </output>
      )}
      {detail && (
        <div className="tv-overlay">
          <section
            className="tv-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={detail.name}
          >
            <button
              type="button"
              className="tv-close"
              aria-label="关闭酒款详情"
              onClick={() => setDetail(undefined)}
            >
              <X />
            </button>
            <div className="tv-detail-art">
              <DrinkImage src={detail.image} name={detail.name} />
            </div>
            <div className="tv-detail-copy">
              <p className="tv-kicker">{detail.englishName}</p>
              <h2>{detail.name}</h2>
              <p>
                {detail.flavor} · {detail.category}
              </p>
              {detailReason && <p>{detailReason}</p>}
              <h3>截图配方</h3>
              <p>{detail.ingredients}</p>
              {detail.recipeNote && <p>{detail.recipeNote}</p>}
              {detail.method && <p>{detail.method}</p>}
              <button
                className="tv-primary"
                type="button"
                onClick={() => addMenu(detail)}
              >
                加入点单 · {money(detail.price)} <Plus size={18} />
              </button>
            </div>
          </section>
        </div>
      )}
      {cartOpen && (
        <div className="tv-overlay">
          <section
            className="tv-sheet tv-cart"
            role="dialog"
            aria-modal="true"
            aria-label="点单清单"
          >
            <button
              type="button"
              className="tv-close"
              aria-label="关闭点单清单"
              onClick={() => setCartOpen(false)}
            >
              <X />
            </button>
            <ClipboardList size={26} />
            <h2>点单清单</h2>
            {error && (
              <p className="tv-error" role="alert">
                {error}
              </p>
            )}
            {!cart.length ? (
              <p>还没有选酒。</p>
            ) : (
              <>
                {cart.map((line) => (
                  <div key={line.id} className="tv-cart-line">
                    <span>
                      {line.name}
                      <small>{money(line.price)}</small>
                    </span>
                    <div>
                      <button
                        type="button"
                        aria-label={`减少${line.name}`}
                        disabled={busy}
                        onClick={() => changeCart(line, -1)}
                      >
                        −
                      </button>
                      <b>{line.quantity}</b>
                      {line.kind === "menu" && (
                        <button
                          type="button"
                          aria-label={`增加${line.name}`}
                          disabled={busy}
                          onClick={() => changeCart(line)}
                        >
                          +
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                <div className="tv-cart-total">
                  <span>合计</span>
                  <strong>{money(total)}</strong>
                </div>
                {table ? (
                  <button
                    className="tv-primary"
                    type="button"
                    disabled={busy || count > 12}
                    onClick={() => void sendOrder()}
                  >
                    {busy ? "提交中…" : "提交到吧台"} <ArrowRight size={17} />
                  </button>
                ) : (
                  <div className="tv-table-picker">
                    <p>选择所在桌号后提交。</p>
                    <div>
                      {tables.map((number) => (
                        <button
                          type="button"
                          key={number}
                          className="tv-chip"
                          onClick={() => {
                            submission.current = undefined;
                            setTable(number);
                          }}
                        >
                          {number} 桌
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {count > 12 && <p>一笔订单最多提交 12 杯。</p>}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
