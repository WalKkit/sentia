import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { exportFields, updateArtwork } from "@/lib/mixology/artwork";
import {
  gameGarnishes,
  gameGlasses,
  gameIce,
} from "@/lib/mixology/game-assets";
import { fallbackName, parseNameResult } from "@/lib/mixology/names";
import { renderArtwork } from "@/lib/mixology/render-artwork";
import { limitCharacters } from "@/lib/mixology/text";
import type { Artwork } from "@/lib/mixology/types";

export function Decorate({
  artwork,
  mood,
  onChange,
  onBack,
  backLabel = "返回推荐",
}: {
  artwork: Artwork;
  mood: import("@/lib/mixology/types").Answers["mood"];
  onChange: (a: Artwork) => void;
  onBack: () => void;
  backLabel?: string;
}) {
  const [step, setStep] = useState<"decorate" | "text" | "preview">("decorate");
  const [category, setCategory] = useState<"gameGlass" | "ice" | "garnish">(
    "gameGlass",
  );
  const categoryLabels = { gameGlass: "酒杯", ice: "冰块", garnish: "装饰" };
  const categoryAssets = {
    gameGlass: gameGlasses,
    ice: gameIce,
    garnish: gameGarnishes,
  };
  const categoryFolders = {
    gameGlass: "glasses",
    ice: "ice",
    garnish: "garnishes",
  };
  const [url, setUrl] = useState("");
  const [renderedRevision, setRenderedRevision] = useState(-1);
  const [renderedStep, setRenderedStep] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const request = useRef(0);
  const latest = useRef(artwork);
  latest.current = artwork;
  useEffect(() => {
    let ignore = false;
    renderArtwork(exportFields(artwork), step !== "decorate")
      .then((canvas) => {
        if (!ignore) {
          setUrl(canvas.toDataURL("image/png"));
          setRenderedRevision(artwork.revision);
          setRenderedStep(step);
          setError("");
        }
      })
      .catch(() => {
        if (!ignore) {
          setUrl("");
          setError("图片生成失败，请返回修改后重试。");
        }
      });
    return () => {
      ignore = true;
    };
  }, [artwork, step]);
  useEffect(
    () => () => {
      request.current++;
    },
    [],
  );
  function change(patch: Parameters<typeof updateArtwork>[1]) {
    request.current++;
    setBusy(false);
    onChange(updateArtwork(artwork, patch));
  }
  async function name() {
    const id = ++request.current;
    const snapshot = latest.current;
    setBusy(true);
    let value = fallbackName([snapshot.name]);
    try {
      const response = await fetch("/api/names", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mood,
          drinkId: snapshot.drinkId,
          previousNames: [snapshot.name],
        }),
        signal: AbortSignal.timeout(30000),
      });
      if (!response.ok) throw new Error();
      value = parseNameResult(await response.json());
    } catch {}
    if (
      request.current === id &&
      latest.current.revision === snapshot.revision
    ) {
      onChange(updateArtwork(latest.current, { name: value }));
      setBusy(false);
    }
  }
  return (
    <section className={`studio studio-${step}`}>
      <button type="button" onClick={onBack}>
        {backLabel}
      </button>
      <h2>
        {step === "decorate"
          ? "装扮你的饮品"
          : step === "text"
            ? "写下此刻的心情"
            : "你的作品卡"}
      </h2>
      <p>自由创作，仅供视觉体验</p>
      {url && renderedStep === step && (
        // biome-ignore lint/performance/noImgElement: 本地 Canvas PNG 供长按保存，无远程图片请求。
        <img className="artwork-preview" src={url} alt="当前饮品作品卡" />
      )}
      {error && <p>{error}</p>}
      {step === "decorate" && (
        <>
          <div className="studio-controls">
            <div className="category-tabs">
              {(
                Object.keys(categoryLabels) as (keyof typeof categoryLabels)[]
              ).map((key) => (
                <button
                  type="button"
                  key={key}
                  aria-pressed={category === key}
                  className={category === key ? "selected-category" : ""}
                  onClick={() => setCategory(key)}
                >
                  {categoryLabels[key]}
                </button>
              ))}
            </div>
            <fieldset className="category-options" key={category}>
              <legend className="sr-only">{categoryLabels[category]}</legend>
              {[
                ...(category === "gameGlass" ? [] : ["不放"]),
                ...Object.keys(categoryAssets[category]),
              ].map((value) => {
                const assets: Record<
                  string,
                  {
                    file: string;
                    crop: [number, number, number, number];
                    size: [number, number];
                  }
                > = categoryAssets[category];
                const asset = assets[value];
                return (
                  <button
                    type="button"
                    key={value}
                    aria-pressed={artwork[category] === value}
                    className={artwork[category] === value ? "active" : ""}
                    onClick={() => change({ [category]: value })}
                  >
                    {asset && (
                      <span
                        className="asset-thumb"
                        style={{
                          aspectRatio: `${asset.crop[2]} / ${asset.crop[3]}`,
                        }}
                      >
                        <Image
                          src={`/mixology/game-assets/${categoryFolders[category]}/${asset.file}.png`}
                          width={asset.size[0]}
                          height={asset.size[1]}
                          alt=""
                          style={{
                            width: `${(asset.size[0] / asset.crop[2]) * 100}%`,
                            left: `${(-asset.crop[0] / asset.crop[2]) * 100}%`,
                            top: `${(-asset.crop[1] / asset.crop[3]) * 100}%`,
                          }}
                        />
                      </span>
                    )}
                    <span>{value}</span>
                  </button>
                );
              })}
            </fieldset>
          </div>
          <button
            type="button"
            className="primary"
            onClick={() => {
              setStep("text");
              if (!artwork.nameInitialized) void name();
            }}
          >
            下一步，写下心情
          </button>
        </>
      )}
      {step === "text" && (
        <div className="text-editor">
          <label>
            名字（最多10字）
            <input
              value={artwork.name}
              onChange={(e) =>
                change({ name: limitCharacters(e.target.value, 10) })
              }
            />
          </label>
          <button type="button" disabled={busy} onClick={() => void name()}>
            {busy ? "正在起名…" : "换个名字"}
          </button>
          <button type="button" onClick={() => change({ name: "" })}>
            清空名字
          </button>
          <label>
            心情文字（最多50字，可留空）
            <textarea
              value={artwork.message}
              onChange={(e) =>
                change({ message: limitCharacters(e.target.value, 50) })
              }
            />
          </label>
          <button type="button" onClick={() => setStep("decorate")}>
            返回装扮
          </button>
          <button
            type="button"
            className="primary"
            onClick={() => setStep("preview")}
          >
            预览作品卡
          </button>
        </div>
      )}
      {step === "preview" && (
        <>
          <button type="button" onClick={() => setStep("text")}>
            返回编辑
          </button>
          {url &&
            renderedRevision === artwork.revision &&
            renderedStep === step && (
              <a
                className="primary"
                href={url}
                download="森夏作品卡.png"
                onClick={() =>
                  onChange({
                    ...artwork,
                    lastExportedRevision: artwork.revision,
                  })
                }
              >
                下载作品卡 PNG
              </a>
            )}
          <p>手机如未开始下载，可长按上方图片保存。</p>
        </>
      )}
    </section>
  );
}
