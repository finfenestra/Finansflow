import React, { useState } from "react";
import { useFlow } from "../context/FlowContext";
import { User, UserRole } from "../types";
import { Plus, ShieldAlert, Key, UserCheck, Edit2, Trash2, Check, FolderKanban } from "lucide-react";
import { motion } from "motion/react";

export const StaffEngine: React.FC = () => {
  const { db, currentUser, updateDb, addAudit, activeWorkspace } = useFlow();

  // Guard: Only Admin roles have access to Staff Engine.
  const isAdmin = currentUser && currentUser.role === UserRole.ADMIN;

  // Form states
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [fullname, setFullname] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>(UserRole.EMPLOYEE);

  if (!isAdmin) {
    return (
      <div className="bg-[#16191f] border border-red-500/20 rounded-3xl p-8 text-center space-y-4 max-w-lg mx-auto mt-12">
        <ShieldAlert size={48} className="text-red-500 mx-auto" />
        <h2 className="text-lg font-bold text-red-400">Privileged Administration Shield</h2>
        <p className="text-xs text-red-300">
          Your active account does not have authorization to view the Staff Engine. Credential administration is restricted strictly to security administrators.
        </p>
      </div>
    );
  }

  // Save Staff member
  const handleSaveStaff = (e: React.FormEvent) => {
    e.preventDefault();

    if (!fullname.trim() || !username.trim() || !password.trim()) {
      alert("Please fill in all staff registration fields.");
      return;
    }

    const newStaff: User = {
      name: fullname.trim(),
      user: username.trim().toLowerCase(),
      pass: password,
      role
    };

    updateDb(prev => {
      const list = [...prev.users];
      if (editingIndex !== null) {
        const oldStaff = list[editingIndex];

        // Cascade Renaming Integrity: If staff name changes, cascade-rename their assignee records
        if (oldStaff.name !== newStaff.name) {
          if (window.confirm(`Cascade rename: Update all current and historical task assignees from "${oldStaff.name}" to "${newStaff.name}"?`)) {
            prev.works = prev.works.map(w => {
              if (w.assignee === oldStaff.name) {
                return {
                  ...w,
                  assignee: newStaff.name,
                  history: [
                    ...w.history,
                    {
                      time: new Date().toLocaleString(),
                      user: currentUser?.name || "System Admin",
                      action: "Staff Renamed",
                      details: `Assignee automatically updated to ${newStaff.name} during profile change`
                    }
                  ]
                };
              }
              return w;
            });
          }
        }
        list[editingIndex] = newStaff;
      } else {
        // Prevent duplicate usernames
        const exists = list.some(u => u.user === newStaff.user);
        if (exists) {
          alert(`The username "${newStaff.user}" is already taken. Please specify another username.`);
          return prev;
        }
        list.push(newStaff);
      }
      return { ...prev, users: list };
    });

    addAudit(
      editingIndex !== null ? "Staff Account Mod" : "Staff Account Creation",
      editingIndex !== null ? `Updated staff profile [${fullname}]` : `Registered staff account [${fullname}]`
    );

    handleResetForm();
    alert("Staff credentials updated successfully.");
  };

  const handleEditStaff = (idx: number) => {
    const u = db.users[idx];
    setEditingIndex(idx);
    setFullname(u.name);
    setUsername(u.user);
    setPassword(u.pass);
    setRole(u.role);
  };

  const handleDeleteStaff = (idx: number) => {
    const staff = db.users[idx];

    // Deletion integrity constraint: Block if user has any active work allotted
    const hasActiveWork = db.works.some(w => w.assignee === staff.name);
    if (hasActiveWork) {
      alert(`Deletion Blocked: Staff member "${staff.name}" has active work allotted to them. Reallocate or delete their allotments before account deletion.`);
      return;
    }

    if (window.confirm(`Confirm removal of staff account "${staff.name}"? This terminates their system portal login.`)) {
      updateDb(prev => {
        const list = [...prev.users];
        list.splice(idx, 1);
        return { ...prev, users: list };
      });
      addAudit("Staff Deletion", `Staff member [${staff.name}] removed`);
    }
  };

  const handleResetForm = () => {
    setEditingIndex(null);
    setFullname("");
    setUsername("");
    setPassword("");
    setRole(UserRole.EMPLOYEE);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800 pb-5">
        <h2 className="text-2xl font-bold text-white tracking-tight">Staff Engine & Access</h2>
        <p className="text-sm text-slate-400">Provision portal user roles, security authorization, and compliance keys</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form panel */}
        <div className="bg-[#16191f] border border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <UserCheck size={16} className="text-blue-400" />
              {editingIndex !== null ? "Edit Staff Credentials" : "Add New Staff Member"}
            </h3>
            {editingIndex !== null && (
              <button onClick={handleResetForm} className="text-xs text-blue-450 text-blue-400 hover:underline cursor-pointer">
                Reset
              </button>
            )}
          </div>

          <form onSubmit={handleSaveStaff} className="space-y-3.5">
            {/* Workspace Isolation Info Banner */}
            <div className="p-3 bg-blue-500/5 border border-blue-500/10 rounded-xl text-[11px] text-blue-300 space-y-1">
              <span className="font-bold flex items-center gap-1.5 uppercase tracking-wider text-[10px]">
                <FolderKanban size={12} className="text-blue-400" />
                Workspace Isolation Active
              </span>
              <p className="text-slate-400 leading-relaxed">
                This staff account is registered specifically for <strong className="text-blue-200">"{activeWorkspace}"</strong>. This login will not work with other workspaces.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">Full Legal Name</label>
              <input
                type="text"
                value={fullname}
                onChange={e => setFullname(e.target.value)}
                placeholder="e.g. John Miller"
                className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-white focus:outline-none transition-all"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">Portal Username</label>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                placeholder="e.g. jmiller"
                className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-white focus:outline-none transition-all lowercase disabled:opacity-40"
                required
                disabled={editingIndex !== null} // Usernames are keys, can't be changed after creation easily
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">Access Password</label>
              <div className="relative">
                <input
                  type="text" // Shown transparently for Admins as in original
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Password string"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-white focus:outline-none transition-all font-mono"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1">System Authorization Level</label>
              <select
                value={role}
                onChange={e => setRole(e.target.value as UserRole)}
                className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-slate-300 focus:outline-none transition-all font-bold cursor-pointer"
              >
                <option value={UserRole.EMPLOYEE} className="bg-[#16191f]">Employee (Timesheets & Assigned tasks)</option>
                <option value={UserRole.MANAGER} className="bg-[#16191f]">Manager (Allotments, Clients, Teams, Reports)</option>
                <option value={UserRole.ADMIN} className="bg-[#16191f]">Administrator (Staff Engine, System Configs)</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-500 text-white py-2.5 rounded-xl text-xs font-bold shadow-sm transition-all active:scale-95 cursor-pointer"
            >
              {editingIndex !== null ? "Save Access Updates" : "Provision Portal Access"}
            </button>
          </form>
        </div>

        {/* List panel */}
        <div className="lg:col-span-2 bg-[#16191f] border border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
            <ShieldAlert className="text-slate-400" size={18} />
            <h3 className="text-sm font-bold text-white">Authorized Accounts</h3>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-900/40 border-b border-slate-800 text-[10px] uppercase font-bold tracking-wider text-slate-500">
                  <th className="py-3 px-4">Full Name</th>
                  <th className="py-3 px-4">Username</th>
                  <th className="py-3 px-4">Portal Password</th>
                  <th className="py-3 px-4">Role Claim</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {db.users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-500 font-mono">
                      No custom staff accounts provisioned yet.
                    </td>
                  </tr>
                ) : (
                  db.users.map((u, i) => (
                    <tr key={i} className="hover:bg-slate-900/40">
                      <td className="py-3 px-4 font-bold text-white">{u.name}</td>
                      <td className="py-3 px-4 font-mono font-medium text-slate-400">{u.user}</td>
                      <td className="py-3 px-4 font-mono text-slate-300">
                        <code>{u.pass}</code>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold font-mono border ${
                          u.role === UserRole.ADMIN 
                            ? "bg-red-500/10 text-red-400 border-red-500/20" 
                            : u.role === UserRole.MANAGER 
                            ? "bg-amber-500/10 text-amber-400 border-amber-500/20" 
                            : "bg-blue-500/10 text-blue-400 border-blue-500/20"
                        }`}>
                          {u.role.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleEditStaff(i)}
                            className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
                          >
                            <Edit2 size={12} />
                          </button>
                          <button
                            onClick={() => handleDeleteStaff(i)}
                            className="p-1.5 hover:bg-rose-950/40 text-slate-400 hover:text-rose-400 rounded-lg transition-colors cursor-pointer"
                          >
                            <Trash2 size={12} />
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
    </div>
  );
};
