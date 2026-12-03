interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
}

export function Switch({ checked, onChange, label, description, disabled = false }: SwitchProps) {
  return (
    <label
      className={`flex items-center justify-between gap-3 ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      }`}
    >
      {(label || description) && (
        <div className="min-w-0">
          {label && <div className="text-sm font-medium text-slate-900 dark:text-obs-text">{label}</div>}
          {description && (
            <div className="text-xs text-slate-500 dark:text-obs-text-secondary">{description}</div>
          )}
        </div>
      )}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => !disabled && onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:focus-visible:ring-obs-accent focus-visible:ring-offset-2 dark:focus-visible:ring-offset-obs-canvas ${
          checked ? 'bg-blue-600 dark:bg-obs-accent' : 'bg-slate-200 dark:bg-obs-active'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform duration-150 ${
            checked ? 'translate-x-6 dark:bg-obs-canvas' : 'translate-x-1 dark:bg-obs-text'
          }`}
        />
      </button>
    </label>
  );
}
