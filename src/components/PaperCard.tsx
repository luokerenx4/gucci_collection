import {
  BookOpen,
  Check,
  ExternalLink,
  Languages,
  Star,
} from 'lucide-react';
import { THEME_MAP } from '../data/catalogMeta';
import type { DeepNote, Paper } from '../types';
import type { DrawerMode } from './ReaderDrawer';
import { HighlightText } from './HighlightText';

interface PaperCardProps {
  paper: Paper;
  note?: DeepNote;
  isRead: boolean;
  isStarred: boolean;
  deferred?: boolean;
  onOpenReader: (paperId: string, mode?: DrawerMode) => void;
  onToggleRead: (paperId: string) => void;
  onToggleStar: (paperId: string) => void;
}

export function PaperCard({
  paper,
  note,
  isRead,
  isStarred,
  deferred = false,
  onOpenReader,
  onToggleRead,
  onToggleStar,
}: PaperCardProps) {
  const theme = note?.theme ? THEME_MAP[note.theme] : null;
  const isPreprint = paper.venue.startsWith('预印本');
  const isKeyRole =
    paper.roleZh.includes('负责人') || paper.roleZh.includes('共同通讯');

  return (
    <article
      className={`paper-card ${deferred ? 'paper-card-deferred' : ''} ${
        isRead ? 'is-read' : ''
      } ${isStarred ? 'is-starred' : ''}`}
    >
      <div className="card-top-row">
        <div className="card-meta-left">
          <span className="meta-date">{paper.date}</span>
          <span className="meta-id">arXiv:{paper.id}</span>
          <span className={`meta-venue ${isPreprint ? 'preprint' : ''}`}>
            {paper.venue}
          </span>
          {theme && <span className="meta-theme">{theme.label}</span>}
          <span style={{ color: 'var(--mist)' }}>{paper.pages}p</span>
        </div>

        <div className="card-quick-actions">
          <button
            type="button"
            className={`icon-toggle ${isRead ? 'active-read' : ''}`}
            onClick={() => onToggleRead(paper.id)}
            title={isRead ? '取消已读' : '标记已读'}
            aria-label={isRead ? '取消已读' : '标记已读'}
          >
            <Check size={13} />
          </button>
          <button
            type="button"
            className={`icon-toggle ${isStarred ? 'active-star' : ''}`}
            onClick={() => onToggleStar(paper.id)}
            title={isStarred ? '取消收藏' : '加入收藏'}
            aria-label={isStarred ? '取消收藏' : '加入收藏'}
          >
            <Star size={13} fill={isStarred ? 'currentColor' : 'none'} />
          </button>
        </div>
      </div>

      <button
        type="button"
        className="card-title-btn"
        onClick={() => onOpenReader(paper.id, 'notes')}
      >
        <h3 className="card-title-zh">
          <HighlightText text={note?.titleZh || paper.title} enabled={false} />
        </h3>
        {note?.titleZh && (
          <p className="card-title-en">
            <HighlightText text={paper.title} enabled={false} />
          </p>
        )}
      </button>

      <p className="card-summary">{note?.coreProblem || paper.summaryZh}</p>

      {note?.keywords && note.keywords.length > 0 && (
        <div className="card-keywords">
          {note.keywords.map((kw) => (
            <span key={kw} className="kw-tag">
              {kw}
            </span>
          ))}
        </div>
      )}

      <div className="card-footer">
        <div className="card-role">
          <span className={isKeyRole ? 'role-highlight' : ''}>
            {paper.roleZh}
          </span>
        </div>

        <div className="card-links">
          <button
            type="button"
            className="action-btn primary"
            onClick={() => onOpenReader(paper.id, 'notes')}
          >
            <BookOpen size={13} /> 精读笔记
          </button>
          <button
            type="button"
            className="action-btn"
            onClick={() => onOpenReader(paper.id, 'pdf-zh')}
          >
            <Languages size={13} /> PDF + 译文
          </button>
          <a
            href={paper.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="action-btn"
          >
            arXiv <ExternalLink size={12} />
          </a>
        </div>
      </div>
    </article>
  );
}
