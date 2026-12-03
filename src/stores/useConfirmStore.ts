import { create } from 'zustand';

export type ConfirmVariant = 'info' | 'warning' | 'danger';

export interface ConfirmSummaryItem {
  label: string;
  value: string | number;
  tone?: 'neutral' | 'success' | 'warning' | 'danger';
}

export interface ConfirmOptions {
  title: string;
  description: string;
  variant?: ConfirmVariant;
  confirmText?: string;
  cancelText?: string;
  summaryItems?: ConfirmSummaryItem[];
  preventBackdropClose?: boolean;
}

interface ActiveConfirm extends ConfirmOptions {
  resolve: (accepted: boolean) => void;
}

interface ConfirmState {
  active: ActiveConfirm | null;
  open: (options: ConfirmOptions) => Promise<boolean>;
  respond: (accepted: boolean) => void;
}

export const useConfirmStore = create<ConfirmState>((set, get) => ({
  active: null,
  open: (options) => {
    const current = get().active;
    if (current) {
      current.resolve(false);
    }
    return new Promise<boolean>((resolve) => {
      set({
        active: {
          variant: 'info',
          confirmText: 'Konfirmasi',
          cancelText: 'Batal',
          ...options,
          resolve,
        },
      });
    });
  },
  respond: (accepted) => {
    const current = get().active;
    if (!current) return;
    set({ active: null });
    current.resolve(accepted);
  },
}));

export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  return useConfirmStore.getState().open(options);
}
