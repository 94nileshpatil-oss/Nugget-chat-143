import React from 'react';
import {
  areFancyFontsSettled,
  getDisplayFallbackForCluster,
  getFancyFontVersion,
  isPuaOrBrokenCodepoint,
  isTextClusterTofuBox,
  subscribeFancyFontUpdates,
} from './fancyFontAutoFix';

export const SPECIAL_UNICODE_CLASS = 'special-unicode-text';

// Matches any non-ASCII code point (U+0080+) as well as combining diacritical marks,
// astral plane symbols (musical, hieroglyphs, math alphanumerics), and emojis.
const NON_ASCII_OR_COMPLEX_SYMBOL_REGEX =
  /[^\x00-\x7F]|[\u0300-\u036F\u1AB0-\u1AFF\u1DC0-\u1DFF\u20D0-\u20FF\uFE20-\uFE2F\uD800-\uDFFF]/;

const FALLBACK_COMBINING_MARK_REGEX =
  /[\u0300-\u036F\u0483-\u0489\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06DC\u06DF-\u06E4\u06E7\u06E8\u06EA-\u06ED\u0900-\u0903\u093A-\u094F\u0951-\u0957\u0962\u0963\u0E31\u0E34-\u0E3A\u0E47-\u0E4E\u1AB0-\u1AFF\u1DC0-\u1DFF\u20D0-\u20FF\u2DE0-\u2DFF\uA670-\uA69F\uABED\uFE20-\uFE2F]/;

let unicodeMarkRegex: RegExp | null = null;
try {
  unicodeMarkRegex = /^\p{M}$/u;
} catch {
  unicodeMarkRegex = null;
}

function isCombiningMarkChar(ch: string): boolean {
  if (unicodeMarkRegex) return unicodeMarkRegex.test(ch);
  return FALLBACK_COMBINING_MARK_REGEX.test(ch);
}

const UNDERLINE_COMBINING_MARKS = new Set([0x035f, 0x0331, 0x0332, 0x0333, 0xabed]);
const DOUBLE_UNDERLINE_MARKS = new Set([0x035f, 0x0333]);

const MATH_SUPPORTED_MARKS = new Set([
  0x0302, 0x0303, 0x0305, 0x0307, 0x0308, 0x0330,
  0x20d0, 0x20d1, 0x20d2, 0x20d3, 0x20d4, 0x20d5, 0x20d6, 0x20d7,
  0x20d8, 0x20d9, 0x20da, 0x20db, 0x20dc, 0x20e1,
  0x20e5, 0x20e6, 0x20e7, 0x20e8, 0x20e9, 0x20ea, 0x20eb, 0x20ec, 0x20ed, 0x20ee, 0x20ef,
]);

const SYMBOL_SUPPORTED_MARKS = new Set([
  0x0300, 0x0301, 0x0302, 0x0303, 0x0304, 0x0306, 0x0307, 0x0308,
  0x030a, 0x030b, 0x030c, 0x0312, 0x0326, 0x0327, 0x0328,
  0x20e2, 0x20e3,
]);

// Cross-font symbol/extended combining marks mapped to verified 'Noto Sans' (0300-036F) equivalents
const CROSS_FONT_TO_NOTO_MARK: Record<number, string> = {
  0x20d0: '\u0304',
  0x20d1: '\u0304',
  0x20d2: '\u0338',
  0x20d3: '\u0338',
  0x20d4: '\u0302',
  0x20d5: '\u0302',
  0x20d6: '\u0350',
  0x20d7: '\u0350',
  0x20db: '\u0308',
  0x20dc: '\u0308',
  0x20e1: '\u0360',
  0x20e5: '\u0338',
  0x20e6: '\u0336',
  0x20ea: '\u0336',
  0x20eb: '\u0338',
  0x20ec: '\u035c',
  0x20ed: '\u035c',
  0x20ee: '\u035c',
  0x20ef: '\u035c',
  0x1dc0: '\u1dc0',
  0x1dfa: '\u0317',
};

function isMeeteiMayekLetter(cp: number): boolean {
  return cp >= 0xabc0 && cp <= 0xabeb;
}

function isNotoSansSingleFontBase(cp: number): boolean {
  // Printable ASCII (excluding whitespace), Latin-1/Ext-A/B/C/D/E, IPA, Spacing Modifiers,
  // Greek, Cyrillic/Supp/Ext-B, Phonetic & Latin Ext Additional — unified in 'Noto Sans'.
  if (cp >= 0x0021 && cp <= 0x007e) return true;
  if (cp >= 0x00a1 && cp <= 0x052f) return true;
  if (cp >= 0x1d00 && cp <= 0x1fff) return true;
  if (cp >= 0x2c60 && cp <= 0x2c7f) return true;
  if (cp >= 0xa640 && cp <= 0xa7ff) return true;
  if (cp >= 0xab30 && cp <= 0xab6f) return true;
  return false;
}

const MIDDLE_OVERLAY_MARKS = new Set([0x0334, 0x0335, 0x0336, 0x0337, 0x0338]);
const ENCLOSING_CIRCLE_MARKS = new Set([0x20dd]);
const ENCLOSING_BOX_MARKS = new Set([0x20de, 0x20e2]);
const ORPHAN_ARROW_MARK_MAP: Record<number, string> = {
  0x20d6: '←',
  0x20ea: '←',
  0x20d7: '→',
  0x20e1: '↔',
};

function isNotoSansSupportedMark(cp: number): boolean {
  if (cp >= 0x0300 && cp <= 0x036f) return true;
  if (cp >= 0x0483 && cp <= 0x0489) return true;
  if (cp >= 0x1ab0 && cp <= 0x1ac0) return true;
  if (cp >= 0x1dc0 && cp <= 0x1dff && cp !== 0x1dfa) return true;
  if (cp === 0x20f0) return true;
  if (cp >= 0xfe20 && cp <= 0xfe2f) return true;
  return false;
}

function isNotoSansMathChar(cp: number): boolean {
  if (cp >= 0x1d400 && cp <= 0x1d7ff) return true;
  if (cp >= 0x2100 && cp <= 0x214f) return true;
  if (cp >= 0x2200 && cp <= 0x22ff) return true;
  return false;
}

function isNotoSansSymbolChar(cp: number): boolean {
  if (cp >= 0x2150 && cp <= 0x21ff) return true;
  if (cp >= 0x2300 && cp <= 0x27bf) return true;
  if (cp >= 0x2900 && cp <= 0x2bff) return true;
  return false;
}

function isVisibleSpaceCp(cp: number): boolean {
  return (
    cp === 0x0020 ||
    cp === 0x00a0 ||
    (cp >= 0x2000 && cp <= 0x200a) ||
    cp === 0x2800 ||
    cp === 0x3000 ||
    cp === 0x3164 ||
    cp === 0xffa0
  );
}

function isWhitespaceOrFormatCp(cp: number): boolean {
  if (isVisibleSpaceCp(cp)) return true;
  if (cp === 0x00ad || cp === 0x034f || cp === 0x061c || cp === 0x180e || cp === 0xfeff) return true;
  if (cp === 0x115f || cp === 0x1160 || cp === 0x17b4 || cp === 0x17b5) return true;
  if (cp >= 0x200b && cp <= 0x200f) return true;
  if (cp >= 0x2028 && cp <= 0x202f) return true;
  if (cp >= 0x205f && cp <= 0x206f) return true;
  return false;
}

function isVariationSelectorCp(cp: number): boolean {
  return (cp >= 0xfe00 && cp <= 0xfe0f) || (cp >= 0xe0100 && cp <= 0xe01ef);
}

function isSkinToneCp(cp: number): boolean {
  return cp >= 0x1f3fb && cp <= 0x1f3ff;
}

function isRegionalIndicatorCp(cp: number): boolean {
  return cp >= 0x1f1e6 && cp <= 0x1f1ff;
}

function isEmojiLikeCp(cp: number): boolean {
  return (
    (cp >= 0x1f300 && cp <= 0x1faff) ||
    (cp >= 0x2600 && cp <= 0x27bf && cp !== 0x2661 && cp !== 0x2665 && cp !== 0x2605 && cp !== 0x2606)
  );
}

interface TextCluster {
  base: string;
  baseCp: number | null;
  marks: string[];
  isEmojiComposite: boolean;
}

function segmentDisplayClusters(text: string): TextCluster[] {
  const chars = Array.from(text);
  const clusters: TextCluster[] = [];

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const cp = ch.codePointAt(0)!;
    const prev = clusters.length > 0 ? clusters[clusters.length - 1] : null;

    // Continue ZWJ emoji sequences seamlessly (e.g., 👨‍👩‍👧, ❤️‍🔥)
    if (prev && prev.base.endsWith('\u200D') && !isWhitespaceOrFormatCp(cp) && !isCombiningMarkChar(ch)) {
      prev.base += ch;
      prev.isEmojiComposite = true;
      continue;
    }

    // Keep Regional Indicator flag pairs together (e.g., 🇮🇳)
    if (
      prev &&
      isRegionalIndicatorCp(cp) &&
      prev.baseCp !== null &&
      isRegionalIndicatorCp(prev.baseCp) &&
      Array.from(prev.base).length === 1
    ) {
      prev.base += ch;
      prev.isEmojiComposite = true;
      continue;
    }

    // Keep Variation Selectors, Skin Tones, and Emoji ZWJ attached to base symbol/emoji
    if (
      prev &&
      prev.baseCp !== null &&
      !isWhitespaceOrFormatCp(prev.baseCp) &&
      (isVariationSelectorCp(cp) ||
        isSkinToneCp(cp) ||
        (cp === 0x200d && (isEmojiLikeCp(prev.baseCp) || prev.isEmojiComposite)) ||
        (cp === 0x20e3 && (prev.base === '#' || prev.base === '*' || (prev.baseCp >= 0x30 && prev.baseCp <= 0x39) || prev.base.endsWith('\uFE0F'))))
    ) {
      prev.base += ch;
      if (cp === 0xfe0f || cp === 0x200d || cp === 0x20e3 || isSkinToneCp(cp)) {
        prev.isEmojiComposite = true;
      }
      continue;
    }

    if (isCombiningMarkChar(ch)) {
      if (!prev) {
        clusters.push({ base: '', baseCp: null, marks: [ch], isEmojiComposite: false });
      } else {
        prev.marks.push(ch);
      }
    } else {
      clusters.push({
        base: ch,
        baseCp: cp,
        marks: [],
        isEmojiComposite: isEmojiLikeCp(cp) || isRegionalIndicatorCp(cp),
      });
    }
  }

  return clusters;
}

/**
 * Prevents HarfBuzz dotted circles (◌ U+25CC), .notdef tofu boxes (▯), broken underline gaps,
 * and excessive Zalgo mark overlap on display ONLY (never altering saved data or inputs).
 */
function renderSafeDisplayNodes(text: string, allowFontTofuCheck: boolean): React.ReactNode {
  const clusters = segmentDisplayClusters(text);

  // First pass: check if this string uses decorative underline marks
  let hasDecorativeUnderline = false;
  for (const cluster of clusters) {
    const baseCp = cluster.baseCp;
    const baseIsMeetei = baseCp !== null && isMeeteiMayekLetter(baseCp);
    const baseInNotoSans = baseCp !== null && isNotoSansSingleFontBase(baseCp);
    const baseIsSpaceOrFormat = baseCp === null || isWhitespaceOrFormatCp(baseCp);
    for (const mark of cluster.marks) {
      const mCp = mark.codePointAt(0)!;
      if (mCp === 0xabed && !baseIsMeetei) hasDecorativeUnderline = true;
      if (mCp === 0x035f || mCp === 0x0332 || mCp === 0x0333) hasDecorativeUnderline = true;
      if (mCp === 0x0331 && (baseIsSpaceOrFormat || !baseInNotoSans)) hasDecorativeUnderline = true;
    }
  }

  let hasAnyCssFix = false;

  const processed = clusters.map((cluster) => {
    let base = cluster.base;
    let baseCp = cluster.baseCp;
    let isBrokenDottedBase = false;
    let removedAsDeadTofu = false;

    // If literal ◌ (U+25CC) has orphan combining marks pasted on it, convert/strip dotted-circle cleanly
    if (baseCp === 0x25cc && cluster.marks.length > 0) {
      base = '';
      baseCp = null;
      isBrokenDottedBase = true;
      hasAnyCssFix = true;
    }

    const baseIsFormatOrBlank =
      baseCp === null || (!cluster.isEmojiComposite && isWhitespaceOrFormatCp(baseCp));

    // Replace unrenderable .notdef boxes (PUA or Canvas-verified missing glyphs after fonts settle)
    if (!baseIsFormatOrBlank && base.length > 0 && baseCp !== null) {
      const isBrokenImmediate = isPuaOrBrokenCodepoint(baseCp);
      const isCanvasTofu = allowFontTofuCheck && isTextClusterTofuBox(base);
      if (isBrokenImmediate || isCanvasTofu) {
        const replacement = getDisplayFallbackForCluster(base);
        base = replacement;
        baseCp = replacement.length > 0 ? replacement.codePointAt(0)! : null;
        if (replacement.length === 0) {
          removedAsDeadTofu = true;
        }
        hasAnyCssFix = true;
      }
    } else if (baseCp !== null && !cluster.isEmojiComposite && isWhitespaceOrFormatCp(baseCp) && !isVisibleSpaceCp(baseCp)) {
      // Strip orphan non-visible format characters (ZWSP/ZWNJ/ZWJ/CGJ) that attach marks into ◌
      base = '';
      baseCp = null;
      hasAnyCssFix = true;
    }

    const baseIsMeetei = baseCp !== null && isMeeteiMayekLetter(baseCp);
    const baseInNotoSans = baseCp !== null && isNotoSansSingleFontBase(baseCp);
    const baseInMath = baseCp !== null && isNotoSansMathChar(baseCp);
    const baseInSymbol = baseCp !== null && isNotoSansSymbolChar(baseCp);
    const baseIsEmoji = cluster.isEmojiComposite || (baseCp !== null && isEmojiLikeCp(baseCp));
    const effectiveIsBlank =
      baseCp === null || isBrokenDottedBase || removedAsDeadTofu || (!baseIsEmoji && isWhitespaceOrFormatCp(baseCp));

    let underlineKind: 'none' | 'single' = 'none';
    let encloseKind: 'none' | 'circle' | 'box' = 'none';
    let hasDoubleBridgeMark = false;
    let middleOverlayCount = 0;
    const keptMarks: string[] = [];
    let orphanArrowSuffix = '';

    for (const mark of cluster.marks) {
      const mCp = mark.codePointAt(0)!;

      // Convert orphan/space/broken-dotted arrow combining marks to standalone arrow glyph (← / → / ↔)
      if ((effectiveIsBlank || isBrokenDottedBase) && ORPHAN_ARROW_MARK_MAP[mCp]) {
        orphanArrowSuffix += ORPHAN_ARROW_MARK_MAP[mCp];
        hasAnyCssFix = true;
        continue;
      }

      if (removedAsDeadTofu || isBrokenDottedBase) {
        hasAnyCssFix = true;
        continue;
      }

      if (mCp === 0xabed) {
        if (baseIsMeetei) {
          keptMarks.push(mark);
        } else {
          underlineKind = 'single';
          hasAnyCssFix = true;
        }
        continue;
      }

      if (UNDERLINE_COMBINING_MARKS.has(mCp)) {
        const shouldConvert = hasDecorativeUnderline || effectiveIsBlank || !baseInNotoSans;
        if (!shouldConvert) {
          if (keptMarks.length < 3 && !keptMarks.includes(mark)) {
            keptMarks.push(mark);
          }
        } else {
          if (DOUBLE_UNDERLINE_MARKS.has(mCp)) {
            hasDoubleBridgeMark = true;
          }
          underlineKind = 'single';
          hasAnyCssFix = true;
        }
        continue;
      }

      if (!effectiveIsBlank && !baseIsEmoji && ENCLOSING_CIRCLE_MARKS.has(mCp)) {
        encloseKind = 'circle';
        hasAnyCssFix = true;
        continue;
      }

      if (!effectiveIsBlank && !baseIsEmoji && ENCLOSING_BOX_MARKS.has(mCp)) {
        encloseKind = 'box';
        hasAnyCssFix = true;
        continue;
      }

      if (effectiveIsBlank || baseIsEmoji) {
        // Non-underline combining marks on spaces/format/emojis cause HarfBuzz ◌
        hasAnyCssFix = true;
        continue;
      }

      if (baseInNotoSans) {
        let safeMark = '';
        if (isNotoSansSupportedMark(mCp)) {
          safeMark = mark;
        } else if (CROSS_FONT_TO_NOTO_MARK[mCp]) {
          safeMark = CROSS_FONT_TO_NOTO_MARK[mCp];
          hasAnyCssFix = true;
        } else {
          // Skip cross-font marks not in Noto Sans (which trigger ◌ after the letter)
          hasAnyCssFix = true;
          continue;
        }

        const safeCp = safeMark.codePointAt(0)!;
        if (MIDDLE_OVERLAY_MARKS.has(safeCp)) {
          if (middleOverlayCount >= 1) {
            hasAnyCssFix = true;
            continue;
          }
          middleOverlayCount += 1;
        }

        // Preserve up to 3 non-duplicate Noto combining marks per letter (stops heavy Zalgo smudging)
        if (keptMarks.length < 3 && !keptMarks.includes(safeMark)) {
          keptMarks.push(safeMark);
        } else {
          hasAnyCssFix = true;
        }
      } else if (baseInMath) {
        if (MATH_SUPPORTED_MARKS.has(mCp)) {
          if (keptMarks.length < 3 && !keptMarks.includes(mark)) {
            keptMarks.push(mark);
          } else {
            hasAnyCssFix = true;
          }
        } else {
          hasAnyCssFix = true;
        }
      } else if (baseInSymbol) {
        if (SYMBOL_SUPPORTED_MARKS.has(mCp)) {
          if (keptMarks.length < 3 && !keptMarks.includes(mark)) {
            keptMarks.push(mark);
          } else {
            hasAnyCssFix = true;
          }
        } else {
          hasAnyCssFix = true;
        }
      } else {
        // Non-Latin script bases (Devanagari, Arabic, Thai, Hebrew, Tibetan, etc.) keep script marks unless missing
        if (allowFontTofuCheck && isTextClusterTofuBox(mark)) {
          hasAnyCssFix = true;
        } else {
          keptMarks.push(mark);
        }
      }
    }

    let displayText =
      underlineKind !== 'none' && effectiveIsBlank && base === '' && !removedAsDeadTofu && !isBrokenDottedBase && !orphanArrowSuffix
        ? '\u00A0'
        : base + keptMarks.join('') + orphanArrowSuffix;

    if (orphanArrowSuffix && base === ' ') {
      displayText = ' ' + orphanArrowSuffix;
    }

    return {
      baseCp,
      displayText,
      underlineKind,
      encloseKind,
      hasDoubleBridgeMark,
      isEmoji: baseIsEmoji,
      removed: (removedAsDeadTofu || isBrokenDottedBase) && !orphanArrowSuffix,
    };
  });

  if (!hasAnyCssFix) {
    return text;
  }

  // Second pass: bridge U+035F (combining double macron below spans 2 characters)
  // and any single non-emoji character sandwiched between two underlined characters.
  for (let i = 0; i < processed.length; i++) {
    if (processed[i].underlineKind !== 'none' || processed[i].removed) continue;
    const cp = processed[i].baseCp;
    if (processed[i].isEmoji || (cp !== null && isEmojiLikeCp(cp))) continue;

    const prev = i > 0 ? processed[i - 1] : null;
    const next = i < processed.length - 1 ? processed[i + 1] : null;

    if (prev && prev.hasDoubleBridgeMark) {
      processed[i].underlineKind = prev.underlineKind;
    } else if (
      prev &&
      next &&
      prev.underlineKind !== 'none' &&
      next.underlineKind !== 'none'
    ) {
      processed[i].underlineKind = prev.underlineKind;
    }
  }

  const renderSegmentContent = (items: typeof processed, keyPrefix: string): React.ReactNode => {
    const out: React.ReactNode[] = [];
    let buffer = '';
    items.forEach((item, idx) => {
      if (item.encloseKind === 'none') {
        buffer += item.displayText;
      } else {
        if (buffer.length > 0) {
          out.push(buffer);
          buffer = '';
        }
        out.push(
          <span
            key={`${keyPrefix}-enc-${idx}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '1px solid currentColor',
              borderRadius: item.encloseKind === 'circle' ? '9999px' : '3px',
              padding: item.encloseKind === 'circle' ? '0 0.24em' : '0 0.2em',
              lineHeight: 1.1,
              margin: '0 0.05em',
            }}
          >
            {item.displayText}
          </span>
        );
      }
    });
    if (buffer.length > 0) {
      out.push(buffer);
    }
    return out.length === 1 && typeof out[0] === 'string' ? out[0] : out;
  };

  // Third pass: merge consecutive underlined clusters into ONE continuous span
  // so there are zero notches or hairline breaks in the underline.
  const nodes: React.ReactNode[] = [];
  let i = 0;
  while (i < processed.length) {
    const kind = processed[i].underlineKind;
    if (kind === 'none') {
      const plainItems: typeof processed = [];
      while (i < processed.length && processed[i].underlineKind === 'none') {
        if (processed[i].displayText.length > 0) {
          plainItems.push(processed[i]);
        }
        i++;
      }
      if (plainItems.length > 0) {
        nodes.push(
          <React.Fragment key={`p-${i}`}>
            {renderSegmentContent(plainItems, `p-${i}`)}
          </React.Fragment>
        );
      }
    } else {
      const underlinedItems: typeof processed = [];
      while (i < processed.length && processed[i].underlineKind !== 'none') {
        if (processed[i].displayText.length > 0) {
          underlinedItems.push(processed[i]);
        }
        i++;
      }
      if (underlinedItems.length > 0) {
        nodes.push(
          <span
            key={`u-${i}`}
            style={{
              display: 'inline-block',
              whiteSpace: 'pre',
              borderBottom: '1.5px solid currentColor',
              lineHeight: 1.55,
              paddingTop: '2px',
              paddingBottom: '1px',
            }}
          >
            {renderSegmentContent(underlinedItems, `u-${i}`)}
          </span>
        );
      }
    }
  }

  return <>{nodes}</>;
}

const SafeDisplayContent: React.FC<{ text: string }> = ({ text }) => {
  const [, setFontVersion] = React.useState(() => getFancyFontVersion());

  React.useEffect(() => {
    return subscribeFancyFontUpdates(() => {
      setFontVersion(getFancyFontVersion());
    });
  }, []);

  return <>{renderSafeDisplayNodes(text, areFancyFontsSettled())}</>;
};

export function hasSpecialUnicode(text?: string | null): boolean {
  if (typeof text !== 'string' || text.length === 0) return false;
  return NON_ASCII_OR_COMPLEX_SYMBOL_REGEX.test(text);
}

export function getSpecialUnicodeClass(
  text?: string | null,
  normalClass = ''
): string {
  if (!hasSpecialUnicode(text)) {
    return normalClass;
  }
  return normalClass
    ? `${normalClass} ${SPECIAL_UNICODE_CLASS}`
    : SPECIAL_UNICODE_CLASS;
}

export const FancyText: React.FC<{
  text?: string | null;
  className?: string;
}> = ({ text, className }) => {
  if (text === null || text === undefined || text === '') {
    return null;
  }

  const content = hasSpecialUnicode(text) ? <SafeDisplayContent text={text} /> : text;
  if (className) {
    return <span className={className}>{content}</span>;
  }
  return <>{content}</>;
};

/**
 * Wraps text in a <span className="special-unicode-text"> if it contains
 * non-ASCII characters or complex trending Unicode symbols; preserves exact Unicode
 * characters, combining marks, and diacritics without altering saved database text.
 */
export function renderUnicodeText(
  text?: string | null,
  className?: string
): React.ReactNode {
  if (text === null || text === undefined || text === '') {
    return '';
  }

  if (hasSpecialUnicode(text)) {
    const mergedClass = className
      ? `${SPECIAL_UNICODE_CLASS} ${className}`
      : SPECIAL_UNICODE_CLASS;
    return (
      <span className={mergedClass}>
        <SafeDisplayContent text={text} />
      </span>
    );
  }

  if (className) {
    return <span className={className}>{text}</span>;
  }

  return text;
}
