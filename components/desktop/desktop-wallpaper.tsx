"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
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

type Shape = {
  kind: "ico" | "ring" | "prism";
  x: number;
  y: number;
  z: number;
  size: number;
  vx: number;
  vy: number;
  rx: number;
  ry: number;
  vrx: number;
  vry: number;
};

function makeShapes(w: number, h: number): Shape[] {
  const kinds: Shape["kind"][] = ["ico", "ring", "prism", "ico", "ring"];
  return kinds.map((kind, i) => ({
    kind,
    x: w * (0.15 + i * 0.17),
    y: h * (0.2 + (i % 3) * 0.22),
    z: 0.6 + (i % 4) * 0.18,
    size: Math.min(w, h) * (0.07 + (i % 3) * 0.025),
    vx: (i % 2 === 0 ? 1 : -1) * (0.08 + (i % 3) * 0.03),
    vy: (i % 2 === 0 ? -1 : 1) * (0.06 + (i % 2) * 0.03),
    rx: Math.random() * Math.PI,
    ry: Math.random() * Math.PI,
    vrx: (0.002 + (i % 3) * 0.0012) * (i % 2 === 0 ? 1 : -1),
    vry: (0.0015 + (i % 3) * 0.001) * (i % 2 === 0 ? -1 : 1),
  }));
}

function project(
  px: number,
  py: number,
  pz: number,
  rx: number,
  ry: number,
  cx: number,
  cy: number,
  size: number,
) {
  // rotate Y
  let x = px * Math.cos(ry) + pz * Math.sin(ry);
  let z = -px * Math.sin(ry) + pz * Math.cos(ry);
  let y = py;
  // rotate X
  const y2 = y * Math.cos(rx) - z * Math.sin(rx);
  const z2 = y * Math.sin(rx) + z * Math.cos(rx);
  const f = 2.2 / (2.2 + z2);
  return { x: cx + x * size * f, y: cy + y2 * size * f, s: f };
}

function drawShape(
  ctx: CanvasRenderingContext2D,
  s: Shape,
  color: string,
  glow: string,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.shadowColor = glow;
  ctx.shadowBlur = 10;

  const pts: [number, number, number][] = [];
  const edges: [number, number][] = [];

  if (s.kind === "ico") {
    const t = (1 + Math.sqrt(5)) / 2;
    const raw: [number, number, number][] = [
      [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
      [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
      [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
    ];
    const n = Math.sqrt(1 + t * t);
    raw.forEach((p) => pts.push([p[0] / n, p[1] / n, p[2] / n]));
    edges.push(
      [0,11],[0,5],[0,1],[0,7],[0,10],[1,5],[5,11],[11,10],[10,7],[7,1],
      [3,9],[3,4],[3,2],[3,6],[3,8],[4,9],[9,8],[8,6],[6,2],[2,4],
      [5,9],[9,1],[1,8],[8,7],[7,6],[6,10],[10,2],[2,11],[11,4],[4,5],
    );
  } else if (s.kind === "ring") {
    const seg = 24;
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      pts.push([Math.cos(a), Math.sin(a) * 0.35, Math.sin(a)]);
    }
    for (let i = 0; i < seg; i++) edges.push([i, (i + 1) % seg]);
    // inner ring
    const off = pts.length;
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      pts.push([Math.cos(a) * 0.55, Math.sin(a) * 0.2, Math.sin(a) * 0.55]);
    }
    for (let i = 0; i < seg; i++) edges.push([off + i, off + ((i + 1) % seg)]);
    for (let i = 0; i < seg; i += 4) edges.push([i, off + i]);
  } else {
    // prism
    const h = 1;
    const r = 0.9;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      pts.push([Math.cos(a) * r, -h, Math.sin(a) * r]);
      pts.push([Math.cos(a) * r, h, Math.sin(a) * r]);
    }
    for (let i = 0; i < 6; i++) {
      const a = i * 2;
      const b = ((i + 1) % 6) * 2;
      edges.push([a, b], [a + 1, b + 1], [a, a + 1]);
    }
    // axis lines
    pts.push([0, -h * 1.2, 0], [0, h * 1.2, 0]);
    edges.push([12, 13]);
  }

  const proj = pts.map((p) => project(p[0], p[1], p[2], s.rx, s.ry, s.x, s.y, s.size));
  for (const [a, b] of edges) {
    const pa = proj[a];
    const pb = proj[b];
    if (!pa || !pb) continue;
    const alpha = Math.max(0.12, Math.min(0.7, ((pa.s + pb.s) / 2) * 0.5));
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.stroke();
  }
  // nodes
  ctx.globalAlpha = 0.45;
  for (const p of proj) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.2, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.restore();
}

function SkeletonCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = 0;
    let h = 0;
    let raf = 0;
    let shapes: Shape[] = [];
    let pointer = { x: 0, y: 0 };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      shapes = makeShapes(w, h);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pointer = { x: e.clientX / w - 0.5, y: e.clientY / h - 0.5 };
    };

    const tick = () => {
      ctx.clearRect(0, 0, w, h);
      // Same subtle cyan wireframe as dark mode, used in both themes.
      const color = "rgba(125, 211, 252, 0.55)";
      const glow = "rgba(56, 189, 248, 0.35)";

      // subtle connecting lines
      ctx.save();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
      ctx.lineWidth = 1;
      for (let i = 0; i < shapes.length; i++) {
        for (let j = i + 1; j < shapes.length; j++) {
          const a = shapes[i];
          const b = shapes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < Math.min(w, h) * 0.45) {
            ctx.globalAlpha = (1 - d / (Math.min(w, h) * 0.45)) * 0.6;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }
      ctx.restore();

      for (const s of shapes) {
        s.x += s.vx + pointer.x * 0.15;
        s.y += s.vy + pointer.y * 0.15;
        s.rx += s.vrx;
        s.ry += s.vry;
        const pad = s.size * 1.6;
        if (s.x < -pad) s.x = w + pad;
        if (s.x > w + pad) s.x = -pad;
        if (s.y < -pad) s.y = h + pad;
        if (s.y > h + pad) s.y = -pad;
        drawShape(ctx, s, color, glow);
      }
      raf = window.requestAnimationFrame(tick);
    };

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    raf = window.requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.cancelAnimationFrame(raf);
    };
  }, []);

  return <canvas aria-hidden="true" className="absolute inset-0 h-full w-full" ref={ref} />;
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
          className="object-cover object-center opacity-55 saturate-100 transition-transform duration-300 ease-out will-change-transform"
          fill
          priority
          sizes="100vw"
          src={avatarSrc}
          style={{
            transform: `translate3d(${pointer.x * -18}px, ${pointer.y * -12}px, 0) scale(1.08)`,
          }}
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-900 to-sky-950" />
      )}

      {/* Same deep wallpaper treatment in both themes: white UI panels sit on a dark canvas. */}
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/75 via-slate-900/50 to-black/75" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_15%,rgba(56,189,248,0.12),transparent_50%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_80%,rgba(99,102,241,0.10),transparent_55%)]" />

      {/* subtle texture (mica/noise feel) */}
      <div className="absolute inset-0 opacity-[0.06] mix-blend-overlay dark:opacity-[0.05]" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)' opacity='.55'/%3E%3C/svg%3E")` }} />

      {/* animated wireframe skeleton layer above image */}
      <SkeletonCanvas />

      <div
        className="absolute -left-24 -top-24 h-96 w-96 rounded-full bg-sky-500/15 blur-3xl"
        style={{ transform: `translate3d(${pointer.x * 30}px, ${pointer.y * 30}px, 0)` }}
      />
      <div
        className="absolute -bottom-24 -right-16 h-[28rem] w-[28rem] rounded-full bg-fuchsia-500/10 blur-3xl"
        style={{ transform: `translate3d(${pointer.x * -24}px, ${pointer.y * -24}px, 0)` }}
      />
      <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-black/55 to-transparent" />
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
