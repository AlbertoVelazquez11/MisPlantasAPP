import { reactive } from 'vue';

export type ToastKind = 'success' | 'error' | 'info';

export interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}

let nextId = 1;

// Module-level singleton: every component reading `toasts` observes the same
// ephemeral queue, so a single <ToastHost /> can render them app-wide.
const toasts = reactive<ToastItem[]>([]);

export function useToast() {
  function dismiss(id: number) {
    const index = toasts.findIndex((t) => t.id === id);
    if (index >= 0) toasts.splice(index, 1);
  }

  function push(kind: ToastKind, message: string, duration = 3000) {
    const id = nextId++;
    toasts.push({ id, kind, message });
    if (duration > 0) {
      setTimeout(() => dismiss(id), duration);
    }
  }

  return {
    toasts,
    success: (message: string, duration?: number) => push('success', message, duration),
    error: (message: string, duration?: number) => push('error', message, duration),
    info: (message: string, duration?: number) => push('info', message, duration),
    dismiss,
  };
}
