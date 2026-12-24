import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
}

interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  ariaLabel?: string;
  icon?: ReactNode;
  surface?: 'card' | 'elevated';
  size?: 'sm' | 'md';
  className?: string;
  disabled?: boolean;
}

interface MenuCoords {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
  openUpward: boolean;
}

export function Select({
  value,
  onChange,
  options,
  placeholder = 'Pilih opsi...',
  ariaLabel,
  icon,
  surface = 'card',
  size = 'md',
  className = '',
  disabled = false,
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState<number>(-1);
  const [coords, setCoords] = useState<MenuCoords | null>(null);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const selectedIndex = options.findIndex((o) => o.value === value);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null;

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const viewportH = window.innerHeight;
    const viewportW = window.innerWidth;
    const spaceBelow = viewportH - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const desiredHeight = Math.min(264, options.length * 42 + 16);
    const openUpward = spaceBelow < Math.min(desiredHeight, 180) && spaceAbove > spaceBelow;
    const maxHeight = Math.max(120, Math.min(264, openUpward ? spaceAbove : spaceBelow));
    const menuWidth = Math.max(rect.width, 180);
    const left = Math.max(8, Math.min(rect.left, viewportW - menuWidth - 8));
    const top = openUpward ? rect.top - 6 : rect.bottom + 6;

    setCoords({ top, left, width: menuWidth, maxHeight, openUpward });
  }, [options.length]);

  useLayoutEffect(() => {
    if (!open) return;
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };

    const handleScrollOrResize = (e: Event) => {
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) {
        return;
      }
      updatePosition();
    };

    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('scroll', handleScrollOrResize, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('scroll', handleScrollOrResize, true);
    };
  }, [open, updatePosition]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setHighlightedIdx(selectedIndex >= 0 ? selectedIndex : 0);
      } else {
        setHighlightedIdx((prev) => (prev + 1) % Math.max(1, options.length));
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setHighlightedIdx(selectedIndex >= 0 ? selectedIndex : options.length - 1);
      } else {
        setHighlightedIdx((prev) => (prev - 1 + options.length) % Math.max(1, options.length));
      }
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setHighlightedIdx(selectedIndex >= 0 ? selectedIndex : 0);
      } else if (highlightedIdx >= 0 && options[highlightedIdx]) {
        onChange(options[highlightedIdx].value);
        setOpen(false);
      }
    } else if (e.key === 'Escape' && open) {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    }
  };

  const surfaceClass =
    surface === 'elevated'
      ? 'bg-white dark:bg-obs-elevated'
      : 'bg-white dark:bg-obs-card';

  const sizeClass =
    size === 'sm'
      ? 'h-9 text-xs'
      : 'h-10 text-xs sm:text-[13px]';

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          setOpen((prev) => {
            const next = !prev;
            if (next) setHighlightedIdx(selectedIndex >= 0 ? selectedIndex : 0);
            return next;
          });
        }}
        onKeyDown={handleKeyDown}
        className={`relative flex w-full items-center gap-2 rounded-[11px] border pl-3.5 pr-9 text-left font-semibold text-slate-800 shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/25 disabled:cursor-not-allowed disabled:opacity-50 dark:text-obs-text dark:shadow-none ${surfaceClass} ${sizeClass} ${
          open
            ? 'border-brand ring-2 ring-brand/20 dark:border-brand'
            : 'border-slate-900/10 hover:border-slate-900/20 dark:border-white/10 dark:hover:border-white/18'
        } ${className}`}
      >
        {icon && (
          <span className="shrink-0 text-slate-400 dark:text-obs-text-muted">{icon}</span>
        )}
        <span className={`min-w-0 flex-1 truncate ${!selectedOption ? 'text-slate-400 dark:text-obs-text-muted' : ''}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-transform duration-150 dark:text-obs-text-muted ${
            open ? 'rotate-180 text-brand dark:text-brand-tint' : ''
          }`}
        />
      </button>

      {open &&
        coords &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={{
              position: 'fixed',
              left: coords.left,
              top: coords.top,
              width: coords.width,
              maxHeight: coords.maxHeight,
              transform: coords.openUpward ? 'translateY(-100%)' : undefined,
            }}
            className="obs-overlay-shadow z-[70] overflow-y-auto rounded-[14px] border border-slate-900/10 bg-white p-1.5 shadow-xl dark:border-white/12 dark:bg-obs-card"
          >
            {options.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isHighlighted = idx === highlightedIdx;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setHighlightedIdx(idx)}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                  className={`flex w-full items-center justify-between gap-2.5 rounded-[9px] px-3 py-2 text-left text-xs transition-colors sm:text-[13px] ${
                    isSelected
                      ? 'bg-[#3B5BDB]/10 font-semibold text-brand dark:bg-[#3B5BDB]/18 dark:text-brand-tint'
                      : isHighlighted
                      ? 'bg-light-elevated font-medium text-slate-900 dark:bg-obs-elevated dark:text-obs-text'
                      : 'font-medium text-slate-700 hover:bg-light-elevated hover:text-slate-900 dark:text-obs-text-secondary dark:hover:bg-obs-elevated dark:hover:text-obs-text'
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{opt.label}</span>
                    {opt.description && (
                      <span className="mt-0.5 block truncate text-[11px] font-normal text-slate-500 dark:text-obs-text-muted">
                        {opt.description}
                      </span>
                    )}
                  </span>
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
}
