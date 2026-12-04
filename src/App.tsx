import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownUp,
  ExternalLink,
  PanelLeft,
  Search,
  X,
} from 'lucide-react';
import rawDeepNotes from './data/deepNotes.json';
import {
  CATALOG_NOTES,
  READING_TRACKS,
  SECTIONS,
  THEME_MAP,
  THEMES,
} from './data/catalogMeta';
import type {
  DeepNote,
  EventItem,
  Paper,
  ReadFilter,
  RoleFilter,
  ThemeId,
  TimelineEntry,
  ViewMode,
} from './types';
import { SidebarIndex } from './components/SidebarIndex';
import { PaperCard } from './components/PaperCard';
import { EventCard } from './components/EventCard';
import { ReaderDrawer, type DrawerMode } from './components/ReaderDrawer';
import { CommandSearch } from './components/CommandSearch';
import { CollaboratorsView } from './components/CollaboratorsView';

const STORAGE_READ_KEY = 'song_collection_read_v1';
const STORAGE_STAR_KEY = 'song_collection_star_v1';

function loadSet(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed) : new Set();
  } catch {
    return new Set();
  }
}

export function App() {
  const [papers, setPapers] = useState<Paper[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [timeline, setTimeline] = useState<TimelineEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const [viewMode, setViewMode] = useState<ViewMode>('timeline');
  const [selectedSection, setSelectedSection] = useState<string | null>(null);
  const [selectedTheme, setSelectedTheme] = useState<ThemeId | null>(null);
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [readFilter, setReadFilter] = useState<ReadFilter>('all');
  const [query, setQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  const [readIds, setReadIds] = useState<Set<string>>(() => loadSet(STORAGE_READ_KEY));
  const [starredIds, setStarredIds] = useState<Set<string>>(() => loadSet(STORAGE_STAR_KEY));

  const [activePaperId, setActivePaperId] = useState<string | null>(null);
  const [drawerMode, setDrawerMode] = useState<DrawerMode>('notes');
  const [cmdOpen, setCmdOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const notesById = rawDeepNotes as Record<string, DeepNote>;

  useEffect(() => {
    Promise.all([
      fetch('/collection/papers.json').then((r) => r.json()),
      fetch('/collection/events.json').then((r) => r.json()),
      fetch('/collection/timeline.json').then((r) => r.json()),
    ])
      .then(([pData, eData, tData]) => {
        setPapers(pData);
        setEvents(eData);
        setTimeline(tData);
        setLoading(false);

        // Support deep link via #paper/<id>
        const hash = window.location.hash;
        if (hash.startsWith('#paper/')) {
          const targetId = hash.replace('#paper/', '');
          if (pData.some((item: Paper) => item.id === targetId)) {
            setActivePaperId(targetId);
          }
        }
      })
      .catch(() => setLoading(false));
  }, []);

  // Sync URL hash when opening/closing drawer
  useEffect(() => {
    if (activePaperId) {
      window.history.replaceState(null, '', `#paper/${activePaperId}`);
    } else if (window.location.hash.startsWith('#paper/')) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, [activePaperId]);

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const papersById = useMemo(
    () => Object.fromEntries(papers.map((p) => [p.id, p])),
    [papers]
  );

  const eventsById = useMemo(
    () => Object.fromEntries(events.map((e) => [e.id, e])),
    [events]
  );

  const toggleRead = (id: string) => {
    setReadIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      localStorage.setItem(STORAGE_READ_KEY, JSON.stringify([...next]));
      return next;
    });
  };

  const toggleStar = (id: string) => {
    setStarredIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      localStorage.setItem(STORAGE_STAR_KEY, JSON.stringify([...next]));
      return next;
    });
  };

  const openReader = (id: string, mode: DrawerMode = 'notes') => {
    setActivePaperId(id);
    setDrawerMode(mode);
  };

  const sectionCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of papers) {
      counts[p.section] = (counts[p.section] || 0) + 1;
    }
    return counts;
  }, [papers]);

  const themeCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of papers) {
      const t = notesById[p.id]?.theme || 'foundation-early';
      counts[t] = (counts[t] || 0) + 1;
    }
    return counts;
  }, [papers, notesById]);

  const filteredPapers = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = papers.filter((p) => {
      const note = notesById[p.id];
      if (selectedSection && p.section !== selectedSection) return false;
      if (selectedTheme && (note?.theme || 'foundation-early') !== selectedTheme) return false;

      if (roleFilter === 'lead-or-corr') {
        if (!p.roleZh.includes('负责人') && !p.roleZh.includes('共同通讯')) return false;
      } else if (roleFilter === 'top3') {
        if (!/第\s*[123]\//.test(p.roleZh)) return false;
      } else if (roleFilter === 'report') {
        if (!p.venue.includes('技术报告')) return false;
      }

      if (readFilter === 'read' && !readIds.has(p.id)) return false;
      if (readFilter === 'unread' && readIds.has(p.id)) return false;
      if (readFilter === 'starred' && !starredIds.has(p.id)) return false;

      if (q) {
        const hay = [
          p.id,
          p.title,
          p.venue,
          p.date,
          p.roleZh,
          p.summaryZh,
          p.abstractEn,
          p.authors.join(' '),
          note?.titleZh || '',
          note?.abstractZh || '',
          note?.coreProblem || '',
          ...(note?.keywords || []),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    // Preserve canonical timeline order, optionally reversed
    const orderMap = new Map(timeline.map((t, idx) => [t.id, idx]));
    list.sort((a, b) => {
      const ia = orderMap.get(a.id) ?? 0;
      const ib = orderMap.get(b.id) ?? 0;
      return sortOrder === 'asc' ? ia - ib : ib - ia;
    });
    return list;
  }, [
    papers,
    notesById,
    selectedSection,
    selectedTheme,
    roleFilter,
    readFilter,
    readIds,
    starredIds,
    query,
    timeline,
    sortOrder,
  ]);

  const hasActiveFilters = Boolean(
    selectedSection || selectedTheme || roleFilter !== 'all' || readFilter !== 'all' || query.trim()
  );

  const resetAllFilters = () => {
    setSelectedSection(null);
    setSelectedTheme(null);
    setRoleFilter('all');
    setReadFilter('all');
    setQuery('');
  };

  // Prev / Next navigation inside drawer based on current filtered list
  const activeIdx = activePaperId
    ? filteredPapers.findIndex((p) => p.id === activePaperId)
    : -1;
  const prevPaperId = activeIdx > 0 ? filteredPapers[activeIdx - 1].id : null;
  const nextPaperId =
    activeIdx >= 0 && activeIdx < filteredPapers.length - 1
      ? filteredPapers[activeIdx + 1].id
      : null;

  const deepNoteCount = Object.keys(notesById).length;
  const corrOrLeadCount = useMemo(
    () =>
      papers.filter(
        (p) => p.roleZh.includes('负责人') || p.roleZh.includes('共同通讯')
      ).length,
    [papers]
  );

  // Ordered sections for timeline view
  const orderedSections = useMemo(
    () => (sortOrder === 'desc' ? [...SECTIONS].reverse() : SECTIONS),
    [sortOrder]
  );

  return (
    <div className="app-shell">
      <SidebarIndex
        viewMode={viewMode}
        onViewModeChange={(m) => {
          setViewMode(m);
          setMobileSidebarOpen(false);
        }}
        selectedSection={selectedSection}
        onSelectSection={(s) => {
          setSelectedSection(s);
          setMobileSidebarOpen(false);
        }}
        selectedTheme={selectedTheme}
        onSelectTheme={(t) => {
          setSelectedTheme(t);
          setMobileSidebarOpen(false);
        }}
        roleFilter={roleFilter}
        onRoleFilterChange={setRoleFilter}
        readFilter={readFilter}
        onReadFilterChange={setReadFilter}
        sectionCounts={sectionCounts}
        themeCounts={themeCounts}
        readCount={readIds.size}
        totalPapers={papers.length}
        starredCount={starredIds.size}
        onOpenCommandSearch={() => {
          setMobileSidebarOpen(false);
          setCmdOpen(true);
        }}
        onResetAll={resetAllFilters}
        hasActiveFilters={hasActiveFilters}
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <main className="main-stage">
        <div className="mobile-topbar">
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setMobileSidebarOpen(true)}
            aria-label="打开多维索引栏"
          >
            <PanelLeft size={15} /> 索引与筛选
          </button>
          <span className="mobile-brand-title">宋勰睿作品集</span>
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={() => setCmdOpen(true)}
            aria-label="全局检索"
          >
            <Search size={14} /> 检索
          </button>
        </div>
        <header className="masthead">
          <span className="masthead-crosshair tl" aria-hidden="true">+</span>
          <span className="masthead-crosshair tr" aria-hidden="true">+</span>

          <div className="masthead-meta">
            <span className="masthead-badge">COMPLETE ARCHIVE</span>
            <span className="masthead-badge accent">编至 2026-11-30</span>
            <span>ANT · SEED · LONGCAT · ARKEVO</span>
          </div>

          <h1 className="masthead-title">
            宋勰睿作品集
            <span className="masthead-title-en">
              XIERUI SONG / QI GU · COLLECTED RESEARCH &amp; PUBLIC DIALOGUES
            </span>
          </h1>

          <p className="masthead-lead">
            收录 <strong>47 篇</strong>署名论文与技术报告（含全量本地 PDF 渲染、中英双语译文与逐篇精读笔记）及 <strong>2 场</strong>公开演讲与长访谈。研究脉络从蚂蚁时期的离线约束 RL 预算分配与 RAG 起步，经由字节 Seed 与美团 LongCat 推理基座，一路展开至长程记忆、技能内化与演化、异步强化学习与可自我进化的 Agent Harness，最终汇入 ArkEvo。
          </p>

          <div className="stats-strip">
            <div className="stat-cell">
              <div className="stat-value">{papers.length || 47}</div>
              <div className="stat-label">论文与技术报告（本地 PDF）</div>
            </div>
            <div className="stat-cell">
              <div className="stat-value">{corrOrLeadCount}</div>
              <div className="stat-label">模型负责人 / 共同通讯</div>
            </div>
            <div className="stat-cell">
              <div className="stat-value">{deepNoteCount || '—'}</div>
              <div className="stat-label">已完成正文精读与中文译注</div>
            </div>
            <div className="stat-cell">
              <div className="stat-value">{events.length || 2}</div>
              <div className="stat-label">公开演讲与深度访谈</div>
            </div>
          </div>
        </header>

        {/* Sticky Toolbar */}
        {(viewMode === 'timeline' || viewMode === 'themes') && (
          <div className="stage-toolbar">
            <div className="toolbar-left">
              <span className="result-count">
                当前命中 <strong>{filteredPapers.length}</strong> / {papers.length} 篇
              </span>
              {selectedSection && (
                <span className="active-pill">
                  {SECTIONS.find((s) => s.id === selectedSection)?.shortLabel}
                  <button type="button" onClick={() => setSelectedSection(null)} aria-label="清除分期筛选">
                    <X size={11} />
                  </button>
                </span>
              )}
              {selectedTheme && (
                <span className="active-pill">
                  {THEME_MAP[selectedTheme]?.label}
                  <button type="button" onClick={() => setSelectedTheme(null)} aria-label="清除主题筛选">
                    <X size={11} />
                  </button>
                </span>
              )}
              {roleFilter !== 'all' && (
                <span className="active-pill">
                  角色筛选
                  <button type="button" onClick={() => setRoleFilter('all')} aria-label="清除角色筛选">
                    <X size={11} />
                  </button>
                </span>
              )}
              {readFilter !== 'all' && (
                <span className="active-pill">
                  状态：{readFilter}
                  <button type="button" onClick={() => setReadFilter('all')} aria-label="清除状态筛选">
                    <X size={11} />
                  </button>
                </span>
              )}
            </div>

            <div className="toolbar-right">
              <div className="inline-search">
                <Search size={13} color="var(--stone)" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="过滤标题、ID、基准名..."
                  aria-label="当前列表快速过滤"
                />
                {query && (
                  <button type="button" onClick={() => setQuery('')} aria-label="清空搜索">
                    <X size={12} />
                  </button>
                )}
              </div>
              <button
                type="button"
                className="sort-btn"
                onClick={() => setSortOrder((o) => (o === 'desc' ? 'asc' : 'desc'))}
              >
                <ArrowDownUp size={12} />
                {sortOrder === 'desc' ? '最新优先' : '时间升序'}
              </button>
            </div>
          </div>
        )}

        <div className="content-body">
          {loading ? (
            <div className="empty-state">正在装载《宋勰睿作品集》档案数据...</div>
          ) : viewMode === 'timeline' ? (
            filteredPapers.length === 0 ? (
              <div className="empty-state">
                <p>当前筛选条件下没有匹配的论文。</p>
                <button type="button" className="action-btn primary" onClick={resetAllFilters}>
                  重置全部筛选
                </button>
              </div>
            ) : (
              orderedSections.map((sec) => {
                const secPapers = filteredPapers.filter((p) => p.section === sec.id);
                // Match events in Q3/Q4 when not filtering heavily
                const secEvents = !hasActiveFilters
                  ? events.filter(
                      (ev) =>
                        (sec.code === '06' && ev.id === 'event-2026-09-12') ||
                        (sec.code === '07' && ev.id === 'event-2026-10-31')
                    )
                  : [];

                if (secPapers.length === 0 && secEvents.length === 0) return null;

                return (
                  <section key={sec.id} className="group-block">
                    <div className="group-header">
                      <div>
                        <div className="group-title-wrap">
                          <span className="group-code">ERA {sec.code}</span>
                          <h2 className="group-title">{sec.id}</h2>
                        </div>
                      </div>
                      <span className="group-meta">
                        {secPapers.length} 篇论文{secEvents.length ? ` · ${secEvents.length} 场活动` : ''}
                      </span>
                    </div>

                    <div className="paper-list">
                      {secEvents.map((ev) => (
                        <EventCard key={ev.id} event={ev} />
                      ))}
                      {secPapers.map((p, idx) => (
                        <PaperCard
                          key={p.id}
                          paper={p}
                          note={notesById[p.id]}
                          isRead={readIds.has(p.id)}
                          isStarred={starredIds.has(p.id)}
                          deferred={idx > 3}
                          onOpenReader={openReader}
                          onToggleRead={toggleRead}
                          onToggleStar={toggleStar}
                        />
                      ))}
                    </div>
                  </section>
                );
              })
            )
          ) : viewMode === 'themes' ? (
            THEMES.map((theme) => {
              const tPapers = filteredPapers.filter(
                (p) => (notesById[p.id]?.theme || 'foundation-early') === theme.id
              );
              if (tPapers.length === 0) return null;
              return (
                <section key={theme.id} className="group-block">
                  <div className="group-header">
                    <div>
                      <div className="group-title-wrap">
                        <span className="group-code">{theme.code} · {theme.enLabel}</span>
                        <h2 className="group-title">{theme.label}</h2>
                      </div>
                      <p className="group-desc">{theme.description}</p>
                    </div>
                    <span className="group-meta">{tPapers.length} 篇</span>
                  </div>
                  <div className="paper-list">
                    {tPapers.map((p, idx) => (
                      <PaperCard
                        key={p.id}
                        paper={p}
                        note={notesById[p.id]}
                        isRead={readIds.has(p.id)}
                        isStarred={starredIds.has(p.id)}
                        deferred={idx > 3}
                        onOpenReader={openReader}
                        onToggleRead={toggleRead}
                        onToggleStar={toggleStar}
                      />
                    ))}
                  </div>
                </section>
              );
            })
          ) : viewMode === 'tracks' ? (
            <div>
              {READING_TRACKS.map((track) => (
                <section key={track.id} className="track-card">
                  <div className="track-head">
                    <span className="track-code">READING TRACK // {track.code}</span>
                    <h2 className="track-title">{track.title}</h2>
                    <p className="track-subtitle">{track.subtitle}</p>
                    <p className="track-question">核心追问：{track.question}</p>
                  </div>
                  <div className="track-steps">
                    {track.itemIds.map((itemId, idx) => {
                      const ev = eventsById[itemId];
                      const p = papersById[itemId];
                      return (
                        <div key={itemId} className="track-step-row">
                          <div className="track-step-num">
                            {String(idx + 1).padStart(2, '0')}
                          </div>
                          <div>
                            {ev ? (
                              <EventCard event={ev} />
                            ) : p ? (
                              <PaperCard
                                paper={p}
                                note={notesById[p.id]}
                                isRead={readIds.has(p.id)}
                                isStarred={starredIds.has(p.id)}
                                onOpenReader={openReader}
                                onToggleRead={toggleRead}
                                onToggleStar={toggleStar}
                              />
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                    {track.sourceNote && (
                      <p style={{ margin: '6px 0 0 50px', fontSize: 12, color: 'var(--stone)' }}>
                        注：{track.sourceNote}
                      </p>
                    )}
                  </div>
                </section>
              ))}
            </div>
          ) : viewMode === 'collaborators' ? (
            <CollaboratorsView
              papers={papers}
              notesById={notesById}
              onOpenReader={openReader}
            />
          ) : (
            <div>
              <div className="group-header">
                <div className="group-title-wrap">
                  <span className="group-code">CATALOG NOTES</span>
                  <h2 className="group-title">编目口径与考据注</h2>
                </div>
              </div>
              <div className="notes-grid">
                {CATALOG_NOTES.map((item) => (
                  <article key={item.title} className="note-box">
                    <h3>{item.title}</h3>
                    <p>{item.body}</p>
                    {item.links.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        {item.links.map((lk) => (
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
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      <ReaderDrawer
        paper={activePaperId ? papersById[activePaperId] || null : null}
        note={activePaperId ? notesById[activePaperId] : undefined}
        mode={drawerMode}
        onModeChange={setDrawerMode}
        onClose={() => setActivePaperId(null)}
        isRead={activePaperId ? readIds.has(activePaperId) : false}
        isStarred={activePaperId ? starredIds.has(activePaperId) : false}
        onToggleRead={toggleRead}
        onToggleStar={toggleStar}
        onSelectPaper={(id) => setActivePaperId(id)}
        papersById={papersById}
        notesById={notesById}
        prevPaperId={prevPaperId}
        nextPaperId={nextPaperId}
      />

      <CommandSearch
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        papers={papers}
        notesById={notesById}
        onSelectPaper={(id) => openReader(id, 'notes')}
      />
    </div>
  );
}
export default App;
