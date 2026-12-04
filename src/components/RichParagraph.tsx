import { HighlightText } from './HighlightText';

interface RichParagraphProps {
  text: string;
  highlightEnabled: boolean;
}

interface TableBlock {
  type: 'table';
  headers: string[];
  rows: string[][];
}

interface TextBlock {
  type: 'text';
  lines: string[];
}

type Block = TableBlock | TextBlock;

function isSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|')) return false;
  const cells = trimmed
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
  return cells.length >= 2 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

function parseBlocks(raw: string): Block[] {
  // Handle literal "\n" sequences if any slipped into JSON strings, as well as real newlines
  const normalized = raw.replace(/\\n/g, '\n');
  const lines = normalized.split('\n');
  const blocks: Block[] = [];

  let i = 0;
  let textBuf: string[] = [];

  const flushText = () => {
    const nonEmpty = textBuf.map((l) => l.trim()).filter(Boolean);
    if (nonEmpty.length > 0) {
      blocks.push({ type: 'text', lines: nonEmpty });
    }
    textBuf = [];
  };

  while (i < lines.length) {
    const cur = lines[i].trim();
    const next = i + 1 < lines.length ? lines[i + 1].trim() : '';

    // Detect Markdown table: header line with pipes followed by separator line
    if (cur.includes('|') && isSeparatorLine(next)) {
      flushText();
      const headers = splitTableRow(cur);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length) {
        const rowLine = lines[i].trim();
        if (!rowLine || !rowLine.includes('|')) break;
        if (!isSeparatorLine(rowLine)) {
          rows.push(splitTableRow(rowLine));
        }
        i++;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    textBuf.push(lines[i]);
    i++;
  }

  flushText();
  return blocks;
}

export function RichParagraph({ text, highlightEnabled }: RichParagraphProps) {
  const blocks = parseBlocks(text);

  return (
    <>
      {blocks.map((block, bIdx) => {
        if (block.type === 'table') {
          return (
            <div key={`tb-${bIdx}`} className="md-table-wrap scroller">
              <table className="md-table">
                <thead>
                  <tr>
                    {block.headers.map((h, hIdx) => (
                      <th key={hIdx}>
                        <HighlightText text={h} enabled={highlightEnabled} autoMetrics={false} />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                      {block.headers.map((_, cIdx) => (
                        <td key={cIdx}>
                          <HighlightText
                            text={row[cIdx] ?? ''}
                            enabled={highlightEnabled}
                            autoMetrics
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        // Single line paragraph
        if (block.lines.length === 1) {
          return (
            <p key={`p-${bIdx}`} className="trans-para">
              <HighlightText text={block.lines[0]} enabled={highlightEnabled} autoMetrics />
            </p>
          );
        }

        // Multi-line block (e.g., bullet list or algorithm steps)
        const isBulletList = block.lines.every((l) => /^([•\-*]|\d+\.)\s+/.test(l));
        if (isBulletList) {
          return (
            <ul key={`ul-${bIdx}`} className="trans-list">
              {block.lines.map((l, lIdx) => (
                <li key={lIdx}>
                  <HighlightText
                    text={l.replace(/^([•\-*])\s+/, '')}
                    enabled={highlightEnabled}
                    autoMetrics
                  />
                </li>
              ))}
            </ul>
          );
        }

        return (
          <div key={`ml-${bIdx}`} className="trans-multiline">
            {block.lines.map((l, lIdx) => (
              <p key={lIdx} className="trans-para">
                <HighlightText text={l} enabled={highlightEnabled} autoMetrics />
              </p>
            ))}
          </div>
        );
      })}
    </>
  );
}
