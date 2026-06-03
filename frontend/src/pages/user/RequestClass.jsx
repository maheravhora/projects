import { useState, useEffect } from "react";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import { BookOpenCheck, Send, Clock, CheckCircle, XCircle, Radio } from "lucide-react";

export default function RequestClass() {
  const { user, refreshUser } = useAuth();
  const [classes, setClasses] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [classesRes, reqRes] = await Promise.all([api.get("/classes"), api.get("/class-requests/my")]);
      setClasses(classesRes.data); setMyRequests(reqRes.data);
    } catch {} finally { setLoading(false); }
  };

  const handleRequest = async (classId) => {
    setSubmitting(true);
    try { await api.post("/class-requests", { class_id: classId }); await refreshUser(); loadData(); }
    catch (err) { alert(err.response?.data?.detail || "Error sending request"); }
    finally { setSubmitting(false); }
  };

  const activeRequest = myRequests.find((r) => r.status === "pending" || r.status === "approved");
  const cfg = {
    pending:  { icon: Clock, color: "text-amber-400",   bg: "bg-amber-500/8 border-amber-500/15", label: "Pending Approval" },
    approved: { icon: CheckCircle, color: "text-emerald-400", bg: "bg-emerald-500/8 border-emerald-500/15", label: "Approved" },
    rejected: { icon: XCircle, color: "text-red-400",    bg: "bg-red-500/8 border-red-500/15", label: "Rejected" },
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="relative"><div className="w-10 h-10 border-2 border-cyan-500/20 rounded-full" /><div className="absolute inset-0 w-10 h-10 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" /></div>
    </div>
  );

  return (
    <div className="space-y-8 fade-in">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Radio size={14} className="text-cyan-500" />
          <span className="text-xs font-semibold text-cyan-500 uppercase tracking-widest">Access</span>
        </div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Request Class Access</h1>
        <p className="text-sm text-slate-500 mt-1">Select a class to request access for marking attendance</p>
      </div>

      {activeRequest && (
        <div className={`glass-card p-5 border ${cfg[activeRequest.status]?.bg}`}>
          <div className="flex items-center gap-4">
            {(() => { const Icon = cfg[activeRequest.status]?.icon; return Icon ? <Icon size={24} className={cfg[activeRequest.status]?.color} /> : null; })()}
            <div>
              <p className={`font-bold ${cfg[activeRequest.status]?.color}`}>{cfg[activeRequest.status]?.label}</p>
              <p className="text-sm text-slate-400">Current Assigned Class: <span className="text-cyan-400 font-semibold">{activeRequest.class_name} - {activeRequest.class_section}</span></p>
              {activeRequest.status === "approved" && <p className="text-xs text-emerald-400 mt-1 font-medium">You can now access Live Attendance for this class.</p>}
            </div>
          </div>
        </div>
      )}

      <div>
        <h2 className="text-lg font-bold text-white mb-4">Available Classes</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 stagger-children">
          {classes.map((cls) => {
            const hasThisReq = myRequests.find(r => r.class_id === cls.id);
            const isAssigned = user?.class_ids?.includes(cls.id);
            
            return (
              <div key={cls.id} className={`glass-card p-5 group transition-all ${isAssigned ? 'ring-1 ring-emerald-500/30 bg-emerald-500/[0.02]' : ''}`}>
                <div className="flex items-center gap-3 mb-4">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${isAssigned ? 'bg-emerald-500/10 text-emerald-400' : 'bg-cyan-500/10 text-cyan-400'}`}>
                    <BookOpenCheck size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-[15px]">{cls.name}</h3>
                    <p className="text-xs text-slate-500">Section {cls.section}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    {hasThisReq ? (
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${cfg[hasThisReq.status]?.bg} ${cfg[hasThisReq.status]?.color}`}>
                        {hasThisReq.status}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-600 font-medium">{cls.student_count || 0} students</span>
                    )}
                  </div>
                  
                  {!isAssigned && !hasThisReq && (
                    <button onClick={() => handleRequest(cls.id)} disabled={submitting} className="btn-primary text-xs py-1.5 px-3">
                      <Send size={12} /> Request
                    </button>
                  )}
                  {isAssigned && (
                    <span className="text-[10px] text-emerald-500 font-bold uppercase flex items-center gap-1">
                      <CheckCircle size={12} /> Active
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {myRequests.length > 0 && (
        <div>
          <h2 className="text-lg font-bold text-white mb-3">Request History</h2>
          <div className="space-y-2">
            {myRequests.map((req) => (
              <div key={req.id} className="glass-card p-4 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-white">{req.class_name} - {req.class_section}</p>
                  <p className="text-[10px] text-slate-600">{req.requested_at ? new Date(req.requested_at).toLocaleDateString() : ""}</p>
                </div>
                <span className={`badge ${cfg[req.status]?.bg?.includes("amber") ? "badge-amber" : cfg[req.status]?.bg?.includes("emerald") ? "badge-emerald" : "badge-rose"}`}>
                  {req.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
