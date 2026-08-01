import * as React from "react";
import { cn } from "@/lib/utils";
import { AVATAR_PALETTE } from "@/lib/constants";

function hashString(str: string) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function Avatar({
  name,
  src,
  className,
  fallbackClassName,
}: {
  name: string;
  src?: string | null;
  className?: string;
  fallbackClassName?: string;
}) {
  const palette = AVATAR_PALETTE[hashString(name) % AVATAR_PALETTE.length];
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 size-9 items-center justify-center overflow-hidden rounded-full text-sm font-semibold",
        className
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={name}
          className="size-full object-cover"
          loading="lazy"
        />
      ) : (
        <span className={cn("flex size-full items-center justify-center", palette, fallbackClassName)}>
          {initials(name)}
        </span>
      )}
    </span>
  );
}
