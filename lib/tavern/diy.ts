import { type Build, glassCapacity, type Pricing } from "./catalog";
import {
  type DiyMaterial,
  materialGroups,
  type RecipeAmount,
} from "./materials";

export class DiyError extends Error {}

export function selectedMaterials(build: Build, pricing: Pricing) {
  const ids = build.ingredients;
  if (
    !ids ||
    !ids.length ||
    ids.length > 10 ||
    new Set(ids).size !== ids.length
  ) {
    throw new DiyError("请选择 1–10 种材料，每种材料选一次。");
  }
  const selected = ids.map((id) => {
    const item = pricing.materials.find(
      (entry) => entry.id === id && entry.available,
    );
    if (!item) throw new DiyError("有材料已售罄，请刷新后重新选择。");
    return item;
  });
  for (const group of materialGroups) {
    if (
      selected.filter((item) => item.group === group.id).length > group.limit
    ) {
      throw new DiyError(`${group.label}最多选 ${group.limit} 种。`);
    }
  }
  if (!selected.some((item) => item.unit === "ml")) {
    throw new DiyError("请至少选择一种液体材料。");
  }
  if (
    !pricing.glasses[build.glass] ||
    pricing.ice[build.ice] == null ||
    pricing.garnishes[build.garnish] == null
  ) {
    throw new DiyError("当前杯型、冰块或装饰已停用，请重新选择。");
  }
  return selected;
}

function volume(item: DiyMaterial, amount: number) {
  return item.unit === "ml" || item.unit === "g" ? amount : amount * 2;
}

export function recipeContext(build: Build, pricing: Pricing) {
  const materials = selectedMaterials(build, pricing);
  const iceSpace =
    build.ice === "不放" ? 0 : ["大方冰", "球冰"].includes(build.ice) ? 65 : 45;
  const capacity = glassCapacity[build.glass] - iceSpace - 10;
  const minimum = materials.reduce(
    (sum, item) => sum + volume(item, item.min),
    0,
  );
  if (minimum > capacity) {
    throw new DiyError("这些材料的最少用量已超出杯容量，请减少材料或换大杯。");
  }
  return { materials, capacity };
}

export function defaultAmounts(build: Build, pricing: Pricing): RecipeAmount[] {
  const { materials, capacity } = recipeContext(build, pricing);
  const minimum = materials.reduce(
    (sum, item) => sum + volume(item, item.min),
    0,
  );
  const desired = materials.reduce(
    (sum, item) => sum + volume(item, item.suggested),
    0,
  );
  const factor =
    desired > capacity ? (capacity - minimum) / (desired - minimum) : 1;
  return materials.map((item) => {
    const step = item.unit === "ml" || item.unit === "g" ? 0.5 : 1;
    const amount =
      Math.floor(
        (item.min + (item.suggested - item.min) * factor) / step + 1e-8,
      ) * step;
    return { id: item.id, amount };
  });
}

export function priceRecipe(
  build: Build,
  pricing: Pricing,
  amounts: RecipeAmount[],
) {
  const { materials, capacity } = recipeContext(build, pricing);
  if (
    !Array.isArray(amounts) ||
    amounts.length !== materials.length ||
    new Set(amounts.map((line) => line.id)).size !== materials.length
  ) {
    throw new DiyError("配方未完整匹配已选材料，请重新生成。");
  }
  const lines = materials.map((item) => {
    const line = amounts.find((entry) => entry.id === item.id);
    const amount = line?.amount;
    const step = item.unit === "ml" || item.unit === "g" ? 0.5 : 1;
    if (
      typeof amount !== "number" ||
      !Number.isFinite(amount) ||
      amount < item.min ||
      amount > item.max ||
      Math.abs(amount / step - Math.round(amount / step)) > 1e-8
    ) {
      throw new DiyError(`${item.label}的建议用量超出可调制范围，请重新生成。`);
    }
    return {
      id: item.id,
      label: item.label,
      unit: item.unit,
      amount,
      cost: Math.ceil((item.referenceCost * amount) / item.referenceAmount),
    };
  });
  const usedVolume = materials.reduce(
    (sum, item, index) => sum + volume(item, lines[index].amount),
    0,
  );
  if (usedVolume > capacity)
    throw new DiyError("建议配方超过杯容量，请换大杯或减少材料。");
  const extras = [
    { label: build.ice, cost: pricing.ice[build.ice] ?? 0 },
    { label: build.garnish, cost: pricing.garnishes[build.garnish] ?? 0 },
  ];
  const cost =
    lines.reduce((sum, line) => sum + line.cost, 0) +
    extras.reduce((sum, line) => sum + line.cost, 0);
  const warnings: string[] = [];
  if (
    materials.some((item) => ["milk", "cream"].includes(item.id)) &&
    materials.some(
      (item) =>
        item.group === "acid" ||
        ["grapefruit", "pineapple-juice", "cranberry-juice", "orange"].includes(
          item.id,
        ),
    )
  ) {
    warnings.push(
      "乳制品与酸性材料混合可能结絮，吧台需确认调制方式，也可换成椰奶或减少酸味材料。",
    );
  }
  if (materials.some((item) => item.group === "sparkling")) {
    warnings.push("气泡饮料在摇和完成后加入，轻搅保留气泡。");
  }
  return {
    lines,
    extras,
    cost,
    price: Math.max(
      pricing.minimum,
      Math.ceil((cost * Math.round(pricing.markup * 100)) / 10_000) * 100,
    ),
    ml: lines
      .filter((line) => line.unit === "ml")
      .reduce((sum, line) => sum + line.amount, 0),
    alcoholMl: materials.reduce(
      (sum, item, index) =>
        sum + (item.unit === "ml" ? (lines[index].amount * item.abv) / 100 : 0),
      0,
    ),
    tags: [...new Set(materials.flatMap((item) => item.tags))],
    warnings,
    recipe: lines
      .map((line) => `${line.label} ${line.amount} ${line.unit}`)
      .join(" + "),
  };
}
