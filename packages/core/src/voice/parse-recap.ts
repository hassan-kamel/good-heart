import {
  type DayItems,
  type FardKey,
  type FardStatus,
  type MiscAdhkarKey,
  type PlannedStatus,
  type SunnahKey,
} from '../scoring/config.js';

/**
 * Local, deterministic recap parser (plans/09-voice-and-extraction.md).
 *
 * Turns a recognized Arabic transcript into a DayItems patch plus candidates
 * that carry the matched spans, so the review screen can highlight what was
 * understood. It never invents an act outside the scoring model, and it runs
 * on the device: nothing is uploaded to parse speech.
 */

export type RecapAct =
  | `fard.${FardKey}`
  | `sunnah.${SunnahKey}`
  | `postPrayerAdhkar.${FardKey}`
  | 'adhkar.waking'
  | 'adhkar.morning'
  | 'adhkar.evening'
  | 'night.qiyam'
  | 'night.witr'
  | 'night.wird'
  | 'quran.pages'
  | 'quran.kahf'
  | 'quran.hifz'
  | 'fasting'
  | `misc.${MiscAdhkarKey}`;

export type RecapCandidate = {
  act: RecapAct;
  value: FardStatus | PlannedStatus | number | true;
  /** [start, end) offsets into the original transcript. */
  spans: Array<[number, number]>;
  /** 0..1. Below REVIEW_CONFIDENCE the review screen asks for a check. */
  confidence: number;
};

export type RecapHighlight = {
  start: number;
  end: number;
  tone: 'positive' | 'negative';
};

export type RecapParse = {
  items: DayItems;
  candidates: RecapCandidate[];
  highlights: RecapHighlight[];
};

export type ParseRecapOptions = {
  /** Quick check: the prayer a status without a prayer name refers to. */
  focus?: FardKey;
};

export const REVIEW_CONFIDENCE = 0.7;

/* ------------------------------------------------------------------ */
/* Normalization with an offset map back into the original text.       */
/* ------------------------------------------------------------------ */

const DIACRITICS = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/;
const FOLD: Record<string, string> = {
  أ: 'ا',
  إ: 'ا',
  آ: 'ا',
  ٱ: 'ا',
  ى: 'ي',
  ئ: 'ي',
  ؤ: 'و',
  ة: 'ه',
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
};

type Token = { text: string; start: number; end: number };
type Clause = Token[];

/** Lower-cased, diacritic-free, letter-folded text; map[i] is the source index. */
export function normalizeArabic(text: string): { norm: string; map: number[] } {
  let norm = '';
  const map: number[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]!;
    if (DIACRITICS.test(ch)) continue;
    const folded = FOLD[ch] ?? ch.toLowerCase();
    norm += folded;
    map.push(i);
  }
  return { norm, map };
}

const CLAUSE_BREAK = /[،,.;؛!?؟\n«»"()]/;

function tokenize(text: string): Clause[] {
  const { norm, map } = normalizeArabic(text);
  const clauses: Clause[] = [[]];
  let word = '';
  let wordStart = -1;
  const flush = (endNorm: number) => {
    if (!word) return;
    const start = map[wordStart] ?? 0;
    const end = (map[endNorm - 1] ?? start) + 1;
    clauses[clauses.length - 1]!.push({ text: word, start, end });
    word = '';
    wordStart = -1;
  };
  for (let i = 0; i < norm.length; i += 1) {
    const ch = norm[i]!;
    if (CLAUSE_BREAK.test(ch)) {
      flush(i);
      clauses.push([]);
    } else if (/\s/.test(ch)) {
      flush(i);
    } else {
      if (wordStart < 0) wordStart = i;
      word += ch;
    }
  }
  flush(norm.length);
  return clauses.filter((c) => c.length > 0);
}

/**
 * Plausible bare forms of a spoken word: the word itself, without a leading
 * و or ف, and without the article (ال، بال، لل، كال). Matching against every
 * form avoids mangling words that genuinely start with و or ف (وضوء، فاتتني).
 */
function forms(word: string): string[] {
  const out = new Set<string>([word]);
  const bases = [word];
  if (word.length > 3 && /^[وف]/.test(word)) bases.push(word.slice(1));
  for (const base of bases) {
    out.add(base);
    if (base.length > 3) {
      if (base.startsWith('لل')) out.add(base.slice(2));
      else if (/^(بال|كال)/.test(base)) out.add(base.slice(3));
      else if (base.startsWith('ال')) out.add(base.slice(2));
    }
  }
  return [...out];
}

function hasForm(f: readonly string[], ...words: string[]): boolean {
  return f.some((x) => words.includes(x));
}

function inSet(f: readonly string[], set: ReadonlySet<string>): boolean {
  return f.some((x) => set.has(x));
}

function prayerOf(f: readonly string[]): FardKey | undefined {
  for (const x of f) {
    const key = PRAYER_WORDS[x];
    if (key) return key;
  }
  return undefined;
}

function numberOf(f: readonly string[]): number | null {
  for (const x of f) {
    if (/^\d+$/.test(x)) return Number(x);
    const n = NUMBER_WORDS[x];
    if (n !== undefined) return n;
  }
  return null;
}

/* ------------------------------------------------------------------ */
/* Vocabulary (normalized forms).                                      */
/* ------------------------------------------------------------------ */

const PRAYER_WORDS: Record<string, FardKey> = {
  فجر: 'fajr',
  صبح: 'fajr',
  ظهر: 'dhuhr',
  عصر: 'asr',
  مغرب: 'maghrib',
  عشاء: 'isha',
  عشا: 'isha',
};

const PRAY_VERBS = new Set([
  'صليت',
  'اصل',
  'اصلي',
  'صلينا',
  'صليته',
  'صليتها',
  'اديت',
  'اديتها',
  'لحقت',
]);

const JAMAAH_WORDS = new Set(['جماعه', 'جماعة', 'مسجد', 'جامع', 'الامام']);
const ALONE_WORDS = new Set([
  'منفرد',
  'منفردا',
  'منفرده',
  'لوحدي',
  'وحدي',
  'بيت',
  'البيت',
]);
const MISSED_WORDS = new Set([
  'فاتتني',
  'فاتتنى',
  'فاتني',
  'فاتت',
  'فاتنا',
  'فاتتنا',
  'ضيعت',
  'ضاعت',
  'فائته',
]);
const NEGATORS = new Set(['ما', 'لم', 'مش', 'ماصليت', 'نسيت', 'بدون']);
const QADA_WORDS = new Set(['قضيت', 'قضيتها', 'قضاء', 'متاخر', 'متاخره']);

const PLANNED_HINTS = ['خططت', 'نويت', 'كما خطط', 'بتخطيط', 'مخطط'];
const UNPLANNED_HINTS = [
  'بدون تخطيط',
  'من غير تخطيط',
  'دون تخطيط',
  'بلا تخطيط',
];

const NUMBER_WORDS: Record<string, number> = {
  واحد: 1,
  واحده: 1,
  اثنين: 2,
  اتنين: 2,
  اثنتين: 2,
  ثنتين: 2,
  ثلاث: 3,
  ثلاثه: 3,
  تلات: 3,
  تلاته: 3,
  اربع: 4,
  اربعه: 4,
  خمس: 5,
  خمسه: 5,
  ست: 6,
  سته: 6,
  سبع: 7,
  سبعه: 7,
  ثمان: 8,
  ثماني: 8,
  ثمانيه: 8,
  تمن: 8,
  تمانيه: 8,
  تسع: 9,
  تسعه: 9,
  عشر: 10,
  عشره: 10,
  عشرين: 20,
  عشرون: 20,
};

const MISC_WORDS: Array<[RegExp, MiscAdhkarKey]> = [
  [/^(استغفرت|استغفار|الاستغفار|استغفر)$/, 'istighfar'],
  [/^(سبحت|تسبيح|التسبيح)$/, 'tasbih'],
  [/^(هللت|تهليل|التهليل)$/, 'tahlil'],
  [/^(كبرت|تكبير|التكبير)$/, 'takbir'],
  [/^(حوقلت|حوقله|الحوقله)$/, 'hawqala'],
  [/^(بسملت|بسمله|البسمله)$/, 'basmala'],
];

/** Situational duas the scoring model keeps under `misc.other`. */
const SITUATIONAL_DUAS = new Set([
  'وضوء',
  'اكل',
  'طعام',
  'نوم',
  'خلاء',
  'سفر',
  'ركوب',
  'منزل',
  'ثوب',
  'لبس',
]);

/* ------------------------------------------------------------------ */
/* Parser.                                                             */
/* ------------------------------------------------------------------ */

const PRAYER_SUNNAH: Record<FardKey, SunnahKey[]> = {
  fajr: ['fajr'],
  dhuhr: ['dhuhr_before', 'dhuhr_after'],
  asr: [],
  maghrib: ['maghrib'],
  isha: ['isha'],
};

type Builder = {
  candidates: Map<RecapAct, RecapCandidate>;
  highlights: RecapHighlight[];
};

function add(
  b: Builder,
  act: RecapAct,
  value: RecapCandidate['value'],
  tokens: Token[],
  confidence: number,
  tone: RecapHighlight['tone'] = 'positive',
  marked: Token[] = tokens,
) {
  const spans = tokens.map((t) => [t.start, t.end] as [number, number]);
  const existing = b.candidates.get(act);
  if (existing && act === 'quran.pages' && typeof existing.value === 'number') {
    existing.value += value as number;
    existing.spans.push(...spans);
  } else if (existing && existing.value === value) {
    existing.spans.push(...spans);
  } else {
    b.candidates.set(act, { act, value, spans, confidence });
  }
  for (const t of marked) {
    b.highlights.push({ start: t.start, end: t.end, tone });
  }
}

function clauseHas(clause: Clause, phrases: readonly string[]): boolean {
  const text = clause.map((t) => t.text).join(' ');
  return phrases.some((p) => text.includes(p));
}

/** "خمس", "5", "خمسة عشر" before a unit word; null when there is no number. */
function countBefore(
  clause: Clause,
  index: number,
): { n: number; from: number } | null {
  const prev = clause[index - 1];
  if (!prev) return null;
  const pf = forms(prev.text);
  const n = numberOf(pf);
  if (n === null) return null;
  if (n === 10) {
    const before = clause[index - 2];
    const unit = before ? numberOf(forms(before.text)) : null;
    if (unit !== null && unit < 10) return { n: unit + 10, from: index - 2 };
  }
  return { n, from: index - 1 };
}

export function parseRecap(
  transcript: string,
  options: ParseRecapOptions = {},
): RecapParse {
  const b: Builder = { candidates: new Map(), highlights: [] };
  const clauses = tokenize(transcript);
  let lastPrayer: FardKey | undefined = options.focus;
  const focusOpen = () =>
    options.focus !== undefined && !b.candidates.has(`fard.${options.focus}`);

  for (const clause of clauses) {
    let pending: Array<{ key: FardKey; token: Token }> = [];
    let pendingStatus: { status: FardStatus; token: Token } | null = null;
    let negation: Token | null = null;
    let prayVerb = false;
    const nightActs: Array<{
      act: RecapAct;
      tokens: Token[];
      negated: boolean;
    }> = [];

    const assign = (
      status: FardStatus,
      statusToken: Token,
      confidence = 0.9,
    ) => {
      const targets =
        pending.length > 0
          ? pending
          : focusOpen()
            ? [{ key: options.focus!, token: statusToken }]
            : [];
      const tone =
        status === 'missed' || status === 'qada' ? 'negative' : 'positive';
      for (const { key, token } of targets) {
        const tokens =
          token === statusToken ? [statusToken] : [token, statusToken];
        // Highlight what was said about the prayer, not its name.
        add(b, `fard.${key}`, status, tokens, confidence, tone, [statusToken]);
        lastPrayer = key;
      }
      pending = [];
      return targets.length > 0;
    };

    for (let i = 0; i < clause.length; i += 1) {
      const token = clause[i]!;
      const word = token.text;
      const f = forms(word);
      const prev = clause[i - 1];
      const pf = prev ? forms(prev.text) : [];
      const next = clause[i + 1];
      const nf = next ? forms(next.text) : [];

      if (word === 'و' || word === 'ثم' || word === 'في') continue;

      // Negation applies to the next act word: "ما صليت العصر", "نسيت الأذكار".
      if (word === 'ماصليت') {
        pendingStatus = { status: 'missed', token };
        continue;
      }
      if (inSet(f, NEGATORS)) {
        negation = token;
        continue;
      }

      if (inSet(f, PRAY_VERBS)) {
        // "صليت على النبي" is salawat, not a prayer.
        if (next && hasForm(nf, 'علي')) {
          if (!negation) add(b, 'misc.salawat', true, [token, next], 0.85);
          negation = null;
          i += 1;
          continue;
        }
        if (negation) {
          pendingStatus = { status: 'missed', token: negation };
          negation = null;
        } else {
          prayVerb = true;
        }
        continue;
      }

      // Night acts: الوتر، قيام الليل، الورد.
      if (hasForm(f, 'وتر', 'اوترت')) {
        nightActs.push({
          act: 'night.witr',
          tokens: [token],
          negated: Boolean(negation),
        });
        negation = null;
        continue;
      }
      if (hasForm(f, 'قيام', 'تهجد', 'قمت')) {
        const tokens =
          prev && hasForm(pf, 'ركعتين', 'ركعتان', 'ركعات')
            ? [prev, token]
            : [token];
        nightActs.push({
          act: 'night.qiyam',
          tokens,
          negated: Boolean(negation),
        });
        negation = null;
        if (hasForm(nf, 'ليل')) i += 1;
        continue;
      }
      if (hasForm(f, 'ورد', 'وردي')) {
        nightActs.push({
          act: 'night.wird',
          tokens: [token],
          negated: Boolean(negation),
        });
        negation = null;
        continue;
      }

      // Adhkar words: daily slots, post-prayer adhkar, or a lead-in to a dua.
      if (hasForm(f, 'اذكار', 'اذكاري', 'ذكر', 'ذكرت', 'دعاء', 'قلت')) {
        const slot: RecapAct | null = hasForm(nf, 'صباح')
          ? 'adhkar.morning'
          : hasForm(nf, 'مساء')
            ? 'adhkar.evening'
            : hasForm(nf, 'استيقاظ')
              ? 'adhkar.waking'
              : null;
        if (slot && next) {
          if (!negation) add(b, slot, true, [token, next], 0.9);
          negation = null;
          i += 1;
          continue;
        }
        if (hasForm(f, 'اذكار', 'اذكاري')) {
          const named = prayerOf(nf);
          const target = named ?? lastPrayer;
          const consumesNext = Boolean(named) || hasForm(nf, 'صلاه');
          if (!negation && target) {
            const tokens = consumesNext && next ? [token, next] : [token];
            add(
              b,
              `postPrayerAdhkar.${target}`,
              true,
              tokens,
              named ? 0.9 : 0.75,
            );
          }
          negation = null;
          if (consumesNext) i += 1;
        }
        continue;
      }

      if (inSet(f, SITUATIONAL_DUAS)) {
        if (!negation) add(b, 'misc.other', true, [token], 0.8);
        negation = null;
        continue;
      }

      const misc = MISC_WORDS.find(([pattern]) =>
        f.some((x) => pattern.test(x)),
      );
      if (misc) {
        if (!negation) add(b, `misc.${misc[1]}`, true, [token], 0.85);
        negation = null;
        continue;
      }
      if (hasForm(f, 'ايه', 'ايات') && next && hasForm(nf, 'كرسي')) {
        if (!negation) add(b, 'misc.ayat_kursi', true, [token, next], 0.9);
        negation = null;
        i += 1;
        continue;
      }

      // Sunnah: "سنة الفجر", "السنة البعدية", "السنتين", "السنن", "الضحى".
      if (hasForm(f, 'ضحي', 'ضحى')) {
        if (!negation) add(b, 'sunnah.duha', true, [token], 0.85);
        negation = null;
        continue;
      }
      if (hasForm(f, 'سنه', 'سنن', 'سنتين', 'سنتان', 'راتبه', 'رواتب')) {
        const named = prayerOf(nf);
        const target = named ?? lastPrayer;
        const tokens = named && next ? [token, next] : [token];
        if (named) i += 1;
        const plural = hasForm(f, 'سنن', 'سنتين', 'سنتان', 'رواتب');
        const after = clause[i + 1];
        const qf = after ? forms(after.text) : [];
        const qualified = hasForm(qf, 'قبليه', 'بعديه');
        if (qualified && after) {
          tokens.push(after);
          i += 1;
        }
        if (!negation && target) {
          let chosen: SunnahKey[] = PRAYER_SUNNAH[target];
          if (target === 'dhuhr' && !plural) {
            chosen = hasForm(qf, 'بعديه') ? ['dhuhr_after'] : ['dhuhr_before'];
          }
          const confidence = named || plural || qualified ? 0.85 : 0.7;
          for (const key of chosen)
            add(b, `sunnah.${key}`, true, tokens, confidence);
        }
        negation = null;
        continue;
      }

      // Quran: "خمس صفحات", "5 صفحات", "صفحتين", "نصف جزء", "سورة الكهف".
      if (hasForm(f, 'صفحه', 'صفحات', 'صفحتين', 'صفحتان', 'وجه', 'اوجه')) {
        if (hasForm(pf, 'نصف')) continue; // "حفظ نصف صفحة" is hifz.
        const dual = hasForm(f, 'صفحتين', 'صفحتان');
        const count = dual ? null : countBefore(clause, i);
        const n = dual ? 2 : (count?.n ?? 1);
        const tokens = count ? clause.slice(count.from, i + 1) : [token];
        if (!negation) add(b, 'quran.pages', n, tokens, 0.9);
        negation = null;
        continue;
      }
      if (hasForm(f, 'جزء', 'جزئين', 'حزب')) {
        const unit = hasForm(f, 'حزب') ? 10 : 20;
        const half = hasForm(pf, 'نصف') ? 0.5 : hasForm(pf, 'ربع') ? 0.25 : 1;
        const count = half === 1 ? countBefore(clause, i) : null;
        const n = hasForm(f, 'جزئين')
          ? 40
          : Math.round(unit * half * (count?.n ?? 1));
        const tokens =
          prev && (half !== 1 || count)
            ? clause.slice(count?.from ?? i - 1, i + 1)
            : [token];
        if (!negation) add(b, 'quran.pages', n, tokens, 0.85);
        negation = null;
        continue;
      }
      if (hasForm(f, 'كهف')) {
        const tokens = prev && hasForm(pf, 'سوره') ? [prev, token] : [token];
        if (!negation) add(b, 'quran.kahf', true, tokens, 0.9);
        negation = null;
        continue;
      }
      if (hasForm(f, 'حفظت') || (hasForm(f, 'حفظ') && hasForm(nf, 'نصف'))) {
        if (!negation)
          add(
            b,
            'quran.hifz',
            true,
            next && hasForm(nf, 'نصف') ? [token, next] : [token],
            0.8,
          );
        negation = null;
        continue;
      }

      // Voluntary fasting.
      if (hasForm(f, 'صمت', 'صائم', 'صايم', 'صيام')) {
        if (!negation) {
          const status: PlannedStatus = clauseHas(clause, UNPLANNED_HINTS)
            ? 'unplanned'
            : 'planned';
          add(b, 'fasting', status, [token], 0.75);
        }
        negation = null;
        continue;
      }

      // Fard prayers.
      const prayer = prayerOf(f);
      if (prayer) {
        if (hasForm(pf, 'سنه', 'اذكار')) continue;
        pending.push({ key: prayer, token });
        if (pendingStatus) {
          assign(pendingStatus.status, pendingStatus.token);
          pendingStatus = null;
        } else if (negation) {
          assign('missed', negation);
          negation = null;
        }
        if (hasForm(nf, 'صلاه')) i += 1;
        continue;
      }

      // Statuses, before or after the prayer they describe.
      const status: FardStatus | null = inSet(f, JAMAAH_WORDS)
        ? 'jamaah'
        : inSet(f, ALONE_WORDS)
          ? 'alone'
          : inSet(f, MISSED_WORDS)
            ? 'missed'
            : inSet(f, QADA_WORDS)
              ? 'qada'
              : null;
      if (status) {
        const confidence = status === 'qada' ? 0.8 : 0.9;
        if (!assign(status, token, confidence) && !pendingStatus) {
          pendingStatus = { status, token };
        }
        continue;
      }
    }

    // A prayer named after "صليت" with no qualifier was prayed; ask to confirm.
    if (pending.length > 0 && prayVerb) {
      assign('alone', pending[0]!.token, 0.6);
    }
    if (pendingStatus && focusOpen()) {
      assign(pendingStatus.status, pendingStatus.token, 0.8);
    } else if (prayVerb && focusOpen() && clause.length <= 3) {
      // "صليت" alone during a quick check: prayed, qualifier unknown.
      assign('alone', clause[0]!, 0.6);
    }

    if (nightActs.length > 0) {
      const planned = clauseHas(clause, PLANNED_HINTS);
      const unplanned = clauseHas(clause, UNPLANNED_HINTS);
      for (const act of nightActs) {
        if (act.negated) {
          // A missed night act only costs points when it was planned.
          if (planned)
            add(b, act.act, 'planned_not_done', act.tokens, 0.75, 'negative');
          continue;
        }
        const nightStatus: PlannedStatus =
          planned && !unplanned ? 'planned' : 'unplanned';
        add(
          b,
          act.act,
          nightStatus,
          act.tokens,
          planned || unplanned ? 0.9 : 0.65,
        );
      }
    }
  }

  const candidates = [...b.candidates.values()].map((c) =>
    c.act === 'quran.pages'
      ? { ...c, value: Math.min(Number(c.value), 604) }
      : c,
  );
  return {
    items: candidatesToItems(candidates),
    candidates,
    highlights: mergeHighlights(b.highlights),
  };
}

function mergeHighlights(list: RecapHighlight[]): RecapHighlight[] {
  const sorted = [...list].sort((a, z) => a.start - z.start);
  const out: RecapHighlight[] = [];
  for (const h of sorted) {
    const last = out[out.length - 1];
    if (last && h.start <= last.end) {
      last.end = Math.max(last.end, h.end);
      if (h.tone === 'negative') last.tone = 'negative';
    } else {
      out.push({ ...h });
    }
  }
  return out;
}

/** Fold candidates into one DayItems patch (later candidates win). */
export function candidatesToItems(
  candidates: readonly RecapCandidate[],
): DayItems {
  const items: DayItems = {};
  for (const c of candidates) {
    const [group, key] = c.act.split('.') as [string, string | undefined];
    switch (group) {
      case 'fard':
        items.fard = { ...items.fard, [key as FardKey]: c.value as FardStatus };
        break;
      case 'sunnah':
        items.sunnah = { ...items.sunnah, [key as SunnahKey]: true };
        break;
      case 'postPrayerAdhkar':
        items.postPrayerAdhkar = {
          ...items.postPrayerAdhkar,
          [key as FardKey]: true,
        };
        break;
      case 'adhkar':
        items.adhkar = {
          ...items.adhkar,
          [key as 'waking' | 'morning' | 'evening']: true,
        };
        break;
      case 'night':
        items.night = {
          ...items.night,
          [key as 'qiyam' | 'witr' | 'wird']: c.value as PlannedStatus,
        };
        break;
      case 'quran':
        if (key === 'pages')
          items.quran = { ...items.quran, pages: Number(c.value) };
        if (key === 'kahf') items.quran = { ...items.quran, kahf: true };
        if (key === 'hifz') items.quran = { ...items.quran, hifzHalfPages: 1 };
        break;
      case 'fasting':
        items.fasting = c.value as PlannedStatus;
        break;
      case 'misc':
        items.misc = { ...items.misc, [key as MiscAdhkarKey]: true };
        break;
    }
  }
  return items;
}
