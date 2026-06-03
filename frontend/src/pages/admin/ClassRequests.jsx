import { useState, useEffect } from "react";
import api from "../../api/axios";
import { Check, X, Bell, ShieldCheck, ShieldX, Clock, Undo2, Shield } from "lucide-react";

export default function ClassRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("pending");

  useEffect(() => { loadRequests(); }, [tab]);

  const loadRequests = async () => {
    setLoading(true);
    try { const res = await api.get("/class-requests", { params: { status_filter: tab === "all" ? undefined : tab } }); setRequests(res.data); }
    catch {} finally { setLoading(false); }
  };

  const handleAction = async (id, action) => {
    try { await api.put(`/class-requests/${id}/${action}`); loadRequests(); }
    catch (err) { alert(err.response?.data?.detail || "Error"); }
  };

  const tabs = [
    { key: "pending", label: "Pending", icon: Clock, count: null },
    { key: "approved", label: "Approved", icon: ShieldCheck },
    { key: "rejected", label: "Rejected", icon: ShieldX },
  ];

  return (
    <div className="space-y-8 fade-in">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Shield size={14} className="text-amber-500" />
          <span className="text-xs font-semibold text-amber-500 uppercase tracking-widest">Access Control</span>
        </div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Class Access Requests</h1>
        <p className="text-sm text-slate-500 mt-1">Approve or reject faculty class access</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-xl" style={{ background: "rgba(255,255,255,0.02)" }}>
        {tabs.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold transition-all duration-200
              ${tab === t.key ? "bg-white/[0.06] text-white shadow-sm" : "text-slate-500 hover:text-slate-300"}`}>
            <t.icon size={14} /> {t.label}
          </button>
        ))}
      </div>

      {/* Requests */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="relative"><div className="w-10 h-10 border-2 border-amber-500/20 rounded-full" /><div className="absolute inset-0 w-10 h-10 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" /></div>
        </div>
      ) : requests.length === 0 ? (
        <div className="glass-card p-16 text-center">
          <Bell size={40} className="text-slate-700 mx-auto mb-4" />
          <p className="text-slate-500 font-medium">No {tab} requests</p>
        </div>
      ) : (
        <div className="space-y-2 stagger-children">
          {requests.map((req) => (
            <div key={req.id} className="glass-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500/15 to-purple-500/15 border border-violet-500/10 flex items-center justify-center text-sm font-bold text-violet-400">
                  {req.username?.[0]?.toUpperCase()}
                </div>
                <div>
                  <p className="font-semibold text-white text-sm">{req.username}</p>
                  <p className="text-xs text-slate-500">
                    Requesting <span className="text-cyan-400 font-medium">{req.class_name} - {req.class_section}</span>
                  </p>
                  {req.requested_at && (
                    <p className="text-[10px] text-slate-700 mt-0.5">
                      {new Date(req.requested_at).toLocaleDateString()} at {new Date(req.requested_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <span className={`badge ${req.status === "pending" ? "badge-amber" : req.status === "approved" ? "badge-emerald" : "badge-rose"}`}>
                  {req.status}
                </span>
                {req.status === "pending" && (
                  <>
                    <button onClick={() => handleAction(req.id, "approve")}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/8 border border-emerald-500/15 text-emerald-400 text-xs font-semibold hover:bg-emerald-500/15 transition-all">
                      <Check size={12} /> Approve
                    </button>
                    <button onClick={() => handleAction(req.id, "reject")}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/8 border border-red-500/15 text-red-400 text-xs font-semibold hover:bg-red-500/15 transition-all">
                      <X size={12} /> Reject
                    </button>
                  </>
                )}
                {req.status === "approved" && (
                  <button onClick={() => handleAction(req.id, "revoke")}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/8 border border-amber-500/15 text-amber-400 text-xs font-semibold hover:bg-amber-500/15 transition-all">
                    <Undo2 size={12} /> Revoke
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
