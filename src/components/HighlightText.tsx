import type { ReactNode } from 'react';
import katex from 'katex';

interface HighlightTextProps {
  text: string;
  enabled?: boolean;
  autoMetrics?: boolean;
}

// Matches metrics like +12.4%, 30%, 2.12x, 8.2倍, 560B, 19,653, 155 项, 516 条 (without splitting model names like Qwen3-VL-8B)
const METRIC_OR_TERM_RE =
  /((?<![A-Za-z0-9-])[+-]?\d[\d,.]*(?:\s?%|\s?[×xX倍]|\s?[BMK]\b(?!-)|\s?(?:个百分点|分|页|项|条|轮|步|次|小时|分钟))|\b(?:SOTA|GRPO|PPO|DPO|RLHF|RLVR|SFT|MLLM|LLM|VLA|MoE|RAG|OCR|GUI|AIME-\d+|GPQA|SWE-bench|VitaBench(?:\s*2\.0)?|MineExplorer|KPHarness|PluginRSI|ClawLoop|ScaleEnv|MemOCR|SKILL0|Skill0\.5|Skill1|SkillRise|DORA|COPC|AgentOPSD|CAST|UrbanGround|MOSH-WM|RobotWorld|Interlock|EvolvingBrain|LongCat[-\w]*|Seed-Coder|ULMA|FoRAG|Face4RAG|AJ-Bench|AgentNoiseBench|TopoCurate|GUI-CIDER)\b)/g;

// Matches display math ($$...$$ or \[...\]) and inline math ($...$ or \(...\))
// Inline $...$ requires non-space after opening $ and before closing $, avoiding currency false positives like "$100"
const MATH_RE =
  /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$(?!\s)(?:\\.|[^$\\])+(?<!\s)\$)/g;

function renderMathHtml(raw: string): { html: string; displayMode: boolean } {
  let expr = raw;
  let displayMode = false;

  if (raw.startsWith('$$') && raw.endsWith('$$')) {
    expr = raw.slice(2, -2).trim();
    displayMode = true;
  } else if (raw.startsWith('\\[') && raw.endsWith('\\]')) {
    expr = raw.slice(2, -2).trim();
    displayMode = true;
  } else if (raw.startsWith('\\(') && raw.endsWith('\\)')) {
    expr = raw.slice(2, -2).trim();
  } else if (raw.startsWith('$') && raw.endsWith('$')) {
    expr = raw.slice(1, -1).trim();
  }

  try {
    const html = katex.renderToString(expr, {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
    });
    return { html, displayMode };
  } catch {
    return { html: raw, displayMode: false };
  }
}

function renderAutoHighlighted(segment: string, keyPrefix: string): ReactNode[] {
  const parts: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  METRIC_OR_TERM_RE.lastIndex = 0;

  while ((match = METRIC_OR_TERM_RE.exec(segment)) !== null) {
    if (match.index > lastIndex) {
      parts.push(segment.slice(lastIndex, match.index));
    }
    const token = match[0];
    const isMetric = /^[+-]?\d/.test(token);
    parts.push(
      <span
        key={`${keyPrefix}-${match.index}`}
        className={isMetric ? 'hl-metric' : 'hl-term'}
      >
        {token}
      </span>
    );
    lastIndex = match.index + token.length;
  }

  if (lastIndex < segment.length) {
    parts.push(segment.slice(lastIndex));
  }
  return parts;
}

function renderMathAndText(
  segment: string,
  keyPrefix: string,
  autoHighlight: boolean
): ReactNode[] {
  const out: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  MATH_RE.lastIndex = 0;

  while ((match = MATH_RE.exec(segment)) !== null) {
    if (match.index > lastIndex) {
      const plain = segment.slice(lastIndex, match.index);
      out.push(
        autoHighlight ? (
          <span key={`${keyPrefix}-t-${lastIndex}`}>
            {renderAutoHighlighted(plain, `${keyPrefix}-a-${lastIndex}`)}
          </span>
        ) : (
          <span key={`${keyPrefix}-t-${lastIndex}`}>{plain}</span>
        )
      );
    }

    const { html, displayMode } = renderMathHtml(match[0]);
    if (displayMode) {
      out.push(
        <span
          key={`${keyPrefix}-md-${match.index}`}
          className="math-display-wrap"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    } else {
      out.push(
        <span
          key={`${keyPrefix}-mi-${match.index}`}
          className="math-inline-wrap"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    }
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < segment.length) {
    const tail = segment.slice(lastIndex);
    out.push(
      autoHighlight ? (
        <span key={`${keyPrefix}-tail`}>
          {renderAutoHighlighted(tail, `${keyPrefix}-at`)}
        </span>
      ) : (
        <span key={`${keyPrefix}-tail`}>{tail}</span>
      )
    );
  }

  return out;
}

export function HighlightText({
  text,
  enabled = true,
  autoMetrics = false,
}: HighlightTextProps) {
  if (!text) return null;

  // Split by explicit ==highlight==, **bold**, and `inline code` tokens first
  const tokens = text.split(/(==[^=]+==|\*\*[^*]+\*\*|`[^`]+`)/g);

  return (
    <>
      {tokens.map((part, idx) => {
        if (part.startsWith('==') && part.endsWith('==') && part.length > 4) {
          const inner = part.slice(2, -2);
          const rendered = renderMathAndText(inner, `m-${idx}`, false);
          return enabled ? (
            <mark key={`m-${idx}`} className="hl-mark">
              {rendered}
            </mark>
          ) : (
            <span key={`m-${idx}`}>{rendered}</span>
          );
        }
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          const inner = part.slice(2, -2);
          return (
            <strong key={`b-${idx}`} style={{ color: 'var(--ink)', fontWeight: 600 }}>
              {renderMathAndText(inner, `b-${idx}`, false)}
            </strong>
          );
        }
        if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
          return (
            <code key={`c-${idx}`} className="inline-code">
              {part.slice(1, -1)}
            </code>
          );
        }
        return (
          <span key={`p-${idx}`}>
            {renderMathAndText(part, `p-${idx}`, enabled && autoMetrics)}
          </span>
        );
      })}
    </>
  );
}
