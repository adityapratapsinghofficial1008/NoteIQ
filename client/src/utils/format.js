export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export function gradeTone(grade) {
  if (!grade) return 'bg-paper-200 text-ink-soft';
  if (grade.startsWith('A')) return 'bg-success-50 text-success-600 border border-success-600/20';
  if (grade.startsWith('B')) return 'bg-olive-50 text-olive-700 border border-olive-600/20';
  if (grade.startsWith('C')) return 'bg-gold-50 text-gold-600 border border-gold-600/20';
  return 'bg-danger-50 text-danger-600 border border-danger-600/20';
}
