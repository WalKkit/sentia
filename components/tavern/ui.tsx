import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

export function TavernHeader({
  children,
  navigation,
  home = "/",
}: {
  children: ReactNode;
  navigation?: ReactNode;
  home?: string;
}) {
  return (
    <header className="tv-header">
      <Link href={home} className="tv-brand">
        <Image
          src="/tavern/sentia-mark.webp"
          alt=""
          className="tv-brand-icon"
          width={44}
          height={44}
          unoptimized
        />
        <span className="tv-brand-text">
          <strong>SENTIA</strong>
          <small>鸡尾酒馆</small>
        </span>
      </Link>
      {navigation}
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
