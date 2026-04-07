export const scopeValues = ["weekend-mvp", "two-weeks", "two-months"] as const;
export const taskStatusValues = ["todo", "in_progress", "done"] as const;
export const priorityValues = ["high", "medium", "low"] as const;
export const estimateValues = ["S", "M", "L"] as const;
export const plannerPhaseValues = [
  "intake",
  "clarifying",
  "planning",
  "ready",
] as const;

export type ScopeOption = (typeof scopeValues)[number];
export type TaskStatus = (typeof taskStatusValues)[number];
export type Priority = (typeof priorityValues)[number];
export type Estimate = (typeof estimateValues)[number];
export type PlannerPhase = (typeof plannerPhaseValues)[number];

export type StartProjectInput = {
  title: string;
  idea: string;
  targetUsers: string;
  constraints: string;
  preferredStack: string;
  successCriteria: string;
  scope: ScopeOption;
};

export type ChatRole = "user" | "assistant" | "system";

export type ChatMessage = {
  id: string;
  projectId: string;
  role: ChatRole;
  text: string;
  createdAt: string;
};

export type ProjectRecord = {
  id: string;
  title: string;
  idea: string;
  targetUsers: string;
  constraints: string;
  preferredStack: string;
  successCriteria: string;
  scope: ScopeOption;
  summary: string;
  stage: PlannerPhase;
  status: "draft" | "active" | "archived";
  assumptions: string[];
  nextBestStep: string;
  unansweredQuestions: string[];
  createdAt: string;
  updatedAt: string;
};

export type Task = {
  id: string;
  milestoneId: string;
  title: string;
  description: string;
  priority: Priority;
  estimate: Estimate;
  status: TaskStatus;
  sortOrder: number;
};

export type Milestone = {
  id: string;
  title: string;
  goal: string;
  sortOrder: number;
  tasks: Task[];
};

export type Risk = {
  id: string;
  title: string;
  impact: string;
  mitigation: string;
  sortOrder: number;
};

export type ProjectRoadmap = {
  summary: string;
  assumptions: string[];
  milestones: Milestone[];
  risks: Risk[];
  nextBestStep: string;
};

export type PlannerState = {
  currentProjectId: string | null;
  phase: PlannerPhase;
  summary: string;
  workflowStatus: "idle" | "running" | "complete" | "error";
  activeScope: ScopeOption;
  lastUpdatedAt: string;
};

export type PlannerSnapshot = {
  state: PlannerState;
  project: ProjectRecord | null;
  messages: ChatMessage[];
  roadmap: ProjectRoadmap | null;
};

export const scopeLabels: Record<ScopeOption, string> = {
  "weekend-mvp": "Weekend MVP",
  "two-weeks": "2 Weeks",
  "two-months": "2 Months",
};
