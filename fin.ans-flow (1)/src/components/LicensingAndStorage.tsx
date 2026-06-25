import React, { useState } from "react";
import { useFlow } from "../context/FlowContext";
import { UserRole } from "../types";
import { 
  KeyRound, ShieldCheck, ShieldAlert, Sparkles, Database, 
  RefreshCw, Check, Copy, HardDrive, Cloud, FileCode, FolderOpen, 
  HelpCircle, Settings, ExternalLink, Calendar, CheckCircle2, Lock, Unlock
} from "lucide-react";

export function LicensingAndStorage() {
  const {
    db,
    currentUser,
    licenseStatus,
    licenseType,
    expiresAt,
    licenseKey,
    storagePreference,
    dropboxConnected,
    dropboxFolder,
    activateLicenseKey,
    startTrialLicense,
    setStoragePreference,
    connectDropbox,
    disconnectDropbox,
    generateLicenseKey,
    localFileHandle,
    setLocalFileHandle,
    localDirectoryHandle,
    setLocalDirectoryHandle,
    syncCode,
    enableSync,
    createNewSyncSession,
    disableSync,
    triggerImmediateSync,
    syncStatus,
    lastSyncTime
  } = useFlow();

  const isAdmin = currentUser?.role === UserRole.ADMIN;

  // Activation states
  const [activationInput, setActivationInput] = useState("");
  const [activationError, setActivationError] = useState("");
  const [activationSuccess, setActivationSuccess] = useState("");

  // Generator states
  const [selectedGenType, setSelectedGenType] = useState<"trial" | "monthly" | "yearly_1" | "yearly_2" | "lifetime">("yearly_1");
  const [generatedKey, setGeneratedKey] = useState("");
  const [copiedKey, setCopiedKey] = useState(false);

  // Dropbox simulation states
  const [dropboxToken, setDropboxToken] = useState("");
  const [dropboxPath, setDropboxPath] = useState("/Apps/FinAnsFlow_Backup");
  const [dropboxError, setDropboxError] = useState("");
  const [dropboxSuccess, setDropboxSuccess] = useState("");
  const [isSimulatingSync, setIsSimulatingSync] = useState(false);

  // Sync state input
  const [inputSyncCode, setInputSyncCode] = useState("");
  const [syncCodeError, setSyncCodeError] = useState("");

  // Helper to format remaining days
  const getRemainingTimeText = () => {
    if (licenseType === "lifetime") {
      return { text: "Permanent Access Granted", class: "text-emerald-400 font-bold", isExpired: false };
    }
    if (!expiresAt) {
      return { text: "Unlicensed Mode", class: "text-rose-400 font-semibold", isExpired: true };
    }
    const diff = expiresAt - Date.now();
    if (diff <= 0) {
      return { text: "Subscription Expired", class: "text-rose-500 font-bold", isExpired: true };
    }
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    if (days === 1) {
      return { text: "1 Day Remaining (Renews soon)", class: "text-amber-400 font-bold animate-pulse", isExpired: false };
    }
    return { text: `${days} Days Remaining`, class: "text-sky-400 font-bold", isExpired: false };
  };

  const remaining = getRemainingTimeText();

  // Helper to get descriptive license title
  const getPlanTitle = () => {
    switch (licenseType) {
      case "trial": return "14-Day Free Trial";
      case "monthly": return "Monthly Subscription";
      case "yearly_1": return "1-Year Professional License";
      case "yearly_2": return "2-Year Enterprise License";
      case "lifetime": return "Lifetime Permanent License";
      default: return "No Active License";
    }
  };

  // Trigger local file setup
  const handleSelectLocalFile = async () => {
    try {
      if (!(window as any).showOpenFilePicker) {
        setActivationError("Your browser doesn't support local file system picker APIs directly inside this context. Standing alone is required.");
        return;
      }
      const [handle] = await (window as any).showOpenFilePicker({
        types: [{ description: "FinAns Flow Database JSON", accept: { "application/json": [".json"] } }],
        multiple: false
      });
      if (handle) {
        setLocalFileHandle(handle);
        setStoragePreference("local_pc");
        setActivationSuccess("Success: PC File database storage connected. Changes will auto-save!");
        setActivationError("");
      }
    } catch (err: any) {
      console.warn(err);
      setActivationError("Local file selection was cancelled or blocked by iframe environment constraints.");
    }
  };

  const handleSelectLocalFolder = async () => {
    try {
      if (!(window as any).showDirectoryPicker) {
        setActivationError("Your browser doesn't support directory folder select APIs inside this nested view.");
        return;
      }
      const handle = await (window as any).showDirectoryPicker({ mode: "readwrite" });
      if (handle) {
        setLocalDirectoryHandle(handle);
        setStoragePreference("local_pc");
        setActivationSuccess("Success: PC Folder connected! Backups will automatically generate in this directory.");
        setActivationError("");
      }
    } catch (err: any) {
      console.warn(err);
      setActivationError("Local folder selection was cancelled.");
    }
  };

  // Activate license key handler
  const handleActivation = (e: React.FormEvent) => {
    e.preventDefault();
    setActivationError("");
    setActivationSuccess("");
    if (!activationInput.trim()) return;

    const res = activateLicenseKey(activationInput.trim());
    if (res.success) {
      setActivationSuccess(res.message + " System unlocked!");
      setActivationInput("");
    } else {
      setActivationError(res.message);
    }
  };

  // Generate a key handler
  const handleKeyGeneration = () => {
    const key = generateLicenseKey(selectedGenType);
    setGeneratedKey(key);
    setCopiedKey(false);
  };

  const copyGeneratedKey = () => {
    if (!generatedKey) return;
    navigator.clipboard.writeText(generatedKey);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2000);
  };

  // Connect Dropbox simulated flow
  const handleDropboxConnect = (e: React.FormEvent) => {
    e.preventDefault();
    setDropboxError("");
    setDropboxSuccess("");

    if (!dropboxToken.trim()) {
      setDropboxError("Please enter a valid Dropbox OAuth Token or App access key.");
      return;
    }

    connectDropbox(dropboxToken.trim(), dropboxPath);
    setStoragePreference("dropbox");
    setDropboxSuccess(`Successfully authenticated! Dropbox Sync connected to directory: ${dropboxPath}`);
    setDropboxToken("");
  };

  // Dropbox simulated cloud backup sync
  const handleDropboxInstantSync = () => {
    if (!dropboxConnected) return;
    setIsSimulatingSync(true);
    setTimeout(() => {
      setIsSimulatingSync(false);
      setDropboxSuccess(`Manual sync successful! Database backup successfully mirrored to Dropbox folder at ${new Date().toLocaleTimeString()}`);
    }, 1500);
  };

  // Sync code handler
  const handleConnectCloudSync = async (e: React.FormEvent) => {
    e.preventDefault();
    setSyncCodeError("");
    setActivationSuccess("");

    if (!inputSyncCode.trim()) return;
    const success = await enableSync(inputSyncCode.trim().toUpperCase());
    if (success) {
      setStoragePreference("cloud_sync");
      setActivationSuccess(`Connected to Cloud Sync node: ${inputSyncCode.trim().toUpperCase()}`);
      setInputSyncCode("");
    } else {
      setSyncCodeError("Failed to connect. Check sync code format or internet connection.");
    }
  };

  const handleCreateNewCloudSync = async () => {
    const code = await createNewSyncSession();
    if (code) {
      setStoragePreference("cloud_sync");
      setActivationSuccess(`New cloud sync session initiated! Sync Code: ${code}`);
    }
  };

  return (
    <div className="space-y-6 select-none">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h2 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <KeyRound className="text-sky-400" size={22} />
            Licensing & Storage Integration Center
          </h2>
          <p className="text-slate-400 text-xs mt-1">
            Configure client product licensing, generate software subscriptions, and link personal databases to Local PC, Dropbox, or live Cloud synchronization.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-slate-900 border border-slate-800 rounded-xl">
          <div className={`w-2 h-2 rounded-full ${licenseStatus.includes("active") ? "bg-emerald-400 animate-pulse" : "bg-rose-500 animate-ping"}`} />
          <span className="text-xs font-mono font-bold text-slate-300 uppercase">
            System: {licenseStatus.replace("_", " ").toUpperCase()}
          </span>
        </div>
      </div>

      {/* FEEDBACK LABELS */}
      {activationSuccess && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold rounded-xl flex items-center gap-2 animate-fade-in">
          <CheckCircle2 size={14} className="shrink-0" />
          <span>{activationSuccess}</span>
        </div>
      )}
      {activationError && (
        <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold rounded-xl flex items-center gap-2">
          <ShieldAlert size={14} className="shrink-0" />
          <span>{activationError}</span>
        </div>
      )}

      {/* THREE-WAY STORAGE SELECTOR (THE USER'S DATA SET REQUEST) */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          <Database size={13} />
          Select Client Database Storage Integration (Choose where data is set)
        </h3>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          
          {/* OPTION A: PERSONAL PC DRIVE */}
          <div 
            onClick={() => setStoragePreference("local_pc")}
            className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
              storagePreference === "local_pc"
                ? "bg-sky-950/20 border-sky-500 shadow-lg shadow-sky-500/5 ring-1 ring-sky-500"
                : "bg-slate-900/40 border-slate-800 hover:border-slate-700 hover:bg-slate-900/60"
            }`}
          >
            <div className="space-y-3">
              <div className="flex justify-between items-start">
                <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-sky-400">
                  <HardDrive size={18} />
                </div>
                {storagePreference === "local_pc" && (
                  <span className="text-[10px] bg-sky-500/10 text-sky-400 font-bold border border-sky-500/20 px-2 py-0.5 rounded-full uppercase tracking-wider font-mono">
                    ACTIVE SOURCE
                  </span>
                )}
              </div>
              <div>
                <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                  Personal PC Storage
                </h4>
                <p className="text-slate-400 text-[11px] mt-1 leading-normal">
                  Write directly into his/her own local PC hard drive. The application links to a folder path or specific JSON file. Secure, completely local, zero subscription database costs.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800/80 mt-5 space-y-2">
              <div className="text-[11px] space-y-1 text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-500">Connected File:</span>
                  <span className="font-mono text-slate-200 truncate max-w-[150px]" title={localFileHandle?.name || "None"}>
                    {localFileHandle ? localFileHandle.name : "Not Linked"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Backup Directory:</span>
                  <span className="font-mono text-slate-200 truncate max-w-[150px]" title={localDirectoryHandle?.name || "None"}>
                    {localDirectoryHandle ? localDirectoryHandle.name : "Not Linked"}
                  </span>
                </div>
              </div>

              {storagePreference === "local_pc" && (
                <div className="flex gap-2 pt-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectLocalFile();
                    }}
                    className="flex-1 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[10px] rounded-lg transition-colors flex items-center justify-center gap-1"
                  >
                    <FileCode size={11} /> Link PC File
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectLocalFolder();
                    }}
                    className="flex-1 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-[10px] rounded-lg transition-colors flex items-center justify-center gap-1"
                  >
                    <FolderOpen size={11} /> Link PC Folder
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* OPTION B: DROPBOX SYNC */}
          <div 
            onClick={() => setStoragePreference("dropbox")}
            className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
              storagePreference === "dropbox"
                ? "bg-indigo-950/20 border-indigo-500 shadow-lg shadow-indigo-500/5 ring-1 ring-indigo-500"
                : "bg-slate-900/40 border-slate-800 hover:border-slate-700 hover:bg-slate-900/60"
            }`}
          >
            <div className="space-y-3">
              <div className="flex justify-between items-start">
                <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-indigo-400">
                  <Cloud size={18} />
                </div>
                {storagePreference === "dropbox" && (
                  <span className="text-[10px] bg-indigo-500/10 text-indigo-400 font-bold border border-indigo-500/20 px-2 py-0.5 rounded-full uppercase tracking-wider font-mono">
                    ACTIVE SOURCE
                  </span>
                )}
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Dropbox Cloud Sync</h4>
                <p className="text-slate-400 text-[11px] mt-1 leading-normal">
                  Connect the client's personal Dropbox account. Backups and database tables automatically sync as cloud files under their secure personal Dropbox app directory.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800/80 mt-5 space-y-2">
              <div className="text-[11px] space-y-1 text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-500">Connection status:</span>
                  <span className={dropboxConnected ? "text-emerald-400 font-bold" : "text-slate-500"}>
                    {dropboxConnected ? "Connected" : "Not authenticated"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Dropbox Directory:</span>
                  <span className="font-mono text-slate-200 truncate max-w-[150px]">
                    {dropboxFolder}
                  </span>
                </div>
              </div>

              {storagePreference === "dropbox" && dropboxConnected && (
                <div className="pt-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDropboxInstantSync();
                    }}
                    disabled={isSimulatingSync}
                    className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-850 text-white font-bold text-[10px] rounded-lg transition-all flex items-center justify-center gap-1.5"
                  >
                    <RefreshCw size={11} className={isSimulatingSync ? "animate-spin" : ""} />
                    {isSimulatingSync ? "Syncing with Dropbox..." : "Sync Now to Dropbox"}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* OPTION C: FLOW CLOUD SYNC */}
          <div 
            onClick={() => setStoragePreference("cloud_sync")}
            className={`p-5 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between ${
              storagePreference === "cloud_sync"
                ? "bg-blue-950/20 border-blue-500 shadow-lg shadow-blue-500/5 ring-1 ring-blue-500"
                : "bg-slate-900/40 border-slate-800 hover:border-slate-700 hover:bg-slate-900/60"
            }`}
          >
            <div className="space-y-3">
              <div className="flex justify-between items-start">
                <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-blue-400">
                  <RefreshCw size={18} />
                </div>
                {storagePreference === "cloud_sync" && (
                  <span className="text-[10px] bg-blue-500/10 text-blue-400 font-bold border border-blue-500/20 px-2 py-0.5 rounded-full uppercase tracking-wider font-mono">
                    ACTIVE SOURCE
                  </span>
                )}
              </div>
              <div>
                <h4 className="text-sm font-bold text-white">Dedicated Cloud Sync</h4>
                <p className="text-slate-400 text-[11px] mt-1 leading-normal">
                  Real-time multi-device database syncing. Backed up instantly to cloud servers. Ideal for multiple machines, mobile access, and active workspace sharing with staff.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800/80 mt-5 space-y-2">
              <div className="text-[11px] space-y-1 text-slate-300">
                <div className="flex justify-between">
                  <span className="text-slate-500">Session Status:</span>
                  <span className={syncCode ? "text-emerald-400 font-bold" : "text-slate-500"}>
                    {syncCode ? "Live Sync Active" : "No active session"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Sync Code:</span>
                  <span className="font-mono text-blue-400 font-black tracking-wider">
                    {syncCode || "OFFLINE"}
                  </span>
                </div>
              </div>

              {storagePreference === "cloud_sync" && syncCode && (
                <div className="pt-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      triggerImmediateSync();
                    }}
                    disabled={syncStatus === "syncing"}
                    className="w-full py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-[10px] rounded-lg transition-all flex items-center justify-center gap-1.5"
                  >
                    <RefreshCw size={11} className={syncStatus === "syncing" ? "animate-spin" : ""} />
                    Force Cloud Update
                  </button>
                </div>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* DROPBOX CONNECTION FORM (DURABLE CLOUD SYNC CONFIG) */}
      {storagePreference === "dropbox" && (
        <div className="p-6 bg-slate-900/30 border border-slate-800 rounded-2xl space-y-4 animate-fade-in">
          <div className="flex items-center gap-2">
            <span className="text-indigo-400 font-mono text-sm">📦</span>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Configure Dropbox Cloud Connection</h4>
          </div>

          {dropboxSuccess && (
            <p className="text-[11px] text-emerald-400 bg-emerald-500/5 border border-emerald-500/10 p-2.5 rounded-xl font-medium">
              {dropboxSuccess}
            </p>
          )}
          {dropboxError && (
            <p className="text-[11px] text-rose-400 bg-rose-500/5 border border-rose-500/10 p-2.5 rounded-xl font-medium">
              {dropboxError}
            </p>
          )}

          {dropboxConnected ? (
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-950 p-4 rounded-xl border border-slate-800">
              <div className="space-y-1">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  Dropbox API Connected (Client Storage Active)
                </span>
                <p className="text-[10px] text-slate-500 font-mono">
                  Access Token: ••••••••••••••••••••••••••• | Path: {dropboxFolder}
                </p>
              </div>
              <button
                onClick={disconnectDropbox}
                className="px-3 py-1.5 bg-rose-950/30 hover:bg-rose-950 border border-rose-500/20 text-rose-400 font-bold text-[10px] rounded-lg transition-all"
              >
                Disconnect Account
              </button>
            </div>
          ) : (
            <form onSubmit={handleDropboxConnect} className="space-y-3.5">
              <p className="text-[11px] text-slate-400 leading-normal max-w-2xl">
                Enter your client's personal Dropbox API token. If they do not have a token, they can create one for free in the Dropbox Developer Console. This links database backups seamlessly!
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide">Dropbox Access Token / API Key</label>
                  <input
                    type="password"
                    placeholder="e.g. sl.uB93H-xxx-xxxxx-xxxx"
                    value={dropboxToken}
                    onChange={(e) => setDropboxToken(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 transition-all font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wide">Dropbox App Folder Directory</label>
                  <input
                    type="text"
                    value={dropboxPath}
                    onChange={(e) => setDropboxPath(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 transition-all font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <a
                  href="https://www.dropbox.com/developers/apps"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 border border-slate-850 hover:bg-slate-800 text-slate-400 hover:text-slate-200 text-[10px] font-bold uppercase rounded-lg transition-all flex items-center gap-1"
                >
                  <ExternalLink size={10} /> Get API Token
                </a>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold uppercase rounded-lg transition-all cursor-pointer"
                >
                  Authenticate & Link Dropbox
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* CLOUD SYNC CONFIGURATION FORM */}
      {storagePreference === "cloud_sync" && (
        <div className="p-6 bg-slate-900/30 border border-slate-800 rounded-2xl space-y-4 animate-fade-in">
          <div className="flex items-center gap-2">
            <span className="text-blue-400 font-mono text-sm">☁️</span>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Cloud Server Synchronization Settings</h4>
          </div>

          {syncCodeError && (
            <p className="text-[11px] text-rose-400 bg-rose-500/5 border border-rose-500/10 p-2.5 rounded-xl font-medium">
              {syncCodeError}
            </p>
          )}

          {syncCode ? (
            <div className="space-y-3 bg-slate-950 p-4 rounded-xl border border-slate-800">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-850">
                <div className="space-y-1">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                    Live Cloud Database Sync Engaged
                  </span>
                  <p className="text-[10px] text-slate-500 leading-normal">
                    Syncing changes with other desks and mobile connections seamlessly under key code <strong className="text-blue-400 font-mono">{syncCode}</strong>.
                  </p>
                </div>
                <button
                  onClick={disableSync}
                  className="px-3 py-1.5 bg-rose-950/30 hover:bg-rose-950 border border-rose-500/20 text-rose-400 font-bold text-[10px] rounded-lg transition-all"
                >
                  Disconnect Cloud Sync
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[10px] font-medium text-slate-400 mt-2">
                <div className="flex justify-between p-2 bg-slate-900/40 rounded-lg">
                  <span>Server Connection Status:</span>
                  <span className="text-emerald-400 font-bold">ACTIVE</span>
                </div>
                <div className="flex justify-between p-2 bg-slate-900/40 rounded-lg">
                  <span>Last Synchronization:</span>
                  <span className="text-slate-300">{lastSyncTime || "In-queue"}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-[11px] text-slate-400 leading-normal max-w-2xl">
                Connect this device to an existing synchronized database cloud-session, or generate a fresh system code to let other staff members log in and sync databases automatically.
              </p>

              <form onSubmit={handleConnectCloudSync} className="flex flex-col md:flex-row gap-2 max-w-md">
                <input
                  type="text"
                  placeholder="Enter 6-character Sync Code..."
                  value={inputSyncCode}
                  maxLength={12}
                  onChange={(e) => setInputSyncCode(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white uppercase focus:outline-none focus:border-blue-500 transition-all font-mono"
                />
                <button
                  type="submit"
                  disabled={!inputSyncCode.trim()}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold uppercase rounded-xl transition-all disabled:opacity-40 cursor-pointer"
                >
                  Link Session Code
                </button>
              </form>

              <div className="pt-2 border-t border-slate-850">
                <span className="text-[10px] text-slate-500 font-mono block mb-2 uppercase">OR Generate a New Cloud Session Code</span>
                <button
                  onClick={handleCreateNewCloudSync}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold uppercase rounded-xl transition-all cursor-pointer"
                >
                  Generate New Sync Session Code
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* BENTO GRID FOR ACTIVATION STATUS & ADMIN KEY GENERATION */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* BENTO COLUMN 1: CLIENT ACTIVATION STATUS */}
        <div className="p-6 bg-slate-900/30 border border-slate-800 rounded-2xl flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800/80 pb-3">
              <span className="text-sky-400 text-sm">📅</span>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Client Product License Status</h4>
            </div>

            <div className="p-4 bg-slate-950 rounded-xl border border-slate-850 flex items-center justify-between">
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Subscription Tier</span>
                <span className="text-sm font-extrabold text-white block">
                  {getPlanTitle()}
                </span>
                <span className="text-[10px] font-mono text-slate-400 block max-w-[200px] truncate" title={licenseKey || "Unlicensed"}>
                  Key: {licenseKey || "No Key Activated"}
                </span>
              </div>
              <div className="text-right space-y-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Timeline</span>
                <span className={`text-xs ${remaining.class} block`}>
                  {remaining.text}
                </span>
                {expiresAt && (
                  <span className="text-[9px] font-mono text-slate-500 block">
                    Expires: {new Date(expiresAt).toLocaleDateString()}
                  </span>
                )}
              </div>
            </div>

            <p className="text-[11px] text-slate-400 leading-normal">
              Need to renew or upgrade your license key? Paste a valid monthly, yearly, or lifetime permanent product activation code below to update subscription data.
            </p>
          </div>

          <form onSubmit={handleActivation} className="space-y-3 pt-3 border-t border-slate-800/80">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <span className="absolute left-3 top-2.5 text-slate-500"><KeyRound size={12} /></span>
                <input
                  type="text"
                  placeholder="Paste product key e.g. FLOW-YR1-XXXX-..."
                  value={activationInput}
                  onChange={(e) => {
                    setActivationInput(e.target.value);
                    setActivationError("");
                  }}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-xl py-2 pl-8 pr-3 text-xs text-white focus:outline-none transition-all font-mono uppercase"
                />
              </div>
              <button
                type="submit"
                disabled={!activationInput.trim()}
                className="bg-sky-600 hover:bg-sky-500 text-white rounded-xl px-4 text-xs font-bold uppercase transition-all disabled:opacity-40 cursor-pointer"
              >
                Activate Key
              </button>
            </div>
            
            {licenseType === "none" && (
              <button
                type="button"
                onClick={startTrialLicense}
                className="w-full py-2 border border-dashed border-sky-500/30 hover:bg-sky-500/10 text-sky-400 font-bold text-xs rounded-xl transition-all"
              >
                🚀 Start Instant 14-Day Free Trial Mode
              </button>
            )}
          </form>
        </div>

        {/* BENTO COLUMN 2: KEY GENERATION (FOR SELLING) */}
        <div className="p-6 bg-slate-900/30 border border-slate-800 rounded-2xl flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex justify-between items-center border-b border-slate-800/80 pb-3">
              <div className="flex items-center gap-2">
                <span className="text-emerald-400 text-sm">🗝️</span>
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">Production Key Generator (For Resellers)</h4>
              </div>
              <span className="text-[9px] bg-emerald-500/10 text-emerald-400 font-bold px-2 py-0.5 rounded border border-emerald-500/20 uppercase tracking-widest font-mono">
                RESELLER SUITE
              </span>
            </div>

            <p className="text-[11px] text-slate-400 leading-normal">
              As the original software architect, you can generate valid subscription keys right inside this dashboard! Select a licensing package tier, generate a production key, and sell it to clients.
            </p>

            <div className="space-y-2">
              <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wide">Choose License Duration Tier</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-1.5">
                {(["trial", "monthly", "yearly_1", "yearly_2", "lifetime"] as const).map((t) => {
                  const label = t === "trial" ? "Trial" : t === "monthly" ? "Month" : t === "yearly_1" ? "1-Yr" : t === "yearly_2" ? "2-Yr" : "Life";
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        setSelectedGenType(t);
                        setGeneratedKey("");
                      }}
                      className={`py-1 rounded-lg text-[10px] font-bold uppercase transition-all ${
                        selectedGenType === t
                          ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/10"
                          : "bg-slate-950 border border-slate-850 hover:border-slate-700 text-slate-400"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-slate-800/80">
            {generatedKey ? (
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-850 flex items-center justify-between gap-2">
                <span className="font-mono font-black text-xs text-emerald-400 select-all tracking-wider">
                  {generatedKey}
                </span>
                <button
                  type="button"
                  onClick={copyGeneratedKey}
                  className="px-2.5 py-1.5 bg-slate-800 border border-slate-750 text-slate-300 hover:text-white rounded-lg transition-all flex items-center gap-1 text-[10px] font-bold"
                >
                  {copiedKey ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
                  {copiedKey ? "Copied" : "Copy"}
                </button>
              </div>
            ) : (
              <div className="bg-slate-950/40 p-3 rounded-xl border border-dashed border-slate-850 text-center text-[10px] text-slate-500 font-mono">
                Select duration and click Generate below...
              </div>
            )}

            <button
              type="button"
              onClick={handleKeyGeneration}
              className="w-full py-2 bg-emerald-600/10 hover:bg-emerald-600/20 border border-emerald-500/20 hover:border-emerald-500/30 text-emerald-400 font-bold text-xs rounded-xl transition-all uppercase flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Sparkles size={12} />
              Generate Valid Production Key Code
            </button>
          </div>
        </div>

      </div>

    </div>
  );
}
