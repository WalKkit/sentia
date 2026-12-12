"use client";

import {
  ArrowRight,
  Check,
  ClipboardList,
  LogOut,
  QrCode,
  RefreshCw,
  Settings,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  garnishOptions,
  glassOptions,
  iceOptions,
  money,
  tables,
} from "@/lib/tavern/catalog";
import { formatAbv } from "@/lib/tavern/diy";
import { materialGroups } from "@/lib/tavern/materials";
import { orderLabels } from "@/lib/tavern/orders";
import { type BarView, tavernApi } from "@/lib/tavern/transport";
import { TavernHeader } from "./ui";

const date = new Intl.DateTimeFormat("zh-CN", {
  hour: "2-digit",
  minute: "2-digit",
  month: "numeric",
  day: "numeric",
  timeZone: "Asia/Shanghai",
});

export function BarTavern() {
  const [data, setData] = useState<BarView>();
  const [loading, setLoading] = useState(true);
  const [key, setKey] = useState("");
  const [tab, setTab] = useState<"orders" | "codes" | "settings">("orders");
  const [filter, setFilter] = useState("进行中");
  const [table, setTable] = useState(tables[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const reload = useCallback(async () => {
    setData(await tavernApi<BarView>("?view=bar"));
  }, []);

  useEffect(() => {
    void reload()
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [reload]);

  const loggedIn = Boolean(data);
  useEffect(() => {
    if (!loggedIn || tab !== "orders") return;
    const timer = window.setInterval(() => {
      if (!document.hidden)
        void reload().catch((failure) => setError((failure as Error).message));
    }, 3500);
    return () => window.clearInterval(timer);
  }, [loggedIn, reload, tab]);

  async function perform(action: Record<string, unknown>, message = "") {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await tavernApi("", action);
      if (action.action === "logout") {
        setData(undefined);
        setKey("");
      } else {
        await reload();
      }
      if (action.action === "login") setKey("");
      setNotice(message);
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function refresh() {
    setError("");
    try {
      await reload();
    } catch (failure) {
      setError((failure as Error).message);
    }
  }

  const pending =
    data?.orders.filter((order) => order.status === "pending").length ?? 0;
  const filtered =
    data?.orders
      .filter((order) =>
        filter === "进行中"
          ? order.status === "pending" || order.status === "accepted"
          : filter === "全部订单" || order.status === filter,
      )
      .reverse() ?? [];

  return (
    <div className="tv">
      <TavernHeader>
        <Link className="tv-outline" href="/table/01">
          顾客酒单 <ArrowRight size={16} />
        </Link>
        {data && (
          <button
            className="tv-outline"
            type="button"
            disabled={busy}
            onClick={() => void perform({ action: "logout" })}
          >
            <LogOut size={17} /> 退出
          </button>
        )}
      </TavernHeader>
      <main className="tv-main">
        {error && (
          <p className="tv-error" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <output className="tv-notice">
            <Check size={17} /> {notice}
          </output>
        )}
        {loading && !data && <p className="tv-empty">正在连接吧台…</p>}
        {!loading && !data && (
          <section className="tv-panel tv-bar-login">
            <p className="tv-kicker">SENTIA BAR</p>
            <h1>吧台工作台</h1>
            <form
              className="tv-inline-form"
              onSubmit={(event) => {
                event.preventDefault();
                void perform({ action: "login", key });
              }}
            >
              <input
                aria-label="吧台密钥"
                type="password"
                autoComplete="current-password"
                placeholder="输入吧台密钥"
                value={key}
                onChange={(event) => setKey(event.target.value)}
                required
              />
              <button type="submit" className="tv-primary" disabled={busy}>
                登录 <ArrowRight size={17} />
              </button>
            </form>
          </section>
        )}
        {data && (
          <>
            <nav className="tv-nav tv-bar-nav" aria-label="吧台功能">
              <button
                type="button"
                aria-current={tab === "orders" ? "page" : undefined}
                onClick={() => setTab("orders")}
              >
                <ClipboardList size={17} /> 吧台订单{" "}
                {pending > 0 && <b>{pending}</b>}
              </button>
              <button
                type="button"
                aria-current={tab === "codes" ? "page" : undefined}
                onClick={() => setTab("codes")}
              >
                <QrCode size={17} /> 桌码
              </button>
              <button
                type="button"
                aria-current={tab === "settings" ? "page" : undefined}
                onClick={() => setTab("settings")}
              >
                <Settings size={17} /> 酒单与物料
              </button>
            </nav>
            <section className="tv-panel tv-bar">
              {tab === "orders" && (
                <>
                  <div className="tv-section-heading">
                    <div>
                      <p className="tv-kicker">BAR ORDERS</p>
                      <h1>吧台订单</h1>
                    </div>
                    <button
                      className="tv-outline"
                      type="button"
                      onClick={() => void refresh()}
                    >
                      <RefreshCw size={16} /> 刷新订单
                    </button>
                  </div>
                  <div className="tv-filters">
                    {[
                      ["进行中", "进行中"],
                      ["served", "已出品"],
                      ["cancelled", "已取消"],
                      ["全部订单", "全部订单"],
                    ].map(([id, label]) => (
                      <button
                        type="button"
                        key={id}
                        className="tv-chip"
                        aria-pressed={filter === id}
                        onClick={() => setFilter(id)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  {!filtered.length && (
                    <p className="tv-empty">这里还没有订单。</p>
                  )}
                  <div className="tv-bar-tables">
                    {tables
                      .filter((number) =>
                        filtered.some((order) => order.table === number),
                      )
                      .map((number) => (
                        <section className="tv-bar-table" key={number}>
                          <h2>{number} 桌</h2>
                          {filtered
                            .filter((order) => order.table === number)
                            .map((order) => (
                              <article className="tv-order" key={order.id}>
                                <div className="tv-order-heading">
                                  <div>
                                    <h3>
                                      #{order.id.slice(0, 6).toUpperCase()}
                                    </h3>
                                    <span>
                                      {date.format(new Date(order.placedAt))}
                                    </span>
                                  </div>
                                  <strong data-state={order.status}>
                                    {orderLabels[order.status]}
                                  </strong>
                                </div>
                                {order.items.map((item) => (
                                  <div
                                    className="tv-order-item-name tv-order-item"
                                    key={item.id}
                                  >
                                    <span>
                                      {item.name}
                                      {item.custom && (
                                        <small>
                                          {item.custom.recipe} ·{" "}
                                          {item.custom.build.glass} ·{" "}
                                          {item.custom.build.ice} ·{" "}
                                          {item.custom.build.garnish}
                                        </small>
                                      )}
                                      {item.custom?.abv !== undefined && (
                                        <small>
                                          估算酒精度{" "}
                                          {formatAbv(item.custom.abv)} · 冰融前
                                        </small>
                                      )}
                                      {item.custom?.method && (
                                        <small>
                                          调制方式 · {item.custom.method}
                                        </small>
                                      )}
                                      {item.custom?.warnings?.map((warning) => (
                                        <small key={warning}>{warning}</small>
                                      ))}
                                      {item.cost !== undefined && (
                                        <small>
                                          原料成本 {money(item.cost)}
                                        </small>
                                      )}
                                    </span>
                                    <strong>{money(item.price)}</strong>
                                  </div>
                                ))}
                                <div className="tv-cart-total">
                                  <span>合计</span>
                                  <strong>
                                    {money(
                                      order.items.reduce(
                                        (sum, item) => sum + item.price,
                                        0,
                                      ),
                                    )}
                                  </strong>
                                </div>
                                {(order.status === "pending" ||
                                  order.status === "accepted") && (
                                  <div className="tv-row-actions">
                                    <button
                                      type="button"
                                      className="tv-primary"
                                      disabled={busy}
                                      onClick={() => {
                                        const status =
                                          order.status === "pending"
                                            ? "accepted"
                                            : "served";
                                        void perform(
                                          {
                                            action: "status",
                                            id: order.id,
                                            status,
                                          },
                                          status === "accepted"
                                            ? "已确认接单。"
                                            : "已标记出品。",
                                        );
                                      }}
                                    >
                                      {order.status === "pending"
                                        ? "确认接单"
                                        : "标记出品"}
                                    </button>
                                    <button
                                      type="button"
                                      className="tv-outline"
                                      disabled={busy}
                                      onClick={() =>
                                        void perform(
                                          {
                                            action: "status",
                                            id: order.id,
                                            status: "cancelled",
                                          },
                                          "已取消订单。",
                                        )
                                      }
                                    >
                                      取消订单
                                    </button>
                                  </div>
                                )}
                              </article>
                            ))}
                        </section>
                      ))}
                  </div>
                </>
              )}
              {tab === "codes" && (
                <>
                  <p className="tv-kicker">TABLE QR</p>
                  <h1>桌码</h1>
                  <div className="tv-filters">
                    {tables.map((number) => (
                      <button
                        type="button"
                        className="tv-chip"
                        key={number}
                        aria-pressed={table === number}
                        onClick={() => setTable(number)}
                      >
                        {number} 桌
                      </button>
                    ))}
                  </div>
                  <div className="tv-qr">
                    <Image
                      unoptimized
                      src={`/api/tavern?view=qr&table=${table}`}
                      alt={`${table} 桌点单二维码`}
                      width={240}
                      height={240}
                    />
                    <Link href={`${data.tableOrigin}/table/${table}`}>
                      {data.tableOrigin}/table/{table}
                    </Link>
                    <a
                      className="tv-outline"
                      href={`/api/tavern?view=qr&table=${table}`}
                      download={`sentia-table-${table}.svg`}
                    >
                      下载桌码
                    </a>
                  </div>
                </>
              )}
              {tab === "settings" && (
                <>
                  <p className="tv-kicker">MENU & INGREDIENTS</p>
                  <h1>酒单与物料</h1>
                  <p>
                    初始售价、原料成本和酒精量是本地演示数据，请按店内实际配方与进货价调整。
                  </p>
                  <details open>
                    <summary>DIY 定价规则</summary>
                    <form
                      className="tv-setting-row"
                      onSubmit={(event) => {
                        event.preventDefault();
                        const fields = new FormData(event.currentTarget);
                        void perform(
                          {
                            action: "pricing",
                            markup: Number(fields.get("markup")),
                            minimum: Math.round(
                              Number(fields.get("minimum")) * 100,
                            ),
                          },
                          "已更新定价规则。",
                        );
                      }}
                    >
                      <label className="tv-field">
                        原料成本倍率
                        <input
                          required
                          name="markup"
                          type="number"
                          min="1"
                          max="10"
                          step="0.1"
                          defaultValue={data.pricing.markup}
                        />
                      </label>
                      <label className="tv-field">
                        最低售价（元）
                        <input
                          required
                          name="minimum"
                          type="number"
                          min="0"
                          max="1000"
                          step="0.01"
                          defaultValue={data.pricing.minimum / 100}
                        />
                      </label>
                      <button
                        type="submit"
                        className="tv-outline"
                        disabled={busy}
                      >
                        保存规则
                      </button>
                    </form>
                  </details>
                  <details>
                    <summary>在售酒款</summary>
                    {data.menu.map((drink) => (
                      <form
                        className="tv-setting-row"
                        key={drink.id}
                        onSubmit={(event) => {
                          event.preventDefault();
                          const fields = new FormData(event.currentTarget);
                          const ml = fields.get("alcoholMl");
                          void perform(
                            {
                              action: "menu",
                              id: drink.id,
                              price: Math.round(
                                Number(fields.get("price")) * 100,
                              ),
                              available: fields.has("available"),
                              alcoholMl: ml === "" ? null : Number(ml),
                            },
                            `${drink.name}已更新。`,
                          );
                        }}
                      >
                        <h3>{drink.name}</h3>
                        <label className="tv-field">
                          售价（元）
                          <input
                            name="price"
                            required
                            type="number"
                            min="1"
                            max="1000"
                            step="0.01"
                            defaultValue={drink.price / 100}
                          />
                        </label>
                        <label className="tv-field">
                          单杯纯酒精（ml）
                          <input
                            name="alcoholMl"
                            type="number"
                            min="0"
                            max="100"
                            step="0.1"
                            defaultValue={drink.alcoholMl ?? ""}
                          />
                        </label>
                        <label className="tv-check">
                          <input
                            type="checkbox"
                            name="available"
                            defaultChecked={drink.available}
                          />{" "}
                          在售
                        </label>
                        <button
                          type="submit"
                          className="tv-outline"
                          disabled={busy}
                        >
                          保存
                        </button>
                      </form>
                    ))}
                  </details>
                  <details>
                    <summary>DIY 材料成本与可用性</summary>
                    {materialGroups.map((group) => (
                      <section key={group.id} className="tv-material-admin">
                        <h2>{group.label}</h2>
                        {data.pricing.materials
                          .filter((item) => item.group === group.id)
                          .map((item) => (
                            <form
                              className="tv-setting-row"
                              key={item.id}
                              onSubmit={(event) => {
                                event.preventDefault();
                                const fields = new FormData(
                                  event.currentTarget,
                                );
                                void perform(
                                  {
                                    action: "diy-material",
                                    id: item.id,
                                    cost: Math.round(
                                      Number(fields.get("cost")) * 100,
                                    ),
                                    abv: Number(fields.get("abv") ?? 0),
                                    available: fields.has("available"),
                                  },
                                  `${item.label}已更新。`,
                                );
                              }}
                            >
                              <h3>
                                {item.label}
                                <small>
                                  按 {item.referenceAmount} {item.unit} 计成本
                                </small>
                              </h3>
                              <label className="tv-field">
                                参考份量成本（元）
                                <input
                                  name="cost"
                                  required
                                  type="number"
                                  min="0"
                                  max="500"
                                  step="0.01"
                                  defaultValue={item.referenceCost / 100}
                                />
                              </label>
                              {(group.id === "base" ||
                                group.id === "flavor") && (
                                <label className="tv-field">
                                  酒精浓度（%）
                                  <input
                                    name="abv"
                                    required
                                    type="number"
                                    min="0"
                                    max="80"
                                    step="0.1"
                                    defaultValue={item.abv}
                                  />
                                </label>
                              )}
                              <label className="tv-check">
                                <input
                                  type="checkbox"
                                  name="available"
                                  defaultChecked={item.available}
                                />{" "}
                                可用
                              </label>
                              <button
                                type="submit"
                                className="tv-outline"
                                disabled={busy}
                              >
                                保存
                              </button>
                            </form>
                          ))}
                      </section>
                    ))}
                  </details>
                  <details>
                    <summary>杯型、冰块与装饰</summary>
                    {glassOptions.map((item) => (
                      <div className="tv-setting-row" key={item}>
                        <h3>{item}</h3>
                        <button
                          type="button"
                          className="tv-chip"
                          aria-pressed={data.pricing.glasses[item]}
                          disabled={busy}
                          onClick={() =>
                            void perform(
                              {
                                action: "material",
                                group: "glasses",
                                id: item,
                                available: !data.pricing.glasses[item],
                              },
                              `${item}已更新。`,
                            )
                          }
                        >
                          {data.pricing.glasses[item] ? "可用" : "停用"}
                        </button>
                      </div>
                    ))}
                    {(["ice", "garnishes"] as const).flatMap((group) =>
                      (group === "ice" ? iceOptions : garnishOptions)
                        .filter((item) => item !== "不放")
                        .map((item) => {
                          const price =
                            group === "ice"
                              ? data.pricing.ice[
                                  item as keyof typeof data.pricing.ice
                                ]
                              : data.pricing.garnishes[
                                  item as keyof typeof data.pricing.garnishes
                                ];
                          return (
                            <form
                              className="tv-setting-row"
                              key={item}
                              onSubmit={(event) => {
                                event.preventDefault();
                                const fields = new FormData(
                                  event.currentTarget,
                                );
                                void perform(
                                  {
                                    action: "material",
                                    group,
                                    id: item,
                                    cost: fields.has("available")
                                      ? Math.round(
                                          Number(fields.get("cost")) * 100,
                                        )
                                      : null,
                                  },
                                  `${item}已更新。`,
                                );
                              }}
                            >
                              <h3>{item}</h3>
                              <label className="tv-field">
                                每份成本（元）
                                <input
                                  name="cost"
                                  type="number"
                                  min="0"
                                  max="500"
                                  step="0.01"
                                  defaultValue={(price ?? 0) / 100}
                                />
                              </label>
                              <label className="tv-check">
                                <input
                                  type="checkbox"
                                  name="available"
                                  defaultChecked={price !== null}
                                />{" "}
                                可用
                              </label>
                              <button
                                type="submit"
                                className="tv-outline"
                                disabled={busy}
                              >
                                保存
                              </button>
                            </form>
                          );
                        }),
                    )}
                  </details>
                </>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
