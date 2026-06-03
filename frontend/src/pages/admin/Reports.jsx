import { useState, useEffect } from "react";
import api from "../../api/axios";
import { 
  FileBox, Search, ChevronLeft, ChevronRight, 
  Download, Printer, Filter, Calendar 
} from "lucide-react";
import { notify } from "../../components/Notification";

export default function Reports() {
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchClasses();
  }, []);

  const fetchClasses = async () => {
    try {
      const res = await api.get("/classes");
      setClasses(res.data);
      if (res.data.length > 0) setSelectedClass(res.data[0].id);
    } catch (err) {
      notify.error("Failed to load classes");
    }
  };

  const generateReport = async () => {
    if (!selectedClass) return;
    setLoading(true);
    try {
      const res = await api.get("/attendance/report", {
        params: { class_id: selectedClass, month: selectedMonth }
      });
      setReport(res.data);
    } catch (err) {
      notify.error("Failed to generate report");
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    if (!selectedClass) {
      notify.error("Please select a class first");
      return;
    }
    try {
      const res = await api.get("/attendance/export", {
        params: { class_id: selectedClass },
        responseType: "blob"
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `attendance_export_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      notify.success("Export successful");
    } catch (err) {
      notify.error("Failed to export CSV");
    }
  };

  const getDayName = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { weekday: 'short' })[0];
  };

  const isWeekend = (dateStr) => {
    const date = new Date(dateStr);
    const day = date.getDay();
    return day === 0 || day === 6;
  };

  return (
    <div className="space-y-8 fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <FileBox size={14} className="text-cyan-500" />
            <span className="text-xs font-semibold text-cyan-500 uppercase tracking-widest">Analytics</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Monthly Sheet Report</h1>
          <p className="text-sm text-slate-500 mt-1">Full attendance grid for selected class and month</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => window.print()} className="btn-ghost">
            <Printer size={16} /> Print
          </button>
          <button onClick={handleExport} className="btn-primary" style={{ background: "linear-gradient(135deg, #10b981, #059669)" }}>
            <Download size={16} /> Export
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card p-4 flex flex-wrap items-end gap-4">
        <div className="space-y-2">
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-1">Select Class</label>
          <div className="relative">
            <Filter size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" />
            <select 
              value={selectedClass} 
              onChange={(e) => setSelectedClass(e.target.value)}
              className="input pl-9 w-64"
            >
              <option value="">Choose Class</option>
              {classes.map(c => (
                <option key={c.id} value={c.id}>{c.name} - {c.section}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider ml-1">Select Month</label>
          <div className="relative">
            <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" />
            <input 
              type="month" 
              value={selectedMonth} 
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="input pl-9 w-48 font-mono"
            />
          </div>
        </div>

        <button 
          onClick={generateReport} 
          disabled={loading || !selectedClass}
          className="btn-primary h-[42px] px-8"
        >
          {loading ? "Generating..." : "Generate Sheet"}
        </button>
      </div>

      {/* Report Sheet */}
      {report ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 px-2">
            <span>Class: <span className="text-cyan-400">{report.class_name}</span></span>
            <span>Period: <span className="text-white">{report.month} {report.year}</span></span>
          </div>
          
          <div className="report-grid-container">
            <table className="report-grid">
              <thead>
                <tr>
                  <th rowSpan={2} className="bg-slate-900 border-b border-white/10 uppercase tracking-tighter">Student Name</th>
                  {report.dates.map((date) => (
                    <th key={date} className={`date-header font-mono ${isWeekend(date) ? 'weekend' : ''}`}>
                      {date.split('-')[2]}
                    </th>
                  ))}
                </tr>
                <tr>
                  {report.dates.map((date) => (
                    <th key={`${date}-day`} className={`date-header text-[8px] opacity-50 ${isWeekend(date) ? 'weekend' : ''}`}>
                      {getDayName(date)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {report.students.map((student) => (
                  <tr key={student.student_id}>
                    <td className="student-name-cell">
                      <div className="flex flex-col">
                        <span className="truncate">{student.student_name}</span>
                        <span className="text-[9px] text-slate-600 font-mono tracking-tighter">{student.student_sid}</span>
                      </div>
                    </td>
                    {student.attendance.map((day, idx) => (
                      <td key={idx} className={isWeekend(day.date) ? 'weekend' : ''}>
                        <div className={`status-cell ${day.status || 'none'}`}>
                          {day.status === 'present' && "P" }
                          {day.status === 'late' && "L" }
                          {day.status === 'absent' && "A" }
                          {!day.status && <span className="opacity-10">-</span> }
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center gap-6 mt-4 p-4 glass-card justify-center">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Present (P)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-amber-500 shadow-sm shadow-amber-500/50" />
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Late (L)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-rose-500 shadow-sm shadow-rose-500/50" />
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Absent (A)</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="glass-card p-20 text-center flex flex-col items-center stagger-children">
          <div className="w-16 h-16 rounded-3xl bg-slate-800/50 flex items-center justify-center mb-6 border border-white/5">
            <Filter size={32} className="text-slate-700" />
          </div>
          <h3 className="text-xl font-bold text-white mb-2">Ready to compile</h3>
          <p className="text-slate-500 max-w-md text-sm mx-auto">Select a class and month then click "Generate Sheet" to view the full attendance grid.</p>
        </div>
      )}
    </div>
  );
}
