"use client";

import {
  ArrowRight,
  BookOpen,
  ClipboardList,
  Sparkles,
  Star,
} from "lucide-react";
import { useState } from "react";
import { feedbackTags, money } from "@/lib/tavern/catalog";
import {
  type GuestItem,
  type GuestOrder,
  monthlyIntake,
  orderLabels,
  type Preference,
} from "@/lib/tavern/orders";

type Save = (action: Record<string, unknown>) => Promise<void>;
const date = new Intl.DateTimeFormat("zh-CN", {
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Shanghai",
});

function DrinkFeedback({
  item,
  order,
  save,
}: {
  item: GuestItem;
  order: GuestOrder;
  save: Save;
}) {
  const [open, setOpen] = useState(false);
  const [share, setShare] = useState(false);
  const [score, setScore] = useState(item.rating?.score ?? 0);
  const [tags, setTags] = useState(item.rating?.tags ?? []);
  const [note, setNote] = useState(item.rating?.note ?? "");
  const [active, setActive] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);

  async function submit(action: Record<string, unknown>, text: string) {
    setMessage("");
    setError(false);
    setActive(true);
    try {
      await save({ ...action, id: item.id });
      setMessage(text);
      if (action.action === "rating") setOpen(false);
    } catch (failure) {
      setError(true);
      setMessage((failure as Error).message);
    } finally {
      setActive(false);
    }
  }

  return (
    <div className="tv-order-item">
      <div className="tv-order-item-name">
        <span>
          {item.name}
          <small>{item.custom?.recipe}</small>
        </span>
        <strong>{money(item.price)}</strong>
      </div>
      {order.status !== "cancelled" && item.mine && (
        <div className="tv-row-actions">
          {item.claimCode && !item.rating && item.consumed === undefined && (
            <button
              className="tv-chip"
              type="button"
              onClick={() => setShare(!share)}
            >
              {share ? "收起链接" : "分享认领"}
            </button>
          )}
          {order.status === "served" && (
            <>
              <button
                className="tv-chip"
                type="button"
                onClick={() => setOpen(!open)}
              >
                <Star size={14} />
                {item.rating ? `${item.rating.score} 分 · 修改` : "打个分"}
              </button>
              <label className="tv-inline-label">
                喝了{" "}
                <select
                  disabled={active}
                  aria-label={`${item.name}实际喝了多少`}
                  value={item.consumed ?? ""}
                  onChange={(event) => {
                    const value = event.target.value;
                    void submit(
                      {
                        action: "consume",
                        portions: value === "" ? null : Number(value),
                      },
                      value === "" ? "已清除饮酒量。" : "已记录实际饮用量。",
                    );
                  }}
                >
                  <option value="">未记录</option>
                  <option value="0">没喝</option>
                  <option value="0.25">¼ 杯</option>
                  <option value="0.5">半杯</option>
                  <option value="0.75">¾ 杯</option>
                  <option value="1">1 杯</option>
                </select>
              </label>
            </>
          )}
        </div>
      )}
      {order.status !== "cancelled" && !item.mine && (
        <small className="tv-caption">已由同桌顾客认领</small>
      )}
      {share && item.claimCode && (
        <label className="tv-field">
          发给同桌顾客
          <input
            aria-label="认领链接"
            readOnly
            onFocus={(event) => event.target.select()}
            value={`${window.location.origin}/table/${order.table}?claim=${item.claimCode}`}
          />
        </label>
      )}
      {open && item.mine && order.status === "served" && (
        <form
          className="tv-rating"
          onSubmit={(event) => {
            event.preventDefault();
            if (score)
              void submit(
                { action: "rating", score, tags, note },
                "已保存评分，推荐会根据你的反馈更新。",
              );
          }}
        >
          <fieldset className="tv-stars">
            <legend className="sr-only">评分</legend>
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                type="button"
                key={value}
                aria-label={`${value} 分`}
                aria-pressed={score === value}
                onClick={() => setScore(value)}
              >
                <Star
                  size={27}
                  fill={value <= score ? "currentColor" : "none"}
                />
              </button>
            ))}
          </fieldset>
          <div className="tv-filters">
            {feedbackTags.map((tag) => (
              <button
                type="button"
                key={tag}
                className="tv-chip"
                aria-pressed={tags.includes(tag)}
                onClick={() =>
                  setTags((current) =>
                    current.includes(tag)
                      ? current.filter((saved) => saved !== tag)
                      : [...current, tag],
                  )
                }
              >
                {tag}
              </button>
            ))}
          </div>
          <label className="tv-field">
            想补充什么 <span>选填</span>
            <textarea
              maxLength={160}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="例如，青柠香很喜欢，糖浆想少一点"
            />
          </label>
          <button
            type="submit"
            className="tv-primary"
            disabled={!score || active}
          >
            保存评分
          </button>
        </form>
      )}
      {message && (
        <p
          className={error ? "tv-error" : "tv-caption"}
          role={error ? "alert" : "status"}
        >
          {message}
        </p>
      )}
    </div>
  );
}

export function DrinkJournal({
  orders,
  preference,
  save,
  onMenu,
}: {
  orders: GuestOrder[];
  preference?: Preference;
  save: Save;
  onMenu: () => void;
}) {
  const [view, setView] = useState<"orders" | "drink">("orders");
  const currentMonth = new Intl.DateTimeFormat("sv-SE", {
    year: "numeric",
    month: "2-digit",
    timeZone: "Asia/Shanghai",
  });
  const [month, setMonth] = useState(() => currentMonth.format(new Date()));
  const intake = monthlyIntake(orders, month);
  const hasDiy = orders.some(
    (order) =>
      order.status === "served" &&
      order.items.some((item) => item.mine && item.kind === "custom"),
  );
  const profile = preference?.profile ?? "";
  const title = hasDiy
    ? "创意调酒师"
    : preference?.count && /果香|柑橘/.test(profile)
      ? "果香探索家"
      : preference?.count
        ? "风味记录员"
        : "初来酒馆";

  return (
    <section className="tv-panel tv-journal">
      <p className="tv-kicker">MY SENTIA</p>
      <h1>我的记录</h1>
      <div className="tv-profile">
        <Sparkles size={24} />
        <div>
          <strong>{title}</strong>
          <p>{profile || "在这里回看点单、评分和实际饮用量。"}</p>
        </div>
      </div>
      <div className="tv-filters">
        <button
          className="tv-chip"
          type="button"
          aria-pressed={view === "orders"}
          onClick={() => setView("orders")}
        >
          <ClipboardList size={15} /> 我的点单
        </button>
        <button
          className="tv-chip"
          type="button"
          aria-pressed={view === "drink"}
          onClick={() => setView("drink")}
        >
          <BookOpen size={15} /> 饮酒记录
        </button>
      </div>
      {view === "orders" && (
        <>
          {!orders.length && (
            <div className="tv-empty">
              <p>你还没有点单。吧台出品后，可以来这里评分和记录饮用量。</p>
              <button className="tv-primary" type="button" onClick={onMenu}>
                查看酒单 <ArrowRight size={17} />
              </button>
            </div>
          )}
          {orders.map((order) => (
            <article key={order.id} className="tv-order">
              <div className="tv-order-heading">
                <div>
                  <h2>
                    {order.table} 桌{" "}
                    <small>#{order.id.slice(0, 6).toUpperCase()}</small>
                  </h2>
                  <span>
                    {date.format(new Date(order.placedAt))} ·{" "}
                    {money(order.total)}
                  </span>
                </div>
                <strong data-state={order.status}>
                  {orderLabels[order.status]}
                </strong>
              </div>
              {order.items.map((item) => (
                <DrinkFeedback
                  key={item.id}
                  item={item}
                  order={order}
                  save={save}
                />
              ))}
            </article>
          ))}
        </>
      )}
      {view === "drink" && (
        <div className="tv-intake">
          <label className="tv-field">
            月份
            <input
              type="month"
              value={month}
              onChange={(event) =>
                setMonth(event.target.value || currentMonth.format(new Date()))
              }
            />
          </label>
          <div className="tv-stat-grid">
            <div>
              <strong>{intake.portions}</strong>
              <span>实饮杯数</span>
            </div>
            <div>
              <strong>{intake.days}</strong>
              <span>饮酒天数</span>
            </div>
            <div>
              <strong>
                {intake.records.length > intake.unknown
                  ? Math.round(intake.grams)
                  : "—"}
              </strong>
              <span>估算纯酒精（克）</span>
            </div>
          </div>
          {Boolean(intake.unknown) && (
            <p className="tv-caption">
              其中 {intake.unknown} 项缺少酒精数据，估算只统计其余记录。
            </p>
          )}
          {intake.records.map(({ day, item, portions }) => (
            <div className="tv-order-item-name tv-intake-row" key={item.id}>
              <span>
                {item.name}
                <small>{day}</small>
              </span>
              <strong>{portions} 杯</strong>
            </div>
          ))}
          {!intake.records.length && (
            <p className="tv-empty">
              这个月还没有确认过饮用量。可以在「我的点单」里选择实际喝了多少。
            </p>
          )}
        </div>
      )}
    </section>
  );
}
