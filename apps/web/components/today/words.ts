import type { Lang, Light } from "@/lib/noon/now";

/* Short, spoken-style lines. Hindi and Gujarati still need a native reader's check before a pilot. */
type Words = {
  hello: (h: number) => string;
  light: Record<Light, string>;
  until: (t: string) => string;
  advice: Record<Light, (cheapFrom: string) => string>;
  todo: string; a: (n: string) => string; done: string; didIt: string; undo: string; earned: string; total: string;
  ask: string; askHint: string; speak: string; listening: string; send: string; unknown: string;
  jobs: Record<string, string>;
  shift: { t: (job: string, at: string) => string; d: (from: string) => string };
  leak: { t: string; d: string }; idle: { t: string; d: string };
  jobAnswer: (job: string, a: string, b: string) => string; nowAnswer: (l: string, until: string) => string; saveAnswer: (v: string) => string;
  share: string; listen: string; loading: string; noVoice: string; noMic: string;
};

export const WORDS: Record<Lang, Words> = {
  en: {
    hello: (h) => (h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"),
    light: { cheap: "Power is cheap now", normal: "Power is normal now", peak: "Power is costly now" },
    until: (t) => `until ${t}`,
    advice: { cheap: () => "Run your heavy machines.", normal: (f) => `Save heavy work for ${f}.`, peak: (f) => `Hold heavy work until ${f} if you can.` },
    todo: "Three things to do", a: (n) => `${n} a day`, done: "Done", didIt: "Mark done", undo: "Undo", earned: "You have saved", total: "still to collect today",
    ask: "Ask Noonshift", askHint: "When should I run the furnace?", speak: "Speak", listening: "Listening", send: "Ask", unknown: "Try asking: when should I run the furnace?",
    jobs: { furnace: "the furnace", chiller: "the chiller", oven: "the oven", forklift: "forklift charging" },
    shift: { t: (j, at) => `Start ${j} at ${at}`, d: (f) => `It usually starts at ${f}, when power costs more and there is no sun.` },
    leak: { t: "Fix the air leaks", d: "The compressor is feeding leaks all night with nobody working." },
    idle: { t: "Switch off idle machines", d: "Machines stay on for hours without cutting anything." },
    jobAnswer: (j, a, b) => `Run ${j} from ${a} to ${b}.`, nowAnswer: (l, u) => `${l} until ${u}.`, saveAnswer: (v) => `You can save about ${v} a day.`,
    share: "Send on WhatsApp", listen: "Read it to me", loading: "Checking the sun", noVoice: "This device has no voice for this language.", noMic: "The microphone is not available. Type your question instead.",
  },
  hi: {
    hello: (h) => (h < 12 ? "सुप्रभात" : "नमस्ते"),
    light: { cheap: "अभी बिजली सस्ती है", normal: "अभी बिजली का दाम सामान्य है", peak: "अभी बिजली महँगी है" },
    until: (t) => `${t} बजे तक`,
    advice: { cheap: () => "भारी मशीनें अभी चलाइए।", normal: (f) => `भारी काम ${f} बजे के लिए रखिए।`, peak: (f) => `हो सके तो भारी काम ${f} बजे तक रोकिए।` },
    todo: "आज के तीन काम", a: (n) => `रोज़ ${n}`, done: "हो गया", didIt: "हो गया दबाएँ", undo: "वापस लें", earned: "आपकी बचत", total: "आज और बचा सकते हैं",
    ask: "Noonshift से पूछिए", askHint: "भट्ठी कब चलाऊँ?", speak: "बोलिए", listening: "सुन रहा हूँ", send: "पूछें", unknown: "ऐसे पूछिए: भट्ठी कब चलाऊँ?",
    jobs: { furnace: "भट्ठी", chiller: "चिलर", oven: "ओवन", forklift: "फोर्कलिफ्ट चार्जिंग" },
    shift: { t: (j, at) => `${j} ${at} बजे शुरू करें`, d: (f) => `आमतौर पर यह ${f} बजे चलता है, जब बिजली महँगी होती है और धूप नहीं होती।` },
    leak: { t: "हवा का रिसाव ठीक करें", d: "रात भर कंप्रेसर सिर्फ़ रिसाव के लिए चल रहा है।" },
    idle: { t: "खाली मशीनें बंद करें", d: "मशीनें बिना काम के घंटों चालू रहती हैं।" },
    jobAnswer: (j, a, b) => `${j} ${a} से ${b} बजे तक चलाइए।`, nowAnswer: (l, u) => `${l}, ${u} बजे तक।`, saveAnswer: (v) => `आप रोज़ लगभग ${v} बचा सकते हैं।`,
    share: "WhatsApp पर भेजें", listen: "पढ़कर सुनाएँ", loading: "धूप देख रहे हैं", noVoice: "इस फ़ोन में हिंदी आवाज़ नहीं है।", noMic: "माइक नहीं चल रहा। सवाल लिखकर पूछिए।",
  },
  gu: {
    hello: (h) => (h < 12 ? "સુપ્રભાત" : "નમસ્તે"),
    light: { cheap: "હમણાં વીજળી સસ્તી છે", normal: "હમણાં વીજળીનો ભાવ સામાન્ય છે", peak: "હમણાં વીજળી મોંઘી છે" },
    until: (t) => `${t} વાગ્યા સુધી`,
    advice: { cheap: () => "ભારે મશીનો હમણાં ચલાવો.", normal: (f) => `ભારે કામ ${f} વાગ્યા માટે રાખો.`, peak: (f) => `બને તો ભારે કામ ${f} વાગ્યા સુધી રોકો.` },
    todo: "આજનાં ત્રણ કામ", a: (n) => `રોજ ${n}`, done: "થઈ ગયું", didIt: "થઈ ગયું દબાવો", undo: "પાછું લો", earned: "તમારી બચત", total: "આજે હજી બચાવી શકો",
    ask: "Noonshift ને પૂછો", askHint: "ભઠ્ઠી ક્યારે ચલાવું?", speak: "બોલો", listening: "સાંભળું છું", send: "પૂછો", unknown: "આમ પૂછો: ભઠ્ઠી ક્યારે ચલાવું?",
    jobs: { furnace: "ભઠ્ઠી", chiller: "ચિલર", oven: "ઓવન", forklift: "ફોર્કલિફ્ટ ચાર્જિંગ" },
    shift: { t: (j, at) => `${j} ${at} વાગ્યે શરૂ કરો`, d: (f) => `સામાન્ય રીતે આ ${f} વાગ્યે ચાલે છે, જ્યારે વીજળી મોંઘી હોય છે અને તડકો નથી હોતો.` },
    leak: { t: "હવાનું લીકેજ ઠીક કરો", d: "કોમ્પ્રેસર આખી રાત ફક્ત લીકેજ માટે ચાલે છે." },
    idle: { t: "ખાલી મશીનો બંધ કરો", d: "મશીનો કામ વગર કલાકો ચાલુ રહે છે." },
    jobAnswer: (j, a, b) => `${j} ${a} થી ${b} વાગ્યા સુધી ચલાવો.`, nowAnswer: (l, u) => `${l}, ${u} વાગ્યા સુધી.`, saveAnswer: (v) => `તમે રોજ લગભગ ${v} બચાવી શકો છો.`,
    share: "WhatsApp પર મોકલો", listen: "વાંચી સંભળાવો", loading: "તડકો જોઈ રહ્યા છીએ", noVoice: "આ ફોનમાં ગુજરાતી અવાજ નથી.", noMic: "માઇક ચાલતું નથી. સવાલ લખીને પૂછો.",
  },
};
export const LOCALE: Record<Lang, string> = { en: "en-IN", hi: "hi-IN", gu: "gu-IN" };
