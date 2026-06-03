import { useState, useEffect } from "react";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import { History, ClipboardList } from "lucide-react";

export default function AttendanceHistory() {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState("");

  useEffect(() => { loadRecords(); }, [dateFilter]);

  const loadRecords = async () => {
    setLoading(true);
    try {
      const params = {};
      if (user?.class_id) params.class_id = user.class_id;
      if (dateFilter) params.date_filter = dateFilter;
      const res = await api.get("/attendance", { params }); setRecords(res.data);
    } catch {} finally { setLoading(false); }
  };

  return (
    <div className="space-y-8 fade-in">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <History size={14} className="text-violet-500" />
          <span className="text-xs font-semibold text-violet-500 uppercase tracking-widest">Records</span>
        </div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Attendance History</h1>
        <p className="text-sm text-slate-500 mt-1">View attendance records for your class (read-only)</p>
      </div>

      <div className="flex gap-3">
        <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="input w-auto" />
        {dateFilter && (
          <button onClick={() => setDateFilter("")} className="btn-ghost text-xs">Clear</button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="relative"><div className="w-10 h-10 border-2 border-violet-500/20 rounded-full" /><div className="absolute inset-0 w-10 h-10 border-2 border-violet-400 border-t-transparent rounded-full animate-spin" /></div>
        </div>
      ) : records.length === 0 ? (
        <div className="glass-card p-16 text-center">
          <ClipboardList size={40} className="text-slate-700 mx-auto mb-4" />
          <p className="text-slate-500 font-medium">No attendance records found</p>
        </div>
      ) : (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr>
                <th>Student</th><th>ID</th><th>Date</th><th>Time</th><th>Status</th><th>Override Reason</th><th>Confidence</th>
              </tr></thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.id}>
                    <td className="font-semibold text-white">{r.student_name}</td>
                    <td><span className="font-mono text-slate-400 text-xs">{r.student_sid}</span></td>
                    <td className="text-slate-400 text-xs">{r.date}</td>
                    <td className="text-slate-400 text-xs">{r.timestamp ? new Date(r.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "-"}</td>
                    <td>
                      <span className={`badge ${r.status === "present" ? "badge-emerald" : r.status === "late" ? "badge-amber" : "badge-rose"}`}>
                        {r.status}
                      </span>
                    </td>
                    <td className="text-slate-200 text-[10px] max-w-[150px] truncate italic">{r.edit_reason || "-"}</td>
                    <td className="text-slate-400 text-xs font-mono">{r.confidence ? `${r.confidence.toFixed(1)}%` : "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
