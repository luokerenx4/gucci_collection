import { useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Languages,
  Search,
  Users,
  X,
} from 'lucide-react';
import { THEME_MAP, THEMES } from '../data/catalogMeta';
import type { DeepNote, Paper, ThemeId } from '../types';
import type { DrawerMode } from './ReaderDrawer';
import { HighlightText } from './HighlightText';

interface CollaboratorsViewProps {
  papers: Paper[];
  notesById: Record<string, DeepNote>;
  onOpenReader: (paperId: string, mode?: DrawerMode) => void;
}

interface CollaboratorProfile {
  name: string;
  papers: Paper[];
  firstAuthorCount: number;
  themeCounts: Record<string, number>;
  topTheme: ThemeId;
  firstDate: string;
  lastDate: string;
}

const SELF_NAMES = new Set(['xierui song', 'xeirui song', 'qi gu']);

const THEME_COLORS: Record<ThemeId, string> = {
  'harness-rsi': '#D44332',
  'skill-evolution': '#101010',
  'rl-value': '#4A5D6E',
  'env-eval-robustness': '#8C6239',
  'memory-context': '#5B6B54',
  'openworld-embodied': '#6E4F75',
  'foundation-early': '#8A8A84',
};

function normalizeAuthor(raw: string): string {
  return raw.replace(/\d+$/g, '').trim();
}

type CollabTier = 'all' | 'core' | 'first-author' | 'multi';
type CollabSort = 'count' | 'firstAuthor' | 'recent';

export function CollaboratorsView({
  papers,
  notesById,
  onOpenReader,
}: CollaboratorsViewProps) {
  const [search, setSearch] = useState('');
  const [tier, setTier] = useState<CollabTier>('all');
  const [themeFilter, setThemeFilter] = useState<ThemeId | 'all'>('all');
  const [sortBy, setSortBy] = useState<CollabSort>('count');
  const [expandedName, setExpandedName] = useState<string | null>(null);

  const profiles = useMemo<CollaboratorProfile[]>(() => {
    const map = new Map<string, { papers: Paper[]; firstAuthorCount: number }>();

    for (const p of papers) {
      const seenInPaper = new Set<string>();
      p.authors.forEach((raw, idx) => {
        const clean = normalizeAuthor(raw);
        if (!clean) return;
        const lower = clean.toLowerCase();
        if (SELF_NAMES.has(lower) || /team|longcat|seed/i.test(clean)) return;
        if (seenInPaper.has(lower)) return;
        seenInPaper.add(lower);

        const existing = map.get(clean) || { papers: [], firstAuthorCount: 0 };
        existing.papers.push(p);
        if (idx === 0) existing.firstAuthorCount += 1;
        map.set(clean, existing);
      });
    }

    const list: CollaboratorProfile[] = [];
    for (const [name, data] of map.entries()) {
      const sortedPapers = [...data.papers].sort((a, b) =>
        b.date.localeCompare(a.date)
      );
      const themeCounts: Record<string, number> = {};
      for (const p of sortedPapers) {
        const t = notesById[p.id]?.theme || 'foundation-early';
        themeCounts[t] = (themeCounts[t] || 0) + 1;
      }
      const topTheme = (Object.entries(themeCounts).sort(
        (a, b) => b[1] - a[1]
      )[0]?.[0] || 'foundation-early') as ThemeId;

      list.push({
        name,
        papers: sortedPapers,
        firstAuthorCount: data.firstAuthorCount,
        themeCounts,
        topTheme,
        firstDate: sortedPapers[sortedPapers.length - 1]?.date || '',
        lastDate: sortedPapers[0]?.date || '',
      });
    }
    return list;
  }, [papers, notesById]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = profiles.filter((c) => {
      if (tier === 'core' && c.papers.length < 5) return false;
      if (tier === 'first-author' && c.firstAuthorCount === 0) return false;
      if (tier === 'multi' && c.papers.length < 2) return false;
      if (themeFilter !== 'all' && !(c.themeCounts[themeFilter] > 0)) return false;
      if (q && !c.name.toLowerCase().includes(q)) return false;
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'firstAuthor') {
        if (b.firstAuthorCount !== a.firstAuthorCount) {
          return b.firstAuthorCount - a.firstAuthorCount;
        }
        return b.papers.length - a.papers.length;
      }
      if (sortBy === 'recent') {
        if (b.lastDate !== a.lastDate) return b.lastDate.localeCompare(a.lastDate);
        return b.papers.length - a.papers.length;
      }
      if (b.papers.length !== a.papers.length) {
        return b.papers.length - a.papers.length;
      }
      return b.firstAuthorCount - a.firstAuthorCount;
    });
    return list;
  }, [profiles, search, tier, themeFilter, sortBy]);

  const coreCount = useMemo(
    () => profiles.filter((c) => c.papers.length >= 5).length,
    [profiles]
  );
  const firstAuthorPoolCount = useMemo(
    () => profiles.filter((c) => c.firstAuthorCount > 0).length,
    [profiles]
  );
  const multiCount = useMemo(
    () => profiles.filter((c) => c.papers.length >= 2).length,
    [profiles]
  );

  return (
    <div>
      <div className="group-header">
        <div>
          <div className="group-title-wrap">
            <span className="group-code">COLLABORATOR NETWORK</span>
            <h2 className="group-title">高频合作者与课题分布</h2>
          </div>
          <p className="group-desc">
            自动汇总 47 篇论文的全部合作者（已归并宋勰睿 / 顾奇本人署名），按合作频次、一作领衔次数与研究主题拆解呈现。点击任一合作者即可展开共同署名的全部论文。
          </p>
        </div>
        <span className="group-meta">{profiles.length} 位合作者</span>
      </div>

      {/* Summary Metrics */}
      <div className="collab-summary-strip">
        <div className="collab-stat">
          <div className="collab-stat-val">{profiles.length}</div>
          <div className="collab-stat-lbl">去重合作者总数</div>
        </div>
        <div className="collab-stat">
          <div className="collab-stat-val" style={{ color: 'var(--accent)' }}>
            {coreCount}
          </div>
          <div className="collab-stat-lbl">核心高频搭档（≥5 篇）</div>
        </div>
        <div className="collab-stat">
          <div className="collab-stat-val">{multiCount}</div>
          <div className="collab-stat-lbl">多次合作者（≥2 篇）</div>
        </div>
        <div className="collab-stat">
          <div className="collab-stat-val">{firstAuthorPoolCount}</div>
          <div className="collab-stat-lbl">曾担纲一作的合作者</div>
        </div>
      </div>

      {/* Legend for theme colors */}
      <div className="collab-legend">
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`legend-pill ${themeFilter === t.id ? 'active' : ''}`}
            onClick={() => setThemeFilter(themeFilter === t.id ? 'all' : t.id)}
          >
            <span
              className="legend-dot"
              style={{ background: THEME_COLORS[t.id] }}
            />
            <span>{t.code} {t.label}</span>
          </button>
        ))}
      </div>

      {/* Controls */}
      <div className="collab-controls">
        <div className="chip-row">
          {(
            [
              ['all', `全部 (${profiles.length})`],
              ['core', `高频 ≥5 篇 (${coreCount})`],
              ['first-author', `一作主力 (${firstAuthorPoolCount})`],
              ['multi', `多次合作 ≥2 篇 (${multiCount})`],
            ] as [CollabTier, string][]
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              className={`filter-chip ${tier === val ? 'active' : ''}`}
              onClick={() => setTier(val)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="collab-controls-right">
          <div className="inline-search" style={{ width: 200 }}>
            <Search size={13} color="var(--stone)" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜合作者姓名..."
              aria-label="搜索合作者姓名"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')} aria-label="清空">
                <X size={12} />
              </button>
            )}
          </div>
          <select
            className="sort-btn"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as CollabSort)}
            aria-label="排序方式"
          >
            <option value="count">按合作篇数</option>
            <option value="firstAuthor">按一作篇数</option>
            <option value="recent">按最近合作</option>
          </select>
        </div>
      </div>

      {/* Collaborator Cards */}
      {filtered.length === 0 ? (
        <div className="empty-state">没有匹配当前条件的合作者。</div>
      ) : (
        <div className="collab-list">
          {filtered.map((c, idx) => {
            const isExpanded = expandedName === c.name;
            const themeEntries = Object.entries(c.themeCounts).sort(
              (a, b) => b[1] - a[1]
            );
            return (
              <article
                key={c.name}
                className={`collab-card ${isExpanded ? 'is-open' : ''}`}
              >
                <button
                  type="button"
                  className="collab-card-head"
                  onClick={() => setExpandedName(isExpanded ? null : c.name)}
                  aria-expanded={isExpanded}
                >
                  <div className="collab-card-left">
                    <span className="collab-rank">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div className="collab-name-row">
                        <span className="collab-name">{c.name}</span>
                        {c.papers.length >= 8 && (
                          <span className="collab-badge core">核心高频</span>
                        )}
                        {c.firstAuthorCount > 0 && (
                          <span className="collab-badge lead">
                            一作 {c.firstAuthorCount} 篇
                          </span>
                        )}
                      </div>
                      <div className="collab-span">
                        合作时间：{c.firstDate}
                        {c.firstDate !== c.lastDate ? ` → ${c.lastDate}` : ''}
                        {' · '}主攻方向：{THEME_MAP[c.topTheme]?.label}
                      </div>
                    </div>
                  </div>

                  <div className="collab-card-right">
                    <div className="collab-count-box">
                      <span className="collab-count-num">{c.papers.length}</span>
                      <span className="collab-count-unit">篇</span>
                    </div>
                    {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </div>
                </button>

                {/* Stacked topic distribution bar */}
                <div className="collab-bar-wrap">
                  <div className="collab-stacked-bar" aria-label="合作课题分布">
                    {themeEntries.map(([tid, cnt]) => (
                      <div
                        key={tid}
                        className="collab-bar-seg"
                        style={{
                          width: `${(cnt / c.papers.length) * 100}%`,
                          background: THEME_COLORS[tid as ThemeId] || '#656561',
                        }}
                        title={`${THEME_MAP[tid]?.label || tid}：${cnt} 篇`}
                      />
                    ))}
                  </div>
                  <div className="collab-topic-tags">
                    {themeEntries.map(([tid, cnt]) => (
                      <span key={tid} className="collab-topic-tag">
                        <span
                          className="legend-dot"
                          style={{ background: THEME_COLORS[tid as ThemeId] || '#656561' }}
                        />
                        {THEME_MAP[tid]?.label || tid} ×{cnt}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Expanded co-authored papers */}
                {isExpanded && (
                  <div className="collab-papers">
                    <div className="collab-papers-head">
                      <Users size={12} /> 与 {c.name} 共同署名的 {c.papers.length} 篇作品
                    </div>
                    {c.papers.map((p) => {
                      const note = notesById[p.id];
                      const isFirst =
                        normalizeAuthor(p.authors[0] || '').toLowerCase() ===
                        c.name.toLowerCase();
                      const t = note?.theme ? THEME_MAP[note.theme] : null;
                      return (
                        <div key={p.id} className="collab-paper-row">
                          <div style={{ minWidth: 0 }}>
                            <div className="collab-paper-meta">
                              <span className="meta-date">{p.date}</span>
                              <span className="meta-id">arXiv:{p.id}</span>
                              <span
                                className={`meta-venue ${
                                  p.venue.startsWith('预印本') ? 'preprint' : ''
                                }`}
                              >
                                {p.venue}
                              </span>
                              {t && <span className="meta-theme">{t.label}</span>}
                              {isFirst && (
                                <span className="collab-badge lead">该合作者一作</span>
                              )}
                            </div>
                            <button
                              type="button"
                              className="collab-paper-title"
                              onClick={() => onOpenReader(p.id, 'notes')}
                            >
                              <HighlightText
                                text={note?.titleZh || p.title}
                                enabled={false}
                              />
                            </button>
                          </div>

                          <div className="card-links" style={{ flexShrink: 0 }}>
                            <button
                              type="button"
                              className="action-btn primary"
                              onClick={() => onOpenReader(p.id, 'notes')}
                            >
                              <BookOpen size={12} /> 精读
                            </button>
                            <button
                              type="button"
                              className="action-btn"
                              onClick={() => onOpenReader(p.id, 'pdf-zh')}
                            >
                              <Languages size={12} /> 译文
                            </button>
                            <a
                              href={p.sourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="action-btn"
                            >
                              arXiv <ExternalLink size={11} />
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
