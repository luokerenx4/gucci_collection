import { useEffect, useId, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Columns2,
  Copy,
  ExternalLink,
  FileText,
  Highlighter,
  Languages,
  Star,
  X,
} from 'lucide-react';
import { THEME_MAP } from '../data/catalogMeta';
import type { DeepNote, Paper, PaperTranslation } from '../types';
import { PdfViewer } from './PdfViewer';
import { HighlightText } from './HighlightText';
import { TranslationPane } from './TranslationPane';

export type DrawerMode = 'notes' | 'split' | 'pdf-zh' | 'pdf';

const translationCache = new Map<string, PaperTranslation | null>();

interface ReaderDrawerProps {
  paper: Paper | null;
  note?: DeepNote;
  mode: DrawerMode;
  onModeChange: (m: DrawerMode) => void;
  onClose: () => void;
  isRead: boolean;
  isStarred: boolean;
  onToggleRead: (id: string) => void;
  onToggleStar: (id: string) => void;
  onSelectPaper: (id: string) => void;
  papersById: Record<string, Paper>;
  notesById: Record<string, DeepNote>;
  prevPaperId: string | null;
  nextPaperId: string | null;
}

function buildBibtex(paper: Paper): string {
  const year = paper.date.slice(0, 4);
  const firstAuthor = (paper.authors[0] || 'song').split(' ').pop()?.toLowerCase() || 'song';
  const key = `${firstAuthor}${year}_${paper.id.replace('.', '_')}`;
  const authors = paper.authors.join(' and ');
  return `@article{${key},
  title={${paper.title}},
  author={${authors}},
  year={${year}},
  eprint={${paper.id}},
  archivePrefix={arXiv},
  url={${paper.sourceUrl}}
}`;
}

export function ReaderDrawer({
  paper,
  note,
  mode,
  onModeChange,
  onClose,
  isRead,
  isStarred,
  onToggleRead,
  onToggleStar,
  onSelectPaper,
  papersById,
  notesById,
  prevPaperId,
  nextPaperId,
}: ReaderDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const notesPaneRef = useRef<HTMLDivElement | null>(null);
  const titleId = useId();

  const [abstractLang, setAbstractLang] = useState<'zh' | 'en' | 'both'>('both');
  const [copiedBib, setCopiedBib] = useState(false);
  const [highlightEnabled, setHighlightEnabled] = useState(true);

  const [translation, setTranslation] = useState<PaperTranslation | null>(null);
  const [transLoading, setTransLoading] = useState(false);
  const [currentPdfPage, setCurrentPdfPage] = useState(1);
  const [targetPage, setTargetPage] = useState<{ page: number; nonce: number } | null>(null);

  // Sync open/close with native <dialog> showModal()
  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (paper && !el.open) {
      el.showModal();
    } else if (!paper && el.open) {
      el.close();
    }
  }, [paper]);

  // Fetch per-paper Chinese translation on demand when paper changes
  useEffect(() => {
    if (notesPaneRef.current) {
      notesPaneRef.current.scrollTop = 0;
    }
    setCopiedBib(false);
    setCurrentPdfPage(1);
    setTargetPage(null);

    if (!paper) {
      setTranslation(null);
      return;
    }

    const pid = paper.id;
    if (translationCache.has(pid)) {
      setTranslation(translationCache.get(pid) ?? null);
      setTransLoading(false);
      return;
    }

    let cancelled = false;
    setTransLoading(true);
    setTranslation(null);

    fetch(`/translations/${pid}.json`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: PaperTranslation | null) => {
        if (cancelled) return;
        if (data) translationCache.set(pid, data);
        setTranslation(data);
        setTransLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setTranslation(null);
        setTransLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [paper?.id]);

  // Fallback for browsers without native dialog closedby="any" (e.g. Safari)
  useEffect(() => {
    const el = dialogRef.current;
    if (!el || 'closedBy' in HTMLDialogElement.prototype) return;

    const outside = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = outside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) {
        el.close();
      }
      pressedOutside = false;
    };

    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointerup', onUp);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointerup', onUp);
    };
  }, []);

  const localPdfUrl = paper ? `/collection/${paper.pdfPath}` : '';
  const theme = note?.theme ? THEME_MAP[note.theme] : null;

  const handleCopyBib = async () => {
    if (!paper) return;
    try {
      await navigator.clipboard.writeText(buildBibtex(paper));
      setCopiedBib(true);
      setTimeout(() => setCopiedBib(false), 1800);
    } catch {
      // ignore clipboard error
    }
  };

  const handleJumpPdfPage = (page: number) => {
    setTargetPage({ page, nonce: Date.now() });
  };

  const isWideMode = mode === 'split' || mode === 'pdf-zh' || mode === 'pdf';

  return (
    <dialog
      ref={dialogRef}
      className={`reader-dialog ${isWideMode ? 'mode-wide' : 'mode-notes'}`}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = '';
        }
        onClose();
      }}
    >
      {paper && (
        <>
          <div className="drawer-topbar">
            <div className="drawer-topbar-left">
              <span style={{ color: 'var(--accent)', fontWeight: 700 }}>
                arXiv:{paper.id}
              </span>
              <span style={{ opacity: 0.4 }}>/</span>
              <span>{paper.date}</span>
              <span style={{ opacity: 0.4 }}>/</span>
              <span>{paper.pages}P</span>
            </div>

            <div className="drawer-mode-tabs" role="tablist" aria-label="阅读模式">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'notes'}
                className={`mode-tab ${mode === 'notes' ? 'active' : ''}`}
                onClick={() => onModeChange('notes')}
              >
                <BookOpen size={13} /> 精读笔记
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'split'}
                className={`mode-tab ${mode === 'split' ? 'active' : ''}`}
                onClick={() => onModeChange('split')}
              >
                <Columns2 size={13} /> 笔记 + PDF
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'pdf-zh'}
                className={`mode-tab ${mode === 'pdf-zh' ? 'active' : ''}`}
                onClick={() => onModeChange('pdf-zh')}
              >
                <Languages size={13} /> PDF + 译文
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'pdf'}
                className={`mode-tab ${mode === 'pdf' ? 'active' : ''}`}
                onClick={() => onModeChange('pdf')}
              >
                <FileText size={13} /> 纯 PDF
              </button>
            </div>

            <div className="drawer-topbar-right">
              {mode !== 'pdf' && (
                <button
                  type="button"
                  className={`dark-icon-btn ${highlightEnabled ? 'active' : ''}`}
                  onClick={() => setHighlightEnabled((v) => !v)}
                  title="开关重点标引高亮"
                >
                  <Highlighter size={13} /> 标引
                </button>
              )}
              <button
                type="button"
                className={`dark-icon-btn ${isRead ? 'active' : ''}`}
                onClick={() => onToggleRead(paper.id)}
              >
                <Check size={13} /> {isRead ? '已读' : '标为已读'}
              </button>
              <button
                type="button"
                className={`dark-icon-btn ${isStarred ? 'active' : ''}`}
                onClick={() => onToggleStar(paper.id)}
                aria-label={isStarred ? '取消收藏' : '加入收藏'}
              >
                <Star size={13} fill={isStarred ? 'currentColor' : 'none'} />
              </button>
              <button
                type="button"
                className="dark-icon-btn"
                onClick={() => dialogRef.current?.close()}
                aria-label="关闭抽屉"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          <div
            className={`drawer-body ${
              mode === 'split'
                ? 'is-split'
                : mode === 'pdf-zh'
                  ? 'is-pdf-zh'
                  : ''
            }`}
          >
            {/* Mode: notes OR split (Notes on Left) */}
            {(mode === 'notes' || mode === 'split') && (
              <div ref={notesPaneRef} className="drawer-notes-pane scroller">
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
                  <span className="meta-venue">{paper.venue}</span>
                  {theme && (
                    <span className="meta-theme">
                      {theme.code} · {theme.label}
                    </span>
                  )}
                </div>

                <h1 id={titleId} className="drawer-h1">
                  <HighlightText text={note?.titleZh || paper.title} enabled={false} />
                </h1>
                {note?.titleZh && (
                  <p className="drawer-en-title">
                    <HighlightText text={paper.title} enabled={false} />
                  </p>
                )}

                {/* Action strip */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
                  <a
                    href={paper.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="action-btn primary"
                  >
                    arXiv 摘要页 <ExternalLink size={12} />
                  </a>
                  <button
                    type="button"
                    className="action-btn"
                    onClick={() => onModeChange('pdf-zh')}
                  >
                    <Languages size={12} /> 切到 PDF + 中文译文
                  </button>
                  <a
                    href={localPdfUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="action-btn"
                  >
                    本地原文件 <ExternalLink size={12} />
                  </a>
                  {paper.links?.map((lk) => (
                    <a
                      key={lk.url}
                      href={lk.url}
                      target="_blank"
                      rel="noreferrer"
                      className="action-btn"
                    >
                      {lk.label} <ExternalLink size={12} />
                    </a>
                  ))}
                  <button type="button" className="action-btn" onClick={handleCopyBib}>
                    <Copy size={12} /> {copiedBib ? '已复制 BibTeX' : '复制 BibTeX'}
                  </button>
                </div>

                {/* Key Takeaways Strip (when loaded) */}
                {translation?.takeaways && translation.takeaways.length > 0 && (
                  <div className="takeaways-box" style={{ marginTop: 18 }}>
                    <div className="takeaways-label">KEY TAKEAWAYS · 重点速览</div>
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

                {/* Metadata Grid */}
                <div className="meta-grid">
                  <div className="meta-grid-item">
                    <div className="meta-k">署名与角色 / ROLE</div>
                    <div className="meta-v">{paper.roleZh}</div>
                  </div>
                  <div className="meta-grid-item">
                    <div className="meta-k">编目分期 / ERA</div>
                    <div className="meta-v">{paper.section}</div>
                  </div>
                  <div className="meta-grid-item">
                    <div className="meta-k">最早公开 / ARXIV 日期</div>
                    <div className="meta-v">
                      {paper.date}（{paper.dateBasis}） · arXiv {paper.arxivDate}
                    </div>
                  </div>
                  <div className="meta-grid-item">
                    <div className="meta-k">本地快照 / SNAPSHOT</div>
                    <div className="meta-v">
                      {paper.pages} 页 · {(paper.bytes / (1024 * 1024)).toFixed(2)} MB
                    </div>
                  </div>
                  <div className="meta-grid-item full">
                    <div className="meta-k">作者列表 / AUTHORS ({paper.authors.length})</div>
                    <div className="meta-v">{paper.authors.join(', ')}</div>
                  </div>
                </div>

                {/* Core Problem */}
                <section className="drawer-section">
                  <div className="drawer-section-head">
                    <h2 className="drawer-section-title">
                      <span className="sec-num">01</span> 核心问题与编目导读
                    </h2>
                  </div>
                  <div className="callout-problem">
                    <HighlightText
                      text={note?.coreProblem || paper.summaryZh}
                      enabled={highlightEnabled}
                      autoMetrics
                    />
                  </div>
                  {note?.coreProblem && (
                    <p style={{ margin: '10px 0 0', fontSize: 13, color: 'var(--stone)', lineHeight: 1.7 }}>
                      <strong>编目导读：</strong>
                      {paper.summaryZh}
                    </p>
                  )}
                </section>

                {/* Method Breakdown */}
                {note?.methodBreakdown && note.methodBreakdown.length > 0 && (
                  <section className="drawer-section">
                    <div className="drawer-section-head">
                      <h2 className="drawer-section-title">
                        <span className="sec-num">02</span> 方法拆解
                      </h2>
                    </div>
                    <div className="method-list">
                      {note.methodBreakdown.map((m, idx) => (
                        <div key={m.step} className="method-item">
                          <div className="method-step-title">
                            <span className="method-step-idx">M{idx + 1}</span>
                            <span>{m.step}</span>
                          </div>
                          <div className="method-step-detail">
                            <HighlightText
                              text={m.detail}
                              enabled={highlightEnabled}
                              autoMetrics
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Key Experimental Results */}
                {note?.keyResults && note.keyResults.length > 0 && (
                  <section className="drawer-section">
                    <div className="drawer-section-head">
                      <h2 className="drawer-section-title">
                        <span className="sec-num">03</span> 关键实验数字与结论
                      </h2>
                    </div>
                    <ul className="results-list">
                      {note.keyResults.map((res, idx) => (
                        <li key={idx}>
                          <HighlightText
                            text={res}
                            enabled={highlightEnabled}
                            autoMetrics
                          />
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {/* Bilingual Abstract */}
                <section className="drawer-section">
                  <div className="drawer-section-head">
                    <h2 className="drawer-section-title">
                      <span className="sec-num">04</span> 摘要翻译与英文原文
                    </h2>
                    <div className="lang-toggle">
                      <button
                        type="button"
                        className={`lang-btn ${abstractLang === 'zh' ? 'active' : ''}`}
                        onClick={() => setAbstractLang('zh')}
                      >
                        中文
                      </button>
                      <button
                        type="button"
                        className={`lang-btn ${abstractLang === 'both' ? 'active' : ''}`}
                        onClick={() => setAbstractLang('both')}
                      >
                        对照
                      </button>
                      <button
                        type="button"
                        className={`lang-btn ${abstractLang === 'en' ? 'active' : ''}`}
                        onClick={() => setAbstractLang('en')}
                      >
                        原文
                      </button>
                    </div>
                  </div>
                  {(abstractLang === 'zh' || abstractLang === 'both') && (
                    <div className="abstract-box">
                      <HighlightText
                        text={note?.abstractZh || '（正在生成精准中文译文...）'}
                        enabled={highlightEnabled}
                        autoMetrics
                      />
                    </div>
                  )}
                  {(abstractLang === 'en' || abstractLang === 'both') && (
                    <div className="abstract-en-block">
                      <HighlightText text={paper.abstractEn} enabled={false} />
                    </div>
                  )}
                </section>

                {/* Lineage & Related Papers */}
                {(note?.lineage || (note?.relatedIds && note.relatedIds.length > 0)) && (
                  <section className="drawer-section">
                    <div className="drawer-section-head">
                      <h2 className="drawer-section-title">
                        <span className="sec-num">05</span> 脉络定位与关联作品
                      </h2>
                    </div>
                    {note?.lineage && (
                      <p style={{ margin: '0 0 12px', fontSize: 13.5, lineHeight: 1.75, color: 'var(--ink-soft)' }}>
                        <HighlightText
                          text={note.lineage}
                          enabled={highlightEnabled}
                          autoMetrics
                        />
                      </p>
                    )}
                    {note?.relatedIds && note.relatedIds.length > 0 && (
                      <div className="related-list">
                        {note.relatedIds.map((rid) => {
                          const relPaper = papersById[rid];
                          if (!relPaper) return null;
                          const relNote = notesById[rid];
                          return (
                            <button
                              key={rid}
                              type="button"
                              className="related-btn"
                              onClick={() => onSelectPaper(rid)}
                            >
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontWeight: 600, fontSize: 13 }}>
                                  {relNote?.titleZh || relPaper.title}
                                </div>
                                <div style={{ fontSize: 11.5, opacity: 0.72, fontFamily: 'var(--mono)' }}>
                                  {relPaper.date} · arXiv:{relPaper.id}
                                </div>
                              </div>
                              <ArrowRight size={14} style={{ flexShrink: 0 }} />
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </section>
                )}
              </div>
            )}

            {/* Hidden accessible heading when in pdf-zh or pdf-only mode */}
            {(mode === 'pdf-zh' || mode === 'pdf') && (
              <h1 id={titleId} className="sr-only">
                {note?.titleZh || paper.title}
              </h1>
            )}

            {/* PDF Viewer: right side in split, left side in pdf-zh, full in pdf */}
            {(mode === 'split' || mode === 'pdf-zh' || mode === 'pdf') && (
              <PdfViewer
                pdfUrl={localPdfUrl}
                arxivUrl={paper.sourceUrl}
                title={paper.title}
                targetPage={targetPage}
                onPageChange={setCurrentPdfPage}
              />
            )}

            {/* Chinese Translation Pane on Right in pdf-zh mode */}
            {mode === 'pdf-zh' && (
              <TranslationPane
                paper={paper}
                note={note}
                translation={translation}
                loading={transLoading}
                currentPdfPage={currentPdfPage}
                highlightEnabled={highlightEnabled}
                onToggleHighlight={() => setHighlightEnabled((v) => !v)}
                onJumpPdfPage={handleJumpPdfPage}
              />
            )}
          </div>

          <div className="drawer-footer">
            <button
              type="button"
              className="action-btn"
              disabled={!prevPaperId}
              style={{ opacity: prevPaperId ? 1 : 0.35 }}
              onClick={() => prevPaperId && onSelectPaper(prevPaperId)}
            >
              <ArrowLeft size={13} /> 上一篇
            </button>
            <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--stone)' }}>
              ESC 关闭 · 支持 PDF+译文同步翻页与重点标引
            </span>
            <button
              type="button"
              className="action-btn"
              disabled={!nextPaperId}
              style={{ opacity: nextPaperId ? 1 : 0.35 }}
              onClick={() => nextPaperId && onSelectPaper(nextPaperId)}
            >
              下一篇 <ArrowRight size={13} />
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}
