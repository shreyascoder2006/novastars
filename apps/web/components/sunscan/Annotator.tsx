"use client";

import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { CLASSES, CLASS_META, H, W, newId, type Box, type Cls } from "@/lib/sunscan/engine";

type Drag = { kind: "draw"; x: number; y: number } | { kind: "move" | "nw" | "ne" | "sw" | "se"; x: number; y: number; from: Box };

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** Draw, move, resize and relabel boxes over a panel photo. */
export function Annotator({ image, boxes, cls, setCls, onChange, scanKey, locked }: { image: HTMLCanvasElement; boxes: Box[]; cls: Cls; setCls: (c: Cls) => void; onChange: (b: Box[]) => void; scanKey: number; locked: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<Drag | null>(null);
  const [draft, setDraft] = useState<Box | null>(null); // the box being drawn or edited
  const [pick, setPick] = useState<string | null>(null);

  useEffect(() => {
    cv.current?.getContext("2d")?.drawImage(image, 0, 0);
  }, [image]);

  const at = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    return { x: clamp(((e.clientX - r.left) / r.width) * W, 0, W), y: clamp(((e.clientY - r.top) / r.height) * H, 0, H) };
  };
  const down = (e: React.PointerEvent, kind: Drag["kind"], from?: Box) => {
    if (locked) return;
    e.stopPropagation();
    svg.current!.setPointerCapture(e.pointerId);
    const p = at(e);
    setPick(from?.id ?? null);
    if (from) {
      drag.current = { kind: kind as "move", ...p, from };
      setCls(from.cls);
    } else drag.current = { kind: "draw", ...p };
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const p = at(e);
    if (d.kind === "draw") return setDraft({ id: "draft", cls, by: "human", x: Math.min(p.x, d.x), y: Math.min(p.y, d.y), w: Math.abs(p.x - d.x), h: Math.abs(p.y - d.y) });
    const f = d.from;
    const dx = p.x - d.x;
    const dy = p.y - d.y;
    if (d.kind === "move") return setDraft({ ...f, by: "human", x: clamp(f.x + dx, 0, W - f.w), y: clamp(f.y + dy, 0, H - f.h) });
    let x0 = f.x, y0 = f.y, x1 = f.x + f.w, y1 = f.y + f.h;
    if (d.kind.includes("w")) x0 = clamp(x0 + dx, 0, x1 - 8);
    if (d.kind.includes("e")) x1 = clamp(x1 + dx, x0 + 8, W);
    if (d.kind.includes("n")) y0 = clamp(y0 + dy, 0, y1 - 8);
    if (d.kind.includes("s")) y1 = clamp(y1 + dy, y0 + 8, H);
    setDraft({ ...f, by: "human", x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
  };
  const up = () => {
    const d = drag.current;
    drag.current = null;
    if (draft && d) {
      if (d.kind === "draw") {
        if (draft.w > 8 && draft.h > 8) {
          const b = { ...draft, id: newId() };
          onChange([...boxes, b]);
          setPick(b.id);
        }
      } else onChange(boxes.map((b) => (b.id === draft.id ? draft : b)));
    }
    setDraft(null);
  };
  const relabel = (c: Cls) => {
    setCls(c);
    if (pick && !locked) onChange(boxes.map((b) => (b.id === pick ? { ...b, cls: c, by: "human" } : b)));
  };
  const remove = () => {
    if (!pick || locked) return;
    onChange(boxes.filter((b) => b.id !== pick));
    setPick(null);
  };
  const keys = (e: React.KeyboardEvent) => {
    const k = Number(e.key);
    if (k >= 1 && k <= CLASSES.length) relabel(CLASSES[k - 1]);
    if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      remove();
    }
    if (e.key === "Escape") setPick(null);
  };

  const shown = draft && draft.id !== "draft" ? boxes.map((b) => (b.id === draft.id ? draft : b)) : draft ? [...boxes, draft] : boxes;

  return (
    <div onKeyDown={keys}>
      <div className="relative overflow-hidden rounded-[14px] border border-white/10 bg-black">
        <canvas ref={cv} width={W} height={H} className="block w-full" aria-hidden />
        <div key={scanKey} aria-hidden className="sunscan-beam pointer-events-none absolute inset-y-0 w-1/4" />
        <svg
          ref={svg}
          viewBox={`0 0 ${W} ${H}`}
          tabIndex={0}
          role="application"
          aria-label={`Panel photo with ${boxes.length} labels. Drag to draw a box, 1 to 4 to set its class, Delete to remove.`}
          className={clsx("absolute inset-0 h-full w-full touch-none outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-aurora", locked ? "cursor-default" : "cursor-crosshair")}
          onPointerDown={(e) => down(e, "draw")}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => { drag.current = null; setDraft(null); }}
        >
          {/* eslint-disable-next-line react-hooks/refs -- refs are only read inside pointer handlers */}
          {shown.map((b) => {
            const m = CLASS_META[b.cls];
            const on = pick === b.id;
            const tag = `${m.label}${b.conf && b.by === "model" ? ` ${Math.round(b.conf * 100)}%` : ""}`;
            const ty = b.y > 22 ? b.y - 20 : b.y + 2;
            return (
              <g key={b.id}>
                <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={3} fill={m.color} fillOpacity={on ? 0.2 : 0.08} stroke={m.color} strokeWidth={on ? 3 : 2} strokeDasharray={b.by === "model" ? "7 4" : undefined} onPointerDown={(e) => down(e, "move", b)} style={{ cursor: locked ? "default" : "move" }} />
                <g pointerEvents="none">
                  <rect x={b.x} y={ty} width={tag.length * 7.1 + 12} height={18} rx={4} fill="#07100e" fillOpacity={0.88} />
                  <rect x={b.x + 4} y={ty + 5} width={3} height={8} rx={1} fill={m.color} />
                  <text x={b.x + 11} y={ty + 13} fontSize={12} fill="#e6efeb" fontFamily="var(--font-geist)">{tag}</text>
                </g>
                {on && !locked
                  ? (["nw", "ne", "sw", "se"] as const).map((k) => (
                      <circle key={k} cx={k.includes("w") ? b.x : b.x + b.w} cy={k.includes("n") ? b.y : b.y + b.h} r={7} fill="#fff" stroke={m.color} strokeWidth={2.5} style={{ cursor: `${k}-resize` }} onPointerDown={(e) => down(e, k, b)} />
                    ))
                  : null}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {CLASSES.map((c, i) => (
          <button key={c} type="button" onClick={() => relabel(c)} aria-pressed={cls === c} className={clsx("inline-flex h-9 items-center gap-2 rounded-full border px-3 text-[13px] transition-colors", cls === c ? "border-white/30 bg-white/10 text-fg" : "border-white/10 text-fg-dim hover:text-fg")}>
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: CLASS_META[c].color }} /> {CLASS_META[c].label}
            <kbd className="font-mono text-[10px] text-fg-faint">{i + 1}</kbd>
          </button>
        ))}
        <button type="button" onClick={remove} disabled={!pick || locked} className="ml-auto h-9 rounded-full px-3 text-[13px] text-fg-dim hover:text-fg disabled:opacity-35">Delete box</button>
      </div>
    </div>
  );
}
