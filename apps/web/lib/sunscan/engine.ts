/*
  SunScan: find soiling and damage in photos of solar panels, in the browser.

  - `renderPanel` draws a synthetic 60-cell module with known faults, so the detector and the
    reviewer can both be scored against exact ground truth.
  - `detect` is classical computer vision (robust colour outliers, then connected components).
    It needs no training and no server, and works on an uploaded photo too, less reliably.
*/

export const CLASSES = ["dust", "dropping", "crack", "burn"] as const;
export type Cls = (typeof CLASSES)[number];
export const CLASS_META: Record<Cls, { label: string; color: string; fix: "clean" | "repair" }> = {
  dust: { label: "Dust film", color: "#f5b942", fix: "clean" },
  dropping: { label: "Bird dropping", color: "#5ab8ff", fix: "clean" },
  crack: { label: "Crack", color: "#c08bff", fix: "repair" },
  burn: { label: "Burn mark", color: "#ff7a5c", fix: "repair" },
};

/** Box in image pixels. */
export type Box = { id: string; cls: Cls; x: number; y: number; w: number; h: number; conf?: number; by: "model" | "human" | "truth" };

export const W = 640;
export const H = 400;
export const PANEL_WP = 540;

const rng = (seed: number) => {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

let uid = 0;
export const newId = () => `b${(++uid).toString(36)}${Date.now().toString(36).slice(-4)}`;

export function renderPanel(seed: number): { canvas: HTMLCanvasElement; truth: Box[] } {
  const r = rng(seed + 11);
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.fillStyle = "#33456a";
  g.fillRect(0, 0, W, H);
  const M = 14;
  const cw = (W - 2 * M) / 10;
  const ch = (H - 2 * M) / 6;
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 6; j++) {
      const x = M + i * cw;
      const y = M + j * ch;
      const v = (r() - 0.5) * 6;
      const lg = g.createLinearGradient(x, y, x + cw, y + ch);
      lg.addColorStop(0, `rgb(${27 + v},${46 + v},${84 + v})`);
      lg.addColorStop(1, `rgb(${22 + v},${38 + v},${72 + v})`);
      g.fillStyle = lg;
      const q = 8;
      g.beginPath();
      g.moveTo(x + 1 + q, y + 1);
      g.lineTo(x + cw - 1 - q, y + 1);
      g.lineTo(x + cw - 1, y + 1 + q);
      g.lineTo(x + cw - 1, y + ch - 1 - q);
      g.lineTo(x + cw - 1 - q, y + ch - 1);
      g.lineTo(x + 1 + q, y + ch - 1);
      g.lineTo(x + 1, y + ch - 1 - q);
      g.lineTo(x + 1, y + 1 + q);
      g.fill();
      g.strokeStyle = "rgba(165,185,215,0.26)";
      g.lineWidth = 1;
      for (let k = 1; k <= 3; k++) {
        g.beginPath();
        g.moveTo(x + (cw * k) / 4, y);
        g.lineTo(x + (cw * k) / 4, y + ch);
        g.stroke();
      }
    }
  const truth: Box[] = [];
  const add = (cls: Cls, x: number, y: number, w: number, h: number) => {
    const x0 = Math.max(M, x);
    const y0 = Math.max(M, y);
    truth.push({ id: newId(), cls, x: x0, y: y0, w: Math.min(W - M, x + w) - x0, h: Math.min(H - M, y + h) - y0, by: "truth" });
  };
  const free = (x: number, y: number, w: number, h: number) => truth.every((t) => x > t.x + t.w + 16 || x + w + 16 < t.x || y > t.y + t.h + 16 || y + h + 16 < t.y);
  const place = (w: number, h: number) => {
    for (let k = 0; k < 40; k++) {
      const x = M + 6 + r() * (W - 2 * M - w - 12);
      const y = M + 6 + r() * (H - 2 * M - h - 12);
      if (free(x, y, w, h)) return { x, y };
    }
    return null;
  };
  const kinds: Cls[] = [];
  const roll = r();
  if (roll > 0.2) kinds.push("dust");
  if (roll > 0.45) kinds.push(CLASSES[1 + Math.floor(r() * 3)]);
  if (roll > 0.7) kinds.push("dropping");
  if (roll > 0.88) kinds.push("burn", "dust");
  for (const k of kinds) {
    if (k === "dust") {
      const w = 120 + r() * 150;
      const h = 70 + r() * 90;
      const p = place(w, h);
      if (!p) continue;
      // a soft, uneven film: overlapping clouds plus rain-dried streaks, boxed from its own alpha
      const layer = document.createElement("canvas");
      layer.width = W;
      layer.height = H;
      const d = layer.getContext("2d")!;
      const strength = 0.16 + r() * 0.34;
      for (let n = 0; n < 9; n++) {
        const rad = Math.min(w, h) * (0.3 + r() * 0.24);
        const cx = p.x + rad + r() * Math.max(1, w - 2 * rad);
        const cy = p.y + rad + r() * Math.max(1, h - 2 * rad);
        const rg = d.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad);
        rg.addColorStop(0, `rgba(186,164,128,${strength})`);
        rg.addColorStop(0.65, `rgba(180,158,124,${strength * 0.75})`);
        rg.addColorStop(1, "rgba(180,158,124,0)");
        d.fillStyle = rg;
        d.fillRect(0, 0, W, H);
      }
      d.globalCompositeOperation = "source-atop";
      for (let n = 0; n < 400; n++) {
        d.fillStyle = `rgba(${r() > 0.5 ? "214,196,164" : "140,122,96"},${0.08 + r() * 0.16})`;
        d.fillRect(p.x + r() * w, p.y + r() * h, 1 + r() * 2, 1 + r() * 9);
      }
      g.drawImage(layer, 0, 0);
      const a = d.getImageData(0, 0, W, H).data;
      let x0 = W, y0 = H, x1 = 0, y1 = 0;
      for (let y = 0; y < H; y += 2)
        for (let x = 0; x < W; x += 2)
          if (a[(y * W + x) * 4 + 3] > 46) {
            x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 2); y1 = Math.max(y1, y + 2);
          }
      if (x1 > x0) add("dust", x0, y0, x1 - x0, y1 - y0);
    } else if (k === "dropping") {
      const s = 24 + r() * 20;
      const p = place(s, s);
      if (!p) continue;
      for (let n = 0; n < 14; n++) {
        const rad = s * (0.1 + r() * 0.13);
        const a = r() * 7;
        const d = r() * (s / 2 - rad);
        g.fillStyle = `rgba(${236 - r() * 18},${236 - r() * 18},${226 - r() * 18},0.95)`;
        g.beginPath();
        g.arc(p.x + s / 2 + Math.cos(a) * d, p.y + s / 2 + Math.sin(a) * d, rad, 0, 7);
        g.fill();
      }
      g.beginPath();
      g.arc(p.x + s / 2, p.y + s / 2, s * 0.34, 0, 7);
      g.fill();
      add("dropping", p.x, p.y, s, s);
    } else if (k === "crack") {
      const w = 90 + r() * 70;
      const h = 55 + r() * 50;
      const p = place(w, h);
      if (!p) continue;
      const up = r() > 0.5;
      g.strokeStyle = "rgba(225,235,250,0.92)";
      g.lineWidth = 3;
      g.lineJoin = "round";
      g.beginPath();
      for (let n = 0; n <= 8; n++) {
        const t = n / 8;
        const jy = n === 0 || n === 8 ? 0 : (r() - 0.5) * 9;
        const yy = (up ? 1 - t : t) * h;
        if (n) g.lineTo(p.x + t * w, p.y + Math.max(0, Math.min(h, yy + jy)));
        else g.moveTo(p.x, p.y + yy);
      }
      g.stroke();
      add("crack", p.x, p.y, w, h);
    } else {
      const w = 34 + r() * 22;
      const h = 30 + r() * 22;
      const p = place(w, h);
      if (!p) continue;
      const rg = g.createRadialGradient(p.x + w / 2, p.y + h / 2, 2, p.x + w / 2, p.y + h / 2, w / 2);
      rg.addColorStop(0, "rgba(16,8,6,0.95)");
      rg.addColorStop(0.5, "rgba(84,42,20,0.9)");
      rg.addColorStop(1, "rgba(104,62,34,0.5)");
      g.fillStyle = rg;
      g.beginPath();
      g.ellipse(p.x + w / 2, p.y + h / 2, w / 2, h / 2, 0, 0, 7);
      g.fill();
      add("burn", p.x, p.y, w, h);
    }
  }
  // sky glare: a soft diagonal band, the usual cause of false alarms
  if (r() > 0.35) {
    const gx = r() * W;
    const bw = 60 + r() * 140;
    const lg = g.createLinearGradient(gx, 0, gx + bw, bw * 0.5);
    const a = 0.06 + r() * 0.16;
    lg.addColorStop(0, "rgba(205,222,245,0)");
    lg.addColorStop(0.5, `rgba(205,222,245,${a})`);
    lg.addColorStop(1, "rgba(205,222,245,0)");
    g.fillStyle = lg;
    g.fillRect(0, 0, W, H);
  }
  // sensor noise, then the aluminium frame
  const im = g.getImageData(0, 0, W, H);
  for (let i = 0; i < im.data.length; i += 4) {
    const n = (r() - 0.5) * 9;
    im.data[i] += n;
    im.data[i + 1] += n;
    im.data[i + 2] += n;
  }
  g.putImageData(im, 0, 0);
  g.strokeStyle = "#aab6bd";
  g.lineWidth = 12;
  g.strokeRect(6, 6, W - 12, H - 12);
  return { canvas: c, truth };
}

const median = (a: number[]) => {
  const s = [...a].sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)] ?? 0;
};

/** `sensitivity` 0..1: higher finds fainter marks and raises more false alarms. */
export function detect(canvas: HTMLCanvasElement, sensitivity = 0.5): Box[] {
  const g = canvas.getContext("2d", { willReadFrequently: true })!;
  const { data } = g.getImageData(0, 0, W, H);
  const B = 4;
  const gw = W / B;
  const gh = H / B;
  const n = gw * gh;
  const L = new Float32Array(n);
  const K = new Float32Array(n); // warmth: red minus blue
  for (let by = 0; by < gh; by++)
    for (let bx = 0; bx < gw; bx++) {
      let l = 0;
      let k = 0;
      for (let y = 0; y < B; y++)
        for (let x = 0; x < B; x++) {
          const i = ((by * B + y) * W + bx * B + x) * 4;
          l += 0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2];
          k += data[i] - data[i + 2];
        }
      L[by * gw + bx] = l / (B * B);
      K[by * gw + bx] = k / (B * B);
    }
  const edge = 4;
  const inside = (i: number) => {
    const x = i % gw;
    const y = (i / gw) | 0;
    return x >= edge && y >= edge && x < gw - edge && y < gh - edge;
  };
  const idx = Array.from({ length: n }, (_, i) => i).filter(inside);
  const mL = median(idx.map((i) => L[i]));
  const mK = median(idx.map((i) => K[i]));
  const sL = Math.max(5, 1.48 * median(idx.map((i) => Math.abs(L[i] - mL))));
  const sK = Math.max(5, 1.48 * median(idx.map((i) => Math.abs(K[i] - mK))));
  const score = (i: number) => Math.max(Math.abs(L[i] - mL) / sL, Math.abs(K[i] - mK) / sK);
  const thr = 8.5 - sensitivity * 6;
  const hot = new Uint8Array(n);
  for (const i of idx) if (score(i) > thr) hot[i] = 1;

  const seen = new Uint8Array(n);
  const out: Box[] = [];
  for (const start of idx) {
    if (!hot[start] || seen[start]) continue;
    const comp: number[] = [];
    const q = [start];
    seen[start] = 1;
    while (q.length) {
      const i = q.pop()!;
      comp.push(i);
      const x = i % gw;
      const y = (i / gw) | 0;
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const j = (y + dy) * gw + x + dx;
          if (x + dx < 0 || x + dx >= gw || y + dy < 0 || y + dy >= gh || !hot[j] || seen[j]) continue;
          seen[j] = 1;
          q.push(j);
        }
    }
    if (comp.length < 12) continue;
    const xs = comp.map((i) => i % gw);
    const ys = comp.map((i) => (i / gw) | 0);
    const x0 = Math.min(...xs);
    const y0 = Math.min(...ys);
    const bw = Math.max(...xs) - x0 + 1;
    const bh = Math.max(...ys) - y0 + 1;
    const fill = comp.length / (bw * bh);
    const mean = (a: Float32Array) => comp.reduce((s, i) => s + a[i], 0) / comp.length;
    const lum = mean(L);
    const warm = mean(K);
    const cls: Cls = fill < 0.34 && Math.max(bw, bh) > 10 ? "crack" : lum > 150 ? "dropping" : lum < mL + 26 && warm > mK + 18 ? "burn" : "dust";
    const sc = comp.reduce((s, i) => s + score(i), 0) / comp.length;
    out.push({ id: newId(), cls, x: x0 * B, y: y0 * B, w: bw * B, h: bh * B, conf: Math.min(0.98, 0.5 + (sc - thr) / 24 + Math.min(0.2, comp.length / 1500)), by: "model" });
  }
  return out.sort((a, b) => b.w * b.h - a.w * a.h).slice(0, 14);
}

export function iou(a: Box, b: Box): number {
  const x = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const y = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const i = x * y;
  return i / (a.w * a.h + b.w * b.h - i || 1);
}

/** Greedy one-to-one matching at IoU >= 0.5 with the same class. */
export function match(pred: Box[], truth: Box[], at = 0.5) {
  const used = new Set<string>();
  let tp = 0;
  let sum = 0;
  for (const t of truth) {
    let best: Box | null = null;
    let bi = at;
    for (const p of pred) {
      const v = iou(p, t);
      if (!used.has(p.id) && p.cls === t.cls && v >= bi) {
        best = p;
        bi = v;
      }
    }
    if (best) {
      used.add(best.id);
      tp++;
      sum += bi;
    }
  }
  return { tp, fp: pred.length - tp, fn: truth.length - tp, meanIou: tp ? sum / tp : 0 };
}

/* Loss assumptions. Stated on the page; none is measured on your roof. */
export const ASSUME = { dustLoss: 0.3, droppingGain: 4, crackLoss: 0.03, burnLoss: 0.08, yieldKwhPerKwpDay: 4.2, price: 7.5, kgPerKwh: 0.727, soilingPerDay: 0.0037 };

export function panelLoss(boxes: Box[]) {
  let clean = 0;
  let repair = 0;
  for (const b of boxes) {
    const area = (b.w * b.h * 0.78) / (W * H);
    if (b.cls === "dust") clean += area * ASSUME.dustLoss;
    if (b.cls === "dropping") clean += Math.min(1 / 3, area * ASSUME.droppingGain);
    if (b.cls === "crack") repair += ASSUME.crackLoss;
    if (b.cls === "burn") repair += ASSUME.burnLoss;
  }
  clean = Math.min(0.9, clean);
  repair = Math.min(0.95 - clean, repair);
  return { clean, repair, total: clean + repair };
}

/** Soiling grows linearly, so the cost per day C/T + r·V·T/2 is lowest at T = sqrt(2C / rV). */
export function cleaningInterval(costInr: number, valuePerDayInr: number, ratePerDay = ASSUME.soilingPerDay) {
  return Math.sqrt((2 * costInr) / Math.max(1e-6, ratePerDay * valuePerDayInr));
}

/* ---------- dataset export ---------- */
export type Item = { name: string; canvas: HTMLCanvasElement; boxes: Box[] };

const r1 = (v: number) => Math.round(v * 10) / 10;

export function toCoco(items: Item[]) {
  let a = 0;
  return {
    info: { description: "SunScan solar panel faults", version: "1.0" },
    categories: CLASSES.map((c, i) => ({ id: i + 1, name: c, supercategory: "fault" })),
    images: items.map((it, i) => ({ id: i + 1, file_name: `images/${it.name}.jpg`, width: W, height: H })),
    annotations: items.flatMap((it, i) => it.boxes.map((b) => ({ id: ++a, image_id: i + 1, category_id: CLASSES.indexOf(b.cls) + 1, bbox: [r1(b.x), r1(b.y), r1(b.w), r1(b.h)], area: r1(b.w * b.h), iscrowd: 0 }))),
  };
}
export const toYolo = (boxes: Box[]) => boxes.map((b) => [CLASSES.indexOf(b.cls), (b.x + b.w / 2) / W, (b.y + b.h / 2) / H, b.w / W, b.h / H].map((v, i) => (i ? v.toFixed(6) : v)).join(" ")).join("\n");
export const toVoc = (it: Item) =>
  `<annotation>\n  <filename>${it.name}.jpg</filename>\n  <size><width>${W}</width><height>${H}</height><depth>3</depth></size>\n${it.boxes
    .map((b) => `  <object><name>${b.cls}</name><bndbox><xmin>${Math.round(b.x)}</xmin><ymin>${Math.round(b.y)}</ymin><xmax>${Math.round(b.x + b.w)}</xmax><ymax>${Math.round(b.y + b.h)}</ymax></bndbox></object>`)
    .join("\n")}\n</annotation>\n`;

const CRC = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  return t;
})();

/** A store-only ZIP, so the export needs no dependency. */
export function zip(files: { name: string; data: Uint8Array }[]): Blob {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let off = 0;
  for (const f of files) {
    const nm = enc.encode(f.name);
    let c = 0xffffffff;
    for (const b of f.data) c = CRC[(c ^ b) & 255] ^ (c >>> 8);
    c = (c ^ 0xffffffff) >>> 0;
    const head = (sig: number, isCentral: boolean) => {
      const d = new DataView(new ArrayBuffer(isCentral ? 46 : 30));
      let p = 0;
      const u16 = (v: number) => (d.setUint16(p, v, true), (p += 2));
      const u32 = (v: number) => (d.setUint32(p, v, true), (p += 4));
      u32(sig);
      if (isCentral) u16(20);
      u16(20); u16(0x0800); u16(0); u16(0); u16(0x21);
      u32(c); u32(f.data.length); u32(f.data.length);
      u16(nm.length); u16(0);
      if (isCentral) { u16(0); u16(0); u16(0); u32(0); u32(off); }
      return new Uint8Array(d.buffer);
    };
    const local = head(0x04034b50, false);
    central.push(head(0x02014b50, true), nm);
    parts.push(local, nm, f.data);
    off += local.length + nm.length + f.data.length;
  }
  const size = central.reduce((s, x) => s + x.length, 0);
  const e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true);
  e.setUint16(8, files.length, true);
  e.setUint16(10, files.length, true);
  e.setUint32(12, size, true);
  e.setUint32(16, off, true);
  return new Blob([...parts, ...central, new Uint8Array(e.buffer)] as BlobPart[], { type: "application/zip" });
}

export async function exportDataset(items: Item[]): Promise<Blob> {
  const enc = new TextEncoder();
  const files: { name: string; data: Uint8Array }[] = [
    { name: "annotations/coco.json", data: enc.encode(JSON.stringify(toCoco(items), null, 1)) },
    { name: "data.yaml", data: enc.encode(`path: .\ntrain: images\nval: images\nnames:\n${CLASSES.map((c, i) => `  ${i}: ${c}`).join("\n")}\n`) },
  ];
  for (const it of items) {
    const jpg = await new Promise<Blob>((ok, no) => it.canvas.toBlob((b) => (b ? ok(b) : no(new Error("Could not encode the image"))), "image/jpeg", 0.92));
    files.push(
      { name: `images/${it.name}.jpg`, data: new Uint8Array(await jpg.arrayBuffer()) },
      { name: `labels/${it.name}.txt`, data: enc.encode(toYolo(it.boxes)) },
      { name: `voc/${it.name}.xml`, data: enc.encode(toVoc(it)) },
    );
  }
  return zip(files);
}
