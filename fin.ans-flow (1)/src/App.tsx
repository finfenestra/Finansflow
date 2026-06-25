import React, { useState } from "react";
import { FlowProvider, useFlow } from "./context/FlowContext";
import { UserRole } from "./types";
import { LoginOverlay } from "./components/LoginOverlay";
import { Dashboard } from "./components/Dashboard";
import { AllotmentBoard } from "./components/AllotmentBoard";
import { DailyLog } from "./components/DailyLog";
import { Scheduler } from "./components/Scheduler";
import { Teams } from "./components/Teams";
import { Clients } from "./components/Clients";
import { StaffEngine } from "./components/StaffEngine";
import { Reallocations } from "./components/Reallocations";
import { Reports } from "./components/Reports";
import { AuditTrail } from "./components/AuditTrail";
import { FinAnsLogo } from "./components/FinAnsLogo";
import { LicensingAndStorage } from "./components/LicensingAndStorage";
import { LicenseLockOverlay } from "./components/LicenseLockOverlay";
import { 
  Menu, X, LayoutDashboard, CalendarRange, Users, Building, 
  UserSquare2, ArrowLeftRight, FileText, ClipboardList, Eye, 
  LogOut, Cloud, CloudOff, RefreshCw, KeyRound, Copy, Check,
  FolderKanban, FolderOpen, FileCode
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

function MainApp() {
  const { 
    currentUser, logout, syncCode, syncStatus, lastSyncTime, 
    db, enableSync, createNewSyncSession, disableSync, triggerImmediateSync,
    activeWorkspace, localFileHandle, localDirectoryHandle,
    licenseStatus, licenseType, expiresAt
  } = useFlow();

  const [currentRoute, setCurrentRoute] = useState<string>("dash");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSyncSettingsOpen, setIsSyncSettingsOpen] = useState(false);
  const [inputCode, setInputCode] = useState("");
  const [copied, setCopied] = useState(false);

  // States to pass filter triggers from dashboard to Allotment board
  const [filterUser, setFilterUser] = useState("All");
  const [filterStatus, setFilterStatus] = useState("Active");

  const getSubscriptionBadge = () => {
    const typeLabel = licenseType === "trial" ? "Trial" : licenseType === "monthly" ? "Monthly" : licenseType === "yearly_1" ? "1-Yr" : licenseType === "yearly_2" ? "2-Yr" : licenseType === "lifetime" ? "Lifetime" : "No Plan";
    if (licenseType === "lifetime") {
      return { text: "Lifetime", class: "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" };
    }
    if (!expiresAt) {
      return { text: "Unlicensed", class: "bg-rose-500/10 border-rose-500/20 text-rose-400" };
    }
    const diff = expiresAt - Date.now();
    if (diff <= 0) {
      return { text: `${typeLabel} (Exp)`, class: "bg-rose-500/10 border-rose-500/20 text-rose-400" };
    }
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return { text: `${typeLabel} (${days}d)`, class: "bg-sky-500/10 border-sky-500/20 text-sky-400" };
  };

  if (!currentUser) {
    return <LoginOverlay />;
  }

  const isManagerOrAdmin = currentUser.role !== UserRole.EMPLOYEE;
  const isAdmin = currentUser.role === UserRole.ADMIN;

  // Pending reallocations count badge
  const pendingReallocsCount = db.reallocations.length;

  // Sidebar navigation routes config
  const navItems = [
    { id: "dash", label: "Dashboard", icon: <LayoutDashboard size={16} />, visible: true },
    { id: "work", label: "Allotment Board", icon: <ClipboardList size={16} />, visible: true },
    { id: "daily", label: "Daily Log", icon: <CalendarRange size={16} />, visible: true },
    { 
      id: "reallocate", 
      label: "Reallocations", 
      icon: <ArrowLeftRight size={16} />, 
      visible: isManagerOrAdmin,
      badge: pendingReallocsCount > 0 ? pendingReallocsCount : undefined
    },
    { id: "recurring", label: "Scheduler", icon: <CalendarRange size={16} />, visible: isManagerOrAdmin },
    { id: "teams", label: "Teams", icon: <Users size={16} />, visible: isManagerOrAdmin },
    { id: "clients", label: "Clients", icon: <Building size={16} />, visible: isManagerOrAdmin },
    { id: "users", label: "Staff Engine", icon: <UserSquare2 size={16} />, visible: isAdmin },
    { id: "reports", label: "Reports", icon: <FileText size={16} />, visible: true },
    { id: "license", label: "Licensing & Storage", icon: <KeyRound size={16} />, visible: true },
    { id: "audit", label: "Audit Trail", icon: <Eye size={16} />, visible: isManagerOrAdmin },
  ];

  const handleCopyCode = () => {
    if (!syncCode) return;
    navigator.clipboard.writeText(syncCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveSyncSetting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputCode.trim()) return;
    const success = await enableSync(inputCode.trim().toUpperCase());
    if (success) {
      setInputCode("");
      setIsSyncSettingsOpen(false);
    } else {
      alert("Invalid Code or Connection failure.");
    }
  };

  const handleCreateNewSession = async () => {
    const code = await createNewSyncSession();
    if (code) {
      setIsSyncSettingsOpen(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f1115] flex flex-col md:flex-row text-slate-200 antialiased font-sans">
      
      {/* SIDEBAR - Desktop view */}
      <aside className="hidden md:flex flex-col w-64 bg-[#16191f] text-slate-300 border-r border-slate-800 p-5 shrink-0 select-none no-print">
        {/* Brand header */}
        <div className="mb-8 select-none">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[9px] uppercase font-mono font-bold tracking-wider bg-blue-500/10 text-blue-400 border border-blue-500/20 mb-3.5">
            FLOW Suite
          </span>
          <div className="flex items-center gap-3">
            <FinAnsLogo size={36} className="text-white hover:scale-105" />
            <div className="flex flex-col">
              <div className="flex items-center font-display leading-none">
                <span className="font-extrabold text-white text-sm tracking-wide">FIN.ANS</span>
                <span className="font-black text-sky-400 text-sm ml-1.5 tracking-wider italic bg-gradient-to-r from-sky-400 to-blue-400 bg-clip-text text-transparent">FLOW</span>
              </div>
              <p className="text-[10px] text-slate-500 font-medium leading-none mt-1">Work • Track • Deliver</p>
            </div>
          </div>
        </div>

        {/* Navigation listings */}
        <nav className="flex-1 space-y-1 overflow-y-auto pr-1 select-none">
          {navItems.filter(item => item.visible).map(item => (
            <button
              key={item.id}
              onClick={() => {
                setCurrentRoute(item.id);
                // Clear filters when going into Allotment Board from menu directly
                if (item.id === "work") {
                  setFilterUser("All");
                  setFilterStatus("Active");
                }
              }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-150 ${
                currentRoute === item.id 
                  ? "bg-slate-800 text-white font-bold shadow-sm shadow-black/20" 
                  : "hover:bg-slate-800/50 text-slate-450 hover:text-slate-200"
              }`}
            >
              <div className="flex items-center gap-3">
                {item.icon}
                <span>{item.label}</span>
              </div>
              {item.badge !== undefined && (
                <span className="px-2 py-0.5 bg-rose-500 text-white text-[10px] font-bold font-mono rounded-full leading-none animate-pulse">
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="pt-4 border-t border-slate-800/80 mt-auto space-y-3 shrink-0">
          {/* Active user claim */}
          <div className="bg-slate-900/50 p-3 rounded-xl border border-slate-800 text-xs space-y-2">
            <div>
              <span className="text-[9px] text-slate-500 uppercase tracking-widest block mb-0.5">Active Tenant</span>
              <div className="font-bold text-blue-400 truncate flex items-center gap-1.5">
                <FolderKanban size={12} />
                {activeWorkspace}
              </div>
              {localFileHandle && (
                <div className="mt-1.5 inline-flex items-center gap-1 text-[9px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                  <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
                  PC File Sync Active
                </div>
              )}
              {localDirectoryHandle && (
                <div className="mt-1.5 inline-flex items-center gap-1 text-[9px] font-mono text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.5 rounded">
                  <span className="w-1 h-1 rounded-full bg-indigo-500 animate-pulse" />
                  PC Folder Sync Active
                </div>
              )}
            </div>
            <div className="h-px bg-slate-800" />
            <div>
              <span className="text-[9px] text-slate-500 uppercase tracking-widest block mb-0.5">Logged claim</span>
              <div className="font-bold text-slate-200 truncate">{currentUser.name}</div>
              <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                <div className="inline-flex px-1.5 py-0.5 bg-blue-500/10 border border-blue-500/20 rounded text-[9px] font-bold text-blue-400 uppercase font-mono tracking-wider">
                  {currentUser.role}
                </div>
                <div className={`inline-flex items-center gap-1 px-1.5 py-0.5 border rounded text-[9px] font-bold font-mono uppercase ${getSubscriptionBadge().class}`}>
                  <span className="w-1 h-1 rounded-full bg-current" />
                  {getSubscriptionBadge().text}
                </div>
              </div>
            </div>
          </div>

          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 border border-slate-800 hover:border-slate-700 text-rose-400 hover:text-rose-300 hover:bg-slate-800/20 text-xs font-semibold rounded-xl transition-all"
          >
            <LogOut size={14} />
            Logout System
          </button>
        </div>
      </aside>

      {/* MOBILE BAR */}
      <header className="md:hidden flex items-center justify-between bg-[#16191f] text-white py-3.5 px-4 border-b border-slate-800 no-print">
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} 
            className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-300"
          >
            {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="flex items-center gap-2">
            <FinAnsLogo size={28} strokeWidth={8.5} className="text-white" />
            <div className="flex items-center font-display leading-none">
              <span className="font-extrabold text-white text-xs tracking-wide">FIN.ANS</span>
              <span className="font-black text-sky-400 text-xs ml-1 tracking-wider italic bg-gradient-to-r from-sky-400 to-blue-400 bg-clip-text text-transparent">FLOW</span>
            </div>
          </div>
        </div>

        {/* Simple sync status on mobile */}
        <button
          onClick={() => setIsSyncSettingsOpen(true)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-950 rounded-lg border border-slate-800 text-[10px]"
        >
          <span className={`w-1.5 h-1.5 rounded-full ${syncCode ? "bg-emerald-400 animate-ping" : "bg-slate-600"}`} />
          <span className="font-mono text-slate-300 font-bold">{syncCode || "OFFLINE"}</span>
        </button>
      </header>

      {/* MOBILE DRAWER */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <div className="fixed inset-0 z-40 md:hidden flex no-print">
            <div className="fixed inset-0 bg-slate-950/60" onClick={() => setIsMobileMenuOpen(false)} />
            <motion.div
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ type: "tween", duration: 0.2 }}
              className="relative w-64 bg-slate-900 text-slate-300 p-5 flex flex-col h-full shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6 border-b border-slate-800 pb-4">
                <div className="flex items-center gap-2.5">
                  <FinAnsLogo size={32} strokeWidth={8} className="text-white" />
                  <div className="flex flex-col">
                    <div className="flex items-center font-display leading-none">
                      <span className="font-extrabold text-white text-sm tracking-wide">FIN.ANS</span>
                      <span className="font-black text-sky-400 text-sm ml-1 tracking-wider italic bg-gradient-to-r from-sky-400 to-blue-400 bg-clip-text text-transparent">FLOW</span>
                    </div>
                    <p className="text-[9px] text-slate-500 font-medium leading-none mt-1">Work • Track • Deliver</p>
                  </div>
                </div>
                <button onClick={() => setIsMobileMenuOpen(false)} className="text-slate-400 hover:text-white p-1 rounded-lg">
                  <X size={18} />
                </button>
              </div>

              <nav className="flex-1 space-y-1 overflow-y-auto pr-1">
                {navItems.filter(item => item.visible).map(item => (
                  <button
                    key={item.id}
                    onClick={() => {
                      setCurrentRoute(item.id);
                      setIsMobileMenuOpen(false);
                      if (item.id === "work") {
                        setFilterUser("All");
                        setFilterStatus("Active");
                      }
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                      currentRoute === item.id 
                        ? "bg-slate-800 text-white font-bold" 
                        : "hover:bg-slate-800/40 text-slate-400"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {item.icon}
                      <span>{item.label}</span>
                    </div>
                    {item.badge !== undefined && (
                      <span className="px-2 py-0.5 bg-rose-500 text-white text-[9px] font-bold font-mono rounded-full">
                        {item.badge}
                      </span>
                    )}
                  </button>
                ))}
              </nav>

              <div className="pt-4 border-t border-slate-800 mt-auto space-y-3">
                <div className="bg-slate-950 p-2.5 rounded-xl text-[11px] space-y-2">
                  <div>
                    <span className="text-slate-500 uppercase tracking-widest text-[9px] block">Active Tenant</span>
                    <div className="font-bold text-blue-400 truncate flex items-center gap-1.5">
                      <FolderKanban size={11} />
                      {activeWorkspace}
                    </div>
                    {localFileHandle && (
                      <div className="mt-1 inline-flex items-center gap-1 text-[9px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded">
                        <span className="w-1 h-1 rounded-full bg-emerald-500 animate-pulse" />
                        PC File Sync Active
                      </div>
                    )}
                    {localDirectoryHandle && (
                      <div className="mt-1 inline-flex items-center gap-1 text-[9px] font-mono text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-1.5 py-0.5 rounded">
                        <span className="w-1 h-1 rounded-full bg-indigo-500 animate-pulse" />
                        PC Folder Sync Active
                      </div>
                    )}
                  </div>
                  <div className="h-px bg-slate-800/60" />
                  <div>
                    <span className="text-slate-500 uppercase tracking-widest text-[9px] block">Portal claims</span>
                    <div className="font-bold text-slate-200 truncate">{currentUser.name}</div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                      <span className="text-[9px] text-blue-400 font-mono font-bold px-1.5 py-0.5 bg-blue-500/10 border border-blue-500/20 rounded uppercase">{currentUser.role.toUpperCase()}</span>
                      <div className={`inline-flex items-center gap-1 px-1.5 py-0.5 border rounded text-[9px] font-bold font-mono uppercase ${getSubscriptionBadge().class}`}>
                        <span className="w-1 h-1 rounded-full bg-current" />
                        {getSubscriptionBadge().text}
                      </div>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => { setIsMobileMenuOpen(false); logout(); }}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 border border-slate-800 text-rose-400 hover:bg-slate-800/20 text-xs font-semibold rounded-xl"
                >
                  <LogOut size={13} />
                  Logout System
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MAIN CONTAINER */}
      <main className="flex-1 flex flex-col min-w-0">
        
        {/* MAIN HEADER bar - with Sync settings controls */}
        <header className="hidden md:flex justify-between items-center bg-[#16191f] border-b border-slate-800 px-8 py-3.5 no-print select-none shrink-0">
          <div className="flex items-center gap-3">
            {/* Sync heartbeat display */}
            <div 
              onClick={() => setIsSyncSettingsOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 bg-slate-900/50 border border-slate-800 hover:border-slate-700 rounded-xl cursor-pointer select-none transition-all"
            >
              <div className="relative">
                {syncStatus === "syncing" ? (
                  <RefreshCw size={14} className="text-blue-400 animate-spin" />
                ) : syncCode ? (
                  <>
                    <Cloud size={14} className="text-emerald-400" />
                    <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-emerald-400 rounded-full animate-ping" />
                  </>
                ) : (
                  <CloudOff size={14} className="text-slate-500" />
                )}
              </div>
              <div className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
                {syncCode ? (
                  <>
                    <span>Cloud Sync Active:</span>
                    <span className="font-mono font-bold text-blue-400 bg-blue-500/10 border border-blue-500/20 px-1.5 py-0.5 rounded leading-none">
                      {syncCode}
                    </span>
                  </>
                ) : (
                  <span>Offline Storage Mode</span>
                )}
              </div>
            </div>

            {/* Quick Refresh Trigger */}
            {syncCode && (
              <button
                onClick={triggerImmediateSync}
                disabled={syncStatus === "syncing"}
                title="Force refresh database"
                className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-transparent hover:border-slate-700 rounded-lg transition-all"
              >
                <RefreshCw size={14} className={syncStatus === "syncing" ? "animate-spin" : ""} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[11px] text-slate-500 font-mono">
              {syncStatus === "synced" && lastSyncTime ? `Last sync: ${lastSyncTime}` : "Local DB Ready"}
            </span>
            <div className="h-4 w-px bg-slate-800" />
            <div className="text-xs font-semibold text-slate-300 bg-slate-900/50 border border-slate-800 px-3 py-1.5 rounded-xl">
              User Claim: <span className="text-blue-400 font-bold font-mono">{currentUser.name}</span>
            </div>
          </div>
        </header>

        {/* SCROLLABLE INTERFACE PORTAL */}
        <div className="flex-1 p-4 md:p-8 overflow-y-auto">
          {currentRoute === "dash" && (
            <Dashboard 
              onRoute={setCurrentRoute} 
              setFilterUser={setFilterUser} 
              setFilterStatus={setFilterStatus} 
            />
          )}
          {currentRoute === "work" && (
            <AllotmentBoard 
              filterUser={filterUser} 
              setFilterUser={setFilterUser}
              filterStatus={filterStatus}
              setFilterStatus={setFilterStatus}
            />
          )}
          {currentRoute === "daily" && <DailyLog />}
          {currentRoute === "reallocate" && <Reallocations />}
          {currentRoute === "recurring" && <Scheduler />}
          {currentRoute === "teams" && <Teams />}
          {currentRoute === "clients" && <Clients />}
          {currentRoute === "users" && <StaffEngine />}
          {currentRoute === "reports" && <Reports />}
          {currentRoute === "license" && <LicensingAndStorage />}
          {currentRoute === "audit" && <AuditTrail />}
        </div>
      </main>

      {/* MODAL: Cloud Sync Settings Box */}
      <AnimatePresence>
        {isSyncSettingsOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#16191f] border border-slate-800 rounded-3xl p-6 shadow-xl w-full max-w-md text-slate-300"
            >
              <div className="flex justify-between items-center pb-3 border-b border-slate-800 mb-5">
                <h3 className="text-base font-bold text-white flex items-center gap-1.5">
                  <Cloud size={18} className="text-blue-400 animate-pulse" />
                  Cloud Synchronization Controls
                </h3>
                <button onClick={() => setIsSyncSettingsOpen(false)} className="text-slate-450 hover:text-white p-1 rounded-lg">
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-4">
                {/* Active Sync Session parameters */}
                {syncCode ? (
                  <div className="p-4 bg-slate-900/40 border border-slate-800 rounded-2xl space-y-3">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400">Current Session Code:</span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-black text-sm text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20 select-all">
                          {syncCode}
                        </span>
                        <button
                          onClick={handleCopyCode}
                          title="Copy Sync Code"
                          className="p-1.5 bg-slate-800 border border-slate-750 text-slate-400 hover:text-slate-200 rounded-lg transition-all active:scale-90"
                        >
                          {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                        </button>
                      </div>
                    </div>

                    <div className="text-xs space-y-1 font-medium text-slate-300">
                      <p className="flex justify-between">
                        <span>Connection Status:</span>
                        <span className="text-emerald-400 font-bold">Synchronized</span>
                      </p>
                      <p className="flex justify-between">
                        <span>Background Polling:</span>
                        <span className="text-slate-500 font-mono">5s active intervals</span>
                      </p>
                      {lastSyncTime && (
                        <p className="flex justify-between">
                          <span>Last Sync Completed:</span>
                          <span className="text-slate-400">{lastSyncTime}</span>
                        </p>
                      )}
                    </div>

                    <button
                      onClick={disableSync}
                      className="w-full py-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 font-bold text-xs rounded-xl transition-all"
                    >
                      Disconnect Cloud Sync (Go Local-Offline)
                    </button>
                  </div>
                ) : (
                  <div className="p-4 bg-slate-900/40 border border-slate-800 rounded-2xl text-center">
                    <CloudOff size={32} className="text-slate-500 mx-auto mb-2" />
                    <h4 className="text-xs font-bold text-slate-300">Local Storage Active</h4>
                    <p className="text-[11px] text-slate-400 max-w-xs mx-auto mt-1">
                      Data is stored on this browser only. Connect or generate a Cloud Sync Code to sync dynamically with mobile devices and other desks.
                    </p>
                  </div>
                )}

                {/* Connect/Creation controls */}
                <div className="pt-2 space-y-3.5">
                  <form onSubmit={handleSaveSyncSetting}>
                    <label className="block text-xs font-bold text-slate-400 mb-1.5">Connect to Existing Sync Code</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={inputCode}
                        onChange={e => setInputCode(e.target.value)}
                        placeholder="e.g. A9B8X2"
                        maxLength={12}
                        className="flex-1 bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-white focus:outline-none transition-all uppercase font-mono"
                      />
                      <button
                        type="submit"
                        disabled={!inputCode.trim()}
                        className="bg-blue-600 hover:bg-blue-500 text-white rounded-xl px-4 text-xs font-bold transition-all disabled:opacity-40"
                      >
                        Connect
                      </button>
                    </div>
                  </form>

                  {!syncCode && (
                    <>
                      <div className="text-center text-[10px] text-slate-500 font-mono uppercase tracking-widest font-black">OR</div>

                      <button
                        onClick={handleCreateNewSession}
                        className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-sm transition-all"
                      >
                        Generate Brand New Sync Session Code
                      </button>
                    </>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-800 flex justify-end">
                  <button
                    onClick={() => setIsSyncSettingsOpen(false)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-xl"
                  >
                    Close Settings
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      
      {/* License lock protection overlay */}
      {(licenseStatus === "expired" || licenseStatus === "trial_expired" || licenseStatus === "unlicensed") && (
        <LicenseLockOverlay />
      )}
    </div>
  );
}

export default function App() {
  return (
    <FlowProvider>
      <MainApp />
    </FlowProvider>
  );
}
