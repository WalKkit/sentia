import Image from "next/image";
import { findDrink } from "@/lib/mixology/drinks";
import type { RecommendationBatch } from "@/lib/mixology/types";
export function Recommendations({
  batch,
  onSelect,
}: {
  batch: RecommendationBatch;
  onSelect: (id: string) => void;
}) {
  return (
    <section className="recommendation-batch">
      <p className="batch-caption">吱吱为你推荐这三款</p>
      <div className="drink-list">
        {batch.items.map((item) => {
          const drink = findDrink(item.drinkId);
          return (
            <button
              type="button"
              key={item.drinkId}
              className="drink-option"
              onClick={() => onSelect(drink.id)}
            >
              <Image
                src={drink.image}
                alt={drink.name}
                width={160}
                height={180}
              />
              <strong>{drink.name.replace(/\s*[（(].*?[）)]/g, "")}</strong>
              <span>{drink.tasteTags.join(" · ")}</span>
              {item.reason && <p>{item.reason}</p>}
              <span className="choose">选择这杯</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
