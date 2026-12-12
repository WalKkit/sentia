const segmenter = new Intl.Segmenter("zh-CN", { granularity: "grapheme" });
export function countCharacters(value: string): number {
  return Array.from(segmenter.segment(value)).length;
}
export function limitCharacters(value: string, maximum: number): string {
  return Array.from(segmenter.segment(value))
    .slice(0, maximum)
    .map(({ segment }) => segment)
    .join("");
}
