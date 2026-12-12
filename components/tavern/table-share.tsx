"use client";

import { UsersRound } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { tables } from "@/lib/tavern/catalog";
import {
  type TableShareSize,
  type TableShareView,
  tableShareSizes,
} from "@/lib/tavern/table-share";
import { tavernApi } from "@/lib/tavern/transport";

export function TableShare({
  username,
  table,
  onInterests,
}: {
  username: string;
  table?: string;
  onInterests: () => void;
}) {
  const [view, setView] = useState<TableShareView>();
  const [nickname, setNickname] = useState("");
  const [chosenTable, setChosenTable] = useState("");
  const [size, setSize] = useState<TableShareSize>(3);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const request = useRef(0);
  const writing = useRef(false);
  const effectiveTable = table ?? chosenTable;
  const phase = view?.phase;

  const refresh = useCallback(async () => {
    if (writing.current) return;
    const current = ++request.current;
    try {
      const result = await tavernApi<TableShareView>(
        "?view=table-share",
        undefined,
        username,
      );
      if (current === request.current) {
        setView(result);
        setError("");
      }
    } catch (failure) {
      if (current === request.current) setError((failure as Error).message);
    }
  }, [username]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (phase !== "waiting" && phase !== "offered" && phase !== "accepted")
      return;
    const timer = window.setInterval(() => {
      if (!document.hidden) void refresh();
    }, 3500);
    return () => window.clearInterval(timer);
  }, [phase, refresh]);

  async function update(action: Record<string, unknown>) {
    if (writing.current) return;
    writing.current = true;
    ++request.current;
    setBusy(true);
    setError("");
    try {
      setView(await tavernApi<TableShareView>("", action, username));
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }

  return (
    <section className="tv-panel tv-table-share" aria-label="拼桌">
      <h1>拼桌</h1>
      {error && (
        <p className="tv-error" role="alert">
          {error}
        </p>
      )}
      {!view &&
        (error ? (
          <button
            className="tv-outline"
            type="button"
            onClick={() => void refresh()}
          >
            重新加载
          </button>
        ) : (
          <output>正在查看拼桌状态…</output>
        ))}
      {view && (view.phase === "idle" || view.phase === "closed") && (
        <>
          {view.phase === "closed" && <p>这次拼桌已结束，可以再找一组。</p>}
          <form
            className="tv-share-form"
            onSubmit={(event) => {
              event.preventDefault();
              const submitter = (event.nativeEvent as SubmitEvent).submitter;
              const mode = submitter?.getAttribute("value") ?? "real";
              void update({
                action: "start-table-share",
                size,
                nickname: nickname.trim(),
                table: effectiveTable,
                mode,
              });
            }}
          >
            <div className="tv-share-fields">
              <label className="tv-field">
                拼桌昵称
                <input
                  value={nickname}
                  maxLength={16}
                  placeholder="选填，可随机生成"
                  onChange={(event) => setNickname(event.target.value)}
                />
              </label>
              <label className="tv-field">
                拼桌人数
                <select
                  value={size}
                  onChange={(event) => {
                    const selected = tableShareSizes.find(
                      (value) => String(value) === event.target.value,
                    );
                    if (selected) setSize(selected);
                  }}
                >
                  {tableShareSizes.map((value) => (
                    <option key={value} value={value}>
                      {value} 人（含你）
                    </option>
                  ))}
                </select>
              </label>
              {!table && (
                <label className="tv-field">
                  所在桌号
                  <select
                    value={chosenTable}
                    onChange={(event) => setChosenTable(event.target.value)}
                    required
                  >
                    <option value="">选择所在桌</option>
                    {tables.map((number) => (
                      <option key={number} value={number}>
                        第 {number} 桌
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            <p className="tv-caption">
              按兴趣画像匹配。开启拼桌后，接受邀请的同桌可查看你的兴趣画像。
            </p>
            <div className="tv-row-actions">
              <button
                className="tv-primary"
                type="submit"
                value="real"
                disabled={busy}
              >
                <UsersRound size={17} /> 找拼桌
              </button>
              <button
                className="tv-outline"
                type="submit"
                value="simulated"
                disabled={busy}
              >
                试试模拟拼桌
              </button>
              <button className="tv-chip" type="button" onClick={onInterests}>
                和森下聊兴趣
              </button>
            </div>
          </form>
        </>
      )}
      {view?.phase === "waiting" && (
        <>
          <output>
            正在寻找 {view.size} 人拼桌。有共同兴趣的顾客凑齐后，会出现邀请。
          </output>
          <button
            className="tv-outline"
            type="button"
            disabled={busy}
            onClick={() => void update({ action: "cancel-table-share" })}
          >
            取消匹配
          </button>
        </>
      )}
      {view && (view.phase === "offered" || view.phase === "accepted") && (
        <>
          <h2>
            {view.simulated ? "模拟拼桌" : view.ready ? "拼桌成功" : "拼桌邀请"}
          </h2>
          <output>
            {view.phase === "offered" ? (
              "接受后可查看同桌的兴趣画像。"
            ) : (
              <>
                {view.ready ? "参与者已确认" : "你已接受，等待其他顾客确认"}
                {view.table && ` · 建议在第 ${view.table} 桌见`}
              </>
            )}
          </output>
          <ul className="tv-share-guests">
            {view.guests.map((guest) => (
              <li className="tv-order" key={guest.slot}>
                <div className="tv-order-heading">
                  <h3>{guest.nickname}</h3>
                  <small>
                    {view.simulated
                      ? "模拟顾客"
                      : guest.accepted
                        ? "已接受"
                        : "待确认"}
                  </small>
                </div>
                <p className="tv-caption">共同兴趣 {guest.common} 项</p>
                {guest.interests &&
                  (guest.interests.length ? (
                    <ul
                      className="tv-share-interests"
                      aria-label={`${guest.nickname}的兴趣画像`}
                    >
                      {guest.interests.map((interest) => (
                        <li key={interest}>{interest}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="tv-caption">还没有兴趣记录。</p>
                  ))}
              </li>
            ))}
          </ul>
          <div className="tv-row-actions">
            {view.phase === "offered" && (
              <button
                className="tv-primary"
                type="button"
                disabled={busy}
                onClick={() =>
                  void update({
                    action: "answer-table-share",
                    id: view.id,
                    answer: "accept",
                  })
                }
              >
                接受拼桌
              </button>
            )}
            <button
              className="tv-outline"
              type="button"
              disabled={busy}
              onClick={() =>
                void update({
                  action: "answer-table-share",
                  id: view.id,
                  answer: "decline",
                })
              }
            >
              {view.phase === "offered" ? "拒绝拼桌" : "离开拼桌"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
