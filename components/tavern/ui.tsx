import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

export function TavernHeader({ children }: { children: ReactNode }) {
  return (
    <header className="tv-header">
      <Link href="/" className="tv-brand">
        sentia<span>.</span>
        <small>鸡尾酒馆</small>
      </Link>
      <div className="tv-header-actions">{children}</div>
    </header>
  );
}

export function DrinkImage({
  src,
  name,
  className,
  style,
}: {
  src: string;
  name: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <Image
      className={className ?? "tv-drink-image"}
      style={style}
      src={src}
      alt={name}
      width={380}
      height={380}
      unoptimized
    />
  );
}
