import React, { useState } from "react";
import { useFlow } from "../context/FlowContext";
import { Work, User, UserRole, Client } from "../types";
import { 
  Plus, Search, Edit2, Trash2, History, MessageSquare, Shuffle, 
  CheckCircle, Clock, AlertCircle, FileText, X, Check, ArrowRightLeft
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface AllotmentBoardProps {
  filterUser: string;
  setFilterUser: (user: string) => void;
  filterStatus: string;
  setFilterStatus: (status: string) => void;
}

export const AllotmentBoard: React.FC<AllotmentBoardProps> = ({
  filterUser,
  setFilterUser,
  filterStatus,
  setFilterStatus
}) => {
  const { db, currentUser, updateDb, addAudit } = useFlow();

  const isManagerOrAdmin = currentUser && currentUser.role !== UserRole.EMPLOYEE;
  const todayStr = new Date().toISOString().split("T")[0];

  // Search filter
  const [searchQuery, setSearchQuery] = useState("");

  // Modal control states
  const [isWorkModalOpen, setIsWorkModalOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  // Form states
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [taskName, setTaskName] = useState("");
  const [assignee, setAssignee] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [remarks, setRemarks] = useState("");

  // Detail Modal states
  const [activeHistoryIndex, setActiveHistoryIndex] = useState<number | null>(null);
  const [activeNoteIndex, setActiveNoteIndex] = useState<number | null>(null);
  const [noteText, setNoteText] = useState("");

  // Realloc Modal states
  const [activeReallocIndex, setActiveReallocIndex] = useState<number | null>(null);
  const [reallocTarget, setReallocTarget] = useState("");
  const [reallocReason, setReallocReason] = useState("");

  // Helper to resolve lists
  const staffList = [{ name: "System Admin" }, ...db.users];
  const teamList = db.teams;
  const allAssignees = [...staffList, ...teamList];

  // Filtering visible works
  const filteredWorks = db.works.map((w, idx) => ({ ...w, originalIndex: idx })).filter(w => {
    // 1. Role boundaries: Employees only see their own individual or team tasks
    if (currentUser?.role === UserRole.EMPLOYEE) {
      const isDirectAssignee = w.assignee === currentUser.name;
      const team = db.teams.find(t => t.name === w.assignee);
      const isTeamAssignee = team && team.members.includes(currentUser.name);
      if (!isDirectAssignee && !isTeamAssignee) return false;
    }

    // 2. Dropdown user filter
    if (filterUser !== "All") {
      if (w.assignee !== filterUser) return false;
    }

    // 3. Dropdown status filter
    if (filterStatus === "Active") {
      if (w.status === "Completed") return false;
    } else if (filterStatus !== "All") {
      if (w.status !== filterStatus) return false;
    }

    // 4. Search query (matches client name or task description)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchClient = w.client.toLowerCase().includes(q);
      const matchTask = w.task.toLowerCase().includes(q);
      const matchRemarks = w.remarks.toLowerCase().includes(q);
      const matchAssignee = w.assignee.toLowerCase().includes(q);
      if (!matchClient && !matchTask && !matchRemarks && !matchAssignee) return false;
    }

    return true;
  });

  // Action: Update status directly
  const handleStatusChange = (idx: number, newStatus: "Not Started" | "In Progress" | "Completed") => {
    updateDb(prev => {
      const list = [...prev.works];
      const oldStatus = list[idx].status;
      list[idx] = {
        ...list[idx],
        status: newStatus,
        history: [
          ...list[idx].history,
          {
            time: new Date().toLocaleString(),
            user: currentUser?.name || "System",
            action: "Status Update",
            details: `Status shifted from ${oldStatus} to ${newStatus}`
          }
        ]
      };
      return { ...prev, works: list };
    });
    addAudit("Status Update", `Task [${db.works[idx].task}] for [${db.works[idx].client}] updated to ${newStatus}`);
  };

  // Action: Open Note
  const handleOpenNoteModal = (idx: number) => {
    setActiveNoteIndex(idx);
    setNoteText(db.works[idx].notes || "");
  };

  // Action: Save Note
  const handleSaveNote = () => {
    if (activeNoteIndex === null) return;
    updateDb(prev => {
      const list = [...prev.works];
      list[activeNoteIndex] = {
        ...list[activeNoteIndex],
        notes: noteText,
        history: [
          ...list[activeNoteIndex].history,
          {
            time: new Date().toLocaleString(),
            user: currentUser?.name || "System",
            action: "Note Added",
            details: `Progress Notes modified: "${noteText.substring(0, 40)}${noteText.length > 40 ? "..." : ""}"`
          }
        ]
      };
      return { ...prev, works: list };
    });
    addAudit("Note Appended", `Note added to Task [${db.works[activeNoteIndex].task}]`);
    setActiveNoteIndex(null);
  };

  // Action: Open Reallocation Request
  const handleOpenReallocModal = (idx: number) => {
    setActiveReallocIndex(idx);
    setReallocTarget("");
    setReallocReason("");
  };

  // Action: Submit Reallocation Request (For Employees) or Execute Immediately (For Managers/Admins)
  const handleRequestRealloc = () => {
    if (activeReallocIndex === null || !reallocTarget) return;

    const task = db.works[activeReallocIndex];

    if (isManagerOrAdmin) {
      // Execute instantly!
      updateDb(prev => {
        const list = [...prev.works];
        const oldAssignee = list[activeReallocIndex].assignee;
        list[activeReallocIndex] = {
          ...list[activeReallocIndex],
          assignee: reallocTarget,
          history: [
            ...list[activeReallocIndex].history,
            {
              time: new Date().toLocaleString(),
              user: currentUser?.name || "System",
              action: "Reallocated",
              details: `Task reassigned from ${oldAssignee} to ${reallocTarget} directly`
            }
          ]
        };
        return { ...prev, works: list };
      });
      addAudit("Direct Reallocation", `Task [${task.task}] for [${task.client}] transferred directly to ${reallocTarget}`);
    } else {
      // Add pending request
      updateDb(prev => ({
        ...prev,
        reallocations: [
          ...prev.reallocations,
          {
            workIdx: activeReallocIndex,
            from: task.assignee,
            to: reallocTarget,
            task: task.task,
            client: task.client,
            reason: reallocReason
          }
        ]
      }));
      addAudit("Reallocation Requested", `Request submitted to transfer [${task.task}] to ${reallocTarget}`);
    }

    setActiveReallocIndex(null);
  };

  // Action: Delete Task (Manager & Admin only)
  const handleDeleteTask = (idx: number) => {
    const task = db.works[idx];
    if (window.confirm(`Are you sure you want to delete the task "${task.task}" for "${task.client}"?`)) {
      updateDb(prev => {
        const list = [...prev.works];
        list.splice(idx, 1);
        return { ...prev, works: list };
      });
      addAudit("Task Deletion", `Task [${task.task}] for [${task.client}] removed`);
    }
  };

  // Action: Edit / Open Creation Form
  const handleOpenWorkForm = (idx: number | null) => {
    if (idx !== null) {
      const task = db.works[idx];
      setEditingIndex(idx);
      setSelectedClients([task.client]);
      setTaskName(task.task);
      setAssignee(task.assignee);
      setDueDate(task.due);
      setRemarks(task.remarks || "");
    } else {
      setEditingIndex(null);
      setSelectedClients([]);
      setTaskName("");
      setAssignee(allAssignees[0]?.name || "");
      setDueDate(new Date(Date.now() + 86400000 * 3).toISOString().split("T")[0]); // 3 days in advance
      setRemarks("");
    }
    setIsWorkModalOpen(true);
  };

  // Action: Save Form
  const handleSaveWorkForm = (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedClients.length === 0) {
      alert("Please select at least one client.");
      return;
    }
    if (!taskName.trim()) {
      alert("Please provide a task description.");
      return;
    }
    if (!assignee) {
      alert("Please select an assignee.");
      return;
    }

    updateDb(prev => {
      const list = [...prev.works];

      if (editingIndex !== null) {
        // Edit existing
        const old = list[editingIndex];
        list[editingIndex] = {
          ...old,
          client: selectedClients[0], // Edits only apply to single client
          task: taskName,
          assignee,
          due: dueDate,
          remarks,
          history: [
            ...old.history,
            {
              time: new Date().toLocaleString(),
              user: currentUser?.name || "System",
              action: "Task Edit",
              details: "Task configurations modified by manager"
            }
          ]
        };
      } else {
        // Multi-client creation
        selectedClients.forEach(client => {
          list.push({
            client,
            task: taskName,
            assignee,
            due: dueDate,
            status: "Not Started",
            notes: "",
            remarks,
            history: [
              {
                time: new Date().toLocaleString(),
                user: currentUser?.name || "System",
                action: "Allotment Created",
                details: `Task allotted to ${assignee} with deadline ${dueDate}`
              }
            ]
          });
        });
      }

      return { ...prev, works: list };
    });

    addAudit(
      editingIndex !== null ? "Task Configuration" : "Bulk Allotment",
      editingIndex !== null 
        ? `Task [${taskName}] updated` 
        : `Created allotments for [${selectedClients.join(", ")}] assigned to [${assignee}]`
    );

    setIsWorkModalOpen(false);
  };

  // Toggle multi-select client
  const toggleClientSelection = (name: string) => {
    if (editingIndex !== null) {
      // In edit mode, only single selection is allowed
      setSelectedClients([name]);
    } else {
      setSelectedClients(prev => 
        prev.includes(name) ? prev.filter(c => c !== name) : [...prev, name]
      );
    }
  };

  return (
    <div className="space-y-4">
      {/* Search and control bar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between bg-[#16191f] p-4 border border-slate-800 rounded-2xl shadow-sm">
        <div className="flex-1 relative">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500 pointer-events-none">
            <Search size={16} />
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl py-2 pl-9 pr-4 text-xs text-white placeholder-slate-500 focus:outline-none transition-all animate-none"
            placeholder="Search by client, task, remarks, assignee..."
          />
        </div>

        <div className="flex flex-wrap md:flex-nowrap gap-2">
          {/* Status filters */}
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            className="bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl px-3 py-2 text-xs font-medium text-slate-300 focus:outline-none transition-all cursor-pointer"
          >
            <option value="Active" className="bg-[#16191f]">Active Tasks</option>
            <option value="Not Started" className="bg-[#16191f]">Not Started</option>
            <option value="In Progress" className="bg-[#16191f]">In Progress</option>
            <option value="Completed" className="bg-[#16191f]">Completed</option>
            <option value="All" className="bg-[#16191f]">All Scope</option>
          </select>

          {/* User/Team Dropdown (Only visible to managers/admins) */}
          {isManagerOrAdmin && (
            <select
              value={filterUser}
              onChange={e => setFilterUser(e.target.value)}
              className="bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl px-3 py-2 text-xs font-medium text-slate-300 focus:outline-none transition-all cursor-pointer"
            >
              <option value="All" className="bg-[#16191f]">All Assignees</option>
              <optgroup label="Staff" className="bg-[#16191f] text-slate-450 text-slate-400">
                <option value="System Admin" className="bg-[#16191f]">System Admin</option>
                {db.users.map((u, i) => (
                  <option key={i} value={u.name} className="bg-[#16191f]">{u.name}</option>
                ))}
              </optgroup>
              <optgroup label="Teams" className="bg-[#16191f] text-slate-450 text-slate-400">
                {db.teams.map((t, i) => (
                  <option key={i} value={t.name} className="bg-[#16191f]">{t.name}</option>
                ))}
              </optgroup>
            </select>
          )}

          {/* New task button */}
          {isManagerOrAdmin && (
            <button
              onClick={() => handleOpenWorkForm(null)}
              className="flex items-center justify-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-xl transition-all active:scale-[0.98] shrink-0 cursor-pointer"
            >
              <Plus size={14} />
              Allot Task
            </button>
          )}
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-[#16191f] border border-slate-800 rounded-2xl shadow-sm overflow-hidden animate-none">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-900/40 border-b border-slate-800 text-[10px] uppercase font-bold tracking-wider text-slate-500">
                <th className="py-3.5 px-5">Client</th>
                <th className="py-3.5 px-4">Task Description</th>
                <th className="py-3.5 px-4">Assignee</th>
                <th className="py-3.5 px-4">Deadline</th>
                <th className="py-3.5 px-4">Work Status</th>
                <th className="py-3.5 px-4">Admin Remarks</th>
                <th className="py-3.5 px-5 text-right">Workflow Panel</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-xs">
              {filteredWorks.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 font-mono text-xs">
                    No allotments found matching the filter criteria.
                  </td>
                </tr>
              ) : (
                filteredWorks.map(w => {
                  const isOverdue = w.status !== "Completed" && w.due < todayStr;
                  const isCompleted = w.status === "Completed";
                  
                  let borderLeftClass = "border-l-4 border-l-blue-500";
                  let bgHoverClass = "hover:bg-slate-900/40";
                  if (isCompleted) {
                    borderLeftClass = "border-l-4 border-l-emerald-500 bg-emerald-500/5";
                    bgHoverClass = "hover:bg-emerald-500/10";
                  } else if (isOverdue) {
                    borderLeftClass = "border-l-4 border-l-rose-500 bg-rose-500/5";
                    bgHoverClass = "hover:bg-rose-500/10";
                  }

                  return (
                    <tr key={w.originalIndex} className={`transition-colors ${borderLeftClass} ${bgHoverClass}`}>
                      <td className="py-3 px-5 font-bold text-white">{w.client}</td>
                      <td className="py-3 px-4 text-slate-300 font-medium max-w-xs truncate">{w.task}</td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-200">
                          {db.teams.some(t => t.name === w.assignee) ? (
                            <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] text-slate-400 font-mono font-bold">TEAM</span>
                          ) : null}
                          {w.assignee}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono font-medium">
                        <span className={`inline-flex items-center gap-1 ${isOverdue ? "text-rose-400 font-bold" : "text-slate-400"}`}>
                          {w.due}
                          {isOverdue && <AlertCircle size={12} />}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={w.status}
                          onChange={e => handleStatusChange(w.originalIndex, e.target.value as any)}
                          className={`border rounded-lg px-2 py-1 text-[11px] font-bold focus:outline-none focus:ring-1 transition-all cursor-pointer ${
                            isCompleted 
                              ? "bg-emerald-500/15 border-emerald-500/20 text-emerald-400 focus:ring-emerald-500" 
                              : w.status === "In Progress" 
                              ? "bg-blue-500/15 border-blue-500/20 text-blue-400 focus:ring-blue-500" 
                              : "bg-slate-800 border-slate-700 text-slate-450 text-slate-400 focus:ring-slate-500"
                          }`}
                        >
                          <option value="Not Started" className="bg-[#16191f]">Not Started</option>
                          <option value="In Progress" className="bg-[#16191f]">In Progress</option>
                          <option value="Completed" className="bg-[#16191f]">Completed</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-slate-400 italic max-w-xxs truncate">
                        {w.remarks || <span className="text-slate-600">-</span>}
                      </td>
                      <td className="py-3 px-5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Progress Notes */}
                          <button
                            onClick={() => handleOpenNoteModal(w.originalIndex)}
                            title="Progress Notes"
                            className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors relative cursor-pointer"
                          >
                            <MessageSquare size={14} />
                            {w.notes && (
                              <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-blue-500 rounded-full" />
                            )}
                          </button>

                          {/* Audit History */}
                          <button
                            onClick={() => setActiveHistoryIndex(w.originalIndex)}
                            title="Allotment History"
                            className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
                          >
                            <History size={14} />
                          </button>

                          {/* Reallocation request */}
                          <button
                            onClick={() => handleOpenReallocModal(w.originalIndex)}
                            title={isManagerOrAdmin ? "Reallocate Assignee" : "Request Reallocation"}
                            className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
                          >
                            <Shuffle size={14} />
                          </button>

                          {/* Edit / Delete for Management */}
                          {isManagerOrAdmin && (
                            <>
                              <button
                                onClick={() => handleOpenWorkForm(w.originalIndex)}
                                title="Edit Allotment"
                                className="p-1.5 hover:bg-slate-800 rounded-lg text-amber-500 hover:text-amber-450 transition-colors cursor-pointer"
                              >
                                <Edit2 size={14} />
                              </button>
                              <button
                                onClick={() => handleDeleteTask(w.originalIndex)}
                                title="Delete Task"
                                className="p-1.5 hover:bg-slate-800 rounded-lg text-rose-500 hover:text-rose-450 transition-colors cursor-pointer"
                              >
                                <Trash2 size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: Creation / Edit */}
      <AnimatePresence>
        {isWorkModalOpen && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#16191f] border border-slate-800 rounded-3xl p-6 shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center pb-4 border-b border-slate-800 mb-5">
                <h3 className="text-base font-bold text-white">
                  {editingIndex !== null ? "Edit Task Configurations" : "New Task Allotment Board"}
                </h3>
                <button onClick={() => setIsWorkModalOpen(false)} className="text-slate-500 hover:text-slate-300 p-1 rounded-lg cursor-pointer">
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSaveWorkForm} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Select Client */}
                  <div>
                    <label className="block text-xs font-bold text-slate-400 mb-1.5">
                      Select Client(s) {editingIndex === null && <span className="text-blue-400 font-normal">(Multi-select enabled)</span>}
                    </label>
                    <div className="border border-slate-800 rounded-xl max-h-48 overflow-y-auto divide-y divide-slate-850 p-1 bg-slate-950">
                      {db.clients.length === 0 ? (
                        <div className="p-4 text-center text-xs text-slate-500">No Clients registered. Go to Client Tab.</div>
                      ) : (
                        db.clients.map((c, i) => {
                          const isSelected = selectedClients.includes(c.name);
                          return (
                            <div
                              key={i}
                              onClick={() => toggleClientSelection(c.name)}
                              className={`flex justify-between items-center p-2.5 rounded-lg text-xs cursor-pointer select-none transition-colors ${
                                isSelected ? "bg-blue-600 text-white font-bold shadow-sm" : "hover:bg-slate-900 text-slate-300"
                              }`}
                            >
                              <span>{c.name}</span>
                              <span className={`text-[10px] uppercase font-mono px-1.5 py-0.5 rounded ${
                                isSelected ? "bg-blue-500 text-white" : "bg-slate-800 text-slate-400"
                              }`}>
                                {c.type}
                              </span>
                            </div>
                          );
                        })
                      )}
                    </div>
                    {editingIndex === null && selectedClients.length > 0 && (
                      <p className="text-[10px] text-slate-500 mt-1">
                        Allotting task for <span className="text-blue-450 text-blue-400 font-bold">{selectedClients.length}</span> clients simultaneously.
                      </p>
                    )}
                  </div>

                  {/* Task details */}
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-400 mb-1">Task Description</label>
                      <input
                        type="text"
                        value={taskName}
                        onChange={e => setTaskName(e.target.value)}
                        placeholder="e.g. Q1 Income Tax Filings"
                        className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-white focus:outline-none transition-all"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-400 mb-1">Assignee Staff or Team</label>
                      <select
                        value={assignee}
                        onChange={e => setAssignee(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-slate-300 focus:outline-none transition-all"
                        required
                      >
                        <option value="" className="bg-[#16191f]">Select Assignee</option>
                        <optgroup label="Staff" className="bg-[#16191f] text-slate-400">
                          <option value="System Admin" className="bg-[#16191f]">System Admin</option>
                          {db.users.map((u, i) => (
                            <option key={i} value={u.name} className="bg-[#16191f]">{u.name}</option>
                          ))}
                        </optgroup>
                        <optgroup label="Teams" className="bg-[#16191f] text-slate-400">
                          {db.teams.map((t, i) => (
                            <option key={i} value={t.name} className="bg-[#16191f]">{t.name}</option>
                          ))}
                        </optgroup>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-400 mb-1">Due Date</label>
                      <input
                        type="date"
                        value={dueDate}
                        onChange={e => setDueDate(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-white focus:outline-none transition-all"
                        required
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1">Admin Remarks</label>
                  <textarea
                    value={remarks}
                    onChange={e => setRemarks(e.target.value)}
                    placeholder="Enter special scope directives, portal credentials, or priority flags..."
                    rows={3}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-white focus:outline-none transition-all"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-4 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setIsWorkModalOpen(false)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-xl transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-xl transition-all shadow-sm cursor-pointer"
                  >
                    Confirm Allotment
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: Progress Note */}
      <AnimatePresence>
        {activeNoteIndex !== null && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-none">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#16191f] border border-slate-800 rounded-3xl p-6 shadow-xl w-full max-w-md"
            >
              <div className="flex justify-between items-center pb-3 border-b border-slate-800 mb-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <FileText size={16} className="text-blue-400" />
                  Task Progress Notes
                </h3>
                <button onClick={() => setActiveNoteIndex(null)} className="text-slate-500 hover:text-slate-300 p-1 rounded-lg cursor-pointer">
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-4">
                <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-800/80">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block mb-0.5">Focus Scope</span>
                  <p className="text-xs font-semibold text-white">
                    {db.works[activeNoteIndex].client} — {db.works[activeNoteIndex].task}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-400 mb-1.5">Enter Progress & Logs</label>
                  <textarea
                    value={noteText}
                    onChange={e => setNoteText(e.target.value)}
                    placeholder="Document calculations, outstanding document lists, and client comments here..."
                    rows={6}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-white focus:outline-none transition-all font-mono"
                  />
                </div>

                <div className="flex gap-2 justify-end">
                  <button
                    onClick={() => setActiveNoteIndex(null)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-xl cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    onClick={handleSaveNote}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-xl shadow-sm cursor-pointer"
                  >
                    Save Notes
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: Audit History */}
      <AnimatePresence>
        {activeHistoryIndex !== null && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-none">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#16191f] border border-slate-800 rounded-3xl p-6 shadow-xl w-full max-w-lg max-h-[80vh] flex flex-col"
            >
              <div className="flex justify-between items-center pb-3 border-b border-slate-800 mb-4 shrink-0">
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <History size={16} className="text-slate-400" />
                  Workflow Lifecycle Audit
                </h3>
                <button onClick={() => setActiveHistoryIndex(null)} className="text-slate-500 hover:text-slate-300 p-1 rounded-lg cursor-pointer">
                  <X size={16} />
                </button>
              </div>

              <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-800/85 mb-4 shrink-0">
                <span className="text-[10px] uppercase font-bold text-slate-500 block mb-0.5">Task Description</span>
                <p className="text-xs font-semibold text-white">
                  {db.works[activeHistoryIndex].client} — {db.works[activeHistoryIndex].task}
                </p>
              </div>

              <div className="flex-1 overflow-y-auto pr-1 space-y-4">
                {(!db.works[activeHistoryIndex].history || db.works[activeHistoryIndex].history.length === 0) ? (
                  <div className="py-8 text-center text-xs text-slate-550 text-slate-500 font-mono">No history logged for this allotment.</div>
                ) : (
                  db.works[activeHistoryIndex].history.map((h, i) => (
                    <div key={i} className="relative pl-6 border-l-2 border-l-slate-800">
                      {/* circle node */}
                      <span className="absolute top-1 -left-[5px] w-2.5 h-2.5 bg-blue-500 rounded-full border-2 border-[#16191f] shadow-sm" />
                      <div className="text-xs">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono text-[10px] text-slate-500">{h.time}</span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-850 text-[9px] font-bold text-slate-400">{h.user}</span>
                        </div>
                        <p className="font-bold text-slate-200">{h.action}</p>
                        <p className="text-slate-400 text-[11px] mt-0.5">{h.details}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="pt-4 border-t border-slate-800 shrink-0 flex justify-end">
                <button
                  onClick={() => setActiveHistoryIndex(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-xl cursor-pointer"
                >
                  Close History
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* MODAL: Reallocations */}
      <AnimatePresence>
        {activeReallocIndex !== null && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-none">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#16191f] border border-slate-800 rounded-3xl p-6 shadow-xl w-full max-w-md"
            >
              <div className="flex justify-between items-center pb-3 border-b border-slate-800 mb-4">
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <ArrowRightLeft size={16} className="text-slate-400" />
                  {isManagerOrAdmin ? "Direct Assignee Reallocation" : "Submit Reallocation Request"}
                </h3>
                <button onClick={() => setActiveReallocIndex(null)} className="text-slate-500 hover:text-slate-300 p-1 rounded-lg cursor-pointer">
                  <X size={16} />
                </button>
              </div>

              <div className="space-y-4">
                <div className="bg-slate-900/40 p-3 rounded-xl border border-slate-800 text-xs">
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-500">Current Assignee:</span>
                    <span className="font-bold text-white">{db.works[activeReallocIndex].assignee}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Task:</span>
                    <span className="font-bold text-white truncate max-w-[200px]">{db.works[activeReallocIndex].task}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-455 text-slate-400 mb-1.5">Reallocate to Target</label>
                  <select
                    value={reallocTarget}
                    onChange={e => setReallocTarget(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-slate-300 focus:outline-none transition-all cursor-pointer"
                    required
                  >
                    <option value="" className="bg-[#16191f]">Select Target Assignee</option>
                    <optgroup label="Staff" className="bg-[#16191f] text-slate-400">
                      <option value="System Admin" className="bg-[#16191f]">System Admin</option>
                      {db.users.map((u, i) => (
                        <option key={i} value={u.name} className="bg-[#16191f]">{u.name}</option>
                      ))}
                    </optgroup>
                    <optgroup label="Teams" className="bg-[#16191f] text-slate-400">
                      {db.teams.map((t, i) => (
                        <option key={i} value={t.name} className="bg-[#16191f]">{t.name}</option>
                      ))}
                    </optgroup>
                  </select>
                </div>

                {!isManagerOrAdmin && (
                  <div>
                    <label className="block text-xs font-bold text-slate-455 text-slate-400 mb-1.5">Reason for request</label>
                    <textarea
                      value={reallocReason}
                      onChange={e => setReallocReason(e.target.value)}
                      placeholder="Please specify why this task needs to be transferred to the target staff/team..."
                      rows={3}
                      className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-white focus:outline-none transition-all"
                      required
                    />
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    onClick={() => setActiveReallocIndex(null)}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleRequestRealloc}
                    disabled={!reallocTarget || (!isManagerOrAdmin && !reallocReason.trim())}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-xl shadow-sm disabled:opacity-50 cursor-pointer"
                  >
                    {isManagerOrAdmin ? "Reallocate Now" : "Request Approval"}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
