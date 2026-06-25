import React, { useState } from "react";
import { useFlow } from "../context/FlowContext";
import { FileText, Calendar, Filter, FileSpreadsheet, Printer } from "lucide-react";
import { motion } from "motion/react";

export const Reports: React.FC = () => {
  const { db } = useFlow();

  // Filter states
  const [reportType, setReportType] = useState<"allotment" | "daily">("allotment");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [isFiltered, setIsFiltered] = useState(false);

  // Filtered dataset
  const getFilteredData = () => {
    if (reportType === "allotment") {
      return db.works.filter(w => {
        if (fromDate && w.due < fromDate) return false;
        if (toDate && w.due > toDate) return false;
        return true;
      });
    } else {
      return db.dailyLogs.filter(l => {
        if (fromDate && l.date < fromDate) return false;
        if (toDate && l.date > toDate) return false;
        return true;
      });
    }
  };

  const results = getFilteredData();

  // Export to CSV
  const handleExportCSV = () => {
    if (results.length === 0) {
      alert("No report data available to export.");
      return;
    }

    let headers = "";
    let rows: string[] = [];

    if (reportType === "allotment") {
      headers = "Client,Task,Assignee,Due Date,Status,Progress Notes,Admin Remarks";
      rows = results.map(w => {
        const item = w as any;
        return `"${item.client.replace(/"/g, '""')}","${item.task.replace(/"/g, '""')}","${item.assignee.replace(/"/g, '""')}","${item.due}","${item.status}","${(item.notes || "").replace(/"/g, '""')}","${(item.remarks || "").replace(/"/g, '""')}"`;
      });
    } else {
      headers = "Date,Staff Name,Client Name,Completed Work,Status,Remarks";
      rows = results.map(l => {
        const item = l as any;
        return `"${item.date}","${item.staff.replace(/"/g, '""')}","${item.client.replace(/"/g, '""')}","${item.work.replace(/"/g, '""')}","${item.status}","${(item.remarks || "").replace(/"/g, '""')}"`;
      });
    }

    const csvContent = "\ufeff" + [headers, ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `FLOW_${reportType}_Report_${new Date().toISOString().split("T")[0]}.csv`);
    link.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-800 pb-5 no-print">
        <h2 className="text-2xl font-bold text-white tracking-tight">Audit & Compliance Reports</h2>
        <p className="text-sm text-slate-400">Filter, print, or download CSV spreadsheets of task audits and timesheets</p>
      </div>

      {/* Filter panel */}
      <div className="bg-[#16191f] border border-slate-800 rounded-2xl p-5 shadow-sm no-print space-y-4">
        <div className="flex items-center gap-1.5 pb-2 border-b border-slate-850 text-white">
          <Filter size={16} className="text-blue-400" />
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Report Parameters</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {/* Report Type */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">Report Subject</label>
            <select
              value={reportType}
              onChange={e => { setReportType(e.target.value as any); setIsFiltered(false); }}
              className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-white focus:outline-none transition-all font-semibold cursor-pointer"
            >
              <option value="allotment" className="bg-[#16191f]">Allotment Board Audit</option>
              <option value="daily" className="bg-[#16191f]">Daily Work Logs/Timesheets</option>
            </select>
          </div>

          {/* From Date */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={e => setFromDate(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-white focus:outline-none transition-all cursor-pointer"
            />
          </div>

          {/* To Date */}
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={e => setToDate(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl py-2 px-3 text-xs text-white focus:outline-none transition-all cursor-pointer"
            />
          </div>

          {/* Action buttons */}
          <div className="flex items-end gap-2">
            <button
              onClick={() => setIsFiltered(true)}
              className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs py-2.5 px-3 rounded-xl shadow-sm transition-all text-center flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <FileText size={14} />
              Filter Results
            </button>
            <button
              onClick={handleExportCSV}
              className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs py-2.5 px-3 rounded-xl shadow-sm transition-all text-center flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <FileSpreadsheet size={14} />
              Export CSV
            </button>
          </div>
        </div>
      </div>

      {/* Printable Report Results card */}
      <div className="bg-[#16191f] border border-slate-800 rounded-2xl shadow-sm overflow-hidden p-6 space-y-4">
        {/* Printable header */}
        <div className="flex justify-between items-start pb-4 border-b border-slate-800">
          <div>
            <span className="text-[10px] uppercase font-bold tracking-widest text-blue-400 font-mono no-print">Export & Print Preview</span>
            <h3 className="text-base font-bold text-white tracking-tight">
              {reportType === "allotment" ? "FLOW Task Audit Report" : "Daily Timesheet Log Report"}
            </h3>
            <p className="text-xs text-slate-400 font-medium">
              Filter bounds:{" "}
              <span className="font-mono text-slate-300">
                {fromDate || "Beginning"} to {toDate || "Present"}
              </span>
            </p>
          </div>
          <button
            onClick={handlePrint}
            title="Print Report"
            className="p-2 border border-slate-800 bg-slate-950 hover:bg-slate-900 rounded-xl text-slate-300 hover:text-white shadow-sm transition-all no-print flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
          >
            <Printer size={14} />
            Print Report
          </button>
        </div>

        {/* Results table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            {reportType === "allotment" ? (
              <>
                <thead>
                  <tr className="bg-slate-900/40 border-b border-slate-800 text-[10px] uppercase font-bold tracking-wider text-slate-500">
                    <th className="py-3 px-4">Client</th>
                    <th className="py-3 px-4">Allotted Task</th>
                    <th className="py-3 px-4">Assignee</th>
                    <th className="py-3 px-4">Deadline</th>
                    <th className="py-3 px-4">Current Status</th>
                    <th className="py-3 px-4">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/85">
                  {results.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-500 font-mono">
                        No task records found in the specified range. Click 'Filter Results'.
                      </td>
                    </tr>
                  ) : (
                    results.map((w, i) => (
                      <tr key={i} className="hover:bg-slate-900/40">
                        <td className="py-3 px-4 font-bold text-white">{w.client}</td>
                        <td className="py-3 px-4 text-slate-300 font-medium">{w.task}</td>
                        <td className="py-3 px-4 font-semibold text-slate-200">{w.assignee}</td>
                        <td className="py-3 px-4 font-mono font-medium text-slate-450 text-slate-400">{w.due}</td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${
                            w.status === "Completed" 
                              ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20" 
                              : w.status === "In Progress" 
                              ? "bg-blue-500/15 text-blue-400 border border-blue-500/20" 
                              : "bg-slate-800 text-slate-400 border border-slate-700"
                          }`}>
                            {w.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-450 text-slate-400 italic max-w-xs truncate" title={w.notes}>
                          {w.notes || "-"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </>
            ) : (
              <>
                <thead>
                  <tr className="bg-slate-900/40 border-b border-slate-800 text-[10px] uppercase font-bold tracking-wider text-slate-500">
                    <th className="py-3 px-4">Log Date</th>
                    <th className="py-3 px-4">Staff Name</th>
                    <th className="py-3 px-4">Client Name</th>
                    <th className="py-3 px-4">Completed Action</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/85">
                  {results.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-500 font-mono">
                        No work log entries found in the specified range. Click 'Filter Results'.
                      </td>
                    </tr>
                  ) : (
                    results.map((l, i) => (
                      <tr key={i} className="hover:bg-slate-900/40">
                        <td className="py-3 px-4 font-mono font-bold text-white">{l.date}</td>
                        <td className="py-3 px-4 font-semibold text-slate-200">{l.staff}</td>
                        <td className="py-3 px-4 text-slate-350 text-slate-300 font-bold">{l.client}</td>
                        <td className="py-3 px-4 text-slate-400 font-medium">{l.work}</td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${
                            l.status === "Completed" 
                              ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20" 
                              : "bg-blue-500/15 text-blue-400 border border-blue-500/20"
                          }`}>
                            {l.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-450 text-slate-400 italic max-w-xs truncate" title={l.remarks}>
                          {l.remarks || "-"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </>
            )}
          </table>
        </div>
      </div>
    </div>
  );
};
