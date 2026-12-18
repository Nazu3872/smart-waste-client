"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, HelpCircle, Trash2 } from "lucide-react";
import { Spinner } from "./Skeleton";
import { cn } from "@/lib/utils";

export interface ConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "default" | "danger" | "warning";
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn>(async () => false);

export function useConfirm() {
  return useContext(ConfirmContext);
}

interface State extends ConfirmOptions {
  open: boolean;
  resolve?: (value: boolean) => void;
}

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>({ open: false, title: "" });
  const busyRef = useRef(false);

  const confirm = useCallback<ConfirmFn>((options) => {
    return new Promise<boolean>((resolve) => {
      setState({ ...options, open: true, resolve });
    });
  }, []);

  const close = (result: boolean) => {
    if (busyRef.current) return;
    state.resolve?.(result);
    setState((s) => ({ ...s, open: false, resolve: undefined }));
  };

  const tone = state.tone ?? "default";
  const Icon = tone === "danger" ? Trash2 : tone === "warning" ? AlertTriangle : HelpCircle;
  const confirmBtn =
    tone === "danger"
      ? "btn bg-red-600 text-white hover:bg-red-700 border-0"
      : tone === "warning"
        ? "btn bg-amber-500 text-[#2a1c00] hover:bg-amber-600 border-0"
        : "btn btn-primary";

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <AnimatePresence>
        {state.open ? (
          <motion.div
            className="fixed inset-0 z-[95] flex items-center justify-center bg-[#081914]/55 p-5 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) close(false);
            }}
          >
            <motion.div
              role="alertdialog"
              aria-modal="true"
              aria-label={state.title}
              className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl"
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="flex gap-4 px-6 pt-6">
                <div
                  className={cn(
                    "grid h-11 w-11 shrink-0 place-items-center rounded-2xl",
                    tone === "danger"
                      ? "bg-red-50 text-red-600"
                      : tone === "warning"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-emerald-50 text-emerald-700"
                  )}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold text-ink">{state.title}</h2>
                  {state.description ? <p className="mt-1.5 text-sm leading-relaxed text-muted">{state.description}</p> : null}
                </div>
              </div>
              <div className="mt-6 flex flex-col-reverse gap-2 border-t border-line bg-cream/60 px-6 py-4 sm:flex-row sm:justify-end">
                <button type="button" className="btn btn-ghost" onClick={() => close(false)}>
                  {state.cancelLabel || "Cancel"}
                </button>
                <button type="button" className={confirmBtn} onClick={() => close(true)} autoFocus>
                  {state.confirmLabel || "Confirm"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </ConfirmContext.Provider>
  );
}

export function InlineSpinner() {
  return <Spinner />;
}
