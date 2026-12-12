import type { ArtworkFields } from "./artwork";
import { findDrink } from "./drinks";
import { gameGarnishes, gameGlasses, gameIce } from "./game-assets";

export async function renderArtwork(
  a: ArtworkFields,
  includeCard = true,
  color = findDrink(a.drinkId).color,
): Promise<HTMLCanvasElement> {
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = 900;
  canvas.height = includeCard ? 1200 : 900;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("无法生成图片");
  c.fillStyle = "#ffffff";
  c.fillRect(0, 0, canvas.width, canvas.height);
  const load = (src: string) =>
    new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("素材加载失败"));
      image.src = src;
    });
  const glass = gameGlasses[a.gameGlass];
  const glassImage = await load(
    `/mixology/game-assets/glasses/${glass.file}.png`,
  );
  const [gx, gy, gw, gh] = glass.crop;
  const scale = Math.min(560 / gw, 650 / gh);
  const w = gw * scale;
  const h = gh * scale;
  const x = (900 - w) / 2;
  const y = (900 - h) / 2 + 28;
  c.drawImage(glassImage, gx, gy, gw, gh, x, y, w, h);

  // 使用各杯型的杯腹范围裁切酒液及冰块，避免溢出杯身。
  const shapes: Record<keyof typeof gameGlasses, [number, number][]> = {
    古典杯: [
      [0.04, 0.11],
      [0.96, 0.11],
      [0.89, 0.91],
      [0.11, 0.91],
    ],
    马天尼杯: [
      [0.05, 0.06],
      [0.95, 0.06],
      [0.51, 0.42],
      [0.49, 0.42],
    ],
    碟形杯: [
      [0.04, 0.06],
      [0.96, 0.06],
      [0.81, 0.29],
      [0.65, 0.36],
      [0.35, 0.36],
      [0.19, 0.29],
    ],
    玛格丽特杯: [
      [0.04, 0.06],
      [0.96, 0.06],
      [0.84, 0.27],
      [0.65, 0.4],
      [0.35, 0.4],
      [0.16, 0.27],
    ],
    香槟杯: [
      [0.08, 0.08],
      [0.92, 0.08],
      [0.82, 0.48],
      [0.65, 0.55],
      [0.35, 0.55],
      [0.18, 0.48],
    ],
    飓风杯: [
      [0.12, 0.08],
      [0.88, 0.08],
      [0.8, 0.33],
      [0.92, 0.51],
      [0.78, 0.69],
      [0.22, 0.69],
      [0.08, 0.51],
      [0.2, 0.33],
    ],
  };
  const depth: Record<keyof typeof gameGlasses, number> = {
    古典杯: 0.85,
    马天尼杯: 0.34,
    碟形杯: 0.29,
    玛格丽特杯: 0.33,
    香槟杯: 0.47,
    飓风杯: 0.61,
  };
  c.save();
  c.beginPath();
  shapes[a.gameGlass].forEach(([px, py], i) => {
    if (i === 0) c.moveTo(x + w * px, y + h * py);
    else c.lineTo(x + w * px, y + h * py);
  });
  c.closePath();
  c.clip();
  c.globalAlpha = 0.35;
  c.fillStyle = color;
  c.fillRect(x, y + h * 0.12, w, h * depth[a.gameGlass]);
  c.globalAlpha = 1;
  if (a.ice !== "不放") {
    const ice = gameIce[a.ice];
    const iceImage = await load(`/mixology/game-assets/ice/${ice.file}.png`);
    const [ix, iy, iw, ih] = ice.crop;
    const iceScale = Math.min(
      (w * 0.62) / iw,
      (h * depth[a.gameGlass] * 0.7) / ih,
    );
    const iceW = iw * iceScale;
    const iceH = ih * iceScale;
    c.drawImage(
      iceImage,
      ix,
      iy,
      iw,
      ih,
      x + (w - iceW) / 2,
      y + h * (0.12 + depth[a.gameGlass] * 0.42) - iceH / 2,
      iceW,
      iceH,
    );
  }
  c.restore();
  if (a.garnish !== "不放") {
    const garnish = gameGarnishes[a.garnish];
    const garnishImage = await load(
      `/mixology/game-assets/garnishes/${garnish.file}.png`,
    );
    const [sx, sy, sw, sh] = garnish.crop;
    const maxWidth = a.garnish === "糖圈" ? w * 0.9 : Math.min(w * 0.48, 190);
    const garnishScale = Math.min(maxWidth / sw, 155 / sh);
    const garnishW = sw * garnishScale;
    const garnishH = sh * garnishScale;
    const garnishX =
      a.garnish === "糖圈"
        ? x + (w - garnishW) / 2
        : x + w * 0.75 - garnishW / 2;
    c.drawImage(
      garnishImage,
      sx,
      sy,
      sw,
      sh,
      garnishX,
      y + h * 0.08 - garnishH * 0.66,
      garnishW,
      garnishH,
    );
  }
  if (!includeCard) return canvas;
  c.fillStyle = "#f6eee3";
  c.fillRect(150, 890, 600, 235);
  c.strokeStyle = "#d9c9b8";
  c.lineWidth = 1;
  c.strokeRect(150, 890, 600, 235);
  c.fillStyle = "#65514b";
  c.textAlign = "center";
  c.font =
    '30px "Wawati SC", "Hannotate SC", "Hannotate TC", "Hiragino Maru Gothic ProN", "Kaiti SC", KaiTi, sans-serif';
  c.fillText(a.name, 450, 950);
  c.font =
    '23px "Wawati SC", "Hannotate SC", "Hannotate TC", "Hiragino Maru Gothic ProN", "Kaiti SC", KaiTi, sans-serif';
  const chars = Array.from(
    new Intl.Segmenter("zh", { granularity: "grapheme" }).segment(a.message),
    (x) => x.segment,
  );
  for (let i = 0; i < chars.length; i += 16)
    c.fillText(
      chars.slice(i, i + 16).join(""),
      450,
      1000 + Math.floor(i / 16) * 32,
    );
  return canvas;
}
