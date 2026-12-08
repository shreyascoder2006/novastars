import { STEPS, TARIFF, clock, isPeak, isSolarHour, type Category } from "./model";

export type Light = "cheap" | "normal" | "peak";
export const lightAt = (step: number, c: Category): Light => {
  const h = (((step % STEPS) + STEPS) % STEPS) / 2;
  return isSolarHour(h, c) ? "cheap" : isPeak(h) ? "peak" : "normal";
};

/** Hours since midnight in India, whatever the device's time zone. */
export const istHour = (d = new Date()) => ((d.getTime() / 36e5 + 5.5) % 24 + 24) % 24;

/** When the current price band ends, and when the next cheap window opens. */
export function nextChange(hour: number, c: Category) {
  const now = Math.floor(hour * 2);
  const here = lightAt(now, c);
  let k = 1;
  while (k < STEPS && lightAt(now + k, c) === here) k++;
  const until = now + k;
  return { light: here, until: clock(until), minutes: Math.max(0, Math.round((until / 2 - hour) * 60)), next: lightAt(until, c), cheapFrom: `${TARIFF[c].from}:00`, cheapTo: `${TARIFF[c].to}:00` };
}

export type Lang = "en" | "hi" | "gu";
export type Intent = { kind: "job"; id: string } | { kind: "now" } | { kind: "save" } | { kind: "unknown" };

/** Understands a few plain questions in English, Hindi, Hinglish and Gujarati. */
export function understand(q: string): Intent {
  const t = q.toLowerCase();
  const jobs: [string, RegExp][] = [
    ["furnace", /furnace|bhatt?h?i|heat.?treat|भट्ठी|भट्टी|ફર્નેસ|ભઠ્ઠી|फर्नेस/],
    ["chiller", /chill|thanda|cooling|चिलर|ठंडा|ચિલર|ઠંડ/],
    ["oven", /oven|curing|ओवन|अवन|ઓવન/],
    ["forklift", /fork.?lift|charg|फोर्कलिफ्ट|चार्ज|ફોર્કલિફ્ટ|ચાર્જ/],
  ];
  for (const [id, re] of jobs) if (re.test(t)) return { kind: "job", id };
  if (/save|saving|bach|kitna|बच|कितन|બચ|કેટલ/.test(t)) return { kind: "save" };
  if (/cheap|now|abhi|sast|price|rate|when|kab|अभी|सस्त|कब|હમણ|સસ્ત|ક્યાર/.test(t)) return { kind: "now" };
  return { kind: "unknown" };
}
