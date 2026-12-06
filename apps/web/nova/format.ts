/** Indian number formats: lakh and crore, rounded for display. */
export function inr(n: number, compact = true): string {
  const sign = n < 0 ? "-" : "";
  const a = Math.abs(n);
  if (compact && a >= 1e7) return `${sign}₹${(a / 1e7).toFixed(2)} Cr`;
  if (compact && a >= 1e5) return `${sign}₹${(a / 1e5).toFixed(2)} L`;
  return `${sign}₹${Math.round(a).toLocaleString("en-IN")}`;
}

export const num = (n: number, digits = 0) =>
  n.toLocaleString("en-IN", { minimumFractionDigits: digits, maximumFractionDigits: digits });

export function tonnes(n: number): string {
  return a1(n) + " t";
}

const a1 = (n: number) => (Math.abs(n) >= 100 ? num(n, 0) : num(n, 1));

export const pct = (x: number, digits = 0) => `${(x * 100).toFixed(digits)}%`;

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function clock(h: number): string {
  const hh = Math.floor(h);
  const mm = Math.round((h - hh) * 60);
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}
