import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { questions } from "@/lib/mixology/questions";
import type { Answers } from "@/lib/mixology/types";

function Avatar({ user = false }: { user?: boolean }) {
  return (
    <Image
      className="chat-avatar"
      src={`/mixology/chat/${user ? "carrot" : "rabbit"}.png`}
      alt={user ? "胡萝卜头像" : "兔子头像"}
      width={76}
      height={82}
    />
  );
}
export function Conversation({
  adult,
  answers,
  editing,
  mode,
  onMode,
  onAdult,
  onEdit,
  onAnswer,
}: {
  adult: boolean;
  answers: Partial<Answers>;
  editing: keyof Answers | null;
  mode: "recommend" | null;
  onMode: (mode: "recommend" | null) => void;
  onAdult: () => void;
  onEdit: (key: keyof Answers) => void;
  onAnswer: (key: keyof Answers, value: string) => void;
}) {
  const active =
    editing ?? questions.find((q) => !answers[q.key])?.key ?? "strength";
  const question = questions.find((q) => q.key === active) ?? questions[0];
  const complete = questions.every((q) => answers[q.key]) && !editing;
  const scrollKey = JSON.stringify([
    adult,
    mode,
    active,
    questions.map((item) => answers[item.key] ?? ""),
  ]);
  const messagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const messages = messagesRef.current;
    if (messages && scrollKey) {
      messages.scrollTo({ top: messages.scrollHeight, behavior: "smooth" });
    }
  }, [scrollKey]);

  return (
    <section
      className={`conversation reference-conversation ${adult ? "" : "age-gate-conversation"}`}
    >
      {!adult ? (
        <div className="chat-messages age-gate" ref={messagesRef}>
          <div className="speech">
            <Avatar />
            <p>本体验面向成年人，作品仅供创意表达，也可选择无酒精。</p>
          </div>
          <div className="user-speech">
            <button type="button" className="adult-confirm" onClick={onAdult}>
              我已成年，开始吧
            </button>
            <Avatar user />
          </div>
        </div>
      ) : (
        <div className="chat-messages" ref={messagesRef}>
          <div className="speech">
            <Avatar />
            <p>本体验面向成年人，作品仅供创意表达，也可选择无酒精。</p>
          </div>
          <div className="user-speech age-confirmation-row">
            <div className="answer age-confirmed">我已成年，开始吧</div>
            <Avatar user />
          </div>
          <div className="speech welcome">
            <Avatar />
            <p>
              欢迎来到森夏调酒室，我是你的专属调酒师吱吱，需要我帮你推荐一款适合你的鸡尾酒吗？
            </p>
          </div>
          {mode === "recommend" && (
            <div className="user-speech response-row">
              <button
                type="button"
                className="answer"
                onClick={() => onMode(null)}
              >
                需要，你来推荐<span>点击修改</span>
              </button>
              <Avatar user />
            </div>
          )}
          {mode === "recommend" &&
            questions.map((item) => {
              const answered = Boolean(answers[item.key]);
              if (!answered && item.key !== active) return null;
              return (
                <div className="chat-turn" key={item.key}>
                  <div className="speech question-speech">
                    <Avatar />
                    <p>{item.title}</p>
                  </div>
                  {answered && (
                    <div className="user-speech response-row">
                      <button
                        type="button"
                        className="answer"
                        onClick={() => onEdit(item.key)}
                      >
                        {answers[item.key]}
                        <span>点击修改</span>
                      </button>
                      <Avatar user />
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      )}
      {adult && mode === null && (
        <div className="question">
          <div className="options">
            <button type="button" onClick={() => onMode("recommend")}>
              需要，你来推荐
            </button>
            <Link href="/library">不需要，查看酒库</Link>
          </div>
        </div>
      )}
      {adult && mode === "recommend" && !complete && (
        <div className="question">
          <div className="options">
            {question.options.map((option) => (
              <button
                type="button"
                key={option}
                onClick={() => onAnswer(question.key, option)}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="chat-input">
        <input
          type="text"
          placeholder="你想要说点什么…"
          aria-label="你想要说点什么"
          disabled
        />
      </div>
    </section>
  );
}
