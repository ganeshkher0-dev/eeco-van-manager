import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  ReactNode,
} from 'react';

export type ToastVariant = 'success' | 'error';

export interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
  persistent: boolean;
}

export interface ToastApi {
  /** Show a short-lived success toast (e.g. "Saved"). */
  success(message: string): void;
  /** Show an error toast; pass persistent for storage failures that need action. */
  error(message: string, options?: { persistent?: boolean }): void;
  dismiss(id: number): void;
}

const SUCCESS_DURATION_MS = 2500;
const ERROR_DURATION_MS = 5000;

const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}

/**
 * Global toast provider for save/error feedback. Success and default error
 * toasts auto-dismiss; persistent error toasts (storage failures) stay until
 * explicitly dismissed, per the error handling design.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (message: string, variant: ToastVariant, persistent: boolean) => {
      const id = nextId.current++;
      setToasts((current) => [...current.slice(-2), { id, message, variant, persistent }]);
      if (!persistent) {
        const duration = variant === 'success' ? SUCCESS_DURATION_MS : ERROR_DURATION_MS;
        window.setTimeout(() => dismiss(id), duration);
      }
    },
    [dismiss],
  );

  const api = useMemo<ToastApi>(
    () => ({
      success: (message: string) => push(message, 'success', false),
      error: (message: string, options?: { persistent?: boolean }) =>
        push(message, 'error', options?.persistent === true),
      dismiss,
    }),
    [dismiss, push],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

function ToastViewport({ toasts, onDismiss }: { toasts: ToastItem[]; onDismiss: (id: number) => void }) {
  if (toasts.length === 0) return null;
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4"
      role="status"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex w-full max-w-sm items-start gap-2 rounded-2xl px-4 py-3 text-sm font-medium shadow-lg ${
            toast.variant === 'success'
              ? 'bg-emerald-600 text-white'
              : 'bg-red-600 text-white'
          }`}
        >
          {toast.variant === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          ) : (
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          )}
          <span className="flex-1">{toast.message}</span>
          {toast.persistent && (
            <button
              type="button"
              className="tap-target -my-2 -mr-2 rounded-xl text-white/90 hover:bg-white/20"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
