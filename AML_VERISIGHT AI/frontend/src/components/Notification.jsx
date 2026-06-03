import toast, { Toaster } from "react-hot-toast";
import { CheckCircle, AlertCircle, Info, X } from "lucide-react";

export const notify = {
  success: (msg) => toast.custom((t) => (
    <div className={`${t.visible ? 'toast-slide-in' : 'opacity-0'} max-w-md w-full glass-card border-emerald-500/20 shadow-2xl shadow-emerald-500/10 pointer-events-auto flex ring-1 ring-black ring-opacity-5 p-4`}>
      <div className="flex-1 w-0 flex items-center">
        <div className="flex-shrink-0 pt-0.5">
          <CheckCircle className="h-5 w-5 text-emerald-400" />
        </div>
        <div className="ml-3 flex-1">
          <p className="text-sm font-semibold text-white">Success</p>
          <p className="mt-1 text-xs text-slate-400">{msg}</p>
        </div>
      </div>
      <div className="ml-4 flex-shrink-0 flex">
        <button onClick={() => toast.dismiss(t.id)} className="rounded-lg inline-flex text-slate-600 hover:text-slate-400 focus:outline-none">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  ), { position: "bottom-right", duration: 4000 }),

  error: (msg) => toast.custom((t) => (
    <div className={`${t.visible ? 'toast-slide-in' : 'opacity-0'} max-w-md w-full glass-card border-red-500/20 shadow-2xl shadow-red-500/10 pointer-events-auto flex ring-1 ring-black ring-opacity-5 p-4`}>
      <div className="flex-1 w-0 flex items-center">
        <div className="flex-shrink-0 pt-0.5">
          <AlertCircle className="h-5 w-5 text-red-400" />
        </div>
        <div className="ml-3 flex-1">
          <p className="text-sm font-semibold text-white">Error</p>
          <p className="mt-1 text-xs text-slate-400">{msg}</p>
        </div>
      </div>
      <div className="ml-4 flex-shrink-0 flex">
        <button onClick={() => toast.dismiss(t.id)} className="rounded-lg inline-flex text-slate-600 hover:text-slate-400 focus:outline-none">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  ), { position: "bottom-right", duration: 5000 }),

  info: (msg) => toast.custom((t) => (
    <div className={`${t.visible ? 'toast-slide-in' : 'opacity-0'} max-w-md w-full glass-card border-cyan-500/20 shadow-2xl shadow-cyan-500/10 pointer-events-auto flex ring-1 ring-black ring-opacity-5 p-4`}>
      <div className="flex-1 w-0 flex items-center">
        <div className="flex-shrink-0 pt-0.5">
          <Info className="h-5 w-5 text-cyan-400" />
        </div>
        <div className="ml-3 flex-1">
          <p className="text-sm font-semibold text-white">Information</p>
          <p className="mt-1 text-xs text-slate-400">{msg}</p>
        </div>
      </div>
      <div className="ml-4 flex-shrink-0 flex">
        <button onClick={() => toast.dismiss(t.id)} className="rounded-lg inline-flex text-slate-600 hover:text-slate-400 focus:outline-none">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  ), { position: "bottom-right", duration: 4000 }),
};

export default function NotificationProvider() {
  return (
    <Toaster
      position="bottom-right"
      toastOptions={{
        className: 'bg-transparent shadow-none',
        style: { background: 'transparent' }
      }}
    />
  );
}
