"use client";

import { ArrowRight } from "lucide-react";
import Image from "next/image";
import { type FormEvent, useState } from "react";
import { customerGenders } from "@/lib/tavern/customer-profile";
import { tavernApi } from "@/lib/tavern/transport";
import { TavernHeader } from "./ui";

export function GuestEntry({
  table,
  checking,
  checkFailed,
  retry,
  signedIn,
}: {
  table?: string;
  checking: boolean;
  checkFailed: boolean;
  retry: () => void;
  signedIn: (username: string) => void;
}) {
  const [entered, setEntered] = useState(false);
  const [register, setRegister] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    setPending(true);
    setError("");
    try {
      const { username } = await tavernApi<{ username: string }>("", {
        action: register ? "customer-register" : "customer-login",
        username: data.get("username"),
        password: data.get("password"),
        adult: data.has("terms"),
        ...(register && {
          gender: data.get("gender"),
          birthDate: data.get("birthDate"),
        }),
      });
      signedIn(username);
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setPending(false);
    }
  }

  if (!entered) {
    return (
      <main className="tv-welcome">
        <div className="tv-welcome-art">
          <Image
            src="/tavern/sentia-entry.webp"
            alt="SENTIA，仅限成年人体验"
            fill
            preload
            unoptimized
          />
          <button
            type="button"
            className="tv-welcome-enter"
            aria-label="进入酒馆"
            onClick={() => setEntered(true)}
          >
            <Image
              src="/tavern/sentia-mark.webp"
              alt=""
              width={32}
              height={32}
              unoptimized
            />
            <span lang="en">Enter the bar</span>
          </button>
        </div>
      </main>
    );
  }

  return (
    <div className="tv">
      <TavernHeader home={table ? `/table/${table}` : "/"}>
        {table && <span className="tv-table">第 {table} 桌</span>}
      </TavernHeader>
      <main className="tv-main">
        <div className="tv-entry">
          <section className="tv-entry-hero">
            <Image
              className="tv-hero-image"
              src="/tavern/sentia-welcome.webp"
              alt=""
              fill
              preload
              unoptimized
            />
            <div className="tv-entry-title">
              <h1>欢迎来到 Sentia</h1>
              <p>登录后点单，留下你的酒单和口味记录。</p>
            </div>
          </section>
          <section className="tv-entry-panel" aria-label="酒馆账号">
            {checking ? (
              <output>正在检查登录状态…</output>
            ) : checkFailed ? (
              <>
                <p role="alert">登录状态暂时无法加载。</p>
                <button type="button" className="tv-primary" onClick={retry}>
                  重试
                </button>
              </>
            ) : (
              <>
                <h2>{register ? "注册酒馆账号" : "登录酒馆"}</h2>
                <form
                  className="tv-entry-form"
                  key={String(register)}
                  onSubmit={submit}
                >
                  <label>
                    用户名
                    <input
                      name="username"
                      placeholder="3–24 位字母、数字或下划线"
                      autoComplete="username"
                      autoCapitalize="none"
                      spellCheck={false}
                      required
                      minLength={3}
                      maxLength={24}
                    />
                  </label>
                  <label>
                    密码
                    <input
                      name="password"
                      type="password"
                      placeholder={register ? "至少 8 个字符" : "输入账号密码"}
                      autoComplete={
                        register ? "new-password" : "current-password"
                      }
                      required
                      minLength={register ? 8 : undefined}
                      maxLength={128}
                    />
                  </label>
                  {register && (
                    <div className="tv-entry-profile">
                      <label>
                        性别
                        <select name="gender" defaultValue="" required>
                          <option value="" disabled>
                            请选择
                          </option>
                          {customerGenders.map((gender) => (
                            <option key={gender} value={gender}>
                              {gender}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        出生日期
                        <input
                          name="birthDate"
                          type="date"
                          autoComplete="bday"
                          required
                        />
                      </label>
                    </div>
                  )}
                  <fieldset className="tv-entry-terms">
                    <legend>酒馆条款</legend>
                    <ol id="guest-entry-terms">
                      <li>
                        本酒馆仅向年满 18
                        周岁的顾客提供酒精饮品。吧台核实年龄时，请出示有效证件。
                      </li>
                      <li>请适量饮酒。饮酒后请勿驾驶。</li>
                    </ol>
                    <label className="tv-entry-accept">
                      <input
                        name="terms"
                        type="checkbox"
                        aria-describedby="guest-entry-terms"
                        required
                      />
                      我已阅读并确认上述条款
                    </label>
                  </fieldset>
                  {error && (
                    <p className="tv-error" role="alert">
                      {error}
                    </p>
                  )}
                  <button
                    className="tv-primary"
                    type="submit"
                    disabled={pending}
                  >
                    {pending
                      ? "正在提交…"
                      : register
                        ? "注册并进入"
                        : "登录并进入"}
                    <ArrowRight size={17} />
                  </button>
                </form>
                <div className="tv-entry-switch">
                  <span>{register ? "已有账号？" : "第一次来？"}</span>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => {
                      setError("");
                      setRegister(!register);
                    }}
                  >
                    {register ? "去登录" : "注册账号"}
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
