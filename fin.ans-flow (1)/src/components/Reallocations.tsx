import React from "react";
import { useFlow } from "../context/FlowContext";
import { UserRole } from "../types";
import { Check, X, Shuffle, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export const Reallocations: React.FC = () => {
  const { db, currentUser, updateDb, addAudit } = useFlow();

  const isManagerOrAdmin = currentUser && currentUser.role !== UserRole.EMPLOYEE;

  if (!isManagerOrAdmin) {
    return (
      <div className="bg-[#16191f] border border-red-500/20 rounded-3xl p-8 text-center space-y-4 max-w-lg mx-auto mt-12">
        <AlertCircle size={48} className="text-red-500 mx-auto" />
        <h2 className="text-lg font-bold text-red-400">Privileged Allocation Control</h2>
        <p className="text-xs text-red-300">
          Work reallocations and task transfers must be approved by a Manager or Administrator. Your current employee account cannot process transfer approvals.
        </p>
      </div>
    );
  }

  const handleResolveRequest = (reqIdx: number, approve: boolean) => {
    const req = db.reallocations[reqIdx];
    const task = db.works[req.workIdx];

    updateDb(prev => {
      const worksList = [...prev.works];
      const reallocList = [...prev.reallocations];

      if (approve && worksList[req.workIdx]) {
        const oldAssignee = worksList[req.workIdx].assignee;
        
        // Execute the transfer
        worksList[req.workIdx] = {
          ...worksList[req.workIdx],
          assignee: req.to,
          history: [
            ...worksList[req.workIdx].history,
            {
              time: new Date().toLocaleString(),
              user: currentUser?.name || "System Manager",
              action: "Transferred Approved",
              details: `Task reassigned from ${oldAssignee} to ${req.to} based on request. Reason: "${req.reason}"`
            }
          ]
        };
      }

      // Remove from pending list
      reallocList.splice(reqIdx, 1);

      return {
        ...prev,
        works: worksList,
        reallocations: reallocList
      };
    });

    addAudit(
      approve ? "Reallocation Approval" : "Reallocation Rejection",
      approve 
        ? `Approved transfer of [${req.task}] for [${req.client}] from ${req.from} to ${req.to}`
        : `Rejected transfer of [${req.task}] for [${req.client}] from ${req.from} to ${req.to}`
    );

    alert(approve ? "Task reallocated successfully." : "Reallocation request rejected.");
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800 pb-5">
        <h2 className="text-2xl font-bold text-white tracking-tight">Reallocations Board</h2>
        <p className="text-sm text-slate-400">Approve or decline task transfer proposals submitted by operational staff</p>
      </div>

      <div className="bg-[#16191f] border border-slate-800 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-900/40 border-b border-slate-800 text-[10px] uppercase font-bold tracking-wider text-slate-500">
                <th className="py-3.5 px-5">Client</th>
                <th className="py-3.5 px-4">Task Name</th>
                <th className="py-3.5 px-4">From Assignee</th>
                <th className="py-3.5 px-4">Proposed Target</th>
                <th className="py-3.5 px-4">Reason Specified</th>
                <th className="py-3.5 px-5 text-right">Approval Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {db.reallocations.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500 font-mono">
                    No pending reallocation requests.
                  </td>
                </tr>
              ) : (
                db.reallocations.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-900/40">
                    <td className="py-4.5 px-5 font-bold text-white">{r.client}</td>
                    <td className="py-4.5 px-4 text-slate-300 font-medium">{r.task}</td>
                    <td className="py-4.5 px-4 text-slate-450 text-slate-400 font-medium">{r.from}</td>
                    <td className="py-4.5 px-4 font-bold text-slate-200 flex items-center gap-1.5 mt-0.5">
                      <Shuffle size={12} className="text-blue-400" />
                      {r.to}
                    </td>
                    <td className="py-4.5 px-4 text-slate-400 italic font-medium max-w-sm">
                      "{r.reason}"
                    </td>
                    <td className="py-4.5 px-5 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => handleResolveRequest(i, false)}
                          className="flex items-center gap-1 px-3 py-1.5 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/20 text-rose-400 font-bold text-[10px] uppercase tracking-wider rounded-xl transition-all active:scale-95 cursor-pointer"
                        >
                          <X size={12} />
                          Decline
                        </button>
                        <button
                          onClick={() => handleResolveRequest(i, true)}
                          className="flex items-center gap-1 px-3 py-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/20 text-emerald-400 font-bold text-[10px] uppercase tracking-wider rounded-xl transition-all shadow-sm active:scale-95 cursor-pointer"
                        >
                          <Check size={12} />
                          Approve
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
