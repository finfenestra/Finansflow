import React from "react";
import { useFlow } from "../context/FlowContext";
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, Cell, PieChart, Pie } from "recharts";
import { ClipboardList, Play, CheckCircle2, AlertTriangle, ArrowRight, Shuffle, Calendar } from "lucide-react";
import { motion } from "motion/react";
import { UserRole } from "../types";

interface DashboardProps {
  onRoute: (path: string) => void;
  setFilterUser: (user: string) => void;
  setFilterStatus: (status: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onRoute, setFilterUser, setFilterStatus }) => {
  const { db, currentUser } = useFlow();

  const isManagerOrAdmin = currentUser && currentUser.role !== UserRole.EMPLOYEE;
  const todayStr = new Date().toISOString().split("T")[0];

  // Helper filters based on role
  const getTasksForUserAndTeam = () => {
    if (!currentUser) return [];
    if (currentUser.role !== UserRole.EMPLOYEE) return db.works;

    return db.works.filter(w => {
      if (w.assignee === currentUser.name) return true;
      // Is team member
      const team = db.teams.find(t => t.name === w.assignee);
      return team && team.members.includes(currentUser.name);
    });
  };

  const visibleTasks = getTasksForUserAndTeam();

  // Metrics
  const totalCount = visibleTasks.length;
  const inProgressCount = visibleTasks.filter(w => w.status === "In Progress").length;
  const completedCount = visibleTasks.filter(w => w.status === "Completed").length;
  const overdueCount = visibleTasks.filter(w => w.status !== "Completed" && w.due < todayStr).length;

  const handleStatClick = (userFilter: string, statusFilter: string) => {
    setFilterUser(userFilter);
    setFilterStatus(statusFilter);
    onRoute("work");
  };

  // Recharts Stacked Horizontal Bar Data: Staff / Team Performance
  const staffs = [{ name: "System Admin", role: UserRole.ADMIN }, ...db.users];
  const teams = db.teams;
  const performanceEntities = [...staffs, ...teams];

  const performanceData = performanceEntities.map(entity => {
    const tasks = db.works.filter(w => w.assignee === entity.name);
    const notStarted = tasks.filter(w => w.status === "Not Started").length;
    const inProgress = tasks.filter(w => w.status === "In Progress").length;
    const completed = tasks.filter(w => w.status === "Completed").length;
    const overdue = tasks.filter(w => w.status !== "Completed" && w.due < todayStr).length;

    return {
      name: entity.name,
      "Not Started": notStarted,
      "In Progress": inProgress,
      Completed: completed,
      Overdue: overdue,
      total: tasks.length
    };
  }).filter(item => item.total > 0); // Only show those who have tasks

  // Donut chart data for Status distribution
  const statusData = [
    { name: "Not Started", value: visibleTasks.filter(w => w.status === "Not Started").length, color: "#cbd5e1" },
    { name: "In Progress", value: inProgressCount, color: "#3b82f6" },
    { name: "Completed", value: completedCount, color: "#10b981" },
    { name: "Overdue", value: overdueCount, color: "#ef4444" }
  ].filter(item => item.value > 0);

  // Quick Stats config
  const statCards = [
    {
      title: "Total Allotments",
      value: totalCount,
      colorClass: "bg-[#16191f] border-slate-800 text-slate-100 hover:border-slate-700",
      icon: <ClipboardList className="text-slate-400" size={24} />,
      statusFilter: "All",
      roleFilter: isManagerOrAdmin ? "All" : currentUser?.name || ""
    },
    {
      title: "In Progress",
      value: inProgressCount,
      colorClass: "bg-[#16191f] border-slate-800 text-slate-100 hover:border-slate-700",
      icon: <Play className="text-blue-400" size={24} />,
      statusFilter: "In Progress",
      roleFilter: isManagerOrAdmin ? "All" : currentUser?.name || ""
    },
    {
      title: "Completed",
      value: completedCount,
      colorClass: "bg-[#16191f] border-slate-800 text-slate-100 hover:border-slate-700",
      icon: <CheckCircle2 className="text-emerald-400" size={24} />,
      statusFilter: "Completed",
      roleFilter: isManagerOrAdmin ? "All" : currentUser?.name || ""
    },
    {
      title: "Overdue",
      value: overdueCount,
      colorClass: "bg-[#16191f] border-slate-800 text-slate-100 hover:border-slate-700",
      icon: <AlertTriangle className="text-rose-400" size={24} />,
      statusFilter: "Active", // Filter to active but let overdue highlights show
      roleFilter: isManagerOrAdmin ? "All" : currentUser?.name || ""
    }
  ];

  return (
    <div className="space-y-6">
      {/* Dynamic welcome and alert */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-800 pb-5">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Performance Analytics</h2>
          <p className="text-sm text-slate-400">Real-time status tracking and device-synchronized workloads</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => onRoute("daily")}
            className="flex items-center gap-2 px-4 py-2 bg-[#16191f] border border-slate-800 hover:bg-slate-800/80 text-slate-300 text-xs font-semibold rounded-xl transition-all cursor-pointer"
          >
            <Calendar size={14} />
            Daily Work Log
          </button>
          <button
            onClick={() => { handleStatClick("All", "Active"); }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl transition-all cursor-pointer"
          >
            Manage Active Allotments
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {/* Pending reallocations notification */}
      {db.reallocations.length > 0 && isManagerOrAdmin && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-amber-500/5 border border-amber-500/15 rounded-2xl p-4 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <div className="bg-amber-500/10 p-2 rounded-xl text-amber-400">
              <Shuffle size={18} />
            </div>
            <div>
              <p className="text-sm font-semibold text-amber-200">Pending Reallocations</p>
              <p className="text-xs text-amber-400/85">
                There are <span className="font-bold">{db.reallocations.length}</span> staff reallocation requests awaiting approval.
              </p>
            </div>
          </div>
          <button
            onClick={() => onRoute("reallocate")}
            className="text-xs font-bold text-amber-300 hover:text-amber-250 hover:underline flex items-center gap-1 shrink-0 cursor-pointer"
          >
            Review Requests
            <ArrowRight size={12} />
          </button>
        </motion.div>
      )}

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            onClick={() => handleStatClick(stat.roleFilter, stat.statusFilter)}
            className={`border rounded-2xl p-5 cursor-pointer hover:shadow-md transition-all group flex flex-col justify-between h-32 ${stat.colorClass}`}
          >
            <div className="flex justify-between items-start">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 group-hover:text-slate-300 transition-colors">
                {stat.title}
              </span>
              <div className="p-1.5 bg-slate-900/40 rounded-lg shadow-sm border border-slate-800">
                {stat.icon}
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold font-sans tracking-tight">{stat.value}</span>
              <span className="text-[10px] text-slate-500 group-hover:underline">View list →</span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Visual Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Workspace Load Chart */}
        <div className="lg:col-span-2 bg-[#16191f] border border-slate-800 rounded-2xl p-5 shadow-sm">
          <h3 className="text-sm font-bold text-white mb-1">Staff & Team Performance Matrix</h3>
          <p className="text-xs text-slate-500 mb-4">Cumulative workload and status breakdown for active assignees</p>

          <div className="h-[280px] w-full">
            {performanceData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-500 font-mono">
                No active tasks allotted to display performance.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={performanceData}
                  layout="vertical"
                  margin={{ top: 5, right: 10, left: 20, bottom: 5 }}
                >
                  <XAxis type="number" stroke="#475569" fontSize={10} tickLine={false} />
                  <YAxis dataKey="name" type="category" stroke="#475569" fontSize={10} tickLine={false} width={120} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#0f1115", borderColor: "#1e293b", borderRadius: "12px" }}
                    itemStyle={{ color: "#f8fafc", fontSize: "11px" }}
                    labelStyle={{ color: "#94a3b8", fontWeight: "bold", fontSize: "11px" }}
                  />
                  <Legend verticalAlign="top" height={36} iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "10px", color: "#94a3b8" }} />
                  <Bar dataKey="Completed" stackId="a" fill="#10b981" barSize={14} radius={[0, 4, 4, 0]} />
                  <Bar dataKey="In Progress" stackId="a" fill="#3b82f6" barSize={14} />
                  <Bar dataKey="Not Started" stackId="a" fill="#475569" barSize={14} />
                  <Bar dataKey="Overdue" stackId="a" fill="#ef4444" barSize={14} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Status Distribution Pie Chart */}
        <div className="bg-[#16191f] border border-slate-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-white mb-1">Status Share</h3>
            <p className="text-xs text-slate-500 mb-4">Your current scope task distribution</p>
          </div>

          <div className="h-44 w-full relative flex items-center justify-center">
            {statusData.length === 0 ? (
              <div className="text-xs text-slate-500 font-mono text-center">
                No tasks available.
              </div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={75}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {statusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: "#0f1115", borderColor: "#1e293b", borderRadius: "12px" }}
                      itemStyle={{ color: "#f8fafc", fontSize: "11px" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute flex flex-col items-center">
                  <span className="text-2xl font-black text-white">{totalCount}</span>
                  <span className="text-[9px] uppercase tracking-widest text-slate-500 font-bold">Total Scope</span>
                </div>
              </>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-slate-800">
            {statusData.map((item, i) => (
              <div key={i} className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                <span className="text-xs text-slate-300 font-medium truncate">{item.name}: {item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Human Guidance and Synchronization Information Box */}
      <div className="p-5 bg-gradient-to-br from-slate-900 to-slate-950 text-slate-200 rounded-3xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h4 className="text-sm font-bold text-white mb-0.5">Device Sync Activated</h4>
          <p className="text-xs text-slate-400 max-w-xl">
            You can bookmark this URL on your mobile phone or another browser. Select <b>Cloud Sync Setup</b> from the top bar or logout screen, connect to the same Sync Code, and watch all updates sync seamlessly in real-time.
          </p>
        </div>
        <div className="bg-slate-800 border border-slate-700 px-4 py-2.5 rounded-xl text-center shrink-0 w-full md:w-auto">
          <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold block mb-0.5">Current Scope</span>
          <span className="text-xs font-mono text-blue-400 font-bold">
            {currentUser?.role.toUpperCase()} • {currentUser?.name}
          </span>
        </div>
      </div>
    </div>
  );
};
