export interface ExternalLink {
  label: string;
  url: string;
}

export interface Paper {
  id: string;
  title: string;
  date: string;
  datePrecision: 'day' | 'month';
  dateBasis: string;
  section: string;
  venue: string;
  roleZh: string;
  authors: string[];
  summaryZh: string;
  abstractEn: string;
  arxivDate: string;
  sourceUrl: string;
  pdfUrl: string;
  pdfPath: string;
  pages: number;
  bytes: number;
  sha256: string;
  links?: ExternalLink[];
}

export interface EventItem {
  id: string;
  title: string;
  type: string;
  date: string;
  participants: string;
  summaryZh: string;
  links: ExternalLink[];
}

export interface TimelineEntry {
  id: string;
  type: 'paper' | 'event';
  date: string;
  title: string;
  section?: string;
}

export type ThemeId =
  | 'rl-value'
  | 'memory-context'
  | 'skill-evolution'
  | 'env-eval-robustness'
  | 'harness-rsi'
  | 'openworld-embodied'
  | 'foundation-early';

export interface MethodStep {
  step: string;
  detail: string;
}

export interface DeepNote {
  id: string;
  titleZh: string;
  abstractZh: string;
  theme: ThemeId;
  keywords: string[];
  coreProblem: string;
  methodBreakdown: MethodStep[];
  keyResults: string[];
  lineage: string;
  relatedIds: string[];
}

export interface TranslationSection {
  heading: string;
  pageHint: number;
  paragraphs: string[];
}

export interface PaperTranslation {
  id: string;
  titleZh: string;
  takeaways: string[];
  bodyPages?: number;
  fullText?: boolean;
  sections: TranslationSection[];
}

export type ViewMode = 'timeline' | 'themes' | 'tracks' | 'collaborators' | 'notes';
export type RoleFilter = 'all' | 'lead-or-corr' | 'top3' | 'report';
export type ReadFilter = 'all' | 'unread' | 'read' | 'starred';

export interface ThemeConfig {
  id: ThemeId;
  code: string;
  label: string;
  enLabel: string;
  description: string;
}

export interface ReadingTrack {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  question: string;
  itemIds: string[];
  sourceNote?: string;
}
