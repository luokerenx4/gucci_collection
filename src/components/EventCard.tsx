import { ExternalLink, Mic } from 'lucide-react';
import type { EventItem } from '../types';

interface EventCardProps {
  event: EventItem;
}

export function EventCard({ event }: EventCardProps) {
  return (
    <article className="event-card">
      <div className="event-top">
        <span className="event-type-badge">
          <Mic size={11} style={{ marginRight: 4, verticalAlign: '-1px' }} />
          公开{event.type}
        </span>
        <span>{event.date}</span>
      </div>
      <h3 className="event-title">{event.title}</h3>
      <p className="event-participants">{event.participants}</p>
      <p className="event-summary">{event.summaryZh}</p>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {event.links.map((lk) => (
          <a
            key={lk.url}
            href={lk.url}
            target="_blank"
            rel="noreferrer"
            className="event-link-btn"
          >
            {lk.label} <ExternalLink size={12} />
          </a>
        ))}
      </div>
    </article>
  );
}
