import { mkdir, readdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const input = "docs/design-reference/selected-game-assets";
const output = "docs/cocktail-layered-assets";
const manifest = [];

for (const kind of ["glasses", "ice", "garnishes"]) {
  await mkdir(path.join(output, kind), { recursive: true });
  for (const name of (await readdir(path.join(input, kind))).filter((x) =>
    x.endsWith(".png"),
  )) {
    const source = path.join(input, kind, name);
    const { data, info } = await sharp(source)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const { width, height } = info;
    const size = width * height;
    const labels = new Int32Array(size);
    const queue = new Int32Array(size);
    const components = [];
    let componentId = 0;
    for (let pos = 0; pos < size; pos++) {
      if (labels[pos] || data[pos * 4 + 3] < 48) continue;
      componentId++;
      let head = 0,
        tail = 0;
      labels[pos] = componentId;
      queue[tail++] = pos;
      while (head < tail) {
        const current = queue[head++];
        const x = current % width;
        const y = Math.floor(current / width);
        const neighbors = [
          x ? current - 1 : -1,
          x + 1 < width ? current + 1 : -1,
          y ? current - width : -1,
          y + 1 < height ? current + width : -1,
        ];
        for (const next of neighbors) {
          if (next >= 0 && !labels[next] && data[next * 4 + 3] >= 48) {
            labels[next] = componentId;
            queue[tail++] = next;
          }
        }
      }
      components[componentId] = tail;
    }
    const largest = components.reduce(
      (max, count) => Math.max(max, count || 0),
      0,
    );
    const threshold = Math.max(
      50,
      Math.floor(largest * (kind === "ice" ? 0.002 : 0.001)),
    );
    let left = width,
      top = height,
      right = -1,
      bottom = -1;
    for (let pos = 0; pos < size; pos++) {
      const label = labels[pos];
      if (!label || components[label] < threshold) {
        data[pos * 4 + 3] = 0;
      } else {
        const x = pos % width,
          y = Math.floor(pos / width);
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x);
        bottom = Math.max(bottom, y);
      }
    }
    if (right < left) throw new Error(`清理后素材为空: ${source}`);
    await sharp(data, { raw: { width, height, channels: 4 } })
      .png()
      .toFile(path.join(output, kind, name));
    manifest.push({
      kind,
      file: name,
      width,
      height,
      bounds: [left, top, right + 1, bottom + 1],
    });
  }
}
await (await import("node:fs/promises")).writeFile(
  path.join(output, "manifest.json"),
  `${JSON.stringify(manifest, null, 2)}\n`,
);
console.log(`完成透明边缘初步清理：${manifest.length} 张，原始文件保持不变。`);
