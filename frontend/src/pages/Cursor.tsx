import { useEffect, useRef } from "react";
import { CURSORS } from "./cursors";

const TRAIL = 14; // how closely the follower keeps up; higher is tighter

/** Draws the parts of a cursor style that CSS `cursor` cannot, following the pointer. */
export function Cursor({ name }: { name: string }) {
  const root = useRef<HTMLDivElement>(null);
  const overlay = CURSORS[name];

  useEffect(() => {
    const node = root.current;
    if (!node || !overlay || matchMedia("(hover: none)").matches) return;

    const [dot, follower] = node.children as HTMLCollectionOf<HTMLElement>;
    const instant = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pointer = { x: 0, y: 0 };
    const trail = { x: 0, y: 0 };
    let frame = 0;
    let last = 0;

    const place = (element: HTMLElement, at: typeof pointer) => {
      element.style.translate = `${at.x}px ${at.y}px`;
    };
    const tick = (now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
      last = now;
      const step = instant ? 1 : 1 - Math.exp(-TRAIL * dt);
      trail.x += (pointer.x - trail.x) * step;
      trail.y += (pointer.y - trail.y) * step;
      place(follower, trail);
      const settled = Math.hypot(pointer.x - trail.x, pointer.y - trail.y) < 0.1;
      frame = settled ? 0 : requestAnimationFrame(tick);
      if (settled) last = 0;
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      if (!node.dataset.state) Object.assign(trail, pointer);
      const target = event.target as Element;
      node.dataset.state = target.closest("input:not([type=checkbox]), select")
        ? "hidden"
        : target.closest("button, a, label, input")
          ? "hover"
          : "idle";
      place(dot, pointer);
      frame ||= requestAnimationFrame(tick);
    };
    const onLeave = () => delete node.dataset.state;

    addEventListener("pointermove", onMove);
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(frame);
      delete node.dataset.state;
    };
  }, [overlay]);

  return (
    <div ref={root} className="cursor-layer" aria-hidden="true">
      <i />
      <i />
    </div>
  );
}
