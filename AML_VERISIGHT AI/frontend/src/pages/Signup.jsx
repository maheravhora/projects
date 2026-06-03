import { useState, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Eye, UserPlus, AlertCircle, CheckCircle, Lock, User, Mail } from "lucide-react";

export default function Signup() {
  const [form, setForm] = useState({ username: "", email: "", password: "", confirmPassword: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const { signup } = useAuth();
  const navigate = useNavigate();

  const orbs = useMemo(() =>
    Array.from({ length: 5 }, (_, i) => ({
      w: 180 + i * 70,
      top: `${15 + i * 16}%`,
      left: `${10 + i * 18}%`,
      color: i % 2 === 0 ? "rgba(124,58,237,0.12)" : "rgba(6,182,212,0.1)",
      delay: `${i * 2.5}s`,
      dur: `${16 + i * 3}s`,
    })), []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.username || !form.email || !form.password) { setError("Please fill in all fields"); return; }
    if (form.password !== form.confirmPassword) { setError("Passwords do not match"); return; }
    if (form.password.length < 6) { setError("Password must be at least 6 characters"); return; }
    setLoading(true);
    setError("");
    try {
      await signup(form.username, form.email, form.password);
      setSuccess(true);
      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      setError(err.response?.data?.detail || "Signup failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen gradient-bg flex items-center justify-center p-4 relative">
      {orbs.map((o, i) => (
        <div key={i} className="orb" style={{
          width: o.w, height: o.w, top: o.top, left: o.left,
          background: o.color, animationDelay: o.delay, animationDuration: o.dur,
        }} />
      ))}

      <div className="w-full max-w-[420px] fade-in relative z-10">
        <div className="text-center mb-10">
          <div className="relative w-20 h-20 mx-auto mb-5">
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-violet-400 to-purple-600 blur-xl opacity-40" />
            <div className="relative w-20 h-20 rounded-2xl bg-gradient-to-br from-violet-400 via-purple-500 to-indigo-600 flex items-center justify-center shadow-2xl shadow-violet-500/30">
              <Eye size={36} className="text-white drop-shadow-lg" />
            </div>
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight">
            <span className="bg-gradient-to-r from-violet-300 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              Join Verisight
            </span>
          </h1>
          <p className="text-slate-500 mt-2 text-sm font-medium tracking-wide">Create your faculty account</p>
        </div>

        <div className="glass-card p-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-violet-500/50 to-transparent" />

          {success ? (
            <div className="text-center py-10 fade-in">
              <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto mb-5">
                <CheckCircle size={32} className="text-emerald-400" />
              </div>
              <h3 className="text-xl font-bold text-white">Account Created!</h3>
              <p className="text-slate-400 mt-2 text-sm">Redirecting to login...</p>
            </div>
          ) : (
            <>
              <h2 className="text-xl font-bold text-white mb-1">Create Account</h2>
              <p className="text-sm text-slate-500 mb-6">Fill in the details to get started</p>

              {error && (
                <div className="flex items-center gap-2.5 p-3.5 mb-5 rounded-xl bg-red-500/8 border border-red-500/15 text-red-400 text-sm">
                  <AlertCircle size={16} className="flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">Username</label>
                  <div className="relative">
                    <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" />
                    <input type="text" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })}
                      className="input pl-11" placeholder="Choose a username" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">Email</label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" />
                    <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="input pl-11" placeholder="your@email.com" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">Password</label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" />
                    <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
                      className="input pl-11" placeholder="Min 6 characters" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">Confirm Password</label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" />
                    <input type="password" value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                      className="input pl-11" placeholder="Re-enter password" />
                  </div>
                </div>
                <button type="submit" disabled={loading} className="btn-secondary w-full py-3.5 text-[15px]">
                  {loading ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <><UserPlus size={18} /> Create Account</>
                  )}
                </button>
              </form>

              <div className="mt-7 pt-6 border-t border-white/5 text-center">
                <p className="text-sm text-slate-500">
                  Already have an account?{" "}
                  <Link to="/login" className="text-violet-400 hover:text-violet-300 font-semibold transition-colors">Sign In</Link>
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
