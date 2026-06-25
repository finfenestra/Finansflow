import React from "react";
import { useFlow } from "../context/FlowContext";
import { UserRole } from "../types";
import { Eye, ShieldAlert, History, Key, User, FileText, Settings, HelpCircle } from "lucide-react";
import { motion } from "motion/react";

export const AuditTrail: React.FC = () => {
  const { db, currentUser } = useFlow();

  const isManagerOrAdmin = currentUser && currentUser.role !== UserRole.EMPLOYEE;

  if (!isManagerOrAdmin) {
    return (
      <div className="bg-[#16191f] border border-red-500/20 rounded-3xl p-8 text-center space-y-4 max-w-lg mx-auto mt-12">
        <ShieldAlert size={48} className="text-red-500 mx-auto" />
        <h2 className="text-lg font-bold text-red-400">Security Audit Privileges Required</h2>
        <p className="text-xs text-red-300">
          The system audit log captures legal and procedural changes made across tasks and user states. Viewing the system audit logs is restricted to Managers and Administrators.
        </p>
      </div>
    );
  }

  // Reverse list to show latest first
  const logs = [...db.auditLogs].reverse();

  // Helper to determine icon based on action
  const getActionIcon = (action: string) => {
    const act = action.toLowerCase();
    if (act.includes("login") || act.includes("auth")) {
      return <Key className="text-blue-400" size={14} />;
    }
    if (act.includes("staff") || act.includes("user")) {
      return <User className="text-amber-400" size={14} />;
    }
    if (act.includes("task") || act.includes("allotment")) {
      return <FileText className="text-emerald-400" size={14} />;
    }
    if (act.includes("sync") || act.includes("initialize") || act.includes("cloud")) {
      return <Settings className="text-indigo-400" size={14} />;
    }
    return <History className="text-slate-400" size={14} />;
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800 pb-5">
        <h2 className="text-2xl font-bold text-white tracking-tight">System Audit Trail</h2>
        <p className="text-sm text-slate-400">View real-time immutable security logs of logins, reconfigurations, and task operations</p>
      </div>

      <div className="bg-[#16191f] border border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-1.5 pb-2 border-b border-slate-800 text-white">
          <Eye size={16} className="text-blue-400" />
          <h3 className="text-sm font-bold text-white">Immutable Compliance Logs</h3>
        </div>

        <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
          {logs.length === 0 ? (
            <div className="py-16 text-center text-xs text-slate-500 font-mono">No audit activities logged in current session database.</div>
          ) : (
            logs.map((log, i) => (
              <div key={i} className="p-3 border border-slate-800 bg-slate-900/20 rounded-xl hover:bg-slate-900/40 transition-all flex items-start gap-3">
                <div className="p-2 bg-slate-950 rounded-lg border border-slate-850 mt-0.5 shrink-0">
                  {getActionIcon(log.action)}
                </div>
                <div className="flex-1 min-w-0 grid grid-cols-1 md:grid-cols-4 gap-2 text-xs">
                  {/* Timestamp & actor */}
                  <div className="md:col-span-1 space-y-0.5">
                    <span className="text-[10px] text-slate-500 font-mono font-bold block">{log.time}</span>
                    <span className="font-bold text-slate-300 font-sans block truncate" title={log.user}>
                      Actor: {log.user}
                    </span>
                  </div>

                  {/* Action Category */}
                  <div className="md:col-span-1 flex items-start">
                    <span className="px-2 py-0.5 bg-blue-500/15 border border-blue-500/20 rounded text-[9px] font-bold font-mono text-blue-400 uppercase tracking-wide">
                      {log.action}
                    </span>
                  </div>

                  {/* Operational Details */}
                  <div className="md:col-span-2 text-slate-400 font-medium break-words">
                    {log.details}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
