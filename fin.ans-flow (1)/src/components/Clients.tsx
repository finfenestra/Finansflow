import React, { useState } from "react";
import { useFlow } from "../context/FlowContext";
import { Client, UserRole } from "../types";
import { Plus, Building2, Briefcase, Edit2, Trash2, ShieldCheck, Check } from "lucide-react";
import { motion } from "motion/react";

export const Clients: React.FC = () => {
  const { db, currentUser, updateDb, addAudit } = useFlow();

  const isManagerOrAdmin = currentUser && currentUser.role !== UserRole.EMPLOYEE;

  // Form states
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [clientName, setClientName] = useState("");
  const [clientType, setClientType] = useState("Company");
  const [otherType, setOtherType] = useState("");

  // Save Client
  const handleSaveClient = (e: React.FormEvent) => {
    e.preventDefault();

    if (!clientName.trim()) {
      alert("Please specify a legal name.");
      return;
    }

    const typeToSave = clientType === "Other" ? otherType.trim() : clientType;
    if (clientType === "Other" && !typeToSave) {
      alert("Please specify the custom client classification.");
      return;
    }

    const newClient: Client = {
      name: clientName.trim(),
      type: typeToSave
    };

    updateDb(prev => {
      const list = [...prev.clients];
      if (editingIndex !== null) {
        const oldClient = list[editingIndex];

        // Cascade Renaming Integrity: Update all associated works
        if (oldClient.name !== newClient.name) {
          if (window.confirm(`Cascade rename: Update all current and historical task records from "${oldClient.name}" to "${newClient.name}"?`)) {
            prev.works = prev.works.map(w => {
              if (w.client === oldClient.name) {
                return {
                  ...w,
                  client: newClient.name,
                  history: [
                    ...w.history,
                    {
                      time: new Date().toLocaleString(),
                      user: currentUser?.name || "System",
                      action: "Client Renamed",
                      details: `Client legal name automatically updated to ${newClient.name}`
                    }
                  ]
                };
              }
              return w;
            });
          }
        }
        list[editingIndex] = newClient;
      } else {
        list.push(newClient);
      }
      return { ...prev, clients: list };
    });

    addAudit(
      editingIndex !== null ? "Client Reconfiguration" : "New Client Registration",
      editingIndex !== null ? `Client [${clientName}] updated` : `Registered legal entity [${clientName}]`
    );

    handleResetForm();
    alert("Client information persisted.");
  };

  const handleEditClient = (idx: number) => {
    const c = db.clients[idx];
    setEditingIndex(idx);
    setClientName(c.name);
    
    const standardTypes = ["Company", "Individual", "LLP", "Partnership", "Trust"];
    if (standardTypes.includes(c.type)) {
      setClientType(c.type);
      setOtherType("");
    } else {
      setClientType("Other");
      setOtherType(c.type);
    }
  };

  const handleDeleteClient = (idx: number) => {
    const c = db.clients[idx];

    // Deletion integrity constraint: Block if client has any work mapped
    const hasActiveWork = db.works.some(w => w.client === c.name);
    if (hasActiveWork) {
      alert(`Deletion Blocked: Client "${c.name}" has active or historical tasks allotted to them. Please complete or delete their allotments first.`);
      return;
    }

    if (window.confirm(`Are you sure you want to delete client "${c.name}"? This cannot be undone.`)) {
      updateDb(prev => {
        const list = [...prev.clients];
        list.splice(idx, 1);
        return { ...prev, clients: list };
      });
      addAudit("Client Deletion", `Client [${c.name}] deregistered`);
    }
  };

  const handleResetForm = () => {
    setEditingIndex(null);
    setClientName("");
    setClientType("Company");
    setOtherType("");
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800 pb-5">
        <h2 className="text-2xl font-bold text-white tracking-tight">Clients Directory</h2>
        <p className="text-sm text-slate-450 text-slate-450 text-slate-400">Persist and categorize tax entities, corporates, and LLPs</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Client config form */}
        {isManagerOrAdmin && (
          <div className="bg-[#16191f] border border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                <Building2 size={16} className="text-blue-400" />
                {editingIndex !== null ? "Edit Client Entity" : "Register Legal Client"}
              </h3>
              {editingIndex !== null && (
                <button onClick={handleResetForm} className="text-xs text-blue-400 hover:underline cursor-pointer">
                  Reset
                </button>
              )}
            </div>

            <form onSubmit={handleSaveClient} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Legal Client Name</label>
                <input
                  type="text"
                  value={clientName}
                  onChange={e => setClientName(e.target.value)}
                  placeholder="e.g. Acme Corporation Pvt Ltd"
                  className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-white focus:outline-none transition-all"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1">Entity Classification</label>
                <select
                  value={clientType}
                  onChange={e => setClientType(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-slate-300 focus:outline-none transition-all font-semibold cursor-pointer"
                >
                  <option value="Company" className="bg-[#16191f]">Company</option>
                  <option value="Individual" className="bg-[#16191f]">Individual</option>
                  <option value="LLP" className="bg-[#16191f]">LLP</option>
                  <option value="Partnership" className="bg-[#16191f]">Partnership</option>
                  <option value="Trust" className="bg-[#16191f]">Trust</option>
                  <option value="Other" className="bg-[#16191f]">Other (Specify)</option>
                </select>
              </div>

              {clientType === "Other" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="space-y-1"
                >
                  <label className="block text-xs font-bold text-slate-400 mb-1">Specify Entity Type</label>
                  <input
                    type="text"
                    value={otherType}
                    onChange={e => setOtherType(e.target.value)}
                    placeholder="e.g. Cooperative, Society"
                    className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-white focus:outline-none transition-all"
                    required
                  />
                </motion.div>
              )}

              <button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-500 text-white py-2.5 rounded-xl text-xs font-bold shadow-sm transition-all active:scale-95 cursor-pointer"
              >
                {editingIndex !== null ? "Persist Changes" : "Confirm Registration"}
              </button>
            </form>
          </div>
        )}

        {/* Existing clients list */}
        <div className={`${isManagerOrAdmin ? "lg:col-span-2" : "lg:col-span-3"} bg-[#16191f] border border-slate-800 rounded-2xl p-5 shadow-sm space-y-4`}>
          <div className="flex items-center gap-2 pb-3 border-b border-slate-800">
            <Briefcase className="text-slate-400" size={18} />
            <h3 className="text-sm font-bold text-white">Registered Directory</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 max-h-[500px] overflow-y-auto pr-1">
            {db.clients.length === 0 ? (
              <div className="col-span-2 py-16 text-center text-xs text-slate-500 font-mono">
                No clients registered in current database.
              </div>
            ) : (
              db.clients.map((c, idx) => (
                <div key={idx} className="p-3.5 border border-slate-800 rounded-2xl flex justify-between items-center bg-slate-900/20">
                  <div className="space-y-1 min-w-0">
                    <h4 className="text-sm font-bold text-white truncate">{c.name}</h4>
                    <span className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase font-black text-slate-400 bg-slate-950 border border-slate-850 px-2 py-0.5 rounded-full">
                      <span className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
                      {c.type}
                    </span>
                  </div>

                  {isManagerOrAdmin && (
                    <div className="flex gap-0.5">
                      <button
                        onClick={() => handleEditClient(idx)}
                        className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
                      >
                        <Edit2 size={12} />
                      </button>
                      <button
                        onClick={() => handleDeleteClient(idx)}
                        className="p-1.5 hover:bg-rose-950/40 text-slate-400 hover:text-rose-400 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 size={12} />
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
