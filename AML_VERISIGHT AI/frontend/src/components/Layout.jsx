import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";

export default function Layout() {
  return (
    <div className="flex min-h-screen mesh-bg" style={{ background: "#060b18" }}>
      <Sidebar />
      <main className="flex-1 overflow-y-auto relative">
        {/* Subtle ambient light effect */}
        <div className="fixed top-0 right-0 w-[500px] h-[500px] pointer-events-none"
          style={{ background: "radial-gradient(circle at 80% 20%, rgba(6,182,212,0.04), transparent 60%)" }} />
        <div className="p-4 md:p-8 lg:p-10 max-w-[1500px] mx-auto relative z-10">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
