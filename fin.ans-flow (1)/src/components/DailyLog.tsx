import React, { useState } from "react";
import { useFlow } from "../context/FlowContext";
import { Plus, Trash, Check, History, Calendar, FileSpreadsheet } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface LogRow {
  client: string;
  task: string;
  status: "Completed" | "In Progress";
  remarks: string;
}

export const DailyLog: React.FC = () => {
  const { db, currentUser, updateDb, addAudit } = useFlow();

  const [logDate, setLogDate] = useState<string>(() => new Date().toISOString().split("T")[0]);
  const [rows, setRows] = useState<LogRow[]>([{ client: "", task: "", status: "In Progress", remarks: "" }]);

  // Add row
  const addRow = () => {
    setRows(prev => [...prev, { client: "", task: "", status: "In Progress", remarks: "" }]);
  };

  // Remove row
  const removeRow = (index: number) => {
    setRows(prev => prev.filter((_, i) => i !== index));
  };

  // Update row fields
  const updateRowField = (index: number, field: keyof LogRow, value: string) => {
    setRows(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  // Handle Save
  const handleSaveLogs = () => {
    if (!logDate) {
      alert("Please select a valid date for the logs.");
      return;
    }

    // Filter valid rows
    const validRows = rows.filter(r => r.client.trim() && r.task.trim());
    if (validRows.length === 0) {
      alert("Please specify a Client and Task for at least one log row.");
      return;
    }

    // Append to dailyLogs
    updateDb(prev => {
      const currentLogs = [...prev.dailyLogs];
      validRows.forEach(row => {
        currentLogs.push({
          staff: currentUser?.name || "System",
          date: logDate,
          client: row.client,
          work: row.task,
          status: row.status,
          remarks: row.remarks
        });
      });
      return { ...prev, dailyLogs: currentLogs };
    });

    addAudit("Work Logged", `Batch-saved ${validRows.length} daily timesheet logs for date ${logDate}`);

    // Reset rows
    setRows([{ client: "", task: "", status: "In Progress", remarks: "" }]);
    alert("Timesheet logs registered successfully.");
  };

  // Filter recent logs for active user
  const recentLogs = db.dailyLogs
    .filter(log => log.staff === currentUser?.name)
    .slice(-10) // Show last 10 entries
    .reverse();

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800 pb-5">
        <h2 className="text-2xl font-bold text-white tracking-tight">Daily Work Logger</h2>
        <p className="text-sm text-slate-400">Track and submit hours, task advancements, and client work reports</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Logger input form */}
        <div className="lg:col-span-2 bg-[#16191f] border border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex justify-between items-center pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <Calendar className="text-blue-400" size={18} />
              <label className="text-xs font-bold text-slate-455 text-slate-400">Allotment Date</label>
            </div>
            <input
              type="date"
              value={logDate}
              onChange={e => setLogDate(e.target.value)}
              className="bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl px-3 py-1.5 text-xs text-white font-medium focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {rows.map((row, index) => (
                <motion.div
                   key={index}
                   initial={{ opacity: 0, y: 10 }}
                   animate={{ opacity: 1, y: 0 }}
                   exit={{ opacity: 0, scale: 0.95 }}
                   className="p-3 border border-slate-800/80 rounded-xl bg-slate-900/40 flex flex-col md:flex-row items-stretch md:items-center gap-3 relative"
                >
                  {/* Client Select */}
                  <div className="flex-1">
                    <select
                      value={row.client}
                      onChange={e => updateRowField(index, "client", e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-lg py-1.5 px-2.5 text-xs text-white focus:outline-none transition-all font-semibold"
                    >
                      <option value="" className="bg-[#16191f]">Select Client</option>
                      {db.clients.map((c, i) => (
                        <option key={i} value={c.name} className="bg-[#16191f]">{c.name}</option>
                      ))}
                    </select>
                  </div>

                  {/* Task string */}
                  <div className="flex-[1.2]">
                    <input
                      type="text"
                      value={row.task}
                      onChange={e => updateRowField(index, "task", e.target.value)}
                      placeholder="Specify work details..."
                      className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-lg py-1.5 px-2.5 text-xs text-white focus:outline-none transition-all"
                    />
                  </div>

                  {/* Status */}
                  <div className="w-full md:w-32">
                    <select
                      value={row.status}
                      onChange={e => updateRowField(index, "status", e.target.value as any)}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-lg py-1.5 px-2.5 text-xs text-white focus:outline-none transition-all font-bold"
                    >
                      <option value="In Progress" className="bg-[#16191f]">In Progress</option>
                      <option value="Completed" className="bg-[#16191f]">Completed</option>
                    </select>
                  </div>

                  {/* Remarks */}
                  <div className="flex-[1.5]">
                    <input
                      type="text"
                      value={row.remarks}
                      onChange={e => updateRowField(index, "remarks", e.target.value)}
                      placeholder="Add brief remarks (optional)"
                      className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-lg py-1.5 px-2.5 text-xs text-slate-300 focus:outline-none transition-all"
                    />
                  </div>

                  {/* Remove Button */}
                  {rows.length > 1 && (
                    <button
                      onClick={() => removeRow(index)}
                      className="p-1.5 hover:bg-red-500/10 text-slate-500 hover:text-red-400 rounded-lg transition-colors absolute right-2 top-2 md:relative md:right-0 md:top-0 cursor-pointer"
                    >
                      <Trash size={14} />
                    </button>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              onClick={addRow}
              className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 border border-dashed border-slate-800 hover:border-slate-750 text-slate-400 hover:text-slate-200 hover:bg-slate-800/20 text-xs font-semibold rounded-xl transition-all cursor-pointer"
            >
              <Plus size={14} />
              Add Work Entry
            </button>
            <button
              onClick={handleSaveLogs}
              className="flex-1 flex items-center justify-center gap-1.5 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl transition-all shadow-sm cursor-pointer"
            >
              <Check size={14} />
              Submit Timesheet Logs
            </button>
          </div>
        </div>

        {/* Recent logs history */}
        <div className="bg-[#16191f] border border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
            <History className="text-slate-450 text-slate-400" size={18} />
            <h3 className="text-sm font-bold text-white">Your Recent Logs</h3>
          </div>

          <div className="space-y-3.5 max-h-[400px] overflow-y-auto pr-1">
            {recentLogs.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-500 font-mono">No timesheets submitted recently.</div>
            ) : (
              recentLogs.map((log, i) => (
                <div key={i} className="p-3 bg-slate-900/30 rounded-xl border border-slate-800/80 flex items-start gap-2.5 text-xs relative">
                  <div className={`mt-0.5 p-1 rounded-full ${
                    log.status === "Completed" ? "bg-emerald-500/10 text-emerald-400" : "bg-blue-500/10 text-blue-400"
                  }`}>
                    <Check size={10} strokeWidth={3} />
                  </div>
                  <div className="space-y-0.5 flex-1 min-w-0">
                    <div className="flex justify-between items-center mb-0.5">
                      <span className="font-mono text-[9px] text-slate-500 font-bold">{log.date}</span>
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                        log.status === "Completed" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" : "bg-blue-500/10 text-blue-400 border-blue-500/20"
                      }`}>
                        {log.status}
                      </span>
                    </div>
                    <p className="font-bold text-white truncate">{log.client}</p>
                    <p className="text-slate-300 truncate">{log.work}</p>
                    {log.remarks && (
                      <p className="text-[10px] text-slate-450 italic mt-1 font-sans border-t border-slate-800 pt-1">
                        "{log.remarks}"
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
