import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { DatabaseState, User, UserRole, AuditLog } from "../types";

// In-memory fallback if localStorage is blocked by iframe security policies
const inMemoryStorage: Record<string, string> = {};

const safeStorage = {
  getItem: (key: string): string | null => {
    try {
      return localStorage.getItem(key);
    } catch {
      return inMemoryStorage[key] || null;
    }
  },
  setItem: (key: string, value: string): void => {
    try {
      localStorage.setItem(key, value);
    } catch {
      inMemoryStorage[key] = value;
    }
  },
  removeItem: (key: string): void => {
    try {
      localStorage.removeItem(key);
    } catch {
      delete inMemoryStorage[key];
    }
  }
};

const MASTER_ADMIN: User = {
  name: "System Admin",
  user: "admin",
  pass: "admin123",
  role: UserRole.ADMIN
};

interface FlowContextType {
  db: DatabaseState;
  currentUser: User | null;
  syncCode: string;
  syncStatus: "idle" | "syncing" | "synced" | "error";
  lastSyncTime: string;
  login: (username: string, pass: string) => boolean;
  logout: () => void;
  updateDb: (updater: (prev: DatabaseState) => DatabaseState) => void;
  addAudit: (action: string, details: string) => void;
  enableSync: (code: string) => Promise<boolean>;
  createNewSyncSession: () => Promise<string | null>;
  disableSync: () => void;
  triggerImmediateSync: () => Promise<void>;
  activeWorkspace: string;
  workspaces: string[];
  switchWorkspace: (name: string) => void;
  createWorkspace: (name: string, initialData?: DatabaseState) => boolean;
  deleteWorkspace: (name: string, bypassAuth?: boolean) => void;
  importWorkspaceFromJson: (name: string, jsonString: string) => boolean;
  fetchWorkspaceFromUrl: (name: string, url: string) => Promise<boolean>;
  localFileHandle: FileSystemFileHandle | null;
  setLocalFileHandle: (handle: FileSystemFileHandle | null) => void;
  localDirectoryHandle: FileSystemDirectoryHandle | null;
  setLocalDirectoryHandle: (handle: FileSystemDirectoryHandle | null) => void;
  // Licensing & Storage selection features
  licenseStatus: "active" | "trial_active" | "expired" | "trial_expired" | "unlicensed";
  licenseType: "trial" | "monthly" | "yearly_1" | "yearly_2" | "lifetime" | "none";
  expiresAt: number | null;
  licenseKey: string;
  storagePreference: "local_pc" | "dropbox" | "cloud_sync";
  dropboxConnected: boolean;
  dropboxFolder: string;
  activateLicenseKey: (key: string) => { success: boolean; message: string };
  startTrialLicense: () => void;
  setStoragePreference: (pref: "local_pc" | "dropbox" | "cloud_sync") => void;
  connectDropbox: (token: string, folder?: string) => void;
  disconnectDropbox: () => void;
  generateLicenseKey: (type: "trial" | "monthly" | "yearly_1" | "yearly_2" | "lifetime") => string;
}

const FlowContext = createContext<FlowContextType | undefined>(undefined);

const INITIAL_DB: DatabaseState = {
  users: [],
  clients: [],
  works: [],
  teams: [],
  recurringTasks: [],
  dailyLogs: [],
  reallocations: [],
  auditLogs: [
    { time: new Date().toLocaleString(), user: "System", action: "Initialize", details: "Local database created" }
  ],
  lastUpdated: Date.now()
};

export const FlowProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Workspace management state
  const [activeWorkspace, setActiveWorkspace] = useState<string>(() => {
    return safeStorage.getItem("FLOW_ACTIVE_WORKSPACE") || "Default Workspace";
  });

  const [workspaces, setWorkspaces] = useState<string[]>(() => {
    try {
      const saved = safeStorage.getItem("FLOW_WORKSPACES_LIST");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.error("Failed to parse workspaces list:", e);
    }
    return ["Default Workspace"];
  });

  const getWorkspaceDbKey = (name: string) => {
    return "FLOW_DB_" + name.trim().replace(/\s+/g, "_").toUpperCase();
  };

  // Local state
  const [db, setDb] = useState<DatabaseState>(() => {
    try {
      const active = safeStorage.getItem("FLOW_ACTIVE_WORKSPACE") || "Default Workspace";
      const key = "FLOW_DB_" + active.trim().replace(/\s+/g, "_").toUpperCase();
      const saved = safeStorage.getItem(key);
      // Backward compatibility: check if old "FLOW_DB" exists
      if (!saved && active === "Default Workspace") {
        const oldSaved = safeStorage.getItem("FLOW_DB");
        if (oldSaved) {
          safeStorage.setItem(key, oldSaved);
          safeStorage.removeItem("FLOW_DB"); // Clean up old key
          return JSON.parse(oldSaved);
        }
      }
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error("Failed to parse database state:", e);
    }
    return INITIAL_DB;
  });

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const active = safeStorage.getItem("FLOW_ACTIVE_WORKSPACE") || "Default Workspace";
      const key = "FLOW_USER_" + active.trim().replace(/\s+/g, "_").toUpperCase();
      const saved = safeStorage.getItem(key);
      if (saved) {
        return JSON.parse(saved);
      }
      // Backward compatibility: check if old "FLOW_USER" exists
      const oldSaved = safeStorage.getItem("FLOW_USER");
      if (oldSaved && active === "Default Workspace") {
        safeStorage.setItem(key, oldSaved);
        safeStorage.removeItem("FLOW_USER");
        return JSON.parse(oldSaved);
      }
    } catch (e) {
      console.error("Failed to parse current user state:", e);
    }
    return null;
  });

  const [syncCode, setSyncCode] = useState<string>(() => {
    return safeStorage.getItem("FLOW_SYNC_CODE") || "";
  });

  // Licensing & Storage preference state initialization
  const [licenseKey, setLicenseKey] = useState<string>(() => {
    return safeStorage.getItem("FLOW_LICENSE_KEY") || "";
  });

  const [licenseType, setLicenseType] = useState<"trial" | "monthly" | "yearly_1" | "yearly_2" | "lifetime" | "none">(() => {
    return (safeStorage.getItem("FLOW_LICENSE_TYPE") as any) || "none";
  });

  const [expiresAt, setExpiresAt] = useState<number | null>(() => {
    const val = safeStorage.getItem("FLOW_LICENSE_EXPIRES");
    return val ? parseInt(val, 10) : null;
  });

  const [licenseStatus, setLicenseStatus] = useState<"active" | "trial_active" | "expired" | "trial_expired" | "unlicensed">(() => {
    return (safeStorage.getItem("FLOW_LICENSE_STATUS") as any) || "unlicensed";
  });

  const [storagePreference, setStoragePreferenceState] = useState<"local_pc" | "dropbox" | "cloud_sync">(() => {
    return (safeStorage.getItem("FLOW_STORAGE_PREFERENCE") as any) || "local_pc";
  });

  const [dropboxConnected, setDropboxConnected] = useState<boolean>(() => {
    return safeStorage.getItem("FLOW_DROPBOX_CONNECTED") === "true";
  });

  const [dropboxFolder, setDropboxFolder] = useState<string>(() => {
    return safeStorage.getItem("FLOW_DROPBOX_FOLDER") || "/FinAnsFlow";
  });

  // Keep license expiration status in sync on check
  useEffect(() => {
    if (licenseType === "none") {
      setLicenseStatus("unlicensed");
      safeStorage.setItem("FLOW_LICENSE_STATUS", "unlicensed");
      return;
    }
    if (licenseType === "lifetime") {
      setLicenseStatus("active");
      safeStorage.setItem("FLOW_LICENSE_STATUS", "active");
      return;
    }
    if (expiresAt && Date.now() > expiresAt) {
      const newStatus = licenseType === "trial" ? "trial_expired" : "expired";
      setLicenseStatus(newStatus);
      safeStorage.setItem("FLOW_LICENSE_STATUS", newStatus);
    } else if (expiresAt) {
      const newStatus = licenseType === "trial" ? "trial_active" : "active";
      setLicenseStatus(newStatus);
      safeStorage.setItem("FLOW_LICENSE_STATUS", newStatus);
    } else {
      setLicenseStatus("unlicensed");
      safeStorage.setItem("FLOW_LICENSE_STATUS", "unlicensed");
    }
  }, [expiresAt, licenseType]);

  // Persist values on state changes
  useEffect(() => {
    safeStorage.setItem("FLOW_LICENSE_KEY", licenseKey);
  }, [licenseKey]);

  useEffect(() => {
    safeStorage.setItem("FLOW_LICENSE_TYPE", licenseType);
  }, [licenseType]);

  useEffect(() => {
    if (expiresAt !== null) {
      safeStorage.setItem("FLOW_LICENSE_EXPIRES", expiresAt.toString());
    } else {
      safeStorage.removeItem("FLOW_LICENSE_EXPIRES");
    }
  }, [expiresAt]);

  useEffect(() => {
    safeStorage.setItem("FLOW_STORAGE_PREFERENCE", storagePreference);
  }, [storagePreference]);

  useEffect(() => {
    safeStorage.setItem("FLOW_DROPBOX_CONNECTED", dropboxConnected ? "true" : "false");
  }, [dropboxConnected]);

  useEffect(() => {
    safeStorage.setItem("FLOW_DROPBOX_FOLDER", dropboxFolder);
  }, [dropboxFolder]);

  // Licensing action methods
  const startTrialLicense = () => {
    const trialDuration = 14 * 24 * 60 * 60 * 1000; // 14 days
    const trialExpiry = Date.now() + trialDuration;
    const key = `FLOW-TRIAL-${Math.random().toString(36).substring(2, 6).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    
    setLicenseKey(key);
    setLicenseType("trial");
    setExpiresAt(trialExpiry);
    setLicenseStatus("trial_active");
  };

  const generateLicenseKey = (type: "trial" | "monthly" | "yearly_1" | "yearly_2" | "lifetime") => {
    const suffix1 = Math.random().toString(36).substring(2, 6).toUpperCase();
    const suffix2 = Math.random().toString(36).substring(2, 6).toUpperCase();
    const suffix3 = Math.random().toString(36).substring(2, 6).toUpperCase();
    const typeLabel = type === "trial" ? "TRIAL" : type === "monthly" ? "MON" : type === "yearly_1" ? "YR1" : type === "yearly_2" ? "YR2" : "LIFE";
    return `FLOW-${typeLabel}-${suffix1}-${suffix2}-${suffix3}`;
  };

  const activateLicenseKey = (key: string): { success: boolean; message: string } => {
    const trimmed = key.trim().toUpperCase();
    if (!trimmed.startsWith("FLOW-")) {
      return { success: false, message: "Invalid license format. Must start with FLOW-" };
    }
    
    const parts = trimmed.split("-");
    if (parts.length < 3) {
      return { success: false, message: "Invalid license structure. Please check key spelling." };
    }
    
    const code = parts[1];
    let type: "trial" | "monthly" | "yearly_1" | "yearly_2" | "lifetime";
    let duration = 0;
    
    if (code === "TRIAL") {
      type = "trial";
      duration = 14 * 24 * 60 * 60 * 1000; // 14 days
    } else if (code === "MON") {
      type = "monthly";
      duration = 30 * 24 * 60 * 60 * 1000; // 30 days
    } else if (code === "YR1") {
      type = "yearly_1";
      duration = 365 * 24 * 60 * 60 * 1000; // 1 year
    } else if (code === "YR2") {
      type = "yearly_2";
      duration = 730 * 24 * 60 * 60 * 1000; // 2 years
    } else if (code === "LIFE") {
      type = "lifetime";
      duration = 0; // Lifetime
    } else {
      return { success: false, message: "Unknown license duration code. Verification rejected." };
    }
    
    setLicenseKey(trimmed);
    setLicenseType(type);
    if (type === "lifetime") {
      setExpiresAt(null);
      setLicenseStatus("active");
    } else {
      const newExpiry = Date.now() + duration;
      setExpiresAt(newExpiry);
      setLicenseStatus(type === "trial" ? "trial_active" : "active");
    }
    
    return { success: true, message: `License activated successfully! Plan: ${parts[1]}` };
  };

  const setStoragePreference = (pref: "local_pc" | "dropbox" | "cloud_sync") => {
    setStoragePreferenceState(pref);
  };

  const connectDropbox = (token: string, folder = "/FinAnsFlow") => {
    setDropboxConnected(true);
    setDropboxFolder(folder);
    safeStorage.setItem("FLOW_DROPBOX_TOKEN", token);
  };

  const disconnectDropbox = () => {
    setDropboxConnected(false);
    safeStorage.removeItem("FLOW_DROPBOX_TOKEN");
  };

  const [localFileHandle, setLocalFileHandle] = useState<FileSystemFileHandle | null>(null);
  const [localDirectoryHandle, setLocalDirectoryHandle] = useState<FileSystemDirectoryHandle | null>(null);

  // Auto-update local file backup if registered on PC
  useEffect(() => {
    if (!localFileHandle) return;
    const writeData = async () => {
      try {
        const writable = await localFileHandle.createWritable();
        await writable.write(JSON.stringify(db, null, 2));
        await writable.close();
        console.log("Local file auto-sync update succeeded.");
      } catch (err) {
        console.error("Local file auto-sync update failed:", err);
      }
    };
    writeData();
  }, [db, localFileHandle]);

  // Auto-update local folder backup if directory handle is registered
  useEffect(() => {
    if (!localDirectoryHandle) return;
    const writeDataToDir = async () => {
      try {
        const filename = `${activeWorkspace.toLowerCase().replace(/\s+/g, "_")}_backup.json`;
        const fileHandle = await localDirectoryHandle.getFileHandle(filename, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(JSON.stringify(db, null, 2));
        await writable.close();
        console.log(`Local directory auto-sync update succeeded for workspace files: ${filename}`);
      } catch (err) {
        console.error("Local directory auto-sync update failed:", err);
      }
    };
    writeDataToDir();
  }, [db, activeWorkspace, localDirectoryHandle]);

  const [syncStatus, setSyncStatus] = useState<"idle" | "syncing" | "synced" | "error">("idle");
  const [lastSyncTime, setLastSyncTime] = useState<string>("");

  // Keep ref to avoid stale state in interval
  const dbRef = useRef(db);
  dbRef.current = db;
  const syncCodeRef = useRef(syncCode);
  syncCodeRef.current = syncCode;

  // Persist active workspace name to safeStorage
  useEffect(() => {
    safeStorage.setItem("FLOW_ACTIVE_WORKSPACE", activeWorkspace);
  }, [activeWorkspace]);

  // Persist workspace list to safeStorage
  useEffect(() => {
    safeStorage.setItem("FLOW_WORKSPACES_LIST", JSON.stringify(workspaces));
  }, [workspaces]);

  // Persist local DB of active workspace
  useEffect(() => {
    const key = getWorkspaceDbKey(activeWorkspace);
    safeStorage.setItem(key, JSON.stringify(db));
  }, [db, activeWorkspace]);

  // Persist current user per workspace
  useEffect(() => {
    const key = "FLOW_USER_" + activeWorkspace.trim().replace(/\s+/g, "_").toUpperCase();
    if (currentUser) {
      safeStorage.setItem(key, JSON.stringify(currentUser));
    } else {
      safeStorage.removeItem(key);
    }
  }, [currentUser, activeWorkspace]);

  // Persist sync code
  useEffect(() => {
    if (syncCode) {
      safeStorage.setItem("FLOW_SYNC_CODE", syncCode);
    } else {
      safeStorage.removeItem("FLOW_SYNC_CODE");
    }
  }, [syncCode]);

  // General state update helper
  const updateDb = (updater: (prev: DatabaseState) => DatabaseState) => {
    setDb(prev => {
      const updated = updater(prev);
      return {
        ...updated,
        lastUpdated: Date.now()
      };
    });
  };

  // Audit log helper
  const addAudit = (action: string, details: string) => {
    const user = currentUser ? currentUser.name : "System";
    updateDb(prev => ({
      ...prev,
      auditLogs: [
        ...prev.auditLogs,
        { time: new Date().toLocaleString(), user, action, details }
      ]
    }));
  };

  // Auth operations
  const login = (username: string, pass: string): boolean => {
    const found = [MASTER_ADMIN, ...db.users].find(
      u => u.user.toLowerCase() === username.toLowerCase() && u.pass === pass
    );
    if (found) {
      setCurrentUser(found);
      const updatedUserDb = { ...db, lastUpdated: Date.now() };
      // Log audit
      const auditItem: AuditLog = {
        time: new Date().toLocaleString(),
        user: found.name,
        action: "Login",
        details: `Session started on workspace: ${activeWorkspace}`
      };
      setDb({
        ...updatedUserDb,
        auditLogs: [...updatedUserDb.auditLogs, auditItem]
      });
      return true;
    }
    return false;
  };

  const logout = () => {
    if (currentUser) {
      addAudit("Logout", "Session ended");
    }
    setCurrentUser(null);
  };

  // Workspace Actions
  const switchWorkspace = (name: string) => {
    if (!workspaces.includes(name)) return;
    setActiveWorkspace(name);
    
    const key = getWorkspaceDbKey(name);
    const saved = safeStorage.getItem(key);
    if (saved) {
      try {
        setDb(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse workspace db, resetting:", e);
        setDb(INITIAL_DB);
      }
    } else {
      setDb(INITIAL_DB);
    }

    // Load workspace-specific user session
    const userKey = "FLOW_USER_" + name.trim().replace(/\s+/g, "_").toUpperCase();
    const savedUser = safeStorage.getItem(userKey);
    if (savedUser) {
      try {
        setCurrentUser(JSON.parse(savedUser));
      } catch (e) {
        console.error("Failed to parse workspace user, clearing session:", e);
        setCurrentUser(null);
      }
    } else {
      setCurrentUser(null);
    }
  };

  const createWorkspace = (name: string, initialData?: DatabaseState): boolean => {
    const trimmed = name.trim();
    if (!trimmed || workspaces.includes(trimmed)) return false;

    const newList = [...workspaces, trimmed];
    setWorkspaces(newList);

    const dataToSave = initialData || INITIAL_DB;
    const key = getWorkspaceDbKey(trimmed);
    safeStorage.setItem(key, JSON.stringify(dataToSave));

    // Switch to it
    setCurrentUser(null);
    setActiveWorkspace(trimmed);
    setDb(dataToSave);
    return true;
  };

  const deleteWorkspace = (name: string, bypassAuth?: boolean) => {
    if (name === "Default Workspace") return; // Keep at least default
    if (!bypassAuth && (!currentUser || currentUser.role !== UserRole.ADMIN)) {
      console.warn("Unauthorized delete workspace attempt by non-admin.");
      return;
    }
    const filtered = workspaces.filter(w => w !== name);
    setWorkspaces(filtered);
    
    const key = getWorkspaceDbKey(name);
    safeStorage.removeItem(key);

    if (activeWorkspace === name) {
      switchWorkspace("Default Workspace");
    }
  };

  const importWorkspaceFromJson = (name: string, jsonString: string): boolean => {
    try {
      const parsed = JSON.parse(jsonString);
      if (typeof parsed === "object" && parsed !== null) {
        const validated: DatabaseState = {
          users: Array.isArray(parsed.users) ? parsed.users : [],
          clients: Array.isArray(parsed.clients) ? parsed.clients : [],
          works: Array.isArray(parsed.works) ? parsed.works : [],
          teams: Array.isArray(parsed.teams) ? parsed.teams : [],
          recurringTasks: Array.isArray(parsed.recurringTasks) ? parsed.recurringTasks : [],
          dailyLogs: Array.isArray(parsed.dailyLogs) ? parsed.dailyLogs : [],
          reallocations: Array.isArray(parsed.reallocations) ? parsed.reallocations : [],
          auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
          lastUpdated: typeof parsed.lastUpdated === "number" ? parsed.lastUpdated : Date.now()
        };

        const trimmed = name.trim();
        if (!workspaces.includes(trimmed)) {
          setWorkspaces(prev => [...prev, trimmed]);
        }
        
        const key = getWorkspaceDbKey(trimmed);
        safeStorage.setItem(key, JSON.stringify(validated));
        
        setCurrentUser(null);
        setActiveWorkspace(trimmed);
        setDb(validated);
        return true;
      }
    } catch (e) {
      console.error("Failed to import workspace JSON", e);
    }
    return false;
  };

  const fetchWorkspaceFromUrl = async (name: string, url: string): Promise<boolean> => {
    try {
      const response = await fetch(url);
      if (response.ok) {
        const text = await response.text();
        return importWorkspaceFromJson(name, text);
      }
    } catch (err) {
      console.error("Failed to fetch workspace from URL:", err);
    }
    return false;
  };

  // Core Sync Logic
  const triggerImmediateSync = async () => {
    const code = syncCodeRef.current;
    if (!code) return;

    setSyncStatus("syncing");
    try {
      const response = await fetch(`/api/sync/${code.toUpperCase()}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state: dbRef.current })
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success && result.state) {
          // If server database is newer, update local database
          if (result.state.lastUpdated > dbRef.current.lastUpdated) {
            setDb(result.state);
          }
          setSyncStatus("synced");
          setLastSyncTime(new Date().toLocaleTimeString());
        } else {
          setSyncStatus("error");
        }
      } else {
        setSyncStatus("error");
      }
    } catch (err) {
      console.error("Cloud synchronization error:", err);
      setSyncStatus("error");
    }
  };

  // Enable sync to specific code
  const enableSync = async (code: string): Promise<boolean> => {
    const formattedCode = code.trim().toUpperCase();
    if (!formattedCode) return false;

    setSyncStatus("syncing");
    try {
      const response = await fetch(`/api/sync/${formattedCode}`);
      if (response.ok) {
        const result = await response.json();
        if (result.success && result.state) {
          if (result.state.lastUpdated > db.lastUpdated || db.works.length === 0) {
            setDb(result.state);
          }
          setSyncCode(formattedCode);
          setSyncStatus("synced");
          setLastSyncTime(new Date().toLocaleTimeString());
          return true;
        }
      } else if (response.status === 404) {
        const createResponse = await fetch(`/api/sync/${formattedCode}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ state: db })
        });
        if (createResponse.ok) {
          setSyncCode(formattedCode);
          setSyncStatus("synced");
          setLastSyncTime(new Date().toLocaleTimeString());
          return true;
        }
      }
    } catch (err) {
      console.error("Failed to connect sync code:", err);
    }
    setSyncStatus("error");
    return false;
  };

  // Create brand new sync session
  const createNewSyncSession = async (): Promise<string | null> => {
    setSyncStatus("syncing");
    try {
      const response = await fetch("/api/sync/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state: db })
      });
      if (response.ok) {
        const result = await response.json();
        if (result.success && result.code) {
          setSyncCode(result.code);
          setDb(result.state);
          setSyncStatus("synced");
          setLastSyncTime(new Date().toLocaleTimeString());
          return result.code;
        }
      }
    } catch (err) {
      console.error("Failed to create cloud sync session:", err);
    }
    setSyncStatus("error");
    return null;
  };

  // Turn off cloud sync
  const disableSync = () => {
    setSyncCode("");
    setSyncStatus("idle");
    setLastSyncTime("");
  };

  // Background polling loop
  useEffect(() => {
    const handleBackgroundSync = () => {
      if (syncCodeRef.current) {
        triggerImmediateSync();
      }
    };

    const interval = setInterval(handleBackgroundSync, 5000);
    return () => clearInterval(interval);
  }, []);

  // Auto-connect and load workspace from URL query parameters (?sync=XYZ123&workspace=WorkspaceName)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlSyncCode = params.get("sync");
    const urlWorkspace = params.get("workspace");

    if (!urlSyncCode && !urlWorkspace) return;

    const autoConfigure = async () => {
      let workspaceToLoad = urlWorkspace || activeWorkspace;

      if (urlSyncCode) {
        const formattedCode = urlSyncCode.trim().toUpperCase();
        console.log("Auto-connecting to cloud sync session from URL:", formattedCode);
        const success = await enableSync(formattedCode);
        if (success && urlWorkspace) {
          workspaceToLoad = urlWorkspace;
        }
      }

      if (urlWorkspace) {
        const trimmedWS = urlWorkspace.trim();
        setWorkspaces(prev => {
          if (!prev.includes(trimmedWS)) {
            const updated = [...prev, trimmedWS];
            safeStorage.setItem("FLOW_WORKSPACES_LIST", JSON.stringify(updated));
            return updated;
          }
          return prev;
        });
        setActiveWorkspace(trimmedWS);
        safeStorage.setItem("FLOW_ACTIVE_WORKSPACE", trimmedWS);

        const dbKey = "FLOW_DB_" + trimmedWS.replace(/\s+/g, "_").toUpperCase();
        const saved = safeStorage.getItem(dbKey);
        if (saved) {
          try {
            setDb(JSON.parse(saved));
          } catch (e) {
            console.error("Failed to parse db from URL configuration", e);
          }
        }
      }
    };

    autoConfigure();
    
    // Clean up query parameters from browser URL bar to keep it tidy and professional
    try {
      const cleanUrl = window.location.protocol + "//" + window.location.host + window.location.pathname;
      window.history.replaceState({ path: cleanUrl }, "", cleanUrl);
    } catch (e) {
      console.warn("Failed to clean up URL search parameters:", e);
    }
  }, []);

  // Trigger sync immediately if local state was updated and cloud is active
  useEffect(() => {
    if (syncCode) {
      triggerImmediateSync();
    }
  }, [db.lastUpdated]);

  return (
    <FlowContext.Provider
      value={{
        db,
        currentUser,
        syncCode,
        syncStatus,
        lastSyncTime,
        login,
        logout,
        updateDb,
        addAudit,
        enableSync,
        createNewSyncSession,
        disableSync,
        triggerImmediateSync,
        activeWorkspace,
        workspaces,
        switchWorkspace,
        createWorkspace,
        deleteWorkspace,
        importWorkspaceFromJson,
        fetchWorkspaceFromUrl,
        localFileHandle,
        setLocalFileHandle,
        localDirectoryHandle,
        setLocalDirectoryHandle,
        // Licensing and Storage selection features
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
        generateLicenseKey
      }}
    >
      {children}
    </FlowContext.Provider>
  );
};

export const useFlow = () => {
  const context = useContext(FlowContext);
  if (!context) {
    throw new Error("useFlow must be used within a FlowProvider");
  }
  return context;
};
