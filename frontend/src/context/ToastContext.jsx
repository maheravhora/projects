import { createContext, useContext, useState, useCallback } from "react";

const ToastContext = createContext(null);

let toastId = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = "info", duration = 4000) => {
    const id = ++toastId;
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, duration);
    return id;
  }, []);

  const removeToast = useCallback(id => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const toast = {
    success: msg => addToast(msg, "success"),
    error: msg => addToast(msg, "error"),
    warning: msg => addToast(msg, "warning"),
    info: msg => addToast(msg, "info")
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}

/* ─── Toast Container & Item ──────────────────────────────────────────────── */

function ToastContainer({ toasts, removeToast }) {
  return (
    <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map(t => (
        <ToastItem key={t.id} toast={t} onClose={() => removeToast(t.id)} />
      ))}
    </div>
  );
}

function ToastItem({ toast, onClose }) {
  const config = {
    success: {
      bg: "bg-emerald-500/15 border-emerald-500/30",
      icon: "✓",
      iconBg: "bg-emerald-500/20 text-emerald-400",
      text: "text-emerald-300"
    },
    error: {
      bg: "bg-red-500/15 border-red-500/30",
      icon: "✕",
      iconBg: "bg-red-500/20 text-red-400",
      text: "text-red-300"
    },
    warning: {
      bg: "bg-amber-500/15 border-amber-500/30",
      icon: "!",
      iconBg: "bg-amber-500/20 text-amber-400",
      text: "text-amber-300"
    },
    info: {
      bg: "bg-cyan-500/15 border-cyan-500/30",
      icon: "i",
      iconBg: "bg-cyan-500/20 text-cyan-400",
      text: "text-cyan-300"
    }
  };

  const c = config[toast.type] || config.info;

  return (
    <div
      className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl border backdrop-blur-xl
        shadow-2xl shadow-black/30 toast-slide-in ${c.bg}`}
    >
      <div
        className={`w-7 h-7 rounded-lg flex items-center justify-center text-sm font-bold flex-shrink-0 ${
          c.iconBg
        }`}
      >
        {c.icon}
      </div>
      <p className={`text-sm font-medium flex-1 ${c.text}`}>{toast.message}</p>
      <button
        onClick={onClose}
        className="text-slate-500 hover:text-white transition-colors flex-shrink-0 ml-1"
      >
        ✕
      </button>
    </div>
  );
}
