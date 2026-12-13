export const inputClass =
  "w-full rounded-lg border border-ink/20 bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink/50 transition-colors focus:border-indigo focus:outline-none";

const BUTTON_VARIANTS = {
  primary:
    "bg-indigo text-white hover:bg-indigo/90 disabled:bg-indigo/45 disabled:text-white",
  secondary:
    "border border-ink/25 bg-white text-ink hover:bg-paper disabled:opacity-50",
  danger:
    "bg-coral-text text-white hover:bg-coral disabled:bg-coral-text/45 disabled:text-white",
  ghost:
    "text-ink/80 hover:bg-ink/5 hover:text-ink disabled:opacity-50",
};

export function Button({
  variant = "primary",
  type = "button",
  className = "",
  children,
  ...props
}) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed ${BUTTON_VARIANTS[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Field({ id, label, hint, error, children }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {hint && !error ? (
        <p id={`${id}-hint`} className="text-xs text-ink/70">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-xs font-medium text-coral-text">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function ErrorNote({ message, className = "" }) {
  if (!message) {
    return null;
  }
  return (
    <div
      role="alert"
      className={`rounded-lg border border-coral/35 bg-coral/8 px-3.5 py-2.5 text-sm font-medium text-coral-text ${className}`}
    >
      {message}
    </div>
  );
}

export function Spinner({ label = "Loading..." }) {
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-3 py-12 text-sm font-medium text-ink/75"
    >
      <span
        aria-hidden="true"
        className="h-5 w-5 animate-spin rounded-full border-2 border-indigo/25 border-t-indigo"
      />
      <span>{label}</span>
    </div>
  );
}

export function EmptyState({ title, description, action = null }) {
  return (
    <div className="rounded-2xl border border-ink/12 bg-white px-6 py-12 text-center">
      <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
      {description ? (
        <p className="mx-auto mt-1.5 max-w-md text-sm text-ink/75">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
