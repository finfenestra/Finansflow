import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

const PORT = 3000;
const SYNC_FILE = path.join(process.cwd(), "sync_stores.json");

// Helper to load stores from file
function loadStores(): Record<string, any> {
  try {
    if (fs.existsSync(SYNC_FILE)) {
      const data = fs.readFileSync(SYNC_FILE, "utf-8");
      return JSON.parse(data);
    }
  } catch (err) {
    console.error("Failed to read sync stores:", err);
  }
  return {};
}

// Helper to save stores to file
function saveStores(stores: Record<string, any>) {
  try {
    fs.writeFileSync(SYNC_FILE, JSON.stringify(stores, null, 2), "utf-8");
  } catch (err) {
    console.error("Failed to write sync stores:", err);
  }
}

// Seed beautiful demo database
const DEMO_DB = {
  users: [
    { name: "Sarah Manager", user: "sarah", pass: "manager123", role: "manager" },
    { name: "David Employee", user: "david", pass: "staff123", role: "employee" },
    { name: "Emily Employee", user: "emily", pass: "staff123", role: "employee" }
  ],
  clients: [
    { name: "Acme Corporation", type: "Company" },
    { name: "BlueStar Holdings", type: "LLP" },
    { name: "John Doe", type: "Individual" },
    { name: "Greenwood Trust", type: "Trust" }
  ],
  teams: [
    { name: "Tax Compliance Team", members: ["Sarah Manager", "David Employee"] },
    { name: "Audit Task Force", members: ["System Admin", "Emily Employee"] }
  ],
  works: [
    {
      client: "Acme Corporation",
      task: "GST Filing Q1",
      assignee: "Tax Compliance Team",
      due: new Date(Date.now() + 86400000).toISOString().split("T")[0], // Tomorrow
      status: "In Progress",
      notes: "Sarah starting draft. David gathering invoice registries.",
      remarks: "High Priority quarterly regulatory requirement.",
      history: [
        { time: new Date().toLocaleString(), user: "Sarah Manager", action: "Creation", details: "Allotted GST filing task" },
        { time: new Date().toLocaleString(), user: "David Employee", action: "Status Change", details: "Not Started -> In Progress" }
      ]
    },
    {
      client: "BlueStar Holdings",
      task: "Annual Tax Return",
      assignee: "Sarah Manager",
      due: new Date(Date.now() + 5 * 86400000).toISOString().split("T")[0], // 5 days out
      status: "Not Started",
      notes: "",
      remarks: "Requires LLP deed verification and auditor signature.",
      history: [
        { time: new Date().toLocaleString(), user: "System Admin", action: "Creation", details: "Created task for Sarah Manager" }
      ]
    },
    {
      client: "Greenwood Trust",
      task: "Bookkeeping Audit",
      assignee: "Emily Employee",
      due: new Date(Date.now() - 86400000).toISOString().split("T")[0], // Yesterday (overdue)
      status: "In Progress",
      notes: "Awaiting final bank statements from John Doe.",
      remarks: "Urgent. Client has missed 2 upload requests.",
      history: [
        { time: new Date().toLocaleString(), user: "Sarah Manager", action: "Creation", details: "Allotted bookkeeping review" }
      ]
    },
    {
      client: "John Doe",
      task: "Income Tax Computation",
      assignee: "David Employee",
      due: new Date(Date.now() + 10 * 86400000).toISOString().split("T")[0],
      status: "Completed",
      notes: "Computation signed-off. Sent client final calculations on 2026-06-20.",
      remarks: "Done early. Perfect compliance score.",
      history: [
        { time: new Date().toLocaleString(), user: "David Employee", action: "Creation", details: "Allotted individual taxation" },
        { time: new Date().toLocaleString(), user: "David Employee", action: "Status Change", details: "In Progress -> Completed" }
      ]
    }
  ],
  recurringTasks: [
    {
      taskName: "Monthly TDS Filing",
      assignee: "Tax Compliance Team",
      frequency: "monthly",
      day: 7,
      dueOffset: 5,
      selectedClients: ["Acme Corporation", "BlueStar Holdings"]
    }
  ],
  dailyLogs: [
    {
      staff: "David Employee",
      date: new Date().toISOString().split("T")[0],
      client: "Acme Corporation",
      work: "Reconciling GST credits",
      status: "In Progress",
      remarks: "Completed checking 20 purchase receipts."
    },
    {
      staff: "Emily Employee",
      date: new Date().toISOString().split("T")[0],
      client: "Greenwood Trust",
      work: "Calling client for statements",
      status: "In Progress",
      remarks: "Spoke to assistant. Promised by tonight."
    }
  ],
  reallocations: [
    {
      workIdx: 2, // Bookkeeping Audit index
      from: "Emily Employee",
      to: "David Employee",
      task: "Bookkeeping Audit",
      client: "Greenwood Trust",
      reason: "Emily has 4 overdue items in high-priority audits."
    }
  ],
  auditLogs: [
    { time: new Date().toLocaleString(), user: "System Admin", action: "Initialize", details: "System initialized with DEMO12 database" }
  ],
  lastUpdated: Date.now()
};

async function startServer() {
  const app = express();

  // Middleware for body sizing to allow substantial backups
  app.use(express.json({ limit: "50mb" }));

  // Initialize store file if empty or missing, pre-seed DEMO12
  const stores = loadStores();
  if (!stores["DEMO12"]) {
    stores["DEMO12"] = DEMO_DB;
    saveStores(stores);
  }

  // --- API Endpoints for Cross-Device Sync ---

  // Health check
  app.get("/api/health", (req, res) => {
    try {
      res.json({ status: "ok", time: new Date().toISOString() });
    } catch (err: any) {
      console.error("API Error - /api/health:", err);
      res.status(500).json({ success: false, error: err?.message || "Internal Server Error" });
    }
  });

  // Fetch state for a Sync Code
  app.get("/api/sync/:code", (req, res) => {
    try {
      const code = req.params.code.toUpperCase();
      const currentStores = loadStores();
      if (currentStores[code]) {
        res.json({ success: true, state: currentStores[code] });
      } else {
        res.status(404).json({ success: false, error: "Sync session not found" });
      }
    } catch (err: any) {
      console.error("API Error - GET /api/sync/:code:", err);
      res.status(500).json({ success: false, error: err?.message || "Internal Server Error" });
    }
  });

  // Create a new Sync Code
  app.post("/api/sync/create", (req, res) => {
    try {
      const state = req.body.state;
      if (!state) {
        return res.status(400).json({ success: false, error: "State body required" });
      }

      // Generate unique 6-character alphanumeric uppercase code
      const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // No easily confused O/0 or I/1
      let code = "";
      const currentStores = loadStores();
      do {
        code = "";
        for (let i = 0; i < 6; i++) {
          code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
      } while (currentStores[code]);

      currentStores[code] = {
        ...state,
        lastUpdated: Date.now()
      };
      saveStores(currentStores);

      console.log(`Created Sync Session: ${code}`);
      res.json({ success: true, code, state: currentStores[code] });
    } catch (err: any) {
      console.error("API Error - POST /api/sync/create:", err);
      res.status(500).json({ success: false, error: err?.message || "Internal Server Error" });
    }
  });

  // Sync state for an existing Sync Code
  app.post("/api/sync/:code", (req, res) => {
    try {
      const code = req.params.code.toUpperCase();
      const clientState = req.body.state;
      if (!clientState) {
        return res.status(400).json({ success: false, error: "State body required" });
      }

      const currentStores = loadStores();
      const serverState = currentStores[code];

      if (!serverState) {
        // If code doesn't exist on server yet, allow creating it with client's state
        currentStores[code] = {
          ...clientState,
          lastUpdated: Date.now()
        };
        saveStores(currentStores);
        return res.json({ success: true, state: currentStores[code], status: "created" });
      }

      // Conflict Resolution: Merge or take the one with the latest lastUpdated timestamp
      const clientTimestamp = clientState.lastUpdated || 0;
      const serverTimestamp = serverState.lastUpdated || 0;

      let mergedState;
      if (clientTimestamp > serverTimestamp) {
        // Client has newer changes, update server
        mergedState = {
          ...clientState,
          lastUpdated: Date.now()
        };
        currentStores[code] = mergedState;
        saveStores(currentStores);
        console.log(`Sync [${code}]: Client pushed newer changes.`);
      } else {
        // Server has newer or identical changes, send server version to client
        mergedState = serverState;
        console.log(`Sync [${code}]: Server sent newer changes to client.`);
      }

      res.json({ success: true, state: mergedState });
    } catch (err: any) {
      console.error(`API Error - POST /api/sync/:code (${req.params.code}):`, err);
      res.status(500).json({ success: false, error: err?.message || "Internal Server Error" });
    }
  });

  // Catch-all for unmatched API routes to prevent falling back to index.html and causing JSON parse errors
  app.all("/api/*", (req, res) => {
    res.status(404).json({ success: false, error: "API route not found" });
  });

  // --- Serve React Assets ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`FIN.ANS FLOW full-stack server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
