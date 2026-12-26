const FANCY_FONT_STACK =
  "'Noto Sans', 'Noto Sans Math', 'Noto Sans Symbols 2', 'Noto Sans Symbols', 'Noto Music', 'Noto Znamenny Musical Notation', 'Noto Sans Meetei Mayek', 'Noto Sans Armenian', 'Noto Sans Arabic', 'Noto Sans Syriac', 'Noto Sans Thaana', 'Noto Sans Devanagari', 'Noto Sans Bengali', 'Noto Sans Tamil', 'Noto Sans Tamil Supplement', 'Noto Sans Telugu', 'Noto Sans Kannada', 'Noto Sans Malayalam', 'Noto Sans Gujarati', 'Noto Sans Gurmukhi', 'Noto Sans Oriya', 'Noto Sans Sinhala', 'Noto Sans Myanmar', 'Noto Sans Khmer', 'Noto Sans Lao', 'Noto Sans Thai', 'Noto Sans Tai Le', 'Noto Sans Tai Tham', 'Noto Sans Tai Viet', 'Noto Sans Hebrew', 'Noto Sans Ethiopic', 'Noto Sans Georgian', 'Noto Sans Cherokee', 'Noto Sans Canadian Aboriginal', 'Noto Sans Mongolian', 'Noto Sans Tibetan', 'Noto Serif Tibetan', 'Noto Sans Runic', 'Noto Sans Ogham', 'Noto Sans Coptic', 'Noto Sans Gothic', 'Noto Sans Glagolitic', 'Noto Sans Grantha', 'Noto Sans Lisu', 'Noto Sans Marchen', 'Noto Sans Newa', 'Noto Sans Old Italic', 'Noto Sans Old Turkic', 'Noto Sans Old Hungarian', 'Noto Sans PhagsPa', 'Noto Sans Phags Pa', 'Noto Sans Phoenician', 'Noto Sans Samaritan', 'Noto Sans Sharada', 'Noto Sans Shavian', 'Noto Sans Syloti Nagri', 'Noto Sans Takri', 'Noto Sans Tirhuta', 'Noto Sans Modi', 'Noto Sans Siddham', 'Noto Sans Soyombo', 'Noto Sans Zanabazar Square', 'Noto Sans Ugaritic', 'Noto Sans Vai', 'Noto Sans Vithkuqi', 'Noto Serif Yezidi', 'Noto Serif Tangut', 'Noto Sans Egyptian Hieroglyphs', 'Noto Sans Anatolian Hieroglyphs', 'Noto Sans Cuneiform', 'Noto Sans Adlam', 'Noto Sans Ahom', 'Noto Serif Ahom', 'Noto Sans Avestan', 'Noto Sans Balinese', 'Noto Sans Bamum', 'Noto Sans Bassa Vah', 'Noto Sans Batak', 'Noto Sans Bhaiksuki', 'Noto Sans Brahmi', 'Noto Sans Buginese', 'Noto Sans Buhid', 'Noto Sans Carian', 'Noto Sans Caucasian Albanian', 'Noto Sans Chakma', 'Noto Sans Cham', 'Noto Sans Chorasmian', 'Noto Sans Cypro Minoan', 'Noto Sans Deseret', 'Noto Sans Duployan', 'Noto Sans Elbasan', 'Noto Sans Elymaic', 'Noto Sans Gunjala Gondi', 'Noto Sans Hanifi Rohingya', 'Noto Sans Hanunoo', 'Noto Sans Hatran', 'Noto Sans Imperial Aramaic', 'Noto Sans Indic Siyaq Numbers', 'Noto Sans Inscriptional Pahlavi', 'Noto Sans Inscriptional Parthian', 'Noto Sans Javanese', 'Noto Sans Kaithi', 'Noto Sans Kawi', 'Noto Sans Kayah Li', 'Noto Sans Kharoshthi', 'Noto Sans Khojki', 'Noto Sans Khudawadi', 'Noto Sans Lepcha', 'Noto Sans Limbu', 'Noto Sans Linear A', 'Noto Sans Linear B', 'Noto Sans Lycian', 'Noto Sans Lydian', 'Noto Sans Mahajani', 'Noto Sans Mandaic', 'Noto Sans Manichaean', 'Noto Sans Masaram Gondi', 'Noto Sans Mayan Numerals', 'Noto Sans Medefaidrin', 'Noto Sans Mende Kikakui', 'Noto Sans Meroitic', 'Noto Sans Miao', 'Noto Sans Mro', 'Noto Sans Multani', 'Noto Sans NKo', 'Noto Sans Nabataean', 'Noto Sans Nag Mundari', 'Noto Sans Nandinagari', 'Noto Sans New Tai Lue', 'Noto Sans Nushu', 'Noto Sans Ol Chiki', 'Noto Sans Old North Arabian', 'Noto Sans Old Permic', 'Noto Sans Old Persian', 'Noto Sans Old Sogdian', 'Noto Sans Old South Arabian', 'Noto Sans Osage', 'Noto Sans Osmanya', 'Noto Sans Pahawh Hmong', 'Noto Sans Palmyrene', 'Noto Sans Pau Cin Hau', 'Noto Sans Psalter Pahlavi', 'Noto Sans Rejang', 'Noto Sans Saurashtra', 'Noto Sans SignWriting', 'Noto Sans Sogdian', 'Noto Sans Sora Sompeng', 'Noto Sans Sundanese', 'Noto Sans Sunuwar', 'Noto Sans Tagalog', 'Noto Sans Tagbanwa', 'Noto Sans Tangsa', 'Noto Sans Tifinagh', 'Noto Sans Wancho', 'Noto Sans Warang Citi', 'Noto Sans Yi', 'Noto Serif Dives Akuru', 'Noto Serif Dogra', 'Noto Serif Hentaigana', 'Noto Serif Khitan Small Script', 'Noto Serif Makasar', 'Noto Serif Old Uyghur', 'Noto Serif Ottoman Siyaq', 'Noto Serif Todhri', 'Noto Serif Toto', 'Noto Sans JP', 'Noto Sans KR', 'Noto Sans SC', 'Noto Sans TC', 'Noto Sans HK', 'Noto Color Emoji', 'Apple Color Emoji', 'Segoe UI Symbol', 'UnifontUpper', 'Unifont', sans-serif";

const SMALL_CAPS_AND_FANCY_FALLBACK: Record<number, string> = {
  // Small caps & phonetic lookalikes
  0x1d00: 'A',
  0x0299: 'B',
  0x1d04: 'C',
  0x1d05: 'D',
  0x1d07: 'E',
  0xa730: 'F',
  0x0262: 'G',
  0x029c: 'H',
  0x026a: 'I',
  0x1d0a: 'J',
  0x1d0b: 'K',
  0x029f: 'L',
  0x1d0d: 'M',
  0x0274: 'N',
  0x0273: 'n',
  0x1d0f: 'O',
  0x1d18: 'P',
  0xa7af: 'Q',
  0x0280: 'R',
  0xa731: 'S',
  0x1d1b: 'T',
  0x1d1c: 'U',
  0x1d20: 'V',
  0x1d21: 'W',
  0x028f: 'Y',
  0x1d22: 'Z',
  0x0454: 'e',
  0x0569: 'p',
  0xa75b: 'r',
  0xa9ca: 'l',
  0xabed: '_',
  0x1d185: '·',
  0x1d1ac: '·',
  0x13083: '~',
  0x14613: '✦',
  0x13080: '👁',
  0x196b: 'ღ',
  0x1b61: '♡',
  0xa9c1: '༺',
  0xa9c2: '༻',
  0xa9c5: '✦',
  0x1690d: '✦',
  0x168d8: '❀',
  0x169f7: '✿',
  // Common combining marks fallback if unsupported
  0x0362: '\u035c',
  0x1ab1: '\u0323',
  0x1ab3: '\u0304',
  0x1abb: '\u030c',
  0x20ea: '\u20d7',
  // PUA boxes from mobile keyboards / copy-pasted banners -> strip cleanly
  0xf8ff: '',
  0xe000: '',
};

const COMBINING_MARK_REGEX = /[\u0300-\u036F\u1AB0-\u1AFF\u1DC0-\u1DFF\u20D0-\u20FF\uFE20-\uFE2F]/;
const INVISIBLE_SAFE_CODEPOINTS = new Set([
  0x0020, 0x00a0, 0x00ad, 0x034f, 0x061c, 0x115f, 0x1160, 0x17b4, 0x17b5, 0x180e,
  0x2000, 0x2001, 0x2002, 0x2003, 0x2004, 0x2005, 0x2006, 0x2007, 0x2008, 0x2009,
  0x200a, 0x200b, 0x200c, 0x200d, 0x200e, 0x200f, 0x2028, 0x2029, 0x202a, 0x202b,
  0x202c, 0x202d, 0x202e, 0x202f, 0x205f, 0x2060, 0x2061, 0x2062, 0x2063, 0x2064,
  0x2066, 0x2067, 0x2068, 0x2069, 0x206a, 0x206b, 0x206c, 0x206d, 0x206e, 0x206f,
  0x2800, 0x3000, 0x3164, 0xfeff, 0xffa0,
]);

function isInvisibleSafeCp(cp: number): boolean {
  if (INVISIBLE_SAFE_CODEPOINTS.has(cp)) return true;
  if (cp >= 0xfe00 && cp <= 0xfe0f) return true;
  if (cp >= 0xe0100 && cp <= 0xe01ef) return true;
  if (cp >= 0x1f3fb && cp <= 0x1f3ff) return true;
  return false;
}

let fontsSettled = false;
let fontVersion = 0;
let listenersAttached = false;
const listeners = new Set<() => void>();

let canvasCtx: CanvasRenderingContext2D | null = null;
let tofuSigs: string[] | null = null;
let blankSig: string | null = null;
const glyphRenderableCache = new Map<number, boolean>();
const chunkRenderableCache = new Map<string, boolean>();

function notifyListeners() {
  fontVersion += 1;
  glyphRenderableCache.clear();
  chunkRenderableCache.clear();
  tofuSigs = null;
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // Ignore subscriber errors
    }
  });
}

function hasActivelyLoadingFonts(): boolean {
  if (typeof document === 'undefined' || !('fonts' in document)) return false;
  try {
    let anyLoading = false;
    document.fonts.forEach((face) => {
      if (face.status === 'loading') {
        anyLoading = true;
      }
    });
    return anyLoading;
  } catch {
    return false;
  }
}

function ensureFontListeners() {
  if (listenersAttached || typeof document === 'undefined' || !('fonts' in document)) {
    return;
  }
  listenersAttached = true;

  try {
    document.fonts.ready.then(() => {
      fontsSettled = true;
      notifyListeners();
    });

    if (typeof document.fonts.addEventListener === 'function') {
      document.fonts.addEventListener('loadingdone', () => {
        fontsSettled = true;
        notifyListeners();
      });
    }
  } catch {
    fontsSettled = true;
  }
}

export function subscribeFancyFontUpdates(cb: () => void): () => void {
  ensureFontListeners();
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function areFancyFontsSettled(): boolean {
  ensureFontListeners();
  return fontsSettled && !hasActivelyLoadingFonts();
}

export function getFancyFontVersion(): number {
  return fontVersion;
}

function getCanvasCtx(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (canvasCtx) return canvasCtx;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 48;
    canvas.height = 48;
    canvasCtx = canvas.getContext('2d', { willReadFrequently: true });
    return canvasCtx;
  } catch {
    return null;
  }
}

function renderGlyphSignature(ctx: CanvasRenderingContext2D, text: string): string {
  ctx.clearRect(0, 0, 48, 48);
  ctx.font = `22px ${FANCY_FONT_STACK}`;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, 8, 30);
  const data = ctx.getImageData(0, 0, 48, 48).data;
  let count = 0;
  let hash = 2166136261;
  for (let i = 3; i < data.length; i += 4) {
    const alpha = data[i];
    if (alpha > 16) {
      count++;
      hash ^= (i * 31 + (alpha >> 4)) | 0;
      hash = Math.imul(hash, 16777619);
    }
  }
  if (count === 0) return 'EMPTY';
  return `${count}:${hash >>> 0}`;
}

function ensureTofuSignatures(ctx: CanvasRenderingContext2D): string[] {
  if (tofuSigs && blankSig !== null) return tofuSigs;
  blankSig = renderGlyphSignature(ctx, ' ');
  const sigBmp = renderGlyphSignature(ctx, '\uFFFE');
  const sigSupp = renderGlyphSignature(ctx, String.fromCodePoint(0x10fffe));
  const sigUnassigned = renderGlyphSignature(ctx, '\u0378');
  tofuSigs = Array.from(new Set([sigBmp, sigSupp, sigUnassigned].filter((s) => s !== 'EMPTY')));
  return tofuSigs;
}

export function isPuaOrBrokenCodepoint(cp: number): boolean {
  if (cp === 0xfffd || cp === 0xfffc || cp === 0xfffe || cp === 0xffff) return true;
  if (cp >= 0xfdd0 && cp <= 0xfdef) return true;
  if (cp >= 0xd800 && cp <= 0xdfff) return true;
  if (cp >= 0x0000 && cp <= 0x001f && cp !== 0x0009 && cp !== 0x000a && cp !== 0x000d) return true;
  if (cp >= 0x007f && cp <= 0x009f) return true;
  if (cp >= 0xe000 && cp <= 0xf8ff) return true;
  if (cp >= 0xf0000 && cp <= 0x10ffff) return true;
  return false;
}

export function isCodepointTofuBox(cp: number): boolean {
  if (cp <= 0x007e || isInvisibleSafeCp(cp)) {
    return false;
  }
  if (isPuaOrBrokenCodepoint(cp)) {
    return true;
  }

  ensureFontListeners();
  const cached = glyphRenderableCache.get(cp);
  if (cached !== undefined) {
    return !cached;
  }

  const ctx = getCanvasCtx();
  if (!ctx) {
    return false;
  }

  const sigs = ensureTofuSignatures(ctx);
  if (sigs.length === 0) {
    glyphRenderableCache.set(cp, true);
    return false;
  }

  const ch = String.fromCodePoint(cp);
  const sig = renderGlyphSignature(ctx, ch);

  if (sigs.includes(sig)) {
    glyphRenderableCache.set(cp, false);
    return true;
  }

  // Some browsers render empty space for missing non-space symbols or dotted-circle+box for missing combining marks
  if (sig === 'EMPTY' && !/\s/u.test(ch) && !COMBINING_MARK_REGEX.test(ch)) {
    glyphRenderableCache.set(cp, false);
    return true;
  }

  glyphRenderableCache.set(cp, true);
  return false;
}

export function isTextClusterTofuBox(chunk: string): boolean {
  if (!chunk) return false;
  const cps = Array.from(chunk).map((c) => c.codePointAt(0)!);
  if (cps.every((cp) => cp <= 0x007e || isInvisibleSafeCp(cp))) {
    return false;
  }
  if (cps.some((cp) => isPuaOrBrokenCodepoint(cp))) {
    return true;
  }
  if (!areFancyFontsSettled()) {
    return false;
  }
  if (cps.length === 1) {
    return isCodepointTofuBox(cps[0]);
  }

  const cached = chunkRenderableCache.get(chunk);
  if (cached !== undefined) {
    return !cached;
  }

  const ctx = getCanvasCtx();
  if (!ctx) {
    return false;
  }
  const sigs = ensureTofuSignatures(ctx);
  if (sigs.length === 0) {
    chunkRenderableCache.set(chunk, true);
    return false;
  }

  const sig = renderGlyphSignature(ctx, chunk);
  if (sigs.includes(sig) || sig === 'EMPTY') {
    chunkRenderableCache.set(chunk, false);
    return true;
  }

  chunkRenderableCache.set(chunk, true);
  return false;
}

function getFallbackForTofu(cp: number): string {
  const mapped = SMALL_CAPS_AND_FANCY_FALLBACK[cp];
  if (mapped !== undefined) {
    if (mapped === '') return '';
    const mappedCp = mapped.codePointAt(0);
    if (mappedCp !== undefined && !isCodepointTofuBox(mappedCp)) {
      return mapped;
    }
  }

  const raw = String.fromCodePoint(cp);

  // NFKC converts Styled Math (𝐒 -> S, 𝕬 -> A, 𝒜 -> A), Fullwidth (Ａ -> A), Circled (Ⓐ -> A), etc.
  const nfkc = raw.normalize('NFKC');
  if (nfkc && nfkc !== raw) {
    const cleanNfkc = Array.from(nfkc)
      .filter((c) => {
        const cCp = c.codePointAt(0);
        return cCp !== undefined && !isCodepointTofuBox(cCp);
      })
      .join('');
    if (cleanNfkc.length > 0) return cleanNfkc;
  }

  if (COMBINING_MARK_REGEX.test(raw)) {
    // Drop unrenderable combining diacritics so the base glyph stays clean without a box
    return '';
  }

  if (isPuaOrBrokenCodepoint(cp)) {
    return SMALL_CAPS_AND_FANCY_FALLBACK[cp] ?? '';
  }

  return '';
}

export function getDisplayFallbackForCluster(chunk: string): string {
  if (!chunk) return '';
  const cps = Array.from(chunk).map((c) => c.codePointAt(0)!);
  if (cps.length === 1) {
    return getFallbackForTofu(cps[0]);
  }
  const nfkc = chunk.normalize('NFKC');
  if (nfkc && nfkc !== chunk && !isTextClusterTofuBox(nfkc)) {
    return nfkc;
  }
  return '';
}

/**
 * Cleans universally broken characters (lone surrogates, U+FFFD, control chars, PUA boxes,
 * and runaway combining-mark stacks) on paste/input while preserving ALL valid fancy Unicode.
 */
export function sanitizePastedFancyName(text: string): string {
  if (!text) return '';
  let out = '';
  let combiningRun = 0;

  for (let i = 0; i < text.length; ) {
    const code = text.charCodeAt(i);
    // Catch lone UTF-16 surrogates safely
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = text.charCodeAt(i + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) {
        i += 1;
        continue;
      }
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      i += 1;
      continue;
    }

    const cp = text.codePointAt(i)!;
    const step = cp > 0xffff ? 2 : 1;
    i += step;

    if (isPuaOrBrokenCodepoint(cp)) {
      const rep = SMALL_CAPS_AND_FANCY_FALLBACK[cp];
      if (rep) out += rep;
      combiningRun = 0;
      continue;
    }

    const ch = String.fromCodePoint(cp);
    if (COMBINING_MARK_REGEX.test(ch)) {
      // Avoid orphan combining marks at the very start that turn into a dotted circle/box
      if (out.length === 0) continue;
      combiningRun += 1;
      if (combiningRun > 4) continue;
    } else {
      combiningRun = 0;
    }

    out += ch;
  }

  return out;
}

/**
 * Scans text for characters that actually render as a missing-glyph box (tofu) on this device
 * and replaces ONLY those broken glyphs with clean, box-free equivalents.
 */
export function autoCorrectFancyText(
  text?: string | null,
  options?: { forceCheckBeforeSettled?: boolean }
): string {
  if (!text) return '';
  const sanitized = sanitizePastedFancyName(text);
  const settled = areFancyFontsSettled();
  if (!settled && !options?.forceCheckBeforeSettled) {
    return sanitized;
  }

  let changed = false;
  let result = '';
  for (const ch of sanitized) {
    const cp = ch.codePointAt(0);
    if (cp === undefined) continue;
    if (isCodepointTofuBox(cp)) {
      changed = true;
      result += getFallbackForTofu(cp);
    } else {
      result += ch;
    }
  }

  return changed ? result : sanitized;
}

export function countTofuBoxes(text?: string | null): number {
  if (!text) return 0;
  let count = 0;
  for (let i = 0; i < text.length; ) {
    const code = text.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = text.charCodeAt(i + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) {
        count += 1;
        i += 1;
        continue;
      }
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      count += 1;
      i += 1;
      continue;
    }
    const cp = text.codePointAt(i)!;
    i += cp > 0xffff ? 2 : 1;
    if (isCodepointTofuBox(cp)) {
      count += 1;
    }
  }
  return count;
}
