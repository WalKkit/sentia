"use client";

import { X, ZoomIn } from "lucide-react";
import Image from "next/image";
import { useRef } from "react";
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
  const dialog = useRef<HTMLDialogElement>(null);
  if (!status) return null;
  if (status === "ready") {
    const src = `/api/tavern?view=diy-photo&id=${id}`;
    const alt = `${name}的自调酒照片`;
    return (
      <>
        <button
          className="tv-diy-photo"
          type="button"
          aria-label={`放大${alt}`}
          aria-haspopup="dialog"
          onClick={() => dialog.current?.showModal()}
        >
          <Image src={src} alt={alt} width={1344} height={1792} unoptimized />
          <span aria-hidden="true">
            <ZoomIn size={18} />
          </span>
        </button>
        <dialog ref={dialog} className="tv-diy-photo-dialog" aria-label={alt}>
          <button
            type="button"
            className="tv-close"
            aria-label="关闭大图"
            onClick={() => dialog.current?.close()}
          >
            <X size={21} />
          </button>
          <Image src={src} alt={alt} width={1344} height={1792} unoptimized />
        </dialog>
      </>
    );
  }
  return (
    <div className="tv-diy-photo-status" data-status={status}>
      <output>{status === "pending" ? "调配中..." : "照片暂时没生成。"}</output>
      {status === "failed" && onRetry && (
        <button type="button" className="tv-outline" onClick={onRetry}>
          重试生成照片
        </button>
      )}
    </div>
  );
}
