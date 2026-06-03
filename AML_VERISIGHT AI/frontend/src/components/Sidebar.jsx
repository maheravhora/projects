import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  LayoutDashboard, Users, GraduationCap, ClipboardList,
  Bell, UserCog, LogOut, ChevronLeft, ChevronRight,
  Camera, History, BookOpenCheck, Menu, X, Eye, Sparkles, FileBox
} from "lucide-react";

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => { logout(); navigate("/login"); };

  const adminLinks = [
    { to: "/admin", icon: LayoutDashboard, label: "Dashboard", end: true },
    { to: "/admin/classes", icon: BookOpenCheck, label: "Classes" },
    { to: "/admin/students", icon: GraduationCap, label: "Students" },
    { to: "/admin/requests", icon: Bell, label: "Requests" },
    { to: "/admin/reports", icon: FileBox, label: "Reports" },
    { to: "/admin/attendance", icon: ClipboardList, label: "Attendance" },
    { to: "/admin/users", icon: UserCog, label: "Users" },
  ];

  const userLinks = [
    { to: "/user", icon: Camera, label: "Live Scan", end: true },
    { to: "/user/request-class", icon: BookOpenCheck, label: "Request Class" },
    { to: "/user/history", icon: History, label: "History" },
  ];

  const links = user?.role === "admin" ? adminLinks : userLinks;
  const isOpen = !collapsed || mobileOpen;

  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/50 z-30 md:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* Mobile toggle */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="fixed top-5 left-5 z-50 md:hidden w-10 h-10 rounded-xl glass-card flex items-center justify-center text-slate-300"
      >
        {mobileOpen ? <X size={18} /> : <Menu size={18} />}
      </button>

      <aside className={`fixed top-0 left-0 h-full z-40 transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)]
        ${collapsed ? "w-[72px]" : "w-[260px]"}
        md:relative md:translate-x-0 flex flex-col
        ${mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
      `}
        style={{
          background: "linear-gradient(180deg, rgba(6,11,24,0.98) 0%, rgba(15,23,42,0.98) 100%)",
          borderRight: "1px solid rgba(255,255,255,0.04)",
        }}
      >
        {/* Logo area */}
        <div className="flex items-center gap-3 px-5 h-[72px] flex-shrink-0 border-b border-white/[0.04]">
          <div className="relative flex-shrink-0">
            <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 blur-md opacity-30" />
            <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center">
              <Eye size={18} className="text-white" />
            </div>
          </div>
          {!collapsed && (
            <div className="fade-in overflow-hidden">
              <h1 className="text-[15px] font-bold bg-gradient-to-r from-cyan-300 to-blue-400 bg-clip-text text-transparent leading-tight">
                Verisight
              </h1>
              <p className="text-[10px] text-slate-600 font-medium tracking-wider uppercase">AI Attendance</p>
            </div>
          )}
        </div>

        {/* User card */}
        {!collapsed && (
          <div className="px-4 py-4 flex-shrink-0 fade-in">
            <div className="flex items-center gap-3 p-2.5 rounded-xl" style={{ background: "rgba(255,255,255,0.02)" }}>
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-xs font-bold text-white shadow-lg shadow-violet-500/20">
                {user?.username?.[0]?.toUpperCase() || "?"}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white truncate">{user?.username || "Guest"}</p>
                <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wider">{user?.role || "User"}</p>
              </div>
              <Sparkles size={14} className="text-slate-700 flex-shrink-0" />
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="px-3 flex-1 overflow-y-auto custom-scrollbar space-y-0.5 py-2">
          {!collapsed && (
            <p className="px-3 mb-2 text-[10px] font-semibold text-slate-600 uppercase tracking-[0.15em]">Navigation</p>
          )}
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all duration-200 group relative
                ${isActive
                  ? "text-cyan-400"
                  : "text-slate-500 hover:text-slate-200 hover:bg-white/[0.03]"
                }
                ${collapsed ? "justify-center" : ""}
                `
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-cyan-500/10 to-blue-500/5 border border-cyan-500/10" />
                  )}
                  <link.icon size={18} className={`flex-shrink-0 relative z-10 ${isActive ? "text-cyan-400" : "text-slate-600 group-hover:text-slate-300"}`} />
                  {!collapsed && <span className="relative z-10">{link.label}</span>}
                  {isActive && !collapsed && (
                    <div className="ml-auto w-1.5 h-1.5 rounded-full bg-cyan-400 relative z-10" />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Bottom section */}
        <div className="px-3 py-3 flex-shrink-0 border-t border-white/[0.04] space-y-0.5">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden md:flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-[13px] text-slate-600
              hover:text-slate-300 hover:bg-white/[0.03] transition-all duration-200"
          >
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
            {!collapsed && <span>Collapse</span>}
          </button>
          <button
            onClick={handleLogout}
            className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-[13px] text-red-500/70
              hover:text-red-400 hover:bg-red-500/[0.06] transition-all duration-200
              ${collapsed ? "justify-center" : ""}
            `}
          >
            <LogOut size={18} className="flex-shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
