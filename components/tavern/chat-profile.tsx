"use client";

import { X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  type InterestProfile,
  isDrinkPreference,
} from "@/lib/tavern/interests";
import { tavernApi } from "@/lib/tavern/transport";

export function ChatProfile({
  username,
  close,
  onTasteChange,
}: {
  username: string;
  close: () => void;
  onTasteChange: () => void;
}) {
  const [profile, setProfile] = useState<InterestProfile>();
  const [error, setError] = useState("");
  const [removing, setRemoving] = useState<string>();
  const load = useCallback(async () => {
    setError("");
    try {
      setProfile(
        await tavernApi<InterestProfile>("?view=profile", undefined, username),
      );
    } catch (failure) {
      setError((failure as Error).message);
    }
  }, [username]);

  useEffect(() => {
    void load();
  }, [load]);

  async function forget(interest: string) {
    setError("");
    setRemoving(interest);
    try {
      setProfile(
        await tavernApi<InterestProfile>(
          "",
          {
            action: "forget-interest",
            interest,
          },
          username,
        ),
      );
      if (isDrinkPreference(interest)) onTasteChange();
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setRemoving(undefined);
    }
  }

  return (
    <div className="tv-overlay">
      <section
        className="tv-sheet tv-interest-profile"
        role="dialog"
        aria-modal="true"
        aria-label="我的画像"
      >
        <button
          type="button"
          className="tv-close"
          aria-label="关闭我的画像"
          onClick={close}
        >
          <X size={20} />
        </button>
        <h2>我的画像</h2>
        {error && (
          <p className="tv-error" role="alert">
            {error}
          </p>
        )}
        {profile ? (
          <>
            <div>
              <h3>喜好与兴趣</h3>
              {profile.interests.length ? (
                <ul>
                  {profile.interests.map((interest) => (
                    <li key={interest}>
                      <span>{interest}</span>
                      <button
                        className="tv-chip"
                        type="button"
                        aria-label={`删除「${interest}」`}
                        disabled={removing !== undefined}
                        onClick={() => void forget(interest)}
                      >
                        {removing === interest ? "删除中…" : "删除"}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>还没有记录。可以和森夏聊聊你平时喜欢做什么。</p>
              )}
            </div>
            <div>
              <h3>口味</h3>
              <p>{profile.taste}</p>
            </div>
          </>
        ) : error ? (
          <button
            type="button"
            className="tv-outline"
            onClick={() => void load()}
          >
            重试
          </button>
        ) : (
          <output>正在读取画像…</output>
        )}
      </section>
    </div>
  );
}
