import React, { useState } from "react";
import { useFlow } from "../context/FlowContext";
import { Team, User, UserRole } from "../types";
import { Plus, Users, UserPlus, Edit2, Trash2, ShieldAlert, Check } from "lucide-react";
import { motion } from "motion/react";

export const Teams: React.FC = () => {
  const { db, currentUser, updateDb, addAudit } = useFlow();

  const isManagerOrAdmin = currentUser && currentUser.role !== UserRole.EMPLOYEE;

  // Form states
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [teamName, setTeamName] = useState("");
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);

  // Toggle staff in team
  const toggleMemberSelection = (name: string) => {
    setSelectedMembers(prev =>
      prev.includes(name) ? prev.filter(m => m !== name) : [...prev, name]
    );
  };

  // Save Team
  const handleSaveTeam = (e: React.FormEvent) => {
    e.preventDefault();

    if (!teamName.trim()) {
      alert("Please provide a team name.");
      return;
    }
    if (selectedMembers.length === 0) {
      alert("Please select at least one staff member to form a team.");
      return;
    }

    const newTeam: Team = {
      name: teamName.trim(),
      members: selectedMembers
    };

    updateDb(prev => {
      const list = [...prev.teams];
      if (editingIndex !== null) {
        const oldTeam = list[editingIndex];

        // Cascade Renaming Integrity: Update works that are assigned to the old team name!
        if (oldTeam.name !== newTeam.name) {
          if (window.confirm(`Rename team across all current allotments from "${oldTeam.name}" to "${newTeam.name}"?`)) {
            prev.works = prev.works.map(w => {
              if (w.assignee === oldTeam.name) {
                return {
                  ...w,
                  assignee: newTeam.name,
                  history: [
                    ...w.history,
                    {
                      time: new Date().toLocaleString(),
                      user: currentUser?.name || "System",
                      action: "Team Renamed",
                      details: `Assignee automatically updated to ${newTeam.name}`
                    }
                  ]
                };
              }
              return w;
            });
          }
        }
        list[editingIndex] = newTeam;
      } else {
        list.push(newTeam);
      }
      return { ...prev, teams: list };
    });

    addAudit(
      editingIndex !== null ? "Team Configuration" : "Team Creation",
      editingIndex !== null ? `Team [${teamName}] updated` : `Created staff group [${teamName}]`
    );

    // Reset
    handleResetForm();
    alert("Team structure saved successfully.");
  };

  const handleEditTeam = (idx: number) => {
    const t = db.teams[idx];
    setEditingIndex(idx);
    setTeamName(t.name);
    setSelectedMembers(t.members || []);
  };

  const handleDeleteTeam = (idx: number) => {
    const team = db.teams[idx];

    // Deletion integrity guard: Check if team has active work allotments
    const hasActiveWork = db.works.some(w => w.assignee === team.name);
    if (hasActiveWork) {
      alert("Deletion blocked: This team has active work allotted to them. Please reallocate or complete their allotments first.");
      return;
    }

    if (window.confirm(`Confirm dissolution of team "${team.name}"?`)) {
      updateDb(prev => {
        const list = [...prev.teams];
        list.splice(idx, 1);
        return { ...prev, teams: list };
      });
      addAudit("Team Dissolved", `Team group [${team.name}] removed`);
    }
  };

  const handleResetForm = () => {
    setEditingIndex(null);
    setTeamName("");
    setSelectedMembers([]);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800 pb-5">
        <h2 className="text-2xl font-bold text-white tracking-tight">Teams Coordination</h2>
        <p className="text-sm text-slate-400">Create staff divisions, project guilds, and multi-user workgroups</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Team config form */}
        {isManagerOrAdmin && (
          <div className="bg-[#16191f] border border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                <UserPlus size={16} className="text-blue-400" />
                {editingIndex !== null ? "Modify Team Structure" : "Establish New Workgroup"}
              </h3>
              {editingIndex !== null && (
                <button onClick={handleResetForm} className="text-xs text-blue-400 hover:underline cursor-pointer">
                  Reset
                </button>
              )}
            </div>

            <form onSubmit={handleSaveTeam} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Team Name</label>
                <input
                  type="text"
                  value={teamName}
                  onChange={e => setTeamName(e.target.value)}
                  placeholder="e.g. Audit Task Force"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-white focus:outline-none transition-all"
                  required
                />
              </div>

              {/* Members check selectors */}
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1.5">Bind Staff Members</label>
                <div className="border border-slate-800 rounded-xl max-h-52 overflow-y-auto divide-y divide-slate-850 p-1 bg-slate-950">
                  {db.users.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-500">No staff accounts registered. Create accounts first.</div>
                  ) : (
                    db.users.map((u, i) => {
                      const isSelected = selectedMembers.includes(u.name);
                      return (
                        <div
                          key={i}
                          onClick={() => toggleMemberSelection(u.name)}
                          className={`flex justify-between items-center p-2.5 rounded-lg text-xs cursor-pointer select-none transition-colors ${
                            isSelected ? "bg-blue-600 text-white font-bold" : "hover:bg-slate-900 text-slate-300"
                          }`}
                        >
                          <span>{u.name}</span>
                          <span className={`text-[9px] uppercase font-mono px-1.5 py-0.5 rounded ${
                            isSelected ? "bg-blue-500 text-white" : "bg-slate-800 text-slate-400"
                          }`}>
                            {u.role}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-500 text-white py-2.5 rounded-xl text-xs font-bold shadow-sm transition-all active:scale-95 cursor-pointer"
              >
                {editingIndex !== null ? "Save Team Updates" : "Create Team Structure"}
              </button>
            </form>
          </div>
        )}

        {/* Existing teams list */}
        <div className={`${isManagerOrAdmin ? "lg:col-span-2" : "lg:col-span-3"} bg-[#16191f] border border-slate-800 rounded-2xl p-5 shadow-sm space-y-4`}>
          <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
            <Users className="text-slate-400" size={18} />
            <h3 className="text-sm font-bold text-white">Active Workgroups</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[500px] overflow-y-auto pr-1">
            {db.teams.length === 0 ? (
              <div className="col-span-2 py-16 text-center text-xs text-slate-500 font-mono">
                No staff teams configured yet.
              </div>
            ) : (
              db.teams.map((t, idx) => (
                <div key={idx} className="p-4 border border-slate-800 rounded-2xl space-y-3 bg-slate-900/20 flex flex-col justify-between h-40">
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <h4 className="text-sm font-bold text-white">{t.name}</h4>
                      <span className="px-2 py-0.5 bg-blue-500/15 text-blue-400 font-mono text-[9px] font-bold border border-blue-500/20 rounded-full">
                        {t.members.length} Members
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {t.members.map((member, i) => (
                        <span key={i} className="px-2 py-0.5 bg-slate-950 border border-slate-850 rounded text-[10px] text-slate-350 text-slate-300 font-medium">
                          {member}
                        </span>
                      ))}
                    </div>
                  </div>

                  {isManagerOrAdmin && (
                    <div className="flex justify-end gap-1 border-t border-slate-800 pt-2 shrink-0">
                      <button
                        onClick={() => handleEditTeam(idx)}
                        className="flex items-center gap-1 px-2 py-1 hover:bg-slate-800 text-slate-400 hover:text-white rounded text-[10px] font-semibold transition-colors cursor-pointer"
                      >
                        <Edit2 size={11} />
                        Structure
                      </button>
                      <button
                        onClick={() => handleDeleteTeam(idx)}
                        className="flex items-center gap-1 px-2 py-1 hover:bg-rose-950/40 text-slate-400 hover:text-rose-400 rounded text-[10px] font-semibold transition-colors cursor-pointer"
                      >
                        <Trash2 size={11} />
                        Dissolve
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
