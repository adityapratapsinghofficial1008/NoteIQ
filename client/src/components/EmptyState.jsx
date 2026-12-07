export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="card p-10 text-center">
      {Icon && <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl border-2 border-paper-400 bg-paper-200 text-olive-700"><Icon size={26} /></div>}
      <h3 className="font-display text-2xl font-bold text-ink">{title}</h3>
      {description && <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
