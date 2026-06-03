import { useState, useEffect, useRef, useCallback } from "react";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import { Camera, CameraOff, Users, UserCheck, UserX, Radio, Scan, Shield, Edit3, CheckCircle2, XCircle, Clock } from "lucide-react";

export default function LiveAttendance() {
  const { user, refreshUser } = useAuth();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const overlayRef = useRef(null);
  const intervalRef = useRef(null);
  const streamingRef = useRef(false);
  
  useEffect(() => {
    // Refresh user data on mount to ensure we have latest class_ids
    refreshUser();
  }, []);

  const [streaming, setStreaming] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [detectedFaces, setDetectedFaces] = useState([]);
  const [allStudents, setAllStudents] = useState([]);
  const [todayAttendance, setTodayAttendance] = useState({});
  const [stats, setStats] = useState({ totalDetected: 0, recognized: 0, unknown: 0 });
  const [activeClassId, setActiveClassId] = useState("");
  const [approvedClasses, setApprovedClasses] = useState([]);
  const [error, setError] = useState("");
  
  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [newStatus, setNewStatus] = useState("present");
  const [reasonNote, setReasonNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user?.class_ids && user.class_ids.length > 0) {
      loadApprovedClasses();
    } else {
      setStreaming(false);
      setApprovedClasses([]);
    }
  }, [user]);

  useEffect(() => {
    if (activeClassId) {
      loadAllStudents();
      loadTodayAttendance();
    }
  }, [activeClassId]);

  const loadApprovedClasses = async () => {
    try {
      const res = await api.get("/classes");
      const filtered = res.data.filter(c => user.class_ids.includes(c.id) || user.role === "admin");
      setApprovedClasses(filtered);
      if (!activeClassId && filtered.length > 0) {
        setActiveClassId(filtered[0].id);
      }
    } catch (err) { console.error(err); }
  };

  const loadAllStudents = async () => {
    if (!activeClassId) return;
    try {
      const res = await api.get("/students");
      setAllStudents(res.data.filter(s => s.class_id === activeClassId));
    } catch (err) { console.error("Error loading students:", err); }
  };

  const loadTodayAttendance = async () => {
    if (!activeClassId) return;
    try {
      const today = new Date().toISOString().split('T')[0];
      const res = await api.get("/attendance", { params: { class_id: activeClassId, date_filter: today } });
      const attMap = {};
      res.data.forEach(r => { attMap[r.student_id] = r; });
      setTodayAttendance(attMap);
    } catch (err) { console.error("Error loading attendance:", err); }
  };

  const startCamera = async () => {
    if (!activeClassId) {
      alert("Please select a class first");
      return;
    }
    try {
      // Ensure any existing stream is fully released before starting new one
      stopCamera();
      
      setStreaming(true);
      streamingRef.current = true;
      setError("");
      
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
      });

      // Give React a moment to render the video element
      setTimeout(async () => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          try {
            await videoRef.current.play();
            captureAndRecognize();
          } catch (e) {
            console.error("Video play error:", e);
          }
        }
      }, 150);
    } catch (err) {
      setStreaming(false);
      if (err.name === "NotReadableError" || err.name === "TrackStartError") {
        setError("Camera is already in use by another application or tab. Please close other apps and try again.");
      } else if (err.name === "NotAllowedError") {
        setError("Camera access was denied. Please allow permissions in your browser settings.");
      } else {
        setError("Could not access camera. Please ensure it is connected and functional.");
      }
      console.error(err);
    }
  };

  const stopCamera = () => {
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
    if (videoRef.current?.srcObject) {
      videoRef.current.srcObject.getTracks().forEach((t) => t.stop());
      videoRef.current.srcObject = null;
    }
    setStreaming(false);
    streamingRef.current = false;
  };

  const captureAndRecognize = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current || processing || !activeClassId || !streamingRef.current) return;
    const video = videoRef.current;
    if (video.videoWidth === 0) return; // Wait for video to be ready
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);
    const base64 = canvas.toDataURL("image/jpeg", 0.7);

    setProcessing(true);
    try {
      const res = await api.post("/attendance/recognize", { image: base64, class_id: activeClassId });
      const data = res.data;
      setDetectedFaces(data.faces);
      setStats({ totalDetected: data.total_detected, recognized: data.total_recognized, unknown: data.total_unknown });
      
      if (data.attendance_marked?.length > 0) {
        // Reload attendance if new ones were marked
        loadTodayAttendance();
      }
      drawBoundingBoxes(data.faces, video.videoWidth, video.videoHeight, data.processed_width, data.processed_height);
    } catch (err) { console.error("Recognition error:", err); }
    finally { 
      setProcessing(false); 
      if (streamingRef.current) {
        setTimeout(captureAndRecognize, 500);
      }
    }
  }, [processing, activeClassId]);

  const drawBoundingBoxes = (faces, width, height, pWidth, pHeight) => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    const ctx = overlay.getContext("2d");
    overlay.width = width; overlay.height = height;
    ctx.clearRect(0, 0, width, height);

    const scaleX = width / (pWidth || 640);
    const scaleY = height / (pHeight || 480);

    faces.forEach((face) => {
      const [top, right, bottom, left] = face.bounding_box;
      const x = left * scaleX, y = top * scaleY;
      const w = (right - left) * scaleX, h = (bottom - top) * scaleY;
      const isKnown = !face.is_unknown;
      const isLive = face.is_live;

      ctx.shadowColor = isKnown ? (isLive ? "rgba(16, 185, 129, 0.5)" : "rgba(234, 179, 8, 0.5)") : "rgba(239, 68, 68, 0.5)";
      ctx.shadowBlur = 12;
      ctx.strokeStyle = isKnown ? (isLive ? "#10b981" : "#eab308") : "#ef4444";
      ctx.lineWidth = 2;
      
      // Rounded rect
      ctx.beginPath();
      const r = 8;
      ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
      ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
      ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
      ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r);
      ctx.closePath(); ctx.stroke();
      ctx.shadowBlur = 0;

      // Label
      const label = isKnown ? (isLive ? `${face.student_name}` : "⚠️ DEEPFAKE DETECTED") : "Unknown Person";
      ctx.font = "bold 12px Inter, sans-serif";
      const textWidth = ctx.measureText(label).width;
      const lx = x, ly = y - 28;

      ctx.fillStyle = isKnown ? (isLive ? "rgba(16, 185, 129, 0.9)" : "rgba(234, 179, 8, 0.9)") : "rgba(239, 68, 68, 0.9)";
      ctx.beginPath();
      ctx.roundRect(lx, ly, textWidth + 16, 22, 6);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.fillText(label, lx + 8, ly + 15);
    });
  };

  const handleManualEdit = (student) => {
    setSelectedStudent(student);
    const existing = todayAttendance[student.id];
    setNewStatus(existing?.status || "present");
    setReasonNote(existing?.edit_reason || "");
    setModalOpen(true);
  };

  const submitManualAttendance = async () => {
    if (!reasonNote.trim()) {
      alert("Please provide a reason for manual marking.");
      return;
    }
    setSubmitting(true);
    try {
      await api.post("/attendance/manual", {
        student_id: selectedStudent.id,
        class_id: activeClassId,
        status: newStatus,
        note: reasonNote
      });
      await loadTodayAttendance();
      setModalOpen(false);
      setReasonNote("");
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to update attendance");
    } finally {
      setSubmitting(false);
    }
  };

  if (user?.role !== "admin" && (!user?.class_ids || user.class_ids.length === 0)) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center fade-in">
        <div className="w-20 h-20 rounded-2xl bg-slate-800/50 border border-white/5 flex items-center justify-center mb-6">
          <Shield size={32} className="text-slate-600" />
        </div>
        <h2 className="text-xl font-bold text-white mb-2">No Class Access</h2>
        <p className="text-slate-500 max-w-md text-sm">Request and get approved for a class before using live attendance.</p>
      </div>
    );
  }

  const presentCount = Object.values(todayAttendance).filter(a => a.status === 'present' || a.status === 'late').length;
  const pct = allStudents.length > 0 ? Math.round((presentCount / allStudents.length) * 100) : 0;

  return (
    <div className="space-y-6 fade-in pb-20">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Scan size={14} className="text-cyan-500" />
            <span className="text-xs font-semibold text-cyan-500 uppercase tracking-widest">Real-time Scanning</span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Live Attendance</h1>
          
          <div className="flex items-center gap-3 mt-3">
            <select 
              value={activeClassId} 
              onChange={(e) => setActiveClassId(e.target.value)}
              className="bg-slate-800/50 border border-white/5 rounded-lg px-3 py-1.5 text-xs font-bold text-cyan-400 focus:outline-none focus:ring-1 ring-cyan-500/50 min-w-[180px]"
            >
              {approvedClasses.map(c => (
                <option key={c.id} value={c.id}>{c.name} - {c.section}</option>
              ))}
            </select>
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Switch Class</span>
          </div>
        </div>
        <button onClick={streaming ? stopCamera : startCamera}
          className={streaming ? "btn-danger" : "btn-primary"}>
          {streaming ? <><CameraOff size={16} /> Stop Camera</> : <><Camera size={16} /> Start Scan</>}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Camera Feed */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-card overflow-hidden relative min-h-[400px] flex items-center justify-center bg-black/20">
            {streaming ? (
              <div className="relative w-full">
                <video ref={videoRef} className="w-full" autoPlay playsInline muted />
                <canvas ref={overlayRef} className="absolute inset-0 w-full h-full pointer-events-none" />
                <div className="absolute bottom-0 left-0 right-0 px-4 py-3 flex items-center justify-between bg-gradient-to-t from-black/80 to-transparent">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-2 h-2 rounded-full ${processing ? "bg-amber-400 animate-pulse" : "bg-emerald-400"}`} />
                    <span className="text-xs text-white font-semibold uppercase tracking-wider">{processing ? "Processing AI..." : "Watching Live"}</span>
                  </div>
                  <div className="flex items-center gap-4 text-[11px] font-bold text-white/90">
                    <span className="flex items-center gap-1.5"><Shield size={10} className="text-cyan-400" /> DEEPFAKE SHIELD ACTIVE</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-80 text-center">
                <div className="w-16 h-16 rounded-full bg-slate-800/50 flex items-center justify-center mb-4">
                  <Camera size={24} className="text-slate-600" />
                </div>
                <p className="text-slate-500 text-sm font-medium">Camera is offline</p>
                <button onClick={startCamera} className="mt-4 text-xs text-cyan-400 font-bold hover:underline">Activating Camera →</button>
              </div>
            )}
            <canvas ref={canvasRef} className="hidden" />
          </div>

          {/* Manual List */}
          <div className="glass-card p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-cyan-500/10 flex items-center justify-center">
                  <Users size={16} className="text-cyan-400" />
                </div>
                <div>
                  <h3 className="font-bold text-white">Student Review</h3>
                  <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Manual Override System</p>
                </div>
              </div>
              <div className="flex gap-4 text-xs font-bold">
                <span className="text-emerald-400 flex items-center gap-1"><CheckCircle2 size={12}/> {presentCount}</span>
                <span className="text-red-400 flex items-center gap-1"><XCircle size={12}/> {allStudents.length - presentCount}</span>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {allStudents.map(student => {
                const att = todayAttendance[student.id];
                return (
                  <div key={student.id} className="flex items-center justify-between p-3 rounded-xl bg-white/3 border border-white/5 hover:border-white/10 transition-all group">
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${att ? (att.status === 'present' ? 'bg-emerald-500' : 'bg-amber-500') : 'bg-red-500'}`} />
                      <div>
                        <p className="text-sm font-bold text-white leading-none mb-1">{student.name}</p>
                        <p className="text-[10px] text-slate-500 font-mono">{student.student_id}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full 
                        ${att ? (att.status === 'present' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500') : 'bg-red-500/10 text-red-500'}`}>
                        {att ? att.status : 'absent'}
                      </span>
                      <button onClick={() => handleManualEdit(student)} className="p-1.5 rounded-lg bg-white/5 text-slate-400 hover:text-white hover:bg-white/10 transition-colors">
                        <Edit3 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Side Stats */}
        <div className="space-y-4">
          <div className="glass-card p-6">
            <h3 className="font-bold text-white text-sm mb-4">Class Progress</h3>
            <div className="flex items-end justify-between mb-2">
              <span className="text-3xl font-extrabold text-white">{presentCount}</span>
              <span className="text-xs text-slate-500 font-bold mb-1">of {allStudents.length}</span>
            </div>
            <div className="w-full h-2 rounded-full bg-white/5 overflow-hidden">
              <div className="h-full rounded-full transition-all duration-1000"
                style={{ width: `${pct}%`, background: "linear-gradient(90deg, #06b6d4, #3b82f6)" }} />
            </div>
            <p className="text-[10px] text-slate-600 mt-2 font-bold uppercase tracking-widest">{pct}% Total Attendance</p>
          </div>

          <div className="glass-card p-6">
            <div className="flex items-center gap-2 mb-4">
              <Radio size={16} className="text-emerald-400 animate-pulse" />
              <h3 className="font-bold text-white text-sm">Session Activity</h3>
            </div>
            <div className="space-y-3">
              {stats.totalDetected > 0 ? (
                <div className="p-3 rounded-xl bg-cyan-500/5 border border-cyan-500/10">
                  <p className="text-[10px] text-cyan-500 font-bold uppercase mb-2">Last Detection</p>
                  <div className="flex flex-wrap gap-2">
                    {detectedFaces.map((f, i) => (
                      <span key={i} className={`text-[10px] font-bold px-2 py-1 rounded-lg ${f.is_unknown ? 'bg-red-500/10 text-red-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                         {f.is_unknown ? 'Unknown' : f.student_name}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-600 text-center py-4 italic">Waiting for detection...</p>
              )}
              
              <div className="pt-4 border-t border-white/5 space-y-2">
                 <div className="flex justify-between items-center text-[11px]">
                   <span className="text-slate-500 font-bold">RECOGNIZED</span>
                   <span className="text-emerald-400 font-mono">{stats.recognized}</span>
                 </div>
                 <div className="flex justify-between items-center text-[11px]">
                   <span className="text-slate-500 font-bold">UNKNOWN</span>
                   <span className="text-red-400 font-mono">{stats.unknown}</span>
                 </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Manual Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="glass-card w-full max-w-md p-8 shadow-2xl scale-in">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 flex items-center justify-center text-cyan-400">
                <Edit3 size={24} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">Manual Status</h2>
                <p className="text-xs text-slate-500">Updating for {selectedStudent?.name}</p>
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 block">Status Selection</label>
                <div className="grid grid-cols-3 gap-2">
                  {['present', 'late', 'absent'].map(status => (
                    <button key={status} onClick={() => setNewStatus(status)}
                      className={`py-2 rounded-xl text-xs font-bold capitalize transition-all border
                      ${newStatus === status ? 'bg-cyan-500/20 border-cyan-500/40 text-cyan-400' : 'bg-white/5 border-white/5 text-slate-500 hover:border-white/10'}`}>
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 block">Reason for modification</label>
                <textarea value={reasonNote} onChange={(e) => setReasonNote(e.target.value)}
                  placeholder="e.g. Student forgot ID card / Medical issue"
                  className="input min-h-[100px] text-sm py-3" required />
              </div>

              <div className="flex gap-3">
                <button onClick={() => setModalOpen(false)} className="btn-ghost flex-1">Cancel</button>
                <button onClick={submitManualAttendance} disabled={submitting || !reasonNote.trim()} className="btn-primary flex-1">
                  {submitting ? 'Updating...' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
