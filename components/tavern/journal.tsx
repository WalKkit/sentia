"use client";

import { ArrowRight, ClipboardList, GlassWater, Star } from "lucide-react";
import { useState } from "react";
import { feedbackTags, money } from "@/lib/tavern/catalog";
import {
  type DiyCreation,
  type DiyPhotoStatus,
  type GuestItem,
  type GuestOrder,
  orderLabels,
} from "@/lib/tavern/orders";
import { DiyPhoto } from "./diy-photo";

type Save = (action: Record<string, unknown>) => Promise<void>;
const date = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric",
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
            <button
              className="tv-chip"
              type="button"
              onClick={() => setOpen(!open)}
            >
              <Star size={14} />
              {item.rating ? `${item.rating.score} 分 · 修改` : "打个分"}
            </button>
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
  creations,
  save,
  onMenu,
  onDiy,
  photoFor,
  retryPhoto,
}: {
  orders: GuestOrder[];
  creations: DiyCreation[];
  save: Save;
  onMenu: () => void;
  onDiy: () => void;
  photoFor: (id: string) => DiyPhotoStatus | undefined;
  retryPhoto: (id: string) => void;
}) {
  const [view, setView] = useState<"orders" | "diy">("orders");

  return (
    <section className="tv-panel tv-journal">
      <h1>我的记录</h1>
      <div className="tv-filters tv-journal-tabs">
        <button
          className="tv-chip"
          type="button"
          aria-pressed={view === "orders"}
          onClick={() => setView("orders")}
        >
          <ClipboardList size={15} /> 历史订单
        </button>
        <button
          className="tv-chip"
          type="button"
          aria-pressed={view === "diy"}
          onClick={() => setView("diy")}
        >
          <GlassWater size={15} /> 我的自调
        </button>
      </div>
      {view === "orders" && (
        <>
          {!orders.length && (
            <div className="tv-empty">
              <p>你还没有订单。</p>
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
      {view === "diy" && (
        <>
          {!creations.length && (
            <div className="tv-empty">
              <p>完成的自调配方会出现在这里。</p>
              <button className="tv-primary" type="button" onClick={onDiy}>
                自调一杯 <ArrowRight size={17} />
              </button>
            </div>
          )}
          {creations.map(({ id, name, createdAt, recipe, serving, method }) => (
            <article className="tv-order" key={id}>
              <div className="tv-order-heading">
                <div>
                  <h2>{name}</h2>
                  <time dateTime={createdAt} className="tv-caption">
                    {date.format(new Date(createdAt))}
                  </time>
                </div>
              </div>
              <div className="tv-order-item">
                <DiyPhoto
                  id={id}
                  name={name}
                  status={photoFor(id)}
                  onRetry={() => retryPhoto(id)}
                />
                <p>{recipe}</p>
                <p className="tv-caption">
                  {Object.values(serving).join(" · ")}
                </p>
                {method && (
                  <details>
                    <summary>调制步骤</summary>
                    <p>{method}</p>
                  </details>
                )}
              </div>
            </article>
          ))}
        </>
      )}
    </section>
  );
}
