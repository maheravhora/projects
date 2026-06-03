import { useState, useEffect } from "react";
import api from "../../api/axios";
import StatsCard from "../../components/StatsCard";
import {
  GraduationCap, BookOpenCheck, Users, ClipboardList, Bell, TrendingUp,
  UserPlus, FilePlus, ChevronRight, Clock, Activity, Zap
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from "recharts";
import { Link } from "react-router-dom";

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [trends, setTrends] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [statsRes, trendsRes, activityRes, classesRes] = await Promise.all([
        api.get("/attendance/stats"),
        api.get("/attendance/trends?days=30"),
        api.get("/attendance", { params: { limit: 5 } }),
        api.get("/classes"),
      ]);
      setStats(statsRes.data);
      setTrends(trendsRes.data);
      setRecentActivity(activityRes.data);
      setClasses(classesRes.data);
    } catch (err) { console.error("Failed to load dashboard:", err); }
    finally { setLoading(false); }
  };

  const PIE_COLORS = ["#06b6d4", "#8b5cf6", "#ec4899", "#f59e0b", "#10b981", "#3b82f6"];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="relative">
          <div className="w-10 h-10 border-2 border-cyan-500/20 rounded-full" />
          <div className="absolute inset-0 w-10 h-10 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Activity size={14} className="text-cyan-500" />
            <span className="text-xs font-semibold text-cyan-500 uppercase tracking-widest">Overview</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">Real-time system insights and attendance statistics</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <div className="live-dot" />
          <span className="font-medium">System Active</span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 stagger-children">
        <StatsCard icon={GraduationCap} label="Total Students" value={stats?.total_students || 0} color="cyan" />
        <StatsCard icon={BookOpenCheck} label="Total Classes" value={stats?.total_classes || 0} color="violet" />
        <StatsCard icon={ClipboardList} label="Today's Attendance"
          value={`${stats?.today_attendance_percentage || 0}%`}
          sub={`${stats?.today_attendance_count || 0} students present`} color="emerald" />
        <StatsCard icon={Bell} label="Pending Requests" value={stats?.pending_requests || 0} color="amber" />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 stagger-children">
        {[
          { to: "/admin/students", icon: UserPlus, label: "Add Students", sub: "Upload face data & details", color: "cyan" },
          { to: "/admin/classes", icon: FilePlus, label: "Manage Classes", sub: "Create & edit class sections", color: "violet" },
          { to: "/admin/requests", icon: Bell, label: "View Requests", sub: "Approve faculty class access", color: "amber" },
        ].map((action) => (
          <Link key={action.to} to={action.to}
            className="glass-card p-4 flex items-center gap-4 group cursor-pointer">
            <div className={`w-10 h-10 rounded-xl bg-${action.color}-500/10 border border-${action.color}-500/10 text-${action.color}-400 flex items-center justify-center`}>
              <action.icon size={18} />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-semibold text-white">{action.label}</h3>
              <p className="text-xs text-slate-600">{action.sub}</p>
            </div>
            <ChevronRight size={14} className="text-slate-700 group-hover:text-slate-400 group-hover:translate-x-1 transition-all" />
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trend Chart */}
        <div className="lg:col-span-2 glass-card p-6">
          <div className="section-header">
            <div className="section-icon"><TrendingUp size={18} className="text-cyan-400" /></div>
            <div>
              <h2>Attendance Trend</h2>
              <p className="text-xs text-slate-600 font-medium">Last 30 days</p>
            </div>
          </div>
          <div className="h-72 w-full min-w-0">
            {trends.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <AreaChart data={trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorAtt" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                  <XAxis dataKey="date" stroke="#334155" fontSize={10} tickFormatter={(d) => d.slice(5)} />
                  <YAxis stroke="#334155" fontSize={10} />
                  <Tooltip contentStyle={{
                    background: "rgba(15,23,42,0.95)", border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: "12px", color: "#e2e8f0", boxShadow: "0 10px 40px rgba(0,0,0,0.4)", fontSize: 12
                  }} />
                  <Area type="monotone" dataKey="count" stroke="#06b6d4" strokeWidth={2} fill="url(#colorAtt)" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-slate-600">
                <TrendingUp size={32} className="mb-3 opacity-30" />
                <p className="text-sm">No attendance data yet</p>
              </div>
            )}
          </div>
        </div>

        {/* Pie Chart */}
        <div className="glass-card p-6">
          <div className="section-header">
            <div className="section-icon" style={{ background: "rgba(139,92,246,0.1)", borderColor: "rgba(139,92,246,0.15)" }}>
              <Users size={18} className="text-violet-400" />
            </div>
            <div>
              <h2>Class Distribution</h2>
              <p className="text-xs text-slate-600 font-medium">Student enrollment</p>
            </div>
          </div>
          <div className="h-52 w-full min-w-0">
            {classes.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <PieChart>
                  <Pie data={classes} cx="50%" cy="50%" innerRadius={55} outerRadius={75}
                    paddingAngle={4} dataKey="student_count" nameKey="name" strokeWidth={0}>
                    {classes.map((_, i) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{
                    background: "rgba(15,23,42,0.95)", border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: "10px", fontSize: 12
                  }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-slate-600">
                <BookOpenCheck size={28} className="mb-2 opacity-30" />
                <p className="text-xs">No classes defined</p>
              </div>
            )}
          </div>
          <div className="mt-3 space-y-2">
            {classes.slice(0, 4).map((cls, i) => (
              <div key={cls.id} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                  <span className="text-slate-400 truncate max-w-[120px]">{cls.name}</span>
                </div>
                <span className="text-slate-600 font-mono">{cls.student_count || 0}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="glass-card p-6 overflow-hidden">
        <div className="section-header">
          <div className="section-icon" style={{ background: "rgba(16,185,129,0.1)", borderColor: "rgba(16,185,129,0.15)" }}>
            <Clock size={18} className="text-emerald-400" />
          </div>
          <div>
            <h2>Recent Activity</h2>
            <p className="text-xs text-slate-600 font-medium">Latest attendance records</p>
          </div>
        </div>
        <div className="space-y-1">
          {recentActivity.length > 0 ? recentActivity.map((a) => (
            <div key={a.id} className="flex items-center justify-between py-3 px-3 rounded-xl hover:bg-white/[0.02] transition-colors">
              <div className="flex items-center gap-4">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold
                  ${a.status === "present" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/10"
                    : "bg-red-500/10 text-red-400 border border-red-500/10"}`}>
                  {a.student_name?.[0]?.toUpperCase() || "?"}
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{a.student_name || "Unknown"}</p>
                  <p className="text-[11px] text-slate-600">{a.class_name || "No Class"} · {a.date}</p>
                </div>
              </div>
              <div className="text-right">
                <span className={`badge text-[10px] ${a.status === "present" ? "badge-emerald" : "badge-rose"}`}>
                  {a.status}
                </span>
                <p className="text-[10px] text-slate-700 mt-1">
                  {a.timestamp ? new Date(a.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                </p>
              </div>
            </div>
          )) : (
            <div className="text-center py-10 text-slate-600 text-sm">
              <Zap size={24} className="mx-auto mb-2 opacity-20" />
              No recent activity recorded
            </div>
          )}
        </div>
        {recentActivity.length > 0 && (
          <Link to="/admin/attendance" className="block mt-4 py-2.5 text-center text-xs font-semibold text-cyan-500 hover:text-cyan-400 rounded-xl hover:bg-cyan-500/5 transition-all">
            View All Activity →
          </Link>
        )}
      </div>
    </div>
  );
}
