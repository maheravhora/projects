import { ResponsiveContainer, AreaChart, Area } from "recharts";

export default function StatsCard({ icon: Icon, label, value, sub, color = "cyan", trendData = [] }) {
  const themes = {
    cyan:    { gradient: "from-cyan-500/15 to-cyan-500/5",   border: "border-cyan-500/10",   iconBg: "bg-cyan-500/10",   iconColor: "text-cyan-400",    glow: "rgba(6,182,212,0.06)", chart: "#06b6d4" },
    violet:  { gradient: "from-violet-500/15 to-violet-500/5", border: "border-violet-500/10", iconBg: "bg-violet-500/10", iconColor: "text-violet-400",  glow: "rgba(139,92,246,0.06)", chart: "#8b5cf6" },
    emerald: { gradient: "from-emerald-500/15 to-emerald-500/5", border: "border-emerald-500/10", iconBg: "bg-emerald-500/10", iconColor: "text-emerald-400", glow: "rgba(16,185,129,0.06)", chart: "#10b981" },
    amber:   { gradient: "from-amber-500/15 to-amber-500/5", border: "border-amber-500/10", iconBg: "bg-amber-500/10", iconColor: "text-amber-400",   glow: "rgba(245,158,11,0.06)",  chart: "#f59e0b" },
    rose:    { gradient: "from-rose-500/15 to-rose-500/5",   border: "border-rose-500/10",   iconBg: "bg-rose-500/10",   iconColor: "text-rose-400",    glow: "rgba(244,63,94,0.06)",  chart: "#f43f5e" },
  };

  const t = themes[color] || themes.cyan;

  // Mock trend data if none provided to show the visual effect
  const displayData = trendData.length > 0 ? trendData : [
    { v: 30 }, { v: 45 }, { v: 35 }, { v: 55 }, { v: 40 }, { v: 65 }, { v: 50 }
  ];

  return (
    <div className={`relative overflow-hidden rounded-2xl p-5 bg-gradient-to-br ${t.gradient} border ${t.border}
      transition-all duration-500 hover:scale-[1.02] group`}
      style={{ boxShadow: `0 0 40px ${t.glow}` }}
    >
      {/* Background orb */}
      <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full opacity-20 blur-2xl transition-all duration-500 group-hover:opacity-30"
        style={{ background: t.glow.replace("0.06", "0.6") }} />

      <div className="relative z-10 flex justify-between">
        <div className="flex-1">
          <div className={`w-10 h-10 rounded-xl ${t.iconBg} flex items-center justify-center mb-4`}>
            <Icon size={18} className={t.iconColor} />
          </div>
          <p className="text-3xl font-extrabold text-white tracking-tight count-up mb-1">{value}</p>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{label}</p>
          {sub && <p className="text-[10px] text-slate-600 mt-1 font-medium">{sub}</p>}
        </div>

        {/* Mini Sparkline Chart */}
        <div className="w-20 h-16 mt-4 self-end opacity-50 group-hover:opacity-100 transition-opacity">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={displayData}>
              <defs>
                <linearGradient id={`grad-${color}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={t.chart} stopOpacity={0.4} />
                  <stop offset="100%" stopColor={t.chart} stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area 
                type="monotone" 
                dataKey="v" 
                stroke={t.chart} 
                strokeWidth={2} 
                fill={`url(#grad-${color})`} 
                dot={false}
                isAnimationActive={true}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
