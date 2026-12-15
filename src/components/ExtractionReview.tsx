import { useState } from 'react';
import type { ExtractedItem, ItemKind, ReviewStatus, View } from '../types';
import Icon from './icons';

interface Props {
  items: ExtractedItem[];
  onReview: (id: string, status: ReviewStatus) => void;
  onEditTitle: (id: string, title: string) => void;
  onEditDetail: (id: string, detail: string) => void;
  onNavigate?: (view: View) => void;
}

const KIND_LABELS: Record<ItemKind, string> = {
  requirement: 'Requirements',
  hazard: 'Hazards',
  evidence: 'Evidence',
};

export default function ExtractionReview({ items, onReview, onEditTitle, onEditDetail, onNavigate }: Props) {
  const [filter, setFilter] = useState<ItemKind | 'all'>('all');
  const shown = items.filter((i) => filter === 'all' || i.kind === filter);

  if (items.length === 0) {
    return (
      <div>
        <h2>Extraction review</h2>
        <div className="empty-state">
          <div className="empty-icon"><Icon name="extraction" size={26} /></div>
          <h3>Nothing extracted yet</h3>
          <p>Add documents, then run extraction. Every extracted item arrives
            here with a quoted citation for your approval.</p>
          {onNavigate && (
            <button className="btn primary" onClick={() => onNavigate('documents')}>
              Go to documents
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div>
      <h2>Extraction review</h2>
      <p className="muted">
        Every extracted item is grounded in a quoted citation from its source document.
        Approve, edit or reject each item — rejected items are excluded from
        traceability, gap analysis and export.
      </p>
      <div className="tabs">
        {(['all', 'requirement', 'hazard', 'evidence'] as const).map((k) => (
          <button key={k} className={filter === k ? 'tab active' : 'tab'} onClick={() => setFilter(k)}>
            {k === 'all' ? `All (${items.length})` : `${KIND_LABELS[k]} (${items.filter((i) => i.kind === k).length})`}
          </button>
        ))}
      </div>

      {shown.map((item) => (
        <article key={item.id} className={`card item status-${item.status} ${item.status}`}>
          <div className="row-between">
            <div>
              <span className={`badge kind-${item.kind}`}>{item.kind}</span>{' '}
              <strong>{item.refId}</strong>{' '}
              <span className={`badge status-${item.status}`}>{item.status}</span>{' '}
              <span className="muted">via {item.extractedBy}</span>
            </div>
            <div className="actions">
              <button className="btn small success" onClick={() => onReview(item.id, 'approved')}>Approve</button>
              <button className="btn small danger" onClick={() => onReview(item.id, 'rejected')}>Reject</button>
              {item.status !== 'pending' && (
                <button className="btn small" onClick={() => onReview(item.id, 'pending')}>Reset</button>
              )}
            </div>
          </div>
          <input
            className="title-input"
            defaultValue={item.title}
            key={`t-${item.id}-${item.title}`}
            onBlur={(e) => { if (e.target.value !== item.title) onEditTitle(item.id, e.target.value); }}
            aria-label={`Title for ${item.refId}`}
          />
          <textarea
            rows={2}
            defaultValue={item.detail}
            key={`d-${item.id}-${item.detail}`}
            onBlur={(e) => { if (e.target.value !== item.detail) onEditDetail(item.id, e.target.value); }}
            aria-label={`Detail for ${item.refId}`}
          />
          <blockquote>
            “{item.citation}”
            <footer>— {item.sourceDocName}</footer>
          </blockquote>
        </article>
      ))}
    </div>
  );
}
