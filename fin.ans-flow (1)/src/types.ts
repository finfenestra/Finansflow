export enum UserRole {
  EMPLOYEE = "employee",
  MANAGER = "manager",
  ADMIN = "admin"
}

export interface User {
  name: string;
  user: string;
  pass: string;
  role: UserRole;
}

export interface Client {
  name: string;
  type: string;
}

export interface Team {
  name: string;
  members: string[]; // names of staff members
}

export interface HistoryItem {
  time: string;
  user: string;
  action: string;
  details: string;
}

export interface Work {
  id?: string; // Optional cloud document id
  client: string;
  task: string;
  assignee: string; // Staff name or Team name
  due: string; // YYYY-MM-DD
  status: "Not Started" | "In Progress" | "Completed";
  notes: string;
  remarks: string;
  history: HistoryItem[];
}

export interface DailyLog {
  staff: string;
  date: string; // YYYY-MM-DD
  client: string;
  work: string;
  status: "Completed" | "In Progress";
  remarks: string;
}

export interface RecurringTask {
  taskName: string;
  assignee: string; // Staff or Team
  frequency: "monthly" | "yearly";
  day: number; // Day of the month
  dueOffset: number; // Days to complete
  selectedClients: string[]; // List of client names
}

export interface Reallocation {
  workIdx: number; // Index in local works list (or document ID if cloud)
  from: string;
  to: string;
  task: string;
  client: string;
  reason: string;
}

export interface AuditLog {
  time: string;
  user: string;
  action: string;
  details: string;
}

export interface DatabaseState {
  users: User[];
  clients: Client[];
  works: Work[];
  teams: Team[];
  recurringTasks: RecurringTask[];
  dailyLogs: DailyLog[];
  reallocations: Reallocation[];
  auditLogs: AuditLog[];
  lastUpdated: number;
}
