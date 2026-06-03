import { useState, useEffect } from "react";
import api from "../../api/axios";
import { Plus, Pencil, Trash2, BookOpenCheck, X, Layers, Clock, ShieldAlert } from "lucide-react";
import { notify } from "../../components/Notification";

export default function Classes() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", section: "", year: "", start_time: "09:00", late_threshold: 15 });

  useEffect(() => { loadClasses(); }, []);

  const loadClasses = async () => {
    try { const res = await api.get("/classes"); setClasses(res.data); }
    catch (err) { notify.error("Failed to load classes"); }
    finally { setLoading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) await api.put(`/classes/${editing.id}`, form);
      else await api.post("/classes", form);
      notify.success(editing ? "Class updated successfully" : "Class created successfully");
      setShowModal(false); setEditing(null); 
      setForm({ name: "", section: "", year: "", start_time: "09:00", late_threshold: 15 }); 
      loadClasses();
    } catch (err) { notify.error(err.response?.data?.detail || "Error saving class"); }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this class? All students and attendance records will be removed.")) return;
    try { await api.delete(`/classes/${id}`); notify.success("Class deleted"); loadClasses(); }
    catch (err) { notify.error(err.response?.data?.detail || "Error deleting class"); }
  };

  const openEdit = (cls) => {
    setEditing(cls); 
    setForm({ 
      name: cls.name, 
      section: cls.section, 
      year: cls.year || "", 
      start_time: cls.start_time || "09:00", 
      late_threshold: cls.late_threshold || 15 
    }); 
    setShowModal(true);
  };

  return (
    <div className="space-y-8 fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Layers size={14} className="text-violet-500" />
            <span className="text-xs font-semibold text-violet-500 uppercase tracking-widest">Management</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Classes</h1>
          <p className="text-sm text-slate-500 mt-1">Manage class sections and schedules</p>
        </div>
        <button onClick={() => { setEditing(null); setForm({ name: "", section: "", year: "", start_time: "09:00", late_threshold: 15 }); setShowModal(true); }} className="btn-primary">
          <Plus size={16} /> Add Class
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="relative">
            <div className="w-10 h-10 border-2 border-violet-500/20 rounded-full" />
            <div className="absolute inset-0 w-10 h-10 border-2 border-violet-400 border-t-transparent rounded-full animate-spin" />
          </div>
        </div>
      ) : classes.length === 0 ? (
        <div className="glass-card p-16 text-center">
          <BookOpenCheck size={40} className="text-slate-700 mx-auto mb-4" />
          <p className="text-slate-500 font-medium">No classes yet</p>
          <p className="text-xs text-slate-600 mt-1">Create your first class to get started</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 stagger-children">
          {classes.map((cls) => (
            <div key={cls.id} className="glass-card p-5 group relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-violet-500/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-violet-500/10 border border-violet-500/10 flex items-center justify-center">
                    <BookOpenCheck size={20} className="text-violet-400" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-[15px]">{cls.name}</h3>
                    <p className="text-xs text-slate-500 font-medium">Section {cls.section}</p>
                  </div>
                </div>
                <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => openEdit(cls)} className="p-2 rounded-lg hover:bg-white/5 text-slate-600 hover:text-white transition-colors">
                    <Pencil size={14} />
                  </button>
                  <button onClick={() => handleDelete(cls.id)} className="p-2 rounded-lg hover:bg-red-500/10 text-slate-600 hover:text-red-400 transition-colors">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              
              <div className="mt-4 pt-4 border-t border-white/5 grid grid-cols-2 gap-3">
                <div className="flex items-center gap-2">
                  <Clock size={12} className="text-slate-500" />
                  <span className="text-[11px] text-slate-400 font-medium">Starts: <span className="text-white font-bold">{cls.start_time}</span></span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldAlert size={12} className="text-slate-500" />
                  <span className="text-[11px] text-slate-400 font-medium">Late threshold: <span className="text-amber-400 font-bold">{cls.late_threshold}m</span></span>
                </div>
              </div>

              <div className="mt-4 flex gap-4 text-[11px] font-semibold">
                <span className="text-slate-500"><span className="text-cyan-400">{cls.student_count || 0}</span> students</span>
                <span className="text-slate-500"><span className="text-violet-400">{cls.faculty_count || 0}</span> faculty</span>
                {cls.year && <span className="text-slate-600 ml-auto">{cls.year}</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center modal-overlay" style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(8px)" }}>
          <div className="glass-card p-7 w-full max-w-md mx-4 modal-content relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-white">{editing ? "Update Schedule" : "Add New Class"}</h3>
              <button onClick={() => setShowModal(false)} className="p-1.5 rounded-lg hover:bg-white/5 text-slate-500"><X size={18} /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">Class Name</label>
                  <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="input" placeholder="e.g. Computer Science" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">Section</label>
                  <input type="text" value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })}
                    className="input" placeholder="e.g. A" required />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">Start Time</label>
                  <input type="time" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                    className="input font-mono" required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">Late Threshold (min)</label>
                  <input type="number" value={form.late_threshold} onChange={(e) => setForm({ ...form, late_threshold: parseInt(e.target.value) })}
                    className="input font-mono" placeholder="15" required />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">Year (optional)</label>
                <input type="text" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })}
                  className="input" placeholder="e.g. 2024-25" />
              </div>
              <button type="submit" className="btn-primary w-full py-3">{editing ? "Confirm Changes" : "Create Class"}</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
