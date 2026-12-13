import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const ToastContext = createContext(null);
const AUTO_DISMISS_MS = 4500;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());
  const nextIdRef = useRef(0);

  const dismissToast = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (message, variant = "success") => {
      nextIdRef.current += 1;
      const id = nextIdRef.current;

      setToasts((prev) => [...prev, { id, message, variant }]);

      const timer = setTimeout(() => {
        timersRef.current.delete(id);
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, AUTO_DISMISS_MS);

      timersRef.current.set(id, timer);
      return id;
    },
    []
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const value = useMemo(
    () => ({ showToast, dismissToast }),
    [showToast, dismissToast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed right-4 bottom-4 left-4 z-50 flex flex-col gap-2 sm:left-auto sm:w-96"
      >
        {toasts.map((item) => {
          const isError = item.variant === "error";
          return (
            <div
              key={item.id}
              role={isError ? "alert" : "status"}
              className={`pointer-events-auto flex items-start justify-between gap-3 rounded-xl border bg-white px-4 py-3 shadow-sm ${
                isError
                  ? "border-coral/40 text-ink"
                  : "border-teal/40 text-ink"
              }`}
            >
              <div className="flex items-start gap-2.5 text-sm font-medium">
                <span
                  aria-hidden="true"
                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                    isError ? "bg-coral" : "bg-teal"
                  }`}
                />
                <span>{item.message}</span>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(item.id)}
                aria-label="Dismiss notification"
                className="shrink-0 rounded px-1.5 py-0.5 text-xs font-medium text-ink/60 hover:bg-paper hover:text-ink"
              >
                Close
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
