import { useState, useEffect } from "react";
import api from "../../api/axios";
import { ClipboardList, Download, Pencil, Check, X, FileSpreadsheet } from "lucide-react";

export default function AttendanceLogs() {
  const [records, setRecords] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [classFilter, setClassFilter] = useState("");
  const [dateFilter, setDateFilter] = useState(new Date().toISOString().split("T")[0]);
  const [editingId, setEditingId] = useState(null);
  const [editStatus, setEditStatus] = useState("");

  useEffect(() => { api.get("/classes").then((res) => setClasses(res.data)).catch(() => {}); }, []);
  useEffect(() => { loadRecords(); }, [classFilter, dateFilter]);

  const loadRecords = async () => {
    setLoading(true);
    try {
      const params = {};
      if (classFilter) params.class_id = classFilter;
      if (dateFilter) params.date_filter = dateFilter;
      const res = await api.get("/attendance", { params }); setRecords(res.data);
    } catch {} finally { setLoading(false); }
  };

  const handleEdit = async (id) => {
    try { await api.put(`/attendance/${id}`, { status: editStatus }); setEditingId(null); loadRecords(); }
    catch (err) { alert(err.response?.data?.detail || "Error"); }
  };

  const handleExport = async () => {
    try {
      const params = {};
      if (classFilter) params.class_id = classFilter;
      if (dateFilter) { params.date_from = dateFilter; params.date_to = dateFilter; }
      const res = await api.get("/attendance/export", { params, responseType: "blob" });
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement("a"); a.href = url; a.download = `attendance_${dateFilter || "all"}.csv`; a.click();
      URL.revokeObjectURL(url);
    } catch { alert("Export failed"); }
  };

  return (
    <div className="space-y-8 fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <FileSpreadsheet size={14} className="text-emerald-500" />
            <span className="text-xs font-semibold text-emerald-500 uppercase tracking-widest">Records</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Attendance Logs</h1>
          <p className="text-sm text-slate-500 mt-1">View and manage attendance records</p>
        </div>
        <button onClick={handleExport} className="btn-primary" style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}>
          <Download size={16} /> Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="input w-auto" />
        <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className="input w-auto min-w-[180px]">
          <option value="">All Classes</option>
          {classes.map((cls) => <option key={cls.id} value={cls.id}>{cls.name} - {cls.section}</option>)}
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-16">
          <div className="relative"><div className="w-10 h-10 border-2 border-emerald-500/20 rounded-full" /><div className="absolute inset-0 w-10 h-10 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" /></div>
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
                <th>Student</th><th>ID</th><th>Class</th><th>Date</th><th>Time</th><th>Status</th><th>Confidence</th><th className="text-right">Actions</th>
              </tr></thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.id}>
                    <td className="font-semibold text-white">{r.student_name}</td>
                    <td><span className="font-mono text-slate-400 text-xs">{r.student_sid}</span></td>
                    <td className="text-slate-400 text-xs">{r.class_name}</td>
                    <td className="text-slate-400 text-xs">{r.date}</td>
                    <td className="text-slate-400 text-xs">{r.timestamp ? new Date(r.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "-"}</td>
                    <td>
                      {editingId === r.id ? (
                        <select value={editStatus} onChange={(e) => setEditStatus(e.target.value)} className="input py-1.5 text-xs w-24">
                          <option value="present">Present</option><option value="absent">Absent</option><option value="late">Late</option>
                        </select>
                      ) : (
                        <span className={`badge ${r.status === "present" ? "badge-emerald" : r.status === "late" ? "badge-amber" : "badge-rose"}`}>
                          {r.status}
                        </span>
                      )}
                    </td>
                    <td className="text-slate-400 text-xs font-mono">{r.confidence ? `${r.confidence.toFixed(1)}%` : "-"}</td>
                    <td className="text-right">
                      {editingId === r.id ? (
                        <div className="flex gap-1 justify-end">
                          <button onClick={() => handleEdit(r.id)} className="p-1.5 rounded-lg hover:bg-emerald-500/10 text-emerald-400"><Check size={14} /></button>
                          <button onClick={() => setEditingId(null)} className="p-1.5 rounded-lg hover:bg-red-500/10 text-red-400"><X size={14} /></button>
                        </div>
                      ) : (
                        <button onClick={() => { setEditingId(r.id); setEditStatus(r.status); }} className="p-2 rounded-lg hover:bg-white/5 text-slate-600 hover:text-white transition-colors">
                          <Pencil size={13} />
                        </button>
                      )}
                    </td>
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
