"use client";

import { Heart } from "lucide-react";
import { useEffect, useRef } from "react";

export type ZhizhiPetCue = { clip: "look" | "hello" };

const clips = { idle: 52, look: 39, hello: 68 };
const frameWidth = 192;
const frameHeight = 240;
const columns = 8;
const frameDuration = 1000 / 16;
const assetRoot = "/mixology/zhizhi";

export function ZhizhiPet({
  cue,
  onPet,
  compact = false,
}: {
  cue: ZhizhiPetCue | null;
  onPet: () => void;
  compact?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const request = useRef<ZhizhiPetCue | null>(null);

  useEffect(() => {
    request.current = cue;
  }, [cue]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    type Clip = keyof typeof clips;
    const sheets: Partial<Record<Clip, HTMLImageElement>> = {};
    let consumed = request.current;
    let active: Clip = "idle";
    let start = 0;
    let lastFrame = -1;
    let animation = 0;
    let stopped = false;

    function draw(now: number) {
      if (!canvas || !context) return;
      const elapsed = Math.floor((now - start) / frameDuration);
      const requested = request.current;
      const finished = active !== "idle" && elapsed >= clips[active];
      let next = finished ? "idle" : active;
      if (
        requested &&
        requested !== consumed &&
        sheets[requested.clip] &&
        (next === "idle" ||
          next === requested.clip ||
          requested.clip === "hello")
      ) {
        next = requested.clip;
        consumed = requested;
      }
      if (active !== next || finished || !start) {
        start = now;
        active = next;
        lastFrame = -1;
      }

      const sheet = sheets[active];
      const frame = Math.floor((now - start) / frameDuration) % clips[active];
      if (sheet && frame !== lastFrame) {
        context.clearRect(0, 0, frameWidth, frameHeight);
        context.drawImage(
          sheet,
          (frame % columns) * frameWidth,
          Math.floor(frame / columns) * frameHeight,
          frameWidth,
          frameHeight,
          0,
          0,
          frameWidth,
          frameHeight,
        );
        canvas.dataset.clip = active;
        lastFrame = frame;
      }
      animation = requestAnimationFrame(draw);
    }

    for (const clip of ["idle", "look", "hello"] as const) {
      const sheet = new window.Image();
      sheet.src = `${assetRoot}/${clip}.webp`;
      void sheet.decode().then(
        () => {
          if (stopped) return;
          sheets[clip] = sheet;
          if (clip === "idle") animation = requestAnimationFrame(draw);
        },
        () => {},
      );
    }

    return () => {
      stopped = true;
      cancelAnimationFrame(animation);
      delete canvas.dataset.clip;
      context.clearRect(0, 0, frameWidth, frameHeight);
    };
  }, []);

  return (
    <button
      aria-label="点点吱吱"
      className="tv-chat-pet"
      type="button"
      onClick={onPet}
    >
      <canvas ref={canvasRef} width={frameWidth} height={frameHeight} />
      {!compact && (
        <span>
          <Heart size={13} aria-hidden="true" /> 点点吱吱
        </span>
      )}
    </button>
  );
}
