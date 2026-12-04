import { useRef } from 'react';
import { Highlighter, LocateFixed } from 'lucide-react';
import type { DeepNote, Paper, PaperTranslation } from '../types';
import { HighlightText } from './HighlightText';
import { RichParagraph } from './RichParagraph';

interface TranslationPaneProps {
  paper: Paper;
  note?: DeepNote;
  translation: PaperTranslation | null;
  loading: boolean;
  currentPdfPage: number;
  highlightEnabled: boolean;
  onToggleHighlight: () => void;
  onJumpPdfPage: (page: number) => void;
}

export function TranslationPane({
  paper,
  note,
  translation,
  loading,
  currentPdfPage,
  highlightEnabled,
  onToggleHighlight,
  onJumpPdfPage,
}: TranslationPaneProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const sectionRefs = useRef<Record<number, HTMLElement | null>>({});

  // Determine which section corresponds to the current PDF page
  const activeSecIndex = (() => {
    if (!translation || translation.sections.length === 0) return -1;
    let active = 0;
    for (let i = 0; i < translation.sections.length; i++) {
      if (translation.sections[i].pageHint <= currentPdfPage) {
        active = i;
      }
    }
    return active;
  })();

  const scrollToSection = (idx: number, pageHint: number) => {
    onJumpPdfPage(pageHint);
    const el = sectionRefs.current[idx];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const totalZhChars = translation
    ? translation.sections.reduce(
        (acc, s) => acc + s.paragraphs.reduce((a, p) => a + p.length, 0),
        0
      )
    : 0;

  return (
    <div className="trans-pane">
      <div className="trans-toolbar">
        <div className="trans-toolbar-left">
          <span className="trans-badge">
            {translation?.fullText ? '逐段全文译本' : '中文对照译本'}
          </span>
          <span className="trans-sync-hint">
            左侧 PDF 当前第 <strong>{currentPdfPage}</strong> 页
            {translation?.bodyPages ? ` · 正文 1–${translation.bodyPages} 页` : ''}
            {totalZhChars > 0 ? ` · 约 ${totalZhChars.toLocaleString()} 字` : ''}
          </span>
        </div>
        <button
          type="button"
          className={`trans-hl-btn ${highlightEnabled ? 'active' : ''}`}
          onClick={onToggleHighlight}
          title="切换重点标引高亮"
        >
          <Highlighter size={13} />
          {highlightEnabled ? '重点标引：开' : '重点标引：关'}
        </button>
      </div>

      {/* Section quick-jump pills */}
      {translation && translation.sections.length > 0 && (
        <div className="trans-toc scroller">
          {translation.sections.map((sec, idx) => (
            <button
              key={`${sec.heading}-${idx}`}
              type="button"
              className={`trans-toc-pill ${idx === activeSecIndex ? 'active' : ''}`}
              onClick={() => scrollToSection(idx, sec.pageHint)}
            >
              <span className="toc-page">p.{sec.pageHint}</span>
              <span>{sec.heading.split('/')[0].trim()}</span>
            </button>
          ))}
        </div>
      )}

      <div ref={scrollRef} className="trans-body scroller">
        <div className="trans-header">
          <h2 className="trans-title">
            <HighlightText text={translation?.titleZh || note?.titleZh || paper.title} enabled={false} />
          </h2>
          <p className="trans-en-sub">
            <HighlightText text={paper.title} enabled={false} />
          </p>
        </div>

        {loading && (
          <div className="empty-state" style={{ padding: 32 }}>
            正在装载本文的逐节中文对照译本...
          </div>
        )}

        {!loading && translation && (
          <>
            {translation.takeaways && translation.takeaways.length > 0 && (
              <div className="takeaways-box">
                <div className="takeaways-label">KEY TAKEAWAYS · 10 秒抓重点</div>
                <ul className="takeaways-list">
                  {translation.takeaways.map((item, idx) => (
                    <li key={idx}>
                      <HighlightText
                        text={item}
                        enabled={highlightEnabled}
                        autoMetrics
                      />
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="trans-sections">
              {translation.sections.map((sec, idx) => {
                const isActive = idx === activeSecIndex;
                return (
                  <section
                    key={`${sec.heading}-${idx}`}
                    ref={(el) => {
                      sectionRefs.current[idx] = el;
                    }}
                    className={`trans-section ${isActive ? 'is-synced' : ''}`}
                  >
                    <div className="trans-section-head">
                      <h3 className="trans-section-title">{sec.heading}</h3>
                      <button
                        type="button"
                        className="page-jump-btn"
                        onClick={() => onJumpPdfPage(sec.pageHint)}
                        title={`跳转左侧 PDF 至第 ${sec.pageHint} 页`}
                      >
                        <LocateFixed size={11} /> p.{sec.pageHint}
                      </button>
                    </div>
                    <div className="trans-paragraphs">
                      {sec.paragraphs.map((para, pIdx) => (
                        <RichParagraph
                          key={pIdx}
                          text={para}
                          highlightEnabled={highlightEnabled}
                        />
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          </>
        )}

        {!loading && !translation && (
          <div className="trans-sections">
            <section className="trans-section is-synced">
              <div className="trans-section-head">
                <h3 className="trans-section-title">摘要 / Abstract</h3>
                <button
                  type="button"
                  className="page-jump-btn"
                  onClick={() => onJumpPdfPage(1)}
                >
                  <LocateFixed size={11} /> p.1
                </button>
              </div>
              <p className="trans-para">
                <HighlightText
                  text={note?.abstractZh || paper.summaryZh}
                  enabled={highlightEnabled}
                  autoMetrics
                />
              </p>
            </section>
            <p style={{ fontSize: 12.5, color: 'var(--stone)', marginTop: 16 }}>
              逐节译本正在生成中，生成完毕后刷新页面即可看到完整分节中文对照。
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
