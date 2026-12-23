"use client";
import { useEffect, useRef } from "react";

// Covers its parent, then clears random square "pixels" until the content underneath shows.
export default function PixelReveal() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const size = 16;
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
    ctx.fillStyle = "#1c1917";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const cells: [number, number][] = [];
    for (let x = 0; x < canvas.width; x += size)
      for (let y = 0; y < canvas.height; y += size) cells.push([x, y]);
    cells.sort(() => Math.random() - 0.5);
    const duration = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1100;
    const start = performance.now();
    let cleared = 0;
    let frame = requestAnimationFrame(function step(now) {
      const target = duration ? Math.min(cells.length, Math.ceil(((now - start) / duration) * cells.length)) : cells.length;
      for (; cleared < target; cleared++) ctx.clearRect(...cells[cleared], size, size);
      if (cleared < cells.length) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 z-50 h-full w-full" />;
}
