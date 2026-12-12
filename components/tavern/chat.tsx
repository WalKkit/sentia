"use client";

import {
  ArrowRight,
  Beer,
  CupSoda,
  GlassWater,
  Martini,
  RotateCcw,
  Send,
  Wine,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { type MenuItem, money } from "@/lib/tavern/catalog";
import {
  type ChatChoices,
  type ChatReply,
  type ChatStep,
  type ChatTurn,
  chatGreeting,
  chatOptions,
  moodReplies,
  tasteReplies,
} from "@/lib/tavern/chat";
import { isDrinkPreference } from "@/lib/tavern/interests";
import { tavernApi } from "@/lib/tavern/transport";
import { TavernPet, type TavernPetCue } from "./chat-pet";
import { ChatProfile } from "./chat-profile";
import { DrinkImage } from "./ui";

type Bubble = ChatTurn & {
  items?: ChatReply["items"];
  source?: ChatReply["source"];
  savedInterests?: string[];
};

const welcome: Bubble = { role: "assistant", text: chatGreeting };

export function TavernChat({
  username,
  menu,
  visible,
  onDrink,
  onTasteChange,
}: {
  username: string;
  menu: MenuItem[];
  visible: boolean;
  onDrink: (drink: MenuItem) => void;
  onTasteChange: () => void;
}) {
  const [turns, setTurns] = useState<Bubble[]>([welcome]);
  const [choices, setChoices] = useState<ChatChoices>({});
  const [step, setStep] = useState<ChatStep | null>("mood");
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [petCue, setPetCue] = useState<TavernPetCue | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const lock = useRef(false);
  const messages = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (visible && messages.current && (turns.length || pending)) {
      messages.current.scrollTop = messages.current.scrollHeight;
    }
  }, [turns, pending, visible]);

  async function send(value: string, answers = choices, guided = false) {
    const text = value.trim();
    if (!text || lock.current) return;
    lock.current = true;
    const next: Bubble[] = [...turns, { role: "user", text }];
    setTurns(next);
    setInput("");
    setError("");
    setPetCue({ clip: "look" });
    setPending(true);
    try {
      const result = await tavernApi<ChatReply>(
        "",
        {
          action: "chat",
          guided,
          choices: answers,
          turns: next.slice(-8).map(({ role, text }) => ({ role, text })),
        },
        username,
      );
      setTurns([
        ...next,
        {
          role: "assistant",
          text: result.message,
          items: result.items,
          source: result.source,
          savedInterests: result.savedInterests,
        },
      ]);
      setStep(result.next);
      if (result.savedInterests?.some(isDrinkPreference)) onTasteChange();
    } catch {
      setTurns(turns);
      if (!guided) setInput(text);
      setError("这条消息没有发出去，再试一次吧。");
    } finally {
      lock.current = false;
      setPending(false);
    }
  }

  function choose(label: string) {
    if (!step || lock.current) return;
    const next = { ...choices, [step]: label };
    setChoices(next);
    setError("");
    if (step === "strength") {
      void send(label, next, true);
      return;
    }
    setPetCue({ clip: "look" });
    const response =
      step === "mood"
        ? moodReplies[label as keyof typeof moodReplies]
        : tasteReplies[label as keyof typeof tasteReplies];
    setTurns((current) => [
      ...current,
      { role: "user", text: label },
      { role: "assistant", text: response },
    ]);
    setStep(step === "mood" ? "taste" : "strength");
  }

  function restart() {
    setTurns([welcome]);
    setChoices({});
    setStep("mood");
    setInput("");
    setError("");
  }

  return (
    <div className="tv-chat-layout">
      <aside className="tv-chat-glasses" aria-hidden="true">
        <Martini />
        <Wine />
        <GlassWater />
        <Beer />
        <CupSoda />
      </aside>
      <section className="tv-panel tv-chat" aria-label="和森夏聊天">
        <div className="tv-chat-head">
          <h1>森夏</h1>
          <button
            className="tv-chip tv-chat-profile-toggle"
            type="button"
            onClick={() => setProfileOpen(true)}
          >
            我的画像
          </button>
          {turns.length > 1 && (
            <button
              className="tv-chip tv-chat-reset"
              type="button"
              disabled={pending}
              onClick={restart}
              aria-label="重新聊"
              title="重新聊"
            >
              <RotateCcw size={15} aria-hidden="true" />
            </button>
          )}
        </div>

        <div
          className="tv-chat-log"
          role="log"
          aria-label="聊天记录"
          ref={messages}
        >
          {turns.map((turn, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: 会话只按顺序追加，重开时清空。
            <div className="tv-chat-turn" data-role={turn.role} key={index}>
              {turn.role === "assistant" && (
                <span className="tv-chat-avatar" aria-hidden="true">
                  <Image
                    src="/mixology/zhizhi/avatar.webp"
                    alt=""
                    width={34}
                    height={34}
                    unoptimized
                  />
                </span>
              )}
              <div className="tv-chat-content">
                <p className="tv-chat-bubble">{turn.text}</p>
                {turn.source === "local" && (
                  <small className="tv-chat-source">本地回应</small>
                )}
                {Boolean(turn.savedInterests?.length) && (
                  <small className="tv-chat-source">
                    已记入画像：{turn.savedInterests?.join("、")}
                  </small>
                )}
                {Boolean(turn.items?.length) && (
                  <div className="tv-recommend-list tv-chat-drinks">
                    {turn.items?.map(({ id, reason }) => {
                      const drink = menu.find((item) => item.id === id);
                      if (!drink) return null;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onDrink(drink)}
                        >
                          <DrinkImage src={drink.image} name="" />
                          <span>
                            <strong>{drink.name}</strong>
                            <small>{reason}</small>
                          </span>
                          <b>{money(drink.price)}</b>
                          <ArrowRight size={16} />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              {turn.role === "user" && (
                <span
                  className="tv-chat-avatar tv-chat-avatar-guest"
                  aria-hidden="true"
                >
                  <Martini size={19} />
                </span>
              )}
            </div>
          ))}
          {pending && (
            <output className="tv-chat-pending">森夏正在回复…</output>
          )}
        </div>

        <div className="tv-chat-controls">
          <p className="tv-chat-source">
            你明确说出的喜好和兴趣会保存到「我的画像」。
          </p>
          {step && (
            <fieldset className="tv-chat-options" aria-label="快捷回复">
              {chatOptions[step].map((label) => (
                <button
                  className="tv-chip"
                  key={label}
                  type="button"
                  disabled={pending}
                  onClick={() => choose(label)}
                >
                  {label}
                </button>
              ))}
            </fieldset>
          )}
          {error && (
            <p className="tv-error" role="alert">
              {error}
            </p>
          )}
          <form
            className="tv-chat-compose"
            onSubmit={(event) => {
              event.preventDefault();
              void send(input);
              inputRef.current?.focus();
            }}
          >
            <textarea
              aria-label="想对森夏说的话"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              maxLength={360}
              rows={1}
              placeholder="想对森夏说点什么？"
              ref={inputRef}
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault();
                  void send(input);
                }
              }}
            />
            <button
              type="submit"
              className="tv-primary"
              disabled={!input.trim() || pending}
              aria-label="发送给森夏"
            >
              <Send size={17} />
              <span>发送</span>
            </button>
          </form>
        </div>
      </section>
      <div className="tv-chat-companion">
        {visible && (
          <TavernPet cue={petCue} onPet={() => setPetCue({ clip: "hello" })} />
        )}
      </div>
      {visible && profileOpen && (
        <ChatProfile
          username={username}
          close={() => setProfileOpen(false)}
          onTasteChange={onTasteChange}
        />
      )}
    </div>
  );
}
