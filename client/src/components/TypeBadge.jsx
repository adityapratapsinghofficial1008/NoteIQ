const styles = {
  SCQ: 'bg-olive-50 text-olive-700 border-olive-600/20',
  MCQ: 'bg-gold-50 text-gold-600 border-gold-600/20',
  NAT: 'bg-rust-50 text-rust-600 border-rust-600/20',
};

export default function TypeBadge({ type }) {
  return <span className={`inline-flex rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[.08em] ${styles[type] || 'bg-paper-200 text-ink-muted border-paper-400'}`}>{type}</span>;
}
