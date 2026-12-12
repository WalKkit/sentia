"use client";

import { X, ZoomIn } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef } from "react";
import type { DiyPhotoStatus } from "@/lib/tavern/orders";

type DiyPhotoProps = {
  id: string;
  name: string;
  status?: DiyPhotoStatus;
  onRetry?: () => void;
};

export function DiyPhoto({ id, name, status, onRetry }: DiyPhotoProps) {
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
    <div className="tv-diy-photo-status">
      <output>{status === "pending" ? "调配中..." : "照片暂时没生成。"}</output>
      {status === "failed" && onRetry && (
        <button type="button" className="tv-outline" onClick={onRetry}>
          重试生成照片
        </button>
      )}
    </div>
  );
}

export function DiyPhotoStage(props: DiyPhotoProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const pending = !props.status || props.status === "pending";

  useEffect(() => {
    const stage = dialog.current;
    if (stage && !stage.open) stage.showModal();
  }, []);

  return (
    <>
      <button
        ref={trigger}
        className="tv-outline"
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        {props.status === "ready" ? "查看成杯" : "查看制作"}
      </button>
      <dialog
        ref={dialog}
        className="tv-diy-stage"
        aria-label={`${props.name}的制作预览`}
        onClose={() => trigger.current?.focus({ preventScroll: true })}
      >
        <h3>{props.name}</h3>
        <button
          type="button"
          className="tv-close"
          aria-label="关闭制作预览"
          onClick={() => dialog.current?.close()}
        >
          <X size={21} />
        </button>
        <div className="tv-diy-stage-media">
          {pending ? (
            <div className="tv-diy-mixing">
              <span className="tv-diy-shaker" aria-hidden="true">
                <span className="tv-diy-shaker-tin" />
              </span>
              <output>制作中</output>
            </div>
          ) : (
            <DiyPhoto {...props} />
          )}
        </div>
      </dialog>
    </>
  );
}
