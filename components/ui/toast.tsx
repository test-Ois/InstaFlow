"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { GlassIconButton } from "./glass-button";

export type ToastTone = "success" | "error" | "info" | "warning";

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone?: ToastTone;
  durationMs?: number;
}

interface ToastContextValue {
  toast: (item: Omit<ToastItem, "id">) => void;
  dismiss: (id: string) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = React.useContext(ToastContext);
  if (!ctx) {
    return {
      toast: () => undefined,
      dismiss: () => undefined,
    };
  }
  return ctx;
}

const toneStyles: Record<ToastTone, { border: string; icon: React.ReactNode }> = {
  success: {
    border: "border-emerald-400/35",
    icon: <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />,
  },
  error: {
    border: "border-rose-400/40",
    icon: <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" aria-hidden="true" />,
  },
  warning: {
    border: "border-[#FCAF45]/40",
    icon: <AlertCircle className="h-4 w-4 text-[#FCAF45] shrink-0" aria-hidden="true" />,
  },
  info: {
    border: "border-[#E1306C]/35",
    icon: <Info className="h-4 w-4 text-[#F77737] shrink-0" aria-hidden="true" />,
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);
  const timersRef = React.useRef<Map<string, number>>(new Map());
  const prefersReducedMotion = useReducedMotion();

  const dismiss = React.useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = React.useCallback(
    (item: Omit<ToastItem, "id">) => {
      const id =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const duration = item.durationMs ?? 4200;

      setToasts((prev) => [...prev.slice(-2), { ...item, id }]);

      const timer = window.setTimeout(() => {
        dismiss(id);
      }, duration);
      timersRef.current.set(id, timer);
    },
    [dismiss]
  );

  React.useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 sm:bottom-6 sm:right-6"
      >
        <AnimatePresence initial={false}>
          {toasts.map((item) => {
            const tone = item.tone ?? "info";
            const style = toneStyles[tone];

            return (
              <motion.div
                key={item.id}
                layout={!prefersReducedMotion}
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.96 }}
                animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.96 }}
                transition={{ duration: prefersReducedMotion ? 0.01 : 0.2, ease: "easeOut" }}
                role="status"
                className={cn(
                  "pointer-events-auto liquid-glass-card flex items-start gap-3 rounded-2xl p-3.5 pr-2.5 shadow-2xl",
                  style.border
                )}
              >
                <div className="mt-0.5">{style.icon}</div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-white leading-snug">{item.title}</p>
                  {item.description && (
                    <p className="mt-0.5 text-xs text-[#A5A5AD] leading-relaxed">
                      {item.description}
                    </p>
                  )}
                </div>
                <GlassIconButton
                  size="sm"
                  aria-label="Dismiss notification"
                  onClick={() => dismiss(item.id)}
                  className="shrink-0"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </GlassIconButton>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
