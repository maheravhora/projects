import { useState, useEffect } from "react";
import api from "../../api/axios";
import { UserCog, Plus, Trash2, X, UsersRound } from "lucide-react";

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ username: "", email: "", password: "", role: "user" });

  useEffect(() => { loadUsers(); }, []);

  const loadUsers = async () => {
    try { const res = await api.get("/users"); setUsers(res.data); }
    catch {} finally { setLoading(false); }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    try { await api.post("/users", form); setShowAdd(false); setForm({ username: "", email: "", password: "", role: "user" }); loadUsers(); }
    catch (err) { alert(err.response?.data?.detail || "Error"); }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this user?")) return;
    try { await api.delete(`/users/${id}`); loadUsers(); } catch (err) { alert(err.response?.data?.detail || "Error"); }
  };

  return (
    <div className="space-y-8 fade-in">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <UsersRound size={14} className="text-violet-500" />
            <span className="text-xs font-semibold text-violet-500 uppercase tracking-widest">Administration</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">User Management</h1>
          <p className="text-sm text-slate-500 mt-1">Manage faculty and admin accounts</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="btn-secondary"><Plus size={16} /> Add User</button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="relative"><div className="w-10 h-10 border-2 border-violet-500/20 rounded-full" /><div className="absolute inset-0 w-10 h-10 border-2 border-violet-400 border-t-transparent rounded-full animate-spin" /></div>
        </div>
      ) : (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead><tr><th>User</th><th>Email</th><th>Role</th><th>Assigned Class</th><th className="text-right">Actions</th></tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold
                          ${u.role === "admin" ? "bg-amber-500/10 text-amber-400 border border-amber-500/10"
                            : "bg-cyan-500/10 text-cyan-400 border border-cyan-500/10"}`}>
                          {u.username[0].toUpperCase()}
                        </div>
                        <span className="font-semibold text-white text-sm">{u.username}</span>
                      </div>
                    </td>
                    <td className="text-slate-400 text-sm">{u.email}</td>
                    <td><span className={`badge ${u.role === "admin" ? "badge-amber" : "badge-cyan"}`}>{u.role}</span></td>
                    <td className="text-sm text-slate-400">
                      {u.class_names && u.class_names.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {u.class_names.map((name, i) => (
                            <span key={i} className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-300 border border-white/5">
                              {name}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-700">---</span>
                      )}
                    </td>
                    <td className="text-right">
                      <button onClick={() => handleDelete(u.id)} className="p-2 rounded-lg hover:bg-red-500/10 text-slate-600 hover:text-red-400 transition-colors">
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add User Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center modal-overlay" style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(8px)" }}>
          <div className="glass-card p-7 w-full max-w-md mx-4 modal-content relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-violet-500/50 to-transparent" />
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-bold text-white">Add New User</h3>
              <button onClick={() => setShowAdd(false)} className="p-1.5 rounded-lg hover:bg-white/5 text-slate-500"><X size={18} /></button>
            </div>
            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">Username</label>
                <input type="text" required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className="input" placeholder="Username" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">Email</label>
                <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input" placeholder="email@example.com" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">Password</label>
                <input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input" placeholder="Min 6 characters" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">Role</label>
                <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="input">
                  <option value="user">Faculty (User)</option><option value="admin">Admin</option>
                </select>
              </div>
              <button type="submit" className="btn-secondary w-full py-3">Create User</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
