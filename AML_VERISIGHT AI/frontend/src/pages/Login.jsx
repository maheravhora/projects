import { useState, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Eye, LogIn, AlertCircle, Lock, User } from "lucide-react";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const orbs = useMemo(() =>
    Array.from({ length: 5 }, (_, i) => ({
      w: 200 + i * 80,
      top: `${10 + i * 18}%`,
      left: `${5 + i * 20}%`,
      color: i % 2 === 0 ? "rgba(6,182,212,0.12)" : "rgba(124,58,237,0.12)",
      delay: `${i * 3}s`,
      dur: `${18 + i * 4}s`,
    })), []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username || !password) { setError("Please fill in all fields"); return; }
    setLoading(true);
    setError("");
    try {
      await login(username, password);
    } catch (err) {
      setError(err.response?.data?.detail || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen gradient-bg flex items-center justify-center p-4 relative">
      {/* Orb decorations */}
      {orbs.map((o, i) => (
        <div key={i} className="orb" style={{
          width: o.w, height: o.w, top: o.top, left: o.left,
          background: o.color, animationDelay: o.delay, animationDuration: o.dur,
        }} />
      ))}

      <div className="w-full max-w-[420px] fade-in relative z-10">
        {/* Logo */}
        <div className="text-center mb-10">
          <div className="relative w-20 h-20 mx-auto mb-5">
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 blur-xl opacity-40" />
            <div className="relative w-20 h-20 rounded-2xl bg-gradient-to-br from-cyan-400 via-blue-500 to-indigo-600 flex items-center justify-center shadow-2xl shadow-cyan-500/30">
              <Eye size={36} className="text-white drop-shadow-lg" />
            </div>
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight">
            <span className="bg-gradient-to-r from-cyan-300 via-blue-400 to-violet-400 bg-clip-text text-transparent">
              Verisight
            </span>
          </h1>
          <p className="text-slate-500 mt-2 text-sm font-medium tracking-wide">
            AI-Powered Attendance System
          </p>
        </div>

        {/* Login card */}
        <div className="glass-card p-8 relative overflow-hidden">
          {/* Decorative top gradient line */}
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/50 to-transparent" />

          <h2 className="text-xl font-bold text-white mb-1">Welcome Back</h2>
          <p className="text-sm text-slate-500 mb-6">Sign in to your account to continue</p>

          {error && (
            <div className="flex items-center gap-2.5 p-3.5 mb-5 rounded-xl bg-red-500/8 border border-red-500/15 text-red-400 text-sm">
              <AlertCircle size={16} className="flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">Username</label>
              <div className="relative">
                <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="input pl-11"
                  placeholder="Enter your username"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-600" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input pl-11"
                  placeholder="Enter your password"
                />
              </div>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-3.5 text-[15px]">
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <><LogIn size={18} /> Sign In</>
              )}
            </button>
          </form>

          <div className="mt-7 pt-6 border-t border-white/5 text-center">
            <p className="text-sm text-slate-500">
              Don't have an account?{" "}
              <Link to="/signup" className="text-cyan-400 hover:text-cyan-300 font-semibold transition-colors">
                Create Account
              </Link>
            </p>
          </div>
        </div>

        <p className="text-center text-[11px] text-slate-600 mt-6 tracking-wide">
          Secured with AI-powered face recognition
        </p>
      </div>
    </div>
  );
}
