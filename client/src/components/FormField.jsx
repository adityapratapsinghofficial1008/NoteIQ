export default function FormField({ label, htmlFor, hint, error, children }) {
  return (
    <div>
      {label && <label htmlFor={htmlFor} className="label">{label}</label>}
      {children}
      {hint && !error && <p className="mt-2 text-xs text-ink-muted">{hint}</p>}
      {error && <p className="error-text">{error}</p>}
    </div>
  );
}
