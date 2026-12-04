import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { DeepNote, Paper } from '../types';

interface CommandSearchProps {
  open: boolean;
  onClose: () => void;
  papers: Paper[];
  notesById: Record<string, DeepNote>;
  onSelectPaper: (id: string) => void;
}

export function CommandSearch({
  open,
  onClose,
  papers,
  notesById,
  onSelectPaper,
}: CommandSearchProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const labelId = useId();
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open && !el.open) {
      setQuery('');
      setActiveIdx(0);
      el.showModal();
      setTimeout(() => inputRef.current?.focus(), 20);
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  // Fallback light-dismiss for Safari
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
    let pressed = false;
    const onDown = (e: PointerEvent) => { pressed = outside(e); };
    const onUp = (e: PointerEvent) => {
      if (pressed && outside(e)) el.close();
      pressed = false;
    };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointerup', onUp);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointerup', onUp);
    };
  }, []);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return papers.slice(0, 12);
    return papers
      .filter((p) => {
        const note = notesById[p.id];
        const hay = [
          p.id,
          p.title,
          p.venue,
          p.date,
          p.roleZh,
          p.summaryZh,
          p.authors.join(' '),
          note?.titleZh || '',
          note?.coreProblem || '',
          ...(note?.keywords || []),
        ]
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 18);
  }, [query, papers, notesById]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  return (
    <dialog
      ref={dialogRef}
      className="cmd-dialog"
      aria-labelledby={labelId}
      {...({ closedby: 'any' } as Record<string, string>)}
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = '';
        onClose();
      }}
    >
      <div className="cmd-input-row">
        <Search size={16} color="var(--accent)" />
        <input
          ref={inputRef}
          id={labelId}
          className="cmd-input"
          placeholder="搜索中文/英文标题、arXiv ID、作者、基准名、关键词..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActiveIdx((i) => Math.min(matches.length - 1, i + 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActiveIdx((i) => Math.max(0, i - 1));
            } else if (e.key === 'Enter' && matches[activeIdx]) {
              e.preventDefault();
              const id = matches[activeIdx].id;
              dialogRef.current?.close();
              onSelectPaper(id);
            }
          }}
        />
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="关闭搜索"
        >
          <X size={16} />
        </button>
      </div>

      <div className="cmd-results scroller">
        {matches.length === 0 ? (
          <div style={{ padding: 28, textAlign: 'center', color: 'var(--stone)' }}>
            没有匹配「{query}」的论文
          </div>
        ) : (
          matches.map((p, idx) => {
            const note = notesById[p.id];
            return (
              <button
                key={p.id}
                type="button"
                className={`cmd-row ${idx === activeIdx ? 'selected' : ''}`}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => {
                  dialogRef.current?.close();
                  onSelectPaper(p.id);
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>
                    {note?.titleZh || p.title}
                  </div>
                  <div className="cmd-row-sub">
                    {p.title}
                  </div>
                </div>
                <span style={{ fontFamily: 'var(--mono)', fontSize: 11, flexShrink: 0 }}>
                  {p.date} · {p.id}
                </span>
              </button>
            );
          })
        )}
      </div>
    </dialog>
  );
}
