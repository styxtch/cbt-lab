import { useMemo } from 'react';
import katex from 'katex';

interface Segment {
  type: 'text' | 'inline-math' | 'block-math';
  content: string;
}

/**
 * Parser ringan dan aman untuk teks campuran dengan rumus LaTeX:
 * - Display math: $$...$$ atau \[...\]
 * - Inline math: $...$ atau \(...\)
 * Teks biasa selalu dirender sebagai React text node (bebas XSS).
 */
function parseMathSegments(input: string): Segment[] {
  const segments: Segment[] = [];
  // Cocokkan $$...$$, \[...\], \(...\), atau $...$ (tidak diawali backslash dan tidak kosong)
  const regex = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\\(([\s\S]+?)\\\)|(?<!\\)\$([^$\n]+?)(?<!\\)\$/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: 'text',
        content: input.slice(lastIndex, match.index).replace(/\\\$/g, '$'),
      });
    }

    if (match[1] !== undefined || match[2] !== undefined) {
      segments.push({
        type: 'block-math',
        content: (match[1] ?? match[2]).trim(),
      });
    } else {
      segments.push({
        type: 'inline-math',
        content: (match[3] ?? match[4] ?? '').trim(),
      });
    }

    lastIndex = regex.lastIndex;
  }

  if (lastIndex < input.length) {
    segments.push({
      type: 'text',
      content: input.slice(lastIndex).replace(/\\\$/g, '$'),
    });
  }

  return segments;
}

interface RichMathTextProps {
  text: string;
  className?: string;
  as?: 'span' | 'div' | 'p';
}

export function RichMathText({ text, className = '', as = 'span' }: RichMathTextProps) {
  const rendered = useMemo(() => {
    const hasMathHint = text.includes('$') || text.includes('\\(') || text.includes('\\[');
    if (!hasMathHint) {
      return text;
    }

    const segments = parseMathSegments(text);
    return segments.map((seg, idx) => {
      if (seg.type === 'text') {
        return <span key={idx}>{seg.content}</span>;
      }
      const html = katex.renderToString(seg.content, {
        displayMode: seg.type === 'block-math',
        throwOnError: false,
        strict: false,
      });
      if (seg.type === 'block-math') {
        return (
          <span
            key={idx}
            className="my-2 block overflow-x-auto py-1"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      }
      return (
        <span
          key={idx}
          className="inline-block align-baseline"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    });
  }, [text]);

  const Component = as;
  return <Component className={className}>{rendered}</Component>;
}
