import React, { useState } from "react";
import { useFlow } from "../context/FlowContext";
import { RecurringTask, UserRole } from "../types";
import { Plus, Edit2, Trash2, CalendarRange, Clock, Settings, HelpCircle, Check } from "lucide-react";
import { motion } from "motion/react";

export const Scheduler: React.FC = () => {
  const { db, currentUser, updateDb, addAudit } = useFlow();

  const isManagerOrAdmin = currentUser && currentUser.role !== UserRole.EMPLOYEE;

  // Form states
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [taskName, setTaskName] = useState("");
  const [assignee, setAssignee] = useState("");
  const [frequency, setFrequency] = useState<"monthly" | "yearly">("monthly");
  const [selectedMonth, setSelectedMonth] = useState<number>(0); // 0 = Jan, 11 = Dec
  const [repeatDay, setRepeatDay] = useState<number>(1);
  const [dueOffset, setDueOffset] = useState<number>(7);

  // Helper resolves
  const staffs = [{ name: "System Admin" }, ...db.users];
  const teams = db.teams;
  const allAssignees = [...staffs, ...teams];

  const monthsList = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  // Toggle multi-select clients
  const toggleClientSelection = (name: string) => {
    setSelectedClients(prev =>
      prev.includes(name) ? prev.filter(c => c !== name) : [...prev, name]
    );
  };

  // Handle Save
  const handleSaveScheduler = (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedClients.length === 0) {
      alert("Please select at least one client.");
      return;
    }
    if (!taskName.trim()) {
      alert("Please provide a task name.");
      return;
    }
    if (!assignee) {
      alert("Please select an assignee.");
      return;
    }
    if (repeatDay < 1 || repeatDay > 31) {
      alert("Please specify a repeat day between 1 and 31.");
      return;
    }
    if (dueOffset < 0) {
      alert("Due offset cannot be negative.");
      return;
    }

    const newTask: RecurringTask = {
      taskName,
      assignee,
      frequency,
      day: repeatDay,
      dueOffset,
      selectedClients
    };

    updateDb(prev => {
      const list = [...prev.recurringTasks];
      if (editingIndex !== null) {
        list[editingIndex] = newTask;
      } else {
        list.push(newTask);
      }
      return { ...prev, recurringTasks: list };
    });

    addAudit(
      editingIndex !== null ? "Scheduler Configuration" : "New Recurring Schedule",
      editingIndex !== null
        ? `Recurring task [${taskName}] updated`
        : `Added auto-allotments schedule [${taskName}] for ${selectedClients.length} clients`
    );

    // Reset Form
    handleResetForm();
    alert("Scheduler parameters saved.");
  };

  const handleEditSchedule = (idx: number) => {
    const t = db.recurringTasks[idx];
    setEditingIndex(idx);
    setSelectedClients(t.selectedClients || []);
    setTaskName(t.taskName);
    setAssignee(t.assignee);
    setFrequency(t.frequency);
    setRepeatDay(t.day);
    setDueOffset(t.dueOffset);
  };

  const handleDeleteSchedule = (idx: number) => {
    const t = db.recurringTasks[idx];
    if (window.confirm(`Delete recurring schedule "${t.taskName}"?`)) {
      updateDb(prev => {
        const list = [...prev.recurringTasks];
        list.splice(idx, 1);
        return { ...prev, recurringTasks: list };
      });
      addAudit("Scheduler Removal", `Schedule [${t.taskName}] removed`);
    }
  };

  const handleResetForm = () => {
    setEditingIndex(null);
    setSelectedClients([]);
    setTaskName("");
    setAssignee(allAssignees[0]?.name || "");
    setFrequency("monthly");
    setSelectedMonth(0);
    setRepeatDay(1);
    setDueOffset(7);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800 pb-5">
        <h2 className="text-2xl font-bold text-white tracking-tight">Schedule & Automation Suite</h2>
        <p className="text-sm text-slate-400">Configure recurring task rules, automatic monthly compliance, and deadlines</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Scheduler Config Form */}
        {isManagerOrAdmin && (
          <div className="bg-[#16191f] border border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                <Settings size={16} className="text-blue-400" />
                {editingIndex !== null ? "Edit Schedule Rules" : "Automate Task Allotment"}
              </h3>
              {editingIndex !== null && (
                <button onClick={handleResetForm} className="text-xs text-blue-400 hover:underline cursor-pointer">
                  Reset
                </button>
              )}
            </div>

            <form onSubmit={handleSaveScheduler} className="space-y-3.5">
              {/* Clients Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1.5">Apply to Clients (Multi-select)</label>
                <div className="border border-slate-800 rounded-xl max-h-40 overflow-y-auto divide-y divide-slate-850 p-1 bg-slate-950">
                  {db.clients.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-500">No Clients registered. Create a client first.</div>
                  ) : (
                    db.clients.map((c, i) => {
                      const isSelected = selectedClients.includes(c.name);
                      return (
                        <div
                          key={i}
                          onClick={() => toggleClientSelection(c.name)}
                          className={`flex justify-between items-center p-2 rounded-lg text-xs cursor-pointer select-none transition-colors ${
                            isSelected ? "bg-blue-600 text-white font-bold" : "hover:bg-slate-900 text-slate-300"
                          }`}
                        >
                          <span>{c.name}</span>
                          {isSelected && <Check size={12} strokeWidth={3} />}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Task name */}
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Task Definition Name</label>
                <input
                  type="text"
                  value={taskName}
                  onChange={e => setTaskName(e.target.value)}
                  placeholder="e.g. Monthly TDS Compliance filing"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-white focus:outline-none transition-all"
                  required
                />
              </div>

              {/* Assignee */}
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Direct Assignee</label>
                <select
                  value={assignee}
                  onChange={e => setAssignee(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-slate-300 focus:outline-none transition-all cursor-pointer"
                  required
                >
                  <option value="">Select Assignee</option>
                  <optgroup label="Staff" className="bg-[#16191f]">
                    <option value="System Admin">System Admin</option>
                    {db.users.map((u, i) => (
                      <option key={i} value={u.name}>{u.name}</option>
                    ))}
                  </optgroup>
                  <optgroup label="Teams" className="bg-[#16191f]">
                    {db.teams.map((t, i) => (
                      <option key={i} value={t.name}>{t.name}</option>
                    ))}
                  </optgroup>
                </select>
              </div>

              {/* Frequency / Repeat parameters */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Frequency</label>
                  <select
                    value={frequency}
                    onChange={e => setFrequency(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-slate-300 focus:outline-none transition-all cursor-pointer"
                  >
                    <option value="monthly" className="bg-[#16191f]">Monthly</option>
                    <option value="yearly" className="bg-[#16191f]">Yearly</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Repeat Day</label>
                  <input
                    type="number"
                    value={repeatDay}
                    onChange={e => setRepeatDay(parseInt(e.target.value) || 1)}
                    min={1}
                    max={31}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-white focus:outline-none transition-all"
                    required
                  />
                </div>
              </div>

              {/* Yearly Month select */}
              {frequency === "yearly" && (
                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Target Compliance Month</label>
                  <select
                    value={selectedMonth}
                    onChange={e => setSelectedMonth(parseInt(e.target.value) || 0)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-slate-300 focus:outline-none transition-all cursor-pointer"
                  >
                    {monthsList.map((m, i) => (
                      <option key={i} value={i} className="bg-[#16191f]">{m}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Due offset */}
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1 flex items-center gap-1">
                  Due Date Buffer Offset
                  <span title="The number of days allowed to complete the task once generated" className="text-slate-500 cursor-help">
                    <HelpCircle size={12} />
                  </span>
                </label>
                <input
                  type="number"
                  value={dueOffset}
                  onChange={e => setDueOffset(parseInt(e.target.value) || 0)}
                  min={0}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-white focus:outline-none transition-all"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-500 text-white py-2.5 rounded-xl text-xs font-bold shadow-sm transition-all active:scale-95 cursor-pointer"
              >
                {editingIndex !== null ? "Save Custom Rules" : "Confirm Automation Schedule"}
              </button>
            </form>
          </div>
        )}

        {/* Active Schedules List */}
        <div className={`${isManagerOrAdmin ? "lg:col-span-2" : "lg:col-span-3"} bg-[#16191f] border border-slate-800 rounded-2xl p-5 shadow-sm space-y-4`}>
          <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
            <CalendarRange className="text-slate-400" size={18} />
            <h3 className="text-sm font-bold text-white">Active Compliance Automations</h3>
          </div>

          <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
            {db.recurringTasks.length === 0 ? (
              <div className="py-16 text-center text-xs text-slate-500 font-mono">
                No active repeating schedules configured.
              </div>
            ) : (
              db.recurringTasks.map((t, idx) => (
                <div key={idx} className="p-4 border border-slate-800 bg-slate-900/20 rounded-2xl flex justify-between items-start gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[9px] uppercase tracking-wider font-bold px-2 py-0.5 bg-blue-500/15 text-blue-400 border border-blue-500/20 rounded-full">
                        {t.frequency}
                      </span>
                      <span className="text-xs font-semibold text-slate-400 flex items-center gap-1 font-mono">
                        <Clock size={12} />
                        Day {t.day} (Buffer: {t.dueOffset} days)
                      </span>
                    </div>

                    <h4 className="text-sm font-bold text-white truncate">{t.taskName}</h4>

                    <div className="text-xs text-slate-400 flex flex-wrap gap-x-3 gap-y-1">
                      <div>
                        <span className="font-medium text-slate-500">Assignee:</span>{" "}
                        <span className="font-bold text-slate-300">{t.assignee}</span>
                      </div>
                      <div>
                        <span className="font-medium text-slate-500">Target Clients:</span>{" "}
                        <span className="font-bold text-slate-300">
                          {t.selectedClients ? t.selectedClients.join(", ") : "All"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {isManagerOrAdmin && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => handleEditSchedule(idx)}
                        className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        onClick={() => handleDeleteSchedule(idx)}
                        className="p-1.5 hover:bg-rose-950/40 text-slate-400 hover:text-rose-400 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
