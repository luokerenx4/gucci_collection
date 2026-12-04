import {
  BookOpen,
  Compass,
  FileText,
  Layers,
  Search,
  Users,
  X,
} from 'lucide-react';
import { SECTIONS, THEMES } from '../data/catalogMeta';
import type { ReadFilter, RoleFilter, ThemeId, ViewMode } from '../types';

interface SidebarIndexProps {
  viewMode: ViewMode;
  onViewModeChange: (m: ViewMode) => void;
  selectedSection: string | null;
  onSelectSection: (s: string | null) => void;
  selectedTheme: ThemeId | null;
  onSelectTheme: (t: ThemeId | null) => void;
  roleFilter: RoleFilter;
  onRoleFilterChange: (r: RoleFilter) => void;
  readFilter: ReadFilter;
  onReadFilterChange: (r: ReadFilter) => void;
  sectionCounts: Record<string, number>;
  themeCounts: Record<string, number>;
  readCount: number;
  totalPapers: number;
  starredCount: number;
  onOpenCommandSearch: () => void;
  onResetAll: () => void;
  hasActiveFilters: boolean;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function SidebarIndex({
  viewMode,
  onViewModeChange,
  selectedSection,
  onSelectSection,
  selectedTheme,
  onSelectTheme,
  roleFilter,
  onRoleFilterChange,
  readFilter,
  onReadFilterChange,
  sectionCounts,
  themeCounts,
  readCount,
  totalPapers,
  starredCount,
  onOpenCommandSearch,
  onResetAll,
  hasActiveFilters,
  mobileOpen = false,
  onCloseMobile,
}: SidebarIndexProps) {
  const pct = totalPapers > 0 ? Math.round((readCount / totalPapers) * 100) : 0;

  return (
    <>
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        className={`sidebar scroller ${mobileOpen ? 'is-mobile-open' : ''}`}
        aria-label="多维作品索引"
      >
        <div className="sidebar-head">
          <div className="sidebar-brand-row">
            <div className="brand-lockup">
              <img src="/brand/mark-small-reversed.svg" alt="ArkEvo" className="brand-mark" />
              <span className="brand-tag">ARCHIVE // EDITION</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="archive-edition">2026.11</span>
              {onCloseMobile && (
                <button
                  type="button"
                  className="sidebar-mobile-close"
                  onClick={onCloseMobile}
                  aria-label="收起索引栏"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </div>
        <h2 className="sidebar-title">宋勰睿作品集</h2>
        <p className="sidebar-subtitle">XIERUI SONG · QI GU (47+2)</p>
      </div>

      <button
        type="button"
        className="search-trigger"
        onClick={onOpenCommandSearch}
        aria-label="打开全局检索"
      >
        <span className="search-trigger-left">
          <Search size={14} />
          <span>检索论文、作者、arXiv...</span>
        </span>
        <span className="kbd-badge">⌘K</span>
      </button>

      {/* View Switcher */}
      <div className="sidebar-section">
        <div className="sidebar-label">
          <span>阅读视图 / VIEW</span>
          {hasActiveFilters && (
            <button type="button" className="sidebar-reset-btn" onClick={onResetAll}>
              重置筛选
            </button>
          )}
        </div>
        <div className="view-nav">
          <button
            type="button"
            className={`view-btn ${viewMode === 'timeline' ? 'active' : ''}`}
            onClick={() => onViewModeChange('timeline')}
          >
            <BookOpen size={13} /> 时间脉络
          </button>
          <button
            type="button"
            className={`view-btn ${viewMode === 'themes' ? 'active' : ''}`}
            onClick={() => onViewModeChange('themes')}
          >
            <Layers size={13} /> 主题图谱
          </button>
          <button
            type="button"
            className={`view-btn ${viewMode === 'tracks' ? 'active' : ''}`}
            onClick={() => onViewModeChange('tracks')}
          >
            <Compass size={13} /> 合读路线
          </button>
          <button
            type="button"
            className={`view-btn ${viewMode === 'collaborators' ? 'active' : ''}`}
            onClick={() => onViewModeChange('collaborators')}
          >
            <Users size={13} /> 合作图谱
          </button>
          <button
            type="button"
            className={`view-btn view-btn-full ${viewMode === 'notes' ? 'active' : ''}`}
            onClick={() => onViewModeChange('notes')}
          >
            <FileText size={13} /> 编目考据与会议口径
          </button>
        </div>
      </div>

      {/* Role & Status Filters */}
      <div className="sidebar-section">
        <div className="sidebar-label">
          <span>署名角色 / ROLE</span>
        </div>
        <div className="chip-row">
          {(
            [
              ['all', '全部'],
              ['lead-or-corr', '负责人/通讯'],
              ['top3', '前三作者'],
              ['report', '技术报告'],
            ] as [RoleFilter, string][]
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              className={`filter-chip ${roleFilter === val ? 'active' : ''}`}
              onClick={() => onRoleFilterChange(val)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="sidebar-label" style={{ marginTop: 12 }}>
          <span>研读状态 / STATUS</span>
        </div>
        <div className="chip-row">
          {(
            [
              ['all', '全部'],
              ['unread', '未读'],
              ['read', `已读 (${readCount})`],
              ['starred', `收藏 (${starredCount})`],
            ] as [ReadFilter, string][]
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              className={`filter-chip ${readFilter === val ? 'active' : ''}`}
              onClick={() => onReadFilterChange(val)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Era Index */}
      <div className="sidebar-section">
        <div className="sidebar-label">
          <span>时间分期 / ERAS</span>
        </div>
        <div className="index-list">
          {SECTIONS.map((sec) => {
            const active = selectedSection === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                className={`index-item ${active ? 'active' : ''}`}
                onClick={() => {
                  onSelectSection(active ? null : sec.id);
                  if (viewMode === 'tracks' || viewMode === 'notes' || viewMode === 'collaborators') {
                    onViewModeChange('timeline');
                  }
                }}
                title={sec.id}
              >
                <span className="index-item-left">
                  <span className="index-code">{sec.code}</span>
                  <span className="index-name">{sec.shortLabel}</span>
                </span>
                <span className="index-count">{sectionCounts[sec.id] || 0}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Theme Index */}
      <div className="sidebar-section">
        <div className="sidebar-label">
          <span>研究主题 / THEMES</span>
        </div>
        <div className="index-list">
          {THEMES.map((theme) => {
            const active = selectedTheme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                className={`index-item ${active ? 'active' : ''}`}
                onClick={() => {
                  onSelectTheme(active ? null : theme.id);
                  if (viewMode === 'tracks' || viewMode === 'notes' || viewMode === 'collaborators') {
                    onViewModeChange('themes');
                  }
                }}
                title={theme.description}
              >
                <span className="index-item-left">
                  <span className="index-code">{theme.code}</span>
                  <span className="index-name">{theme.label}</span>
                </span>
                <span className="index-count">{themeCounts[theme.id] || 0}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Reading Progress */}
      <div className="progress-box">
        <div className="progress-head">
          <span className="progress-label">READING PROGRESS</span>
          <span className="progress-num">
            {readCount} / {totalPapers} ({pct}%)
          </span>
        </div>
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </aside>
    </>
  );
}
