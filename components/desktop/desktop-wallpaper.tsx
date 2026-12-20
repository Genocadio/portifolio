"use client";

import { useEffect, useState, type ReactNode } from "react";
import Image from "next/image";

// Pointer parallax lives in its own small components so mouse movement does not
// re-render the whole desktop and its open windows.
function useParallax() {
  const [pointer, setPointer] = useState({ x: 0, y: 0 });

  useEffect(() => {
    let raf = 0;
    let next = { x: 0, y: 0 };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      next = {
        x: event.clientX / window.innerWidth - 0.5,
        y: event.clientY / window.innerHeight - 0.5,
      };
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        setPointer(next);
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  return pointer;
}

export function DesktopWallpaper({
  avatarAlt,
  avatarSrc,
}: {
  avatarAlt: string;
  avatarSrc: string;
}) {
  const pointer = useParallax();

  return (
    <>
      {avatarSrc ? (
        <Image
          alt={avatarAlt}
          className="object-cover object-center opacity-85 transition-transform duration-300 ease-out will-change-transform"
          fill
          priority
          sizes="100vw"
          src={avatarSrc}
          style={{
            transform: `translate3d(${pointer.x * -18}px, ${pointer.y * -12}px, 0) scale(1.08)`,
          }}
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-primary/25 via-background to-muted" />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-background/75 via-background/55 to-background/85" />
      <div className="absolute inset-0 opacity-[0.18] [background-image:linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] [background-size:44px_44px]" />
      <div
        className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-primary/20 blur-3xl"
        style={{ transform: `translate3d(${pointer.x * 30}px, ${pointer.y * 30}px, 0)` }}
      />
      <div
        className="absolute -bottom-24 -right-16 h-96 w-96 rounded-full bg-sky-400/15 blur-3xl"
        style={{ transform: `translate3d(${pointer.x * -24}px, ${pointer.y * -24}px, 0)` }}
      />
    </>
  );
}

export function TiltCard({ children, className }: { children: ReactNode; className?: string }) {
  const pointer = useParallax();

  return (
    <div
      className={className}
      style={{
        transform: `perspective(800px) rotateY(${pointer.x * -6}deg) rotateX(${pointer.y * 6}deg)`,
        transformStyle: "preserve-3d",
        transition: "transform 120ms ease-out",
      }}
    >
      {children}
    </div>
  );
}
