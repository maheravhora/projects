import { useState, useEffect } from "react";
import api from "../../api/axios";
import { GraduationCap, Plus, Trash2, Search, Upload, X, User, Database, Edit2 } from "lucide-react";

export default function Students() {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [classFilter, setClassFilter] = useState("");
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [addForm, setAddForm] = useState({ name: "", student_id: "", class_id: "" });
  const [editForm, setEditForm] = useState({ id: "", name: "", student_id: "", class_id: "" });
  const [images, setImages] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => { loadData(); }, []);
  useEffect(() => { loadStudents(); }, [classFilter]);

  const loadData = async () => {
    try { const res = await api.get("/classes"); setClasses(res.data); } catch {} loadStudents();
  };

  const loadStudents = async () => {
    try { 
      const params = classFilter ? { class_id: classFilter } : {}; 
      const res = await api.get("/students", { params }); 
      setStudents(res.data); 
    } catch (err) {
      console.error("Failed to load students:", err);
    } finally { 
      setLoading(false); 
    }
  };

  const parseError = (err) => {
    console.error("API Error Object:", err);
    const detail = err.response?.data?.detail;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail)) return detail.map(d => `${d.loc.join('.')}: ${d.msg}`).join(', ');
    return err.message || "An unexpected error occurred";
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    if (!addForm.name || !addForm.student_id || !addForm.class_id) {
      alert("Please fill in all required fields (Name, ID, Class)");
      return;
    }
    
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("name", addForm.name.trim()); 
      fd.append("student_id", addForm.student_id.trim()); 
      fd.append("class_id", addForm.class_id);
      
      if (images.length > 0) {
        images.forEach((img) => fd.append("images", img));
      }

      await api.post("/students", fd, { 
        headers: { "Content-Type": "multipart/form-data" } 
      });
      
      setShowAdd(false); 
      setAddForm({ name: "", student_id: "", class_id: "" }); 
      setImages([]); 
      loadStudents();
    } catch (err) { 
      alert(parseError(err)); 
    } finally { 
      setSubmitting(false); 
    }
  };

  const handleEditStudent = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      // 1. Update text info
      await api.put(`/students/${editForm.id}`, {
        name: editForm.name.trim(),
        student_id: editForm.student_id.trim(),
        class_id: editForm.class_id
      });
      
      // 2. If images selected, update biometrics
      if (images.length > 0) {
        const fd = new FormData();
        images.forEach((img) => fd.append("images", img));
        await api.post(`/students/${editForm.id}/images`, fd, {
          headers: { "Content-Type": "multipart/form-data" }
        });
      }

      setShowEdit(false); 
      setImages([]);
      loadStudents();
    } catch (err) { 
      alert(parseError(err)); 
    } finally { 
      setSubmitting(false); 
    }
  };

  const openEdit = (s) => {
    setEditForm({ id: s.id, name: s.name, student_id: s.student_id, class_id: s.class_id });
    setImages([]); // Reset images for new edit
    setShowEdit(true);
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this student and all their attendance records?")) return;
    try { 
      await api.delete(`/students/${id}`); 
      loadStudents(); 
    } catch (err) { 
      alert(err.response?.data?.detail || "Could not delete student"); 
    }
  };

  const filtered = students.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase()) || 
    s.student_id.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8 fade-in h-full">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Database size={14} className="text-cyan-500" />
            <span className="text-xs font-semibold text-cyan-500 uppercase tracking-widest">Registry</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Students</h1>
          <p className="text-sm text-slate-500 mt-1">Manage students and face data</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-primary"><Plus size={16} /> Add Student</button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            className="input pl-11" placeholder="Search students by name or ID..." />
        </div>
        <select value={classFilter} onChange={(e) => setClassFilter(e.target.value)} className="input w-auto min-w-[200px]">
          <option value="">All Classes</option>
          {classes.map((cls) => <option key={cls.id} value={cls.id}>{cls.name} - {cls.section}</option>)}
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex justify-center py-20">
          <div className="relative"><div className="w-10 h-10 border-2 border-cyan-500/20 rounded-full" /><div className="absolute inset-0 w-10 h-10 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" /></div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-card p-20 text-center">
          <GraduationCap size={40} className="text-slate-700 mx-auto mb-4" />
          <p className="text-slate-500 font-medium">No students found</p>
          <button onClick={() => setShowAdd(true)} className="mt-4 text-cyan-500 text-xs hover:underline">Add your first student</button>
        </div>
      ) : (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr>
                <th>Student</th><th>ID</th><th>Class</th><th>Face Data</th><th className="text-right">Actions</th>
              </tr></thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500/15 to-blue-500/15 border border-cyan-500/10 flex items-center justify-center overflow-hidden shadow-inner">
                          {s.photo_url ? <img src={s.photo_url} alt="" className="w-full h-full object-cover" />
                            : <User size={16} className="text-cyan-400" />}
                        </div>
                        <div>
                          <span className="font-bold text-white text-sm block">{s.name}</span>
                          <span className="text-[10px] text-slate-600 block uppercase tracking-tighter">Registered</span>
                        </div>
                      </div>
                    </td>
                    <td><span className="font-mono text-slate-400 text-xs bg-slate-800/50 px-2 py-1 rounded">{s.student_id}</span></td>
                    <td><span className="badge badge-violet">{s.class_name} - {s.class_section}</span></td>
                    <td>
                      {s.has_embedding
                        ? <span className="flex items-center gap-1.5 text-emerald-400 text-xs font-semibold"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" /> Enrolled</span>
                        : <span className="flex items-center gap-1.5 text-amber-500 text-xs font-semibold"><div className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Pending Data</span>}
                    </td>
                    <td className="text-right px-6">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => openEdit(s)} className="p-2.5 rounded-xl hover:bg-cyan-500/10 text-slate-500 hover:text-cyan-400 transition-all active:scale-95" title="Edit Student">
                          <Edit2 size={15} />
                        </button>
                        <button onClick={() => handleDelete(s.id)} className="p-2.5 rounded-xl hover:bg-red-500/10 text-slate-500 hover:text-red-400 transition-all active:scale-95" title="Delete Student">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Student Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="glass-card w-full max-w-xl relative shadow-2xl scale-in overflow-y-auto" style={{ maxHeight: "90vh" }}>
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-cyan-600 via-blue-500 to-cyan-600 animate-pulse" />
            
            <div className="p-8">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h3 className="text-xl font-bold text-white tracking-tight">Register New Student</h3>
                  <p className="text-xs text-slate-500 mt-1">Complete all details to initialize face recognition base</p>
                </div>
                <button onClick={() => setShowAdd(false)} className="p-2 rounded-xl hover:bg-white/5 text-slate-500 transition-colors"><X size={20} /></button>
              </div>

              <form onSubmit={handleAddStudent} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Full Student Name</label>
                    <input type="text" required value={addForm.name} onChange={(e) => setAddForm({ ...addForm, name: e.target.value })} 
                      className="input py-3" placeholder="e.g. Johnathan Doe" autoFocus />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Student ID / Roll No</label>
                    <input type="text" required value={addForm.student_id} onChange={(e) => setAddForm({ ...addForm, student_id: e.target.value })} 
                      className="input py-3" placeholder="e.g. CS2024-042" />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Assigned Class Section</label>
                  <select required value={addForm.class_id} onChange={(e) => setAddForm({ ...addForm, class_id: e.target.value })} className="input py-3">
                    <option value="">-- Choose a class from registry --</option>
                    {classes.map((cls) => <option key={cls.id} value={cls.id}>{cls.name} (Section {cls.section})</option>)}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Biometric Face Data</label>
                  <label className="flex flex-col items-center justify-center w-full h-32 rounded-2xl border-2 border-dashed border-white/5 hover:border-cyan-500/20 cursor-pointer transition-all hover:bg-cyan-500/[0.02] group">
                    <div className="bg-slate-900 w-10 h-10 rounded-full flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                      <Upload size={18} className="text-cyan-500" />
                    </div>
                    <span className="text-sm font-semibold text-slate-300">{images.length > 0 ? `${images.length} photos selected` : "Select Student Photos"}</span>
                    <span className="text-[10px] text-slate-600 mt-1">PNG, JPG up to 5MB (at least 3 photos recommended)</span>
                    <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => setImages([...e.target.files])} />
                  </label>
                  
                  {images.length > 0 && (
                    <div className="flex gap-2.5 mt-4 p-3 bg-white/[0.02] rounded-xl border border-white/5 overflow-x-auto">
                      {[...images].map((img, i) => (
                        <div key={i} className="flex-shrink-0 w-14 h-14 rounded-lg overflow-hidden border border-white/10 ring-2 ring-cyan-500/20">
                          <img src={URL.createObjectURL(img)} alt="" className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-4 flex gap-3">
                  <button type="button" onClick={() => setShowAdd(false)} className="flex-1 px-6 py-3.5 rounded-xl border border-white/5 text-slate-400 text-sm font-bold hover:bg-white/5 transition-all">Cancel</button>
                  <button type="submit" disabled={submitting} className="flex-[2] btn-primary py-3.5 shadow-[0_10px_25px_-5px_rgba(6,182,212,0.3)]">
                    {submitting ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mx-auto" />
                      : <><Plus size={18} /> Register Student</>}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit Student Modal */}
      {showEdit && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="glass-card w-full max-w-lg relative shadow-2xl scale-in overflow-y-auto" style={{ maxHeight: "90vh" }}>
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-violet-600 via-purple-500 to-violet-600" />
            <div className="p-8">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h3 className="text-xl font-bold text-white tracking-tight">Edit Student Record</h3>
                  <p className="text-xs text-slate-500 mt-1">Updates will reflect across all attendance logs</p>
                </div>
                <button onClick={() => setShowEdit(false)} className="p-2 rounded-xl hover:bg-white/5 text-slate-500 transition-colors"><X size={20} /></button>
              </div>

              <form onSubmit={handleEditStudent} className="space-y-6">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Full Name</label>
                  <input type="text" required value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} 
                    className="input py-3 focus:border-violet-500/50" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Student ID</label>
                    <input type="text" required value={editForm.student_id} onChange={(e) => setEditForm({ ...editForm, student_id: e.target.value })} 
                      className="input py-3 focus:border-violet-500/50" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest ml-1">Class</label>
                    <select required value={editForm.class_id} onChange={(e) => setEditForm({ ...editForm, class_id: e.target.value })} className="input py-3 focus:border-violet-500/50">
                      {classes.map((cls) => <option key={cls.id} value={cls.id}>{cls.name}</option>)}
                    </select>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-white/5">
                  <label className="block text-xs font-bold text-violet-400 uppercase tracking-widest ml-1">Biometric Data Enhancement</label>
                  <p className="text-[10px] text-slate-500 mb-3 ml-1">Upload new photos to improve AI recognition accuracy</p>
                  
                  <label className="flex flex-col items-center justify-center w-full h-24 rounded-2xl border border-dashed border-white/10 hover:border-violet-500/30 cursor-pointer transition-all hover:bg-violet-500/[0.02] group">
                    <Upload size={18} className="text-slate-600 mb-2 group-hover:text-violet-400 transition-colors" />
                    <span className="text-[11px] text-slate-400 font-medium">{images.length > 0 ? `${images.length} new photos selected` : "Add more photos..."}</span>
                    <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => setImages([...e.target.files])} />
                  </label>

                  {images.length > 0 && (
                    <div className="flex gap-2.5 mt-4 p-3 bg-white/[0.02] rounded-xl border border-white/5 overflow-x-auto">
                      {[...images].map((img, i) => (
                        <div key={i} className="flex-shrink-0 w-12 h-12 rounded-lg overflow-hidden border border-white/10">
                          <img src={URL.createObjectURL(img)} alt="" className="w-full h-full object-cover" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                
                <div className="pt-4 flex gap-3">
                   <button type="button" onClick={() => setShowEdit(false)} className="flex-1 px-6 py-3.5 rounded-xl border border-white/5 text-slate-400 text-sm font-bold hover:bg-white/5 transition-all">Discard</button>
                   <button type="submit" disabled={submitting} className="flex-[2] btn-primary py-3.5 bg-violet-600 hover:bg-violet-500 shadow-[0_10px_25px_-5px_rgba(139,92,246,0.3)]">
                    {submitting ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mx-auto" />
                      : <><Database size={18} /> Update Student & Photos</>}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
