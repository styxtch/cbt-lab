import { create } from 'zustand';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastItem {
  id: string;
  variant: ToastVariant;
  title: string;
  description?: string;
  durationMs: number;
  action?: ToastAction;
  createdAt: number;
}

interface ToastInput {
  variant: ToastVariant;
  title: string;
  description?: string;
  durationMs?: number;
  action?: ToastAction;
}

interface ToastState {
  toasts: ToastItem[];
  push: (input: ToastInput) => string;
  dismiss: (id: string) => void;
  clear: () => void;
}

const DEFAULT_DURATION: Record<ToastVariant, number> = {
  success: 3500,
  info: 4000,
  warning: 5000,
  error: 6000,
};

const MAX_TOASTS = 3;

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: (input) => {
    const id = crypto.randomUUID();
    const item: ToastItem = {
      id,
      variant: input.variant,
      title: input.title,
      description: input.description,
      durationMs: input.durationMs ?? DEFAULT_DURATION[input.variant],
      action: input.action,
      createdAt: Date.now(),
    };
    set((state) => ({
      toasts: [...state.toasts.slice(-(MAX_TOASTS - 1)), item],
    }));
    return id;
  },
  dismiss: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
  clear: () => set({ toasts: [] }),
}));

export const toast = {
  success: (title: string, description?: string, opts?: { durationMs?: number; action?: ToastAction }) =>
    useToastStore.getState().push({ variant: 'success', title, description, ...opts }),
  info: (title: string, description?: string, opts?: { durationMs?: number; action?: ToastAction }) =>
    useToastStore.getState().push({ variant: 'info', title, description, ...opts }),
  warning: (title: string, description?: string, opts?: { durationMs?: number; action?: ToastAction }) =>
    useToastStore.getState().push({ variant: 'warning', title, description, ...opts }),
  error: (title: string, description?: string, opts?: { durationMs?: number; action?: ToastAction }) =>
    useToastStore.getState().push({ variant: 'error', title, description, ...opts }),
  dismiss: (id: string) => useToastStore.getState().dismiss(id),
};
