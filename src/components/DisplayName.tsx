import React from 'react';
import { renderUnicodeText } from '../lib/userUtils';

export const FANCY_NAME_CHAR_REGEX =
  /[\u{1D400}-\u{1D7FF}\u{2600}-\u{27BF}\u{1F300}-\u{1FAFF}꧁꧂༺༻♡♥★☆]/u;

export function hasFancyNameChars(name?: string | null): boolean {
  if (typeof name !== 'string' || name.length === 0) return false;
  return FANCY_NAME_CHAR_REGEX.test(name);
}

export interface DisplayNameProps {
  name?: string | null;
  fallback?: string;
  as?: 'span' | 'div' | 'p' | 'h2' | 'h3';
  className?: string;
  style?: React.CSSProperties;
  onClick?: React.MouseEventHandler<HTMLElement>;
  title?: string;
}

export const DisplayName: React.FC<DisplayNameProps> = ({
  name,
  fallback = '',
  as = 'span',
  className = '',
  style,
  onClick,
  title,
}) => {
  const displayText =
    typeof name === 'string' && name.length > 0 ? name : fallback;
  const isFancy = hasFancyNameChars(displayText);

  const Tag = as;
  const needsInlineBlock =
    as === 'span' &&
    !/\b(block|inline-block|flex|inline-flex)\b/.test(className);

  const computedClassName = [
    isFancy ? 'fancy-name' : '',
    needsInlineBlock ? 'inline-block' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const baseStyle: React.CSSProperties = isFancy
    ? {
        fontWeight: 400,
        lineHeight: 1.9,
        overflow: 'visible',
      }
    : {
        fontWeight: 600,
        lineHeight: 1.4,
        letterSpacing: '0',
        whiteSpace: 'nowrap',
      };

  const mergedStyle: React.CSSProperties = style
    ? { ...baseStyle, ...style }
    : baseStyle;

  return (
    <Tag className={computedClassName} style={mergedStyle} onClick={onClick} title={title}>
      {renderUnicodeText(displayText)}
    </Tag>
  );
};
