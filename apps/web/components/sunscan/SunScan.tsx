"use client";

import { useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import clsx from "clsx";
import { ArrowRight, Check, CurrencyInr, DownloadSimple, Drone, Drop, Leaf, SealCheck, SunDim, UploadSimple } from "@phosphor-icons/react";
import { ASSUME, PANEL_WP, W, H, cleaningInterval, detect, exportDataset, match, panelLoss, renderPanel, type Box, type Cls } from "@/lib/sunscan/engine";
import { inr, num } from "@/nova/format";
import { Kpi, PageHero, Panel, ProvenanceList, Slider } from "@/nova/ui";
import { Annotator } from "./Annotator";
import { lossColor } from "./loss-color";

const RoofScene = dynamic(() => import("./RoofScene").then((m) => m.RoofScene), { ssr: false, loading: () => <div className="grid h-full place-items-center font-mono text-[11px] uppercase tracking-[0.12em] text-fg-faint">Loading the roof</div> });

const N = 24;
type Shot = { name: string; canvas: HTMLCanvasElement; truth: Box[] | null; boxes: Box[]; done: boolean };

const start = (): Shot[] =>
  Array.from({ length: N }, (_, i) => {
    const p = renderPanel(i + 1);
    return { name: `roof-${String(i + 1).padStart(2, "0")}`, canvas: p.canvas, truth: p.truth, boxes: detect(p.canvas), done: false };
  });

/** Every fourth panel is a hidden check image; the reviewer is scored on it after approving. */
const isGold = (i: number) => i < N && i % 4 === 2;

export function SunScan() {
  const [shots, setShots] = useState<Shot[]>(start);
  const [sel, setSel] = useState(2);
  const [cls, setCls] = useState<Cls>("dust");
  const [sens, setSens] = useState(0.5);
  const [scan, setScan] = useState(0);
  const [cost, setCost] = useState(400);
  const [bench, setBench] = useState<{ p: number; r: number; iou: number; n: number } | null>(null);
  const [msg, setMsg] = useState("");
  const file = useRef<HTMLInputElement>(null);

  const cur = shots[sel];
  const roof = shots.slice(0, N);
  const images = useMemo(() => roof.map((s) => s.canvas), [roof.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const losses = roof.map((s) => panelLoss(s.boxes));
  const patch = (i: number, p: Partial<Shot>) => setShots((xs) => xs.map((s, k) => (k === i ? { ...s, ...p } : s)));

  const kwp = (N * PANEL_WP) / 1000;
  const clean = losses.reduce((s, l) => s + l.clean, 0) / N;
  const repair = losses.reduce((s, l) => s + l.repair, 0) / N;
  const kwhDay = kwp * ASSUME.yieldKwhPerKwpDay * (clean + repair);
  const value = kwp * ASSUME.yieldKwhPerKwpDay * ASSUME.price;
  const days = cleaningInterval(cost, value);
  const payback = cost / Math.max(0.01, kwp * ASSUME.yieldKwhPerKwpDay * clean * ASSUME.price);
  const effective = kwp * (1 - clean - repair);

  const doneCount = shots.filter((s) => s.done).length;
  const gold = roof.map((s, i) => ({ s, i })).filter(({ s, i }) => isGold(i) && s.done && s.truth);
  const goldM = gold.map(({ s }) => match(s.boxes, s.truth!));
  const goldTp = goldM.reduce((a, m) => a + m.tp, 0);
  const goldAll = goldM.reduce((a, m) => a + m.tp + m.fp + m.fn, 0);
  const agree = gold.length ? (goldAll ? goldTp / goldAll : 1) : null;

  const rescan = (v: number) => {
    setSens(v);
    setShots((xs) => xs.map((s) => (s.done ? s : { ...s, boxes: [...detect(s.canvas, v), ...s.boxes.filter((b) => b.by === "human")] })));
  };

  const approve = () => {
    patch(sel, { done: !cur.done });
    if (!cur.done) {
      const next = shots.findIndex((s, i) => i > sel && !s.done);
      if (next >= 0) {
        setSel(next);
        setScan((k) => k + 1);
      }
    }
  };

  const benchmark = () => {
    let tp = 0, fp = 0, fn = 0, sum = 0;
    const n = 60;
    for (let i = 0; i < n; i++) {
      const p = renderPanel(5000 + i); // seeds the roof never uses
      const m = match(detect(p.canvas, sens), p.truth);
      tp += m.tp; fp += m.fp; fn += m.fn; sum += m.meanIou * m.tp;
    }
    setBench({ p: tp / Math.max(1, tp + fp), r: tp / Math.max(1, tp + fn), iou: sum / Math.max(1, tp), n });
  };

  const upload = async (f?: File) => {
    if (!f) return;
    try {
      const bmp = await createImageBitmap(f);
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const k = Math.max(W / bmp.width, H / bmp.height);
      c.getContext("2d", { willReadFrequently: true })!.drawImage(bmp, (W - bmp.width * k) / 2, (H - bmp.height * k) / 2, bmp.width * k, bmp.height * k);
      setSel(shots.length);
      setShots((xs) => [...xs, { name: `upload-${xs.length - N + 1}`, canvas: c, truth: null, boxes: detect(c, sens), done: false }]);
      setScan((x) => x + 1);
      setMsg("Photo added. It stays in this browser. Check the boxes: the detector was tuned on drawn panels.");
    } catch {
      setMsg("That file could not be read as an image. Try a JPG or PNG.");
    }
  };

  const download = async () => {
    const items = shots.filter((s) => s.done);
    try {
      const blob = await exportDataset(items);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "sunscan-dataset.zip";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      setMsg(`${items.length} approved ${items.length === 1 ? "photo" : "photos"} exported as COCO, YOLO and Pascal VOC.`);
    } catch (e) {
      setMsg(`Export failed: ${(e as Error).message}`);
    }
  };

  return (
    <div className="ns-aurora min-h-full pb-16">
      <PageHero kicker="SunScan · solar inspection" title="Your roof is losing power." accent="See exactly where." lede="Computer vision marks dust, droppings, cracks and burn marks on every panel. You correct it, and SunScan prices the loss and builds a training dataset as you go." />

      <div className="space-y-5 px-5 md:px-8">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <section className="ns-card flex flex-col overflow-hidden" aria-label="Solar roof">
            <div className="relative min-h-[380px] flex-1 [&>div:first-child]:!absolute [&>div:first-child]:inset-0">
              <RoofScene images={images} loss={losses.map((l) => l.total)} selected={Math.min(sel, N - 1)} onSelect={(i) => { setSel(i); setScan((k) => k + 1); }} scanning={!cur.done} />
              <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 rounded-full bg-black/50 px-3 py-1.5 text-[12px] text-fg backdrop-blur">
                <Drone size={15} className="text-aurora" /> Simulated roof · {num(kwp, 1)} kWp · {N} panels
              </div>
              <div className="pointer-events-none absolute bottom-4 left-4 flex gap-4 rounded-full bg-black/50 px-3 py-1.5 text-[11.5px] text-fg-dim backdrop-blur">
                {([["Healthy", 0], ["Losing over 4%", 0.05], ["Over 12%", 0.2]] as const).map(([l, v]) => (
                  <span key={l} className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: lossColor(v) }} />{l}</span>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-6 gap-1.5 border-t border-white/[0.06] p-3 sm:grid-cols-12" aria-label="Panels">
              {shots.map((s, i) => (
                <button key={s.name} type="button" aria-label={`${s.name}${s.done ? ", approved" : ""}`} aria-pressed={i === sel} onClick={() => { setSel(i); setScan((k) => k + 1); }} className={clsx("relative h-9 rounded-[8px] font-mono text-[11px] transition-colors", i === sel ? "bg-white/15 text-fg ring-1 ring-white/40" : "bg-white/[0.04] text-fg-dim hover:bg-white/10")}>
                  {i < N ? i + 1 : `U${i - N + 1}`}
                  <span className="absolute inset-x-2 bottom-1 h-[2px] rounded-full" style={{ background: lossColor(panelLoss(s.boxes).total) }} />
                  {s.done ? <Check size={10} weight="bold" className="absolute right-1 top-1 text-aurora" /> : null}
                </button>
              ))}
            </div>
          </section>

          <Panel
            kicker={cur.done ? "Approved" : "Review"}
            title={sel < N ? `Panel ${sel + 1}` : cur.name}
            sub={cur.boxes.length ? `${cur.boxes.length} ${cur.boxes.length === 1 ? "mark" : "marks"}, an estimated ${(panelLoss(cur.boxes).total * 100).toFixed(1)}% of this panel's output.` : "No marks found. Draw a box if you can see one."}
            right={
              <button type="button" onClick={approve} className={clsx("inline-flex h-10 items-center gap-2 rounded-full px-4 text-[13.5px] font-semibold", cur.done ? "border border-white/15 text-fg" : "bg-aurora text-ink")}>
                <Check size={16} weight="bold" /> {cur.done ? "Reopen" : "Approve labels"}
              </button>
            }
          >
            <Annotator key={sel} image={cur.canvas} boxes={cur.boxes} cls={cls} setCls={setCls} onChange={(b) => patch(sel, { boxes: b })} scanKey={scan} locked={cur.done} />
            <div className="mt-4 grid items-end gap-4 sm:grid-cols-[1fr_auto]">
              <Slider label="Detector sensitivity" value={sens} min={0} max={1} step={0.05} onChange={rescan} format={(v) => `${Math.round(v * 100)}%`} />
              <div className="mb-4">
                <input ref={file} type="file" accept="image/*" className="sr-only" aria-label="Upload a panel photo" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
                <button type="button" onClick={() => file.current?.click()} className="inline-flex h-10 items-center gap-2 rounded-full border border-white/15 px-4 text-[13.5px] text-fg hover:bg-white/5"><UploadSimple size={16} /> Use my photo</button>
              </div>
            </div>
            <p role="status" className="text-[12.5px] text-fg-dim empty:hidden">{msg}</p>
          </Panel>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi tone="carbon" icon={<SunDim size={16} weight="bold" />} label="Output lost" value={`${((clean + repair) * 100).toFixed(1)}%`} note={`${(clean * 100).toFixed(1)}% can be cleaned off`} />
          <Kpi tone="solar" icon={<CurrencyInr size={16} weight="bold" />} label="Money lost" value={`${inr(kwhDay * ASSUME.price * 30)}`} note="a month at ₹7.5 a unit" delay={0.05} />
          <Kpi tone="aurora" icon={<Leaf size={16} weight="bold" />} label="CO₂ not avoided" value={`${num(kwhDay * ASSUME.kgPerKwh * 365)} kg`} note="a year, at 0.727 kg a kWh" delay={0.1} />
          <Kpi tone="battery" icon={<Drop size={16} weight="bold" />} label="Clean every" value={`${Math.round(days)} days`} note="the cheapest rhythm for this roof" delay={0.15} />
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
          <Panel title="When to clean" sub="Clean too often and you pay for water and labour. Wait too long and dust eats the output.">
            <Slider label="Cost of one cleaning" value={cost} min={100} max={3000} step={50} onChange={setCost} format={(v) => inr(v)} />
            <CleanCurve cost={cost} value={value} best={days} />
            <p className="mt-3 text-[13px] leading-relaxed text-fg-dim">Cleaning today pays for itself in {payback < 1 ? "under a day" : `${num(payback)} days`}.</p>
            <Link href={`/grid?kwp=${effective.toFixed(1)}`} className="mt-3 inline-flex items-center gap-2 text-[13.5px] font-medium text-aurora hover:underline">
              Plan the day with the {num(effective, 1)} kWp that still works <ArrowRight size={14} />
            </Link>
          </Panel>

          <Panel title="Dataset and quality" sub="Approved labels become training data any vision team can load." right={<button type="button" disabled={!doneCount} onClick={download} className="inline-flex h-10 items-center gap-2 rounded-full border border-white/15 px-4 text-[13.5px] text-fg hover:bg-white/5 disabled:opacity-40"><DownloadSimple size={16} /> Export</button>}>
            <div className="h-2 overflow-hidden rounded-full bg-white/[0.07]"><div className="h-full rounded-full bg-aurora transition-[width] duration-500" style={{ width: `${(doneCount / shots.length) * 100}%` }} /></div>
            <p className="mt-2 text-[13px] text-fg-dim">{doneCount} of {shots.length} photos approved. Exports COCO, YOLO and Pascal VOC.</p>
            <dl className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <dt className="flex items-center gap-2 text-[13px] text-fg"><SealCheck size={16} className="text-aurora" /> Reviewer check</dt>
                <dd className="mt-1 text-[13px] leading-relaxed text-fg-dim">
                  {agree === null ? "Some photos secretly have known answers. Keep approving to see how your labels score." : <><strong className="text-[22px] font-semibold text-fg">{Math.round(agree * 100)}%</strong> agreement on {gold.length} hidden check {gold.length === 1 ? "photo" : "photos"} (same class, IoU 0.5 or better). {agree >= 0.8 ? "Ready to train on." : "Review again before training."}</>}
                </dd>
              </div>
              <div>
                <dt className="flex items-center justify-between gap-2 text-[13px] text-fg">Detector check <button type="button" onClick={benchmark} className="rounded-full border border-white/15 px-3 py-1 text-[12px] text-fg-dim hover:text-fg">Run</button></dt>
                <dd data-testid="bench" className="mt-1 text-[13px] leading-relaxed text-fg-dim">
                  {bench ? <><strong className="text-[22px] font-semibold text-fg">{Math.round(bench.p * 100)}%</strong> precision, <strong className="text-[22px] font-semibold text-fg">{Math.round(bench.r * 100)}%</strong> recall on {bench.n} freshly drawn panels. Mean IoU {bench.iou.toFixed(2)}. Expect less on real photos.</> : "Score the detector on 60 fresh drawn panels, right here."}
                </dd>
              </div>
            </dl>
          </Panel>
        </div>

        <Panel title="What is real here">
          <ProvenanceList items={[
            { input: "Panel photos", kind: "simulated", basis: "Drawn in your browser with known faults, so detection can be scored. Your own photos work too." },
            { input: "Detection", kind: "calculated", basis: "Robust colour outliers and connected components. No training, and no photo leaves the browser." },
            { input: "Dust build-up", kind: "observed", basis: "0.37% of output a day, measured at Gandhinagar, Gujarat in published field research." },
            { input: "Loss per fault", kind: "simulated", basis: "Assumed: dust 30% of the area it covers, droppings 4 times their area, a crack 3%, a burn mark 8%. Yield 4.2 kWh per kWp a day." },
          ]} />
        </Panel>
      </div>
    </div>
  );
}

function CleanCurve({ cost, value, best }: { cost: number; value: number; best: number }) {
  const X = 90;
  const f = (t: number) => cost / t + (ASSUME.soilingPerDay * value * t) / 2;
  const top = f(Math.min(best, X)) * 3.2;
  const px = (t: number) => 34 + (t / X) * 512;
  const py = (v: number) => 12 + (1 - Math.min(1, v / top)) * 128;
  const d = Array.from({ length: X - 1 }, (_, i) => i + 2).filter((t) => f(t) <= top).map((t, i) => `${i ? "L" : "M"}${px(t).toFixed(1)} ${py(f(t)).toFixed(1)}`).join("");
  const [hover, setHover] = useState<number | null>(null);
  const t = hover ?? Math.min(best, X);
  return (
    <svg viewBox="0 0 560 170" className="mt-2 w-full" role="img" aria-label={`Cost per day against cleaning interval. Lowest at ${Math.round(best)} days.`} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setHover(Math.max(2, Math.min(X, ((((e.clientX - r.left) / r.width) * 560 - 34) / 512) * X))); }} onPointerLeave={() => setHover(null)}>
      <line x1={34} x2={546} y1={140} y2={140} stroke="rgba(230,239,235,.14)" />
      <path d={d} fill="none" stroke="#5ab8ff" strokeWidth={2} strokeLinecap="round" />
      <line x1={px(t)} x2={px(t)} y1={py(f(t))} y2={140} stroke="rgba(230,239,235,.35)" strokeDasharray="3 4" />
      <circle cx={px(t)} cy={py(f(t))} r={5} fill="#5ab8ff" stroke="#0b1110" strokeWidth={2} />
      <text x={Math.max(80, Math.min(480, px(t)))} y={Math.max(14, py(f(t)) - 14)} textAnchor="middle" fontSize={13} fill="#e6efeb">{inr(f(t), false)} a day at {Math.round(t)} days</text>
      {[0, 30, 60, 90].map((k) => <text key={k} x={px(k)} y={160} textAnchor="middle" fontSize={12} fill="#9db0a9">{k ? `${k} d` : "0"}</text>)}
    </svg>
  );
}
