import React, { useState, useEffect } from "react";
import { useFlow } from "../context/FlowContext";
import { UserRole } from "../types";
import { 
  KeyRound, 
  User, 
  Database, 
  RefreshCw, 
  Cloud, 
  Info, 
  Play, 
  FolderKanban, 
  Download, 
  Upload, 
  Link, 
  PlusCircle, 
  Trash2, 
  Check,
  Copy,
  FolderOpen,
  FileCode,
  ExternalLink
} from "lucide-react";
import { motion } from "motion/react";
import { FinAnsLogo } from "./FinAnsLogo";

export const LoginOverlay: React.FC = () => {
  const { 
    login, 
    syncCode, 
    syncStatus, 
    enableSync, 
    createNewSyncSession, 
    disableSync,
    activeWorkspace,
    workspaces,
    switchWorkspace,
    createWorkspace,
    deleteWorkspace,
    importWorkspaceFromJson,
    fetchWorkspaceFromUrl,
    db,
    localFileHandle,
    setLocalFileHandle,
    localDirectoryHandle,
    setLocalDirectoryHandle,
    currentUser
  } = useFlow();

  const isAdmin = currentUser && currentUser.role === UserRole.ADMIN;

  const [activeTab, setActiveTab] = useState<"login" | "workspace" | "sync">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [inputCode, setInputCode] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // New local states for Workspace Tab
  const [newWorkspaceName, setNewWorkspaceName] = useState("");
  const [importName, setImportName] = useState("");
  const [urlName, setUrlName] = useState("");
  const [dataUrl, setDataUrl] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [workspaceToDelete, setWorkspaceToDelete] = useState<string | null>(null);
  const [adminPasswordConfirm, setAdminPasswordConfirm] = useState("");
  const [copiedInvite, setCopiedInvite] = useState(false);

  // Secure local state for typed company workspace key to guarantee separate individual identities
  const [typedWorkspaceId, setTypedWorkspaceId] = useState(activeWorkspace);

  useEffect(() => {
    setTypedWorkspaceId(activeWorkspace);
  }, [activeWorkspace]);

  const handleActivateTypedWorkspace = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMessage("");
    setSuccessMsg("");
    
    const target = typedWorkspaceId.trim();
    if (!target) {
      setErrorMessage("Please enter a valid company workspace ID");
      return;
    }
    
    if (workspaces.includes(target)) {
      switchWorkspace(target);
      setSuccessMsg(`Company space "${target}" successfully activated and loaded.`);
    } else {
      createWorkspace(target);
      setSuccessMsg(`Individual identity for "${target}" established and activated.`);
    }
  };

  const isFileSystemAccessSupported = typeof window !== "undefined" && "showOpenFilePicker" in window;
  const isInIframe = typeof window !== "undefined" && window.self !== window.top;

  const handleSelectLocalFileSync = async () => {
    setErrorMessage("");
    setSuccessMsg("");
    try {
      if (!isFileSystemAccessSupported) {
        setErrorMessage("File System Access API is not supported in this browser/environment. Please use Chrome, Edge, or Opera.");
        return;
      }
      
      const [handle] = await (window as any).showOpenFilePicker({
        types: [
          {
            description: "JSON Database Backup",
            accept: {
              "application/json": [".json"],
            },
          },
        ],
        multiple: false,
      });
      
      if (!handle) return;
      
      const file = await handle.getFile();
      const content = await file.text();
      
      const targetName = activeWorkspace; 
      const success = importWorkspaceFromJson(targetName, content);
      if (success) {
        setLocalFileHandle(handle);
        setLocalDirectoryHandle(null); // Mutual exclusivity for clarity
        setSuccessMsg(`Direct PC File Sync enabled! The file "${file.name}" is now connected. Any edits in this workspace will automatically update this file instantly!`);
      } else {
        setErrorMessage("Failed to read database. Make sure it's a valid JSON database format.");
      }
    } catch (err: any) {
      if (err.name !== "AbortError") {
        console.error(err);
        if (err.message?.includes("sub frames") || err.message?.includes("cross-origin") || err.message?.includes("cross origin") || err.name === "SecurityError" || isInIframe) {
          setErrorMessage("⚠️ Browser Security Alert: Direct PC file access is blocked inside preview frames. Please click the 'Open in New Tab' button below to select your file in a secure standalone tab!");
        } else {
          setErrorMessage(`Local File Sync error: ${err.message || err}`);
        }
      }
    }
  };

  const handleSelectLocalDirectorySync = async () => {
    setErrorMessage("");
    setSuccessMsg("");
    try {
      if (!isFileSystemAccessSupported) {
        setErrorMessage("File System Access API is not supported in this browser/environment. Please use Chrome, Edge, or Opera.");
        return;
      }
      
      const handle = await (window as any).showDirectoryPicker();
      if (!handle) return;
      
      setLocalDirectoryHandle(handle);
      setLocalFileHandle(null); // Mutual exclusivity for clarity
      
      // Attempt first auto-save immediately to verify folder write permission
      try {
        const filename = `${activeWorkspace.toLowerCase().replace(/\s+/g, "_")}_backup.json`;
        const fileHandle = await handle.getFileHandle(filename, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(JSON.stringify(db, null, 2));
        await writable.close();
        setSuccessMsg(`PC Folder Auto-Sync enabled! All active and future workspaces will automatically save as backup JSON files in your chosen folder path! Saved "${filename}".`);
      } catch (writeErr: any) {
        setLocalDirectoryHandle(null);
        setErrorMessage(`Failed to write backup to chosen folder path: ${writeErr.message || writeErr}`);
      }
    } catch (err: any) {
      if (err.name !== "AbortError") {
        console.error(err);
        if (err.message?.includes("sub frames") || err.message?.includes("cross-origin") || err.message?.includes("cross origin") || err.name === "SecurityError" || isInIframe) {
          setErrorMessage("⚠️ Browser Security Alert: Direct PC folder access is blocked inside preview frames. Please click the 'Open in New Tab' button below to select your folder path in a secure standalone tab!");
        } else {
          setErrorMessage(`Local Folder Sync error: ${err.message || err}`);
        }
      }
    }
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMsg("");

    if (!username.trim() || !password.trim()) {
      setErrorMessage("Please fill in both fields");
      return;
    }

    const success = login(username, password);
    if (!success) {
      setErrorMessage("login is invalid; please log in with a valid username and password");
    }
  };

  const handleConnectSync = async () => {
    setErrorMessage("");
    setSuccessMsg("");
    if (!inputCode.trim()) {
      setErrorMessage("Please enter a 6-character code.");
      return;
    }

    setIsSubmitting(true);
    const success = await enableSync(inputCode.trim());
    setIsSubmitting(false);

    if (success) {
      setInputCode("");
      setSuccessMsg("Cloud sync connected successfully!");
    } else {
      setErrorMessage("Could not connect. Ensure server is running and code is valid.");
    }
  };

  const handleCreateSync = async () => {
    setErrorMessage("");
    setSuccessMsg("");
    setIsSubmitting(true);
    const code = await createNewSyncSession();
    setIsSubmitting(false);

    if (code) {
      setActiveTab("login");
      setSuccessMsg(`Fresh Cloud sync active with key: ${code}`);
    } else {
      setErrorMessage("Failed to create a sync session. Try again.");
    }
  };

  const handleInstantDemo = async () => {
    setErrorMessage("");
    setSuccessMsg("");
    setIsSubmitting(true);
    
    // Switch to or establish a separate Demo Workspace first
    // to protect custom user data in other workspaces from being overwritten!
    const demoWorkspaceName = "Demo Workspace";
    if (!workspaces.includes(demoWorkspaceName)) {
      createWorkspace(demoWorkspaceName);
    } else {
      switchWorkspace(demoWorkspaceName);
    }

    const success = await enableSync("DEMO12");
    setIsSubmitting(false);

    if (success) {
      setUsername("admin");
      setPassword("admin123");
      login("admin", "admin123");
    } else {
      setErrorMessage("Demo pre-seed error. Please check server.");
    }
  };

  const handleCreateWorkspace = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMsg("");
    if (!newWorkspaceName.trim()) {
      setErrorMessage("Please enter a workspace name");
      return;
    }
    const success = createWorkspace(newWorkspaceName.trim());
    if (success) {
      setSuccessMsg(`Workspace "${newWorkspaceName.trim()}" created and loaded!`);
      setNewWorkspaceName("");
    } else {
      setErrorMessage("Workspace already exists or name is invalid");
    }
  };

  const handleJsonUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMessage("");
    setSuccessMsg("");
    const file = e.target.files?.[0];
    if (!file) return;

    const targetName = importName.trim() || file.name.replace(/\.json$/i, "") + " Workspace";
    
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const success = importWorkspaceFromJson(targetName, content);
      if (success) {
        setSuccessMsg(`Successfully imported and loaded workspace "${targetName}"!`);
        setImportName("");
      } else {
        setErrorMessage("Failed to import. Please ensure file is valid FLOW database JSON format.");
      }
    };
    reader.readAsText(file);
  };

  const handleFetchUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMsg("");
    if (!dataUrl.trim()) {
      setErrorMessage("Please provide a valid data URL path");
      return;
    }
    const targetName = urlName.trim() || "Fetched Workspace " + (workspaces.length + 1);
    
    setIsSubmitting(true);
    const success = await fetchWorkspaceFromUrl(targetName, dataUrl.trim());
    setIsSubmitting(false);

    if (success) {
      setSuccessMsg(`Successfully fetched and initialized workspace "${targetName}"!`);
      setUrlName("");
      setDataUrl("");
    } else {
      setErrorMessage("Failed to fetch or parse JSON data. Verify data path URL and format.");
    }
  };

  const handleExportData = () => {
    // Generate JSON file download
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(db, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    const filename = `${activeWorkspace.toLowerCase().replace(/\s+/g, "_")}_backup.json`;
    downloadAnchor.setAttribute("download", filename);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    setSuccessMsg("Database backup exported successfully!");
  };

  return (
    <div className="fixed inset-0 bg-slate-950 flex items-center justify-center p-4 z-[9999] overflow-y-auto">
      {/* Background patterns */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-black pointer-events-none opacity-80" />
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl text-slate-100 my-8"
      >
        <div className="text-center mb-6 flex flex-col items-center">
          <span className="inline-flex items-center px-3 py-1 rounded-full text-[10px] uppercase font-mono tracking-widest bg-blue-500/10 text-blue-400 border border-blue-500/20 mb-4 select-none">
            v28.5 Enterprise Multi-Tenant
          </span>
          
          {/* Custom FinAns Logo from uploaded design */}
          <div className="mb-4 select-none relative group">
            <div className="absolute inset-0 bg-blue-500/10 rounded-2xl blur-md group-hover:blur-lg transition-all" />
            <FinAnsLogo size={64} className="text-white hover:scale-105 duration-200 relative z-10" />
          </div>

          <div className="flex items-center text-3xl font-display leading-none tracking-tight">
            <span className="font-extrabold text-white tracking-wide">FIN.ANS</span>
            <span className="font-black text-sky-400 ml-2 tracking-wider italic bg-gradient-to-r from-sky-400 via-sky-300 to-blue-400 bg-clip-text text-transparent">FLOW</span>
          </div>
          
          <p className="text-slate-400 text-xs mt-2.5 font-medium max-w-xs leading-normal">
            Work • Track • Deliver • Separated Tenant Workspaces
          </p>
        </div>

        {/* Tab Buttons */}
        <div className="flex bg-slate-950/60 p-1.5 rounded-xl border border-slate-800/80 mb-6 gap-1">
          <button
            onClick={() => { setActiveTab("login"); setErrorMessage(""); setSuccessMsg(""); }}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
              activeTab === "login"
                ? "bg-slate-800 text-white shadow"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <KeyRound size={13} />
            Sign In
          </button>
          <button
            onClick={() => { setActiveTab("workspace"); setErrorMessage(""); setSuccessMsg(""); }}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
              activeTab === "workspace"
                ? "bg-slate-800 text-white shadow"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <FolderKanban size={13} />
            Workspaces
          </button>
          <button
            onClick={() => { setActiveTab("sync"); setErrorMessage(""); setSuccessMsg(""); }}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
              activeTab === "sync"
                ? "bg-slate-800 text-white shadow"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Database size={13} />
            Cloud Sync
          </button>
        </div>

        {errorMessage && (
          <div className="p-3 bg-red-950/40 border border-red-500/20 text-red-300 rounded-xl text-xs mb-4 text-center">
            {errorMessage}
          </div>
        )}

        {successMsg && activeTab !== "workspace" && (
          <div className="p-3 bg-emerald-950/40 border border-emerald-500/20 text-emerald-300 rounded-xl text-xs mb-4 text-center flex items-center justify-center gap-1.5">
            <Check size={14} />
            {successMsg}
          </div>
        )}

        {activeTab === "login" ? (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            {/* Secure Company Workspace Activation Field */}
            <div className="p-3.5 bg-slate-950/60 border border-slate-800 rounded-xl text-xs mb-4 space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-slate-400 font-bold text-[9px] uppercase tracking-wider block">Company Workspace ID</span>
                <span className="text-[10px] text-sky-400 font-mono font-bold px-1.5 py-0.5 rounded bg-sky-500/10 border border-sky-500/20">
                  Active: {activeWorkspace}
                </span>
              </div>
              <p className="text-[10px] text-slate-500 leading-normal">
                Every company has an isolated space. Enter your specific company key to load your database folder path and activate your system.
              </p>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                    <FolderKanban size={13} className="text-sky-400 shrink-0" />
                  </div>
                  <input
                    type="text"
                    value={typedWorkspaceId}
                    onChange={e => setTypedWorkspaceId(e.target.value)}
                    placeholder="Enter Company Name / Code"
                    className="w-full bg-slate-900 border border-slate-800 focus:border-sky-500 rounded-lg py-1.5 pl-8 pr-2 text-xs font-bold text-slate-100 focus:outline-none placeholder-slate-600"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleActivateTypedWorkspace()}
                  className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-lg text-[10px] uppercase transition-colors cursor-pointer shrink-0"
                >
                  Activate
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Username</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <User size={16} />
                </div>
                <input
                  type="text"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  className="w-full bg-slate-950/80 border border-slate-800 focus:border-blue-500 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-600 focus:outline-none transition-all"
                  placeholder="Enter employee or admin user"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <KeyRound size={16} />
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full bg-slate-950/80 border border-slate-800 focus:border-blue-500 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-600 focus:outline-none transition-all"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-[0.98] text-white rounded-xl py-3 font-medium text-sm shadow-lg shadow-blue-900/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              Sign In to FLOW
            </button>
          </form>
        ) : activeTab === "workspace" ? (
          <div className="space-y-4">
            {successMsg && (
              <div className="p-3 bg-emerald-950/40 border border-emerald-500/20 text-emerald-300 rounded-xl text-xs text-center flex items-center justify-center gap-1.5">
                <Check size={14} />
                {successMsg}
              </div>
            )}

            {/* Active Workspace / Tenant Profile display */}
            <div className="p-4 bg-slate-950/50 border border-slate-800 rounded-xl space-y-3">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Current Active Identity</label>
              <div className="flex items-center justify-between bg-slate-900/60 p-3 rounded-xl border border-slate-800">
                <div className="flex items-center gap-2">
                  <FolderKanban size={16} className="text-sky-400 shrink-0" />
                  <div>
                    <span className="font-extrabold text-xs text-slate-100">{activeWorkspace}</span>
                    <span className="block text-[9px] text-slate-500 mt-0.5">Isolated Enterprise Space</span>
                  </div>
                </div>
                {activeWorkspace !== "Default Workspace" && !workspaceToDelete && (
                  <button
                    onClick={() => {
                      setWorkspaceToDelete(activeWorkspace);
                      setAdminPasswordConfirm("");
                      setSuccessMsg("");
                      setErrorMessage("");
                    }}
                    className="p-2 bg-rose-950/40 hover:bg-rose-900 border border-rose-500/20 text-rose-400 hover:text-rose-300 rounded-lg transition-all cursor-pointer text-xs flex items-center gap-1 font-bold"
                    title={isAdmin ? "Delete Workspace" : "Delete Workspace (Requires Administrator Password)"}
                  >
                    <Trash2 size={12} />
                    {isAdmin ? "Delete" : "Delete (Admin Auth)"}
                  </button>
                )}
              </div>

              {workspaceToDelete && (
                <div className="p-3 bg-rose-950/30 border border-rose-500/20 rounded-xl text-xs space-y-2.5">
                  <p className="text-rose-200 font-semibold leading-normal text-[11px]">
                    Are you sure you want to delete workspace <strong className="text-white">"{workspaceToDelete}"</strong>? This will permanently erase its database and staff logins!
                  </p>
                  
                  <div className="space-y-1">
                    <label className="block text-[10px] text-rose-300 font-bold uppercase tracking-wider">
                      🔒 Enter Admin Password to Authorize:
                    </label>
                    <input
                      type="password"
                      placeholder="Type Administrator password..."
                      value={adminPasswordConfirm}
                      onChange={(e) => {
                        setAdminPasswordConfirm(e.target.value);
                        setErrorMessage("");
                      }}
                      className="w-full bg-slate-900 text-slate-100 placeholder-slate-600 text-[11px] px-2.5 py-1.5 rounded-lg border border-slate-800 focus:outline-none focus:border-rose-500 transition-colors"
                    />
                  </div>

                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => {
                        setWorkspaceToDelete(null);
                        setAdminPasswordConfirm("");
                        setErrorMessage("");
                      }}
                      className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[10px] font-bold uppercase transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => {
                        const trimmedPass = adminPasswordConfirm.trim();
                        const isMasterAdmin = trimmedPass === "admin123";
                        const isCustomAdmin = db.users.some(
                          u => u.role === UserRole.ADMIN && u.pass === trimmedPass
                        );

                        if (!isMasterAdmin && !isCustomAdmin) {
                          setErrorMessage("Error: Incorrect Administrator password. Deletion authorization failed.");
                          return;
                        }

                        deleteWorkspace(workspaceToDelete, true);
                        setSuccessMsg(`Workspace "${workspaceToDelete}" has been permanently deleted.`);
                        setWorkspaceToDelete(null);
                        setAdminPasswordConfirm("");
                        setErrorMessage("");
                      }}
                      disabled={!adminPasswordConfirm}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase transition-colors cursor-pointer ${
                        adminPasswordConfirm 
                          ? "bg-rose-600 hover:bg-rose-500 text-white" 
                          : "bg-slate-800 text-slate-500 cursor-not-allowed"
                      }`}
                    >
                      Yes, Delete
                    </button>
                  </div>
                </div>
              )}

              {/* Download / Backup active DB */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleExportData}
                  className="w-full flex items-center justify-center gap-1.5 py-1.5 px-3 bg-slate-900 hover:bg-slate-850 hover:text-white border border-slate-800 text-slate-300 font-semibold rounded-lg text-[11px] transition-colors cursor-pointer"
                >
                  <Download size={13} className="text-emerald-400" />
                  Backup Workspace to JSON File
                </button>
              </div>

              {/* Direct PC File Auto-Update and Folder Auto-Update */}
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-2 text-xs">
                <span className="text-[10px] uppercase font-bold text-sky-400 block tracking-wider">
                  💻 PC Auto-Sync & Folder Connection
                </span>
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  Connect a local backup file or folder path. When connected, any work you do will automatically update and save directly to your computer!
                </p>

                {localFileHandle && (
                  <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 rounded-lg text-[11px] flex items-center justify-between font-mono">
                    <span className="truncate flex items-center gap-1">
                      <FileCode size={12} /> Syncing file: {localFileHandle.name}
                    </span>
                    <button 
                      type="button"
                      onClick={() => setLocalFileHandle(null)}
                      className="text-[9px] uppercase px-1.5 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded cursor-pointer"
                    >
                      Disconnect
                    </button>
                  </div>
                )}

                {localDirectoryHandle && (
                  <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 rounded-lg text-[11px] flex items-center justify-between font-mono">
                    <span className="truncate flex items-center gap-1">
                      <FolderOpen size={12} /> Syncing folder: {localDirectoryHandle.name}
                    </span>
                    <button 
                      type="button"
                      onClick={() => setLocalDirectoryHandle(null)}
                      className="text-[9px] uppercase px-1.5 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded cursor-pointer"
                    >
                      Disconnect
                    </button>
                  </div>
                )}

                {isInIframe && (
                  <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 text-amber-200 rounded-lg text-[10px] space-y-1.5 leading-normal">
                    <span className="font-bold flex items-center gap-1 text-amber-300">
                      ⚠️ Browser Sandbox Restricting PC Access
                    </span>
                    <p className="text-slate-400">
                      Browsers prevent direct local file access when running inside nested iframe preview panes. Click below to launch in a standalone tab where PC Sync works seamlessly!
                    </p>
                    <button
                      type="button"
                      onClick={() => window.open(window.location.href, "_blank")}
                      className="w-full flex items-center justify-center gap-1 py-1 px-2 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded text-[9px] uppercase tracking-wider transition-all cursor-pointer"
                    >
                      <ExternalLink size={10} />
                      Open App in Standalone Tab
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleSelectLocalFileSync}
                    className="flex items-center justify-center gap-1 py-1.5 px-2 bg-slate-900 hover:bg-slate-850 hover:text-white border border-slate-800 text-slate-300 font-bold rounded-lg text-[10px] transition-all cursor-pointer"
                  >
                    <FileCode size={11} className="text-sky-400" />
                    Connect PC File
                  </button>
                  <button
                    type="button"
                    onClick={handleSelectLocalDirectorySync}
                    className="flex items-center justify-center gap-1 py-1.5 px-2 bg-slate-900 hover:bg-slate-850 hover:text-white border border-slate-800 text-slate-300 font-bold rounded-lg text-[10px] transition-all cursor-pointer"
                  >
                    <FolderOpen size={11} className="text-indigo-400" />
                    Connect PC Folder
                  </button>
                </div>
              </div>
            </div>

            {/* Create Named Workspace */}
            <form onSubmit={handleCreateWorkspace} className="p-4 bg-slate-950/50 border border-slate-800 rounded-xl space-y-2.5">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Establish New Blank Workspace</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newWorkspaceName}
                  onChange={e => setNewWorkspaceName(e.target.value)}
                  placeholder="e.g. Audit Firm client #32"
                  className="flex-1 bg-slate-900 border border-slate-850 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-slate-100 placeholder-slate-600 focus:outline-none transition-all"
                />
                <button
                  type="submit"
                  className="px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs transition-all flex items-center gap-1 cursor-pointer"
                >
                  <PlusCircle size={13} />
                  Create
                </button>
              </div>
            </form>

            {/* Load JSON Data Path URL */}
            <form onSubmit={handleFetchUrl} className="p-4 bg-slate-950/50 border border-slate-800 rounded-xl space-y-2.5">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Load Data from Remote JSON Path</label>
              <div className="space-y-2">
                <input
                  type="text"
                  value={urlName}
                  onChange={e => setUrlName(e.target.value)}
                  placeholder="Workspace Name (e.g. Remote Tenant A)"
                  className="w-full bg-slate-900 border border-slate-850 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-slate-100 placeholder-slate-600 focus:outline-none transition-all"
                />
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={dataUrl}
                    onChange={e => setDataUrl(e.target.value)}
                    placeholder="https://example.com/data-path.json"
                    className="flex-1 bg-slate-900 border border-slate-850 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-slate-100 placeholder-slate-600 focus:outline-none transition-all font-mono"
                  />
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-xl text-xs transition-all flex items-center gap-1 cursor-pointer disabled:opacity-40"
                  >
                    {isSubmitting ? <RefreshCw size={12} className="animate-spin" /> : <Link size={13} className="text-blue-400" />}
                    Load URL
                  </button>
                </div>
              </div>
            </form>

            {/* Upload JSON file database */}
            <div className="p-4 bg-slate-950/50 border border-slate-800 rounded-xl space-y-2.5">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Import Workspace JSON File</label>
              <div className="space-y-2">
                <input
                  type="text"
                  value={importName}
                  onChange={e => setImportName(e.target.value)}
                  placeholder="Custom Workspace Name (Optional)"
                  className="w-full bg-slate-900 border border-slate-850 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-slate-100 placeholder-slate-600 focus:outline-none transition-all"
                />
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-800 hover:border-slate-700 rounded-xl py-4 px-3 cursor-pointer bg-slate-900/30 hover:bg-slate-900/50 transition-colors text-center">
                  <Upload size={18} className="text-slate-500 mb-1" />
                  <span className="text-xs font-semibold text-slate-300">Choose custom backup JSON file</span>
                  <span className="text-[10px] text-slate-500 mt-0.5">Click to browse your database file</span>
                  <input
                    type="file"
                    accept=".json"
                    onChange={handleJsonUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <button
              onClick={() => { setActiveTab("login"); setErrorMessage(""); setSuccessMsg(""); }}
              className="w-full text-center text-xs text-slate-400 hover:text-slate-200 mt-2 block underline cursor-pointer"
            >
              Back to Sign In
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-4 bg-slate-950/50 border border-slate-800 rounded-xl space-y-3">
              <div className="flex items-start gap-2.5 text-xs text-slate-400">
                <Info size={16} className="text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-slate-200 font-semibold block mb-0.5">How Cross-Device Sync works:</span>
                  Enter the same Sync Code on any phone, tablet, or PC. All task boards, reports, clients, and staff will stay in perfect synchronization automatically.
                </div>
              </div>

              {syncCode ? (
                <div className="space-y-2">
                  <div className="p-2.5 bg-blue-950/30 border border-blue-500/20 rounded-lg flex justify-between items-center text-xs">
                    <div className="flex items-center gap-2">
                      <Cloud size={16} className="text-emerald-400" />
                      <div>
                        <span className="text-slate-400">Active Sync:</span>{" "}
                        <span className="font-mono font-bold text-blue-300">{syncCode}</span>
                      </div>
                    </div>
                    <button
                      onClick={disableSync}
                      className="text-red-400 hover:text-red-300 font-medium text-[11px] underline cursor-pointer"
                    >
                      Disconnect
                    </button>
                  </div>

                  {/* Share Invite Link */}
                  <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl space-y-1.5 text-xs">
                    <span className="text-[9px] uppercase tracking-wider font-bold text-blue-400 block">Invite Staff to Workspace</span>
                    <p className="text-[11px] text-slate-400 leading-normal">
                      Copy and share this direct setup link with your staff. When they open it, they will automatically join this cloud-synced database & workspace!
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        readOnly
                        value={`${window.location.origin}${window.location.pathname}?sync=${syncCode}&workspace=${encodeURIComponent(activeWorkspace)}`}
                        className="flex-1 bg-slate-950 border border-slate-850 rounded-lg py-1 px-2 text-[10px] font-mono text-slate-300 select-all outline-none"
                      />
                      <button
                        onClick={() => {
                          const inviteUrl = `${window.location.origin}${window.location.pathname}?sync=${syncCode}&workspace=${encodeURIComponent(activeWorkspace)}`;
                          navigator.clipboard.writeText(inviteUrl);
                          setCopiedInvite(true);
                          setTimeout(() => setCopiedInvite(false), 2000);
                        }}
                        className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer"
                      >
                        {copiedInvite ? (
                          <>
                            <Check size={11} />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy size={11} />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-2 bg-slate-900 rounded-lg text-center text-xs text-slate-500 font-mono border border-slate-800/50">
                  Currently running offline (Local Storage)
                </div>
              )}
            </div>

            <div className="space-y-3 pt-2">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Connect to Existing Sync Code</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={inputCode}
                    onChange={e => setInputCode(e.target.value)}
                    placeholder="e.g. ABC123"
                    maxLength={12}
                    className="flex-1 bg-slate-950/80 border border-slate-800 focus:border-blue-500 rounded-xl py-2 px-3 text-sm text-slate-100 placeholder-slate-700 font-mono focus:outline-none transition-all uppercase"
                  />
                  <button
                    onClick={handleConnectSync}
                    disabled={isSubmitting}
                    className="bg-slate-800 hover:bg-slate-700 text-white rounded-xl px-4 text-xs font-medium transition-all flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                  >
                    {isSubmitting ? <RefreshCw size={12} className="animate-spin" /> : "Connect"}
                  </button>
                </div>
              </div>

              <div className="text-center py-2 text-xs text-slate-500">OR</div>

              <button
                onClick={handleCreateSync}
                disabled={isSubmitting}
                className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 hover:bg-slate-950/50 active:scale-[0.98] text-slate-300 rounded-xl py-2.5 font-medium text-xs transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? (
                  <RefreshCw size={14} className="animate-spin" />
                ) : (
                  <>
                    <Database size={14} className="text-blue-400" />
                    Create New Fresh Sync Session
                  </>
                )}
              </button>
            </div>

            <button
              onClick={() => setActiveTab("login")}
              className="w-full text-center text-xs text-slate-400 hover:text-slate-200 mt-2 block underline cursor-pointer"
            >
              Back to Sign In
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
};
