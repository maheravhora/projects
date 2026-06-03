import { AlertTriangle, X } from "lucide-react";

export default function ConfirmModal({ title, message, onConfirm, onCancel, confirmLabel = "Confirm", danger = false }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center modal-overlay" style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(8px)" }}>
      <div className="glass-card p-7 w-full max-w-sm mx-4 modal-content relative overflow-hidden">
        <div className={`absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent ${danger ? "via-red-500/50" : "via-cyan-500/50"} to-transparent`} />
        <div className="flex items-start gap-4">
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0
            ${danger ? "bg-red-500/10 border border-red-500/15" : "bg-cyan-500/10 border border-cyan-500/15"}`}>
            <AlertTriangle size={22} className={danger ? "text-red-400" : "text-cyan-400"} />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-white">{title}</h3>
            <p className="text-sm text-slate-400 mt-1">{message}</p>
          </div>
          <button onClick={onCancel} className="p-1 rounded-lg hover:bg-white/5 text-slate-600 flex-shrink-0"><X size={16} /></button>
        </div>
        <div className="flex justify-end gap-2 mt-6">
          <button onClick={onCancel} className="btn-ghost">Cancel</button>
          <button onClick={onConfirm} className={danger ? "btn-danger" : "btn-primary"}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
