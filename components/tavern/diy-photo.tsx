import Image from "next/image";
import type { DiyPhotoStatus } from "@/lib/tavern/orders";

export function DiyPhoto({
  id,
  name,
  status,
  onRetry,
}: {
  id: string;
  name: string;
  status?: DiyPhotoStatus;
  onRetry?: () => void;
}) {
  if (!status) return null;
  if (status === "ready")
    return (
      <Image
        className="tv-diy-photo"
        src={`/api/tavern?view=diy-photo&id=${id}`}
        alt={`${name}的自调酒照片`}
        width={1344}
        height={1792}
        unoptimized
      />
    );
  return (
    <div className="tv-diy-photo-status">
      <output>
        {status === "pending" ? "正在生成自调酒照片…" : "照片暂时没生成。"}
      </output>
      {status === "failed" && onRetry && (
        <button type="button" className="tv-outline" onClick={onRetry}>
          重试生成照片
        </button>
      )}
    </div>
  );
}
