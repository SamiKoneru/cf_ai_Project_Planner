import type {
  ChatMessage,
  Milestone,
  PlannerPhase,
  ProjectRecord,
  ProjectRoadmap,
  Risk,
  ScopeOption,
  StartProjectInput,
  Task,
  TaskStatus,
} from "./types";

type SqlValue = string | number | boolean | null;

type SqlExecutor = <T = Record<string, SqlValue>>(
  strings: TemplateStringsArray,
  ...values: SqlValue[]
) => T[];

type ProjectRow = {
  id: string;
  title: string;
  idea: string;
  target_users: string;
  constraints: string;
  preferred_stack: string;
  success_criteria: string;
  scope: ScopeOption;
  summary: string;
  stage: PlannerPhase;
  status: "draft" | "active" | "archived";
  assumptions_json: string;
  next_best_step: string;
  unanswered_questions_json: string;
  created_at: string;
  updated_at: string;
};

type MessageRow = {
  id: string;
  project_id: string;
  role: ChatMessage["role"];
  text: string;
  created_at: string;
};

type MilestoneRow = {
  id: string;
  project_id: string;
  title: string;
  goal: string;
  sort_order: number;
};

type TaskRow = {
  id: string;
  project_id: string;
  milestone_id: string;
  title: string;
  description: string;
  priority: Task["priority"];
  estimate: Task["estimate"];
  status: TaskStatus;
  sort_order: number;
};

type RiskRow = {
  id: string;
  project_id: string;
  title: string;
  impact: string;
  mitigation: string;
  sort_order: number;
};

type ProjectPatch = Partial<
  Pick<
    ProjectRecord,
    | "title"
    | "idea"
    | "targetUsers"
    | "constraints"
    | "preferredStack"
    | "successCriteria"
    | "scope"
    | "summary"
    | "stage"
    | "status"
    | "assumptions"
    | "nextBestStep"
    | "unansweredQuestions"
  >
>;

function nowIso() {
  return new Date().toISOString();
}

function parseJsonArray(value: string | null | undefined) {
  if (!value) {
    return [] as string[];
  }

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function mapProject(row: ProjectRow): ProjectRecord {
  return {
    id: row.id,
    title: row.title,
    idea: row.idea,
    targetUsers: row.target_users,
    constraints: row.constraints,
    preferredStack: row.preferred_stack,
    successCriteria: row.success_criteria,
    scope: row.scope,
    summary: row.summary,
    stage: row.stage,
    status: row.status,
    assumptions: parseJsonArray(row.assumptions_json),
    nextBestStep: row.next_best_step,
    unansweredQuestions: parseJsonArray(row.unanswered_questions_json),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function ensureSchema(sql: SqlExecutor) {
  sql`
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      idea TEXT NOT NULL,
      target_users TEXT NOT NULL,
      constraints TEXT NOT NULL,
      preferred_stack TEXT NOT NULL,
      success_criteria TEXT NOT NULL,
      scope TEXT NOT NULL,
      summary TEXT NOT NULL,
      stage TEXT NOT NULL,
      status TEXT NOT NULL,
      assumptions_json TEXT NOT NULL,
      next_best_step TEXT NOT NULL,
      unanswered_questions_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `;

  sql`
    CREATE TABLE IF NOT EXISTS chat_messages (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      role TEXT NOT NULL,
      text TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `;

  sql`
    CREATE TABLE IF NOT EXISTS milestones (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      title TEXT NOT NULL,
      goal TEXT NOT NULL,
      sort_order INTEGER NOT NULL
    )
  `;

  sql`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      milestone_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      priority TEXT NOT NULL,
      estimate TEXT NOT NULL,
      status TEXT NOT NULL,
      sort_order INTEGER NOT NULL
    )
  `;

  sql`
    CREATE TABLE IF NOT EXISTS risks (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL,
      title TEXT NOT NULL,
      impact TEXT NOT NULL,
      mitigation TEXT NOT NULL,
      sort_order INTEGER NOT NULL
    )
  `;
}

export function createProject(
  sql: SqlExecutor,
  input: StartProjectInput,
  summary: string,
): ProjectRecord {
  const timestamp = nowIso();
  const id = crypto.randomUUID();
  const unansweredQuestions = [
    "What is the single highest-risk requirement?",
    "What would success look like after the first release?",
  ];

  sql`
    INSERT INTO projects (
      id,
      title,
      idea,
      target_users,
      constraints,
      preferred_stack,
      success_criteria,
      scope,
      summary,
      stage,
      status,
      assumptions_json,
      next_best_step,
      unanswered_questions_json,
      created_at,
      updated_at
    )
    VALUES (
      ${id},
      ${input.title},
      ${input.idea},
      ${input.targetUsers},
      ${input.constraints},
      ${input.preferredStack},
      ${input.successCriteria},
      ${input.scope},
      ${summary},
      ${"clarifying"},
      ${"draft"},
      ${JSON.stringify([])},
      ${"Answer one more constraint question, then generate the roadmap."},
      ${JSON.stringify(unansweredQuestions)},
      ${timestamp},
      ${timestamp}
    )
  `;

  const project = getProject(sql, id);
  if (!project) {
    throw new Error("Failed to create project");
  }

  return project;
}

export function getProject(sql: SqlExecutor, projectId: string) {
  const [row] = sql<ProjectRow>`
    SELECT *
    FROM projects
    WHERE id = ${projectId}
    LIMIT 1
  `;

  return row ? mapProject(row) : null;
}

export function updateProject(sql: SqlExecutor, projectId: string, patch: ProjectPatch) {
  const current = getProject(sql, projectId);
  if (!current) {
    return null;
  }

  const updated: ProjectRecord = {
    ...current,
    ...patch,
    assumptions: patch.assumptions ?? current.assumptions,
    unansweredQuestions: patch.unansweredQuestions ?? current.unansweredQuestions,
    updatedAt: nowIso(),
  };

  sql`
    UPDATE projects
    SET
      title = ${updated.title},
      idea = ${updated.idea},
      target_users = ${updated.targetUsers},
      constraints = ${updated.constraints},
      preferred_stack = ${updated.preferredStack},
      success_criteria = ${updated.successCriteria},
      scope = ${updated.scope},
      summary = ${updated.summary},
      stage = ${updated.stage},
      status = ${updated.status},
      assumptions_json = ${JSON.stringify(updated.assumptions)},
      next_best_step = ${updated.nextBestStep},
      unanswered_questions_json = ${JSON.stringify(updated.unansweredQuestions)},
      updated_at = ${updated.updatedAt}
    WHERE id = ${projectId}
  `;

  return getProject(sql, projectId);
}

export function appendChatMessage(
  sql: SqlExecutor,
  input: Omit<ChatMessage, "id" | "createdAt"> & Partial<Pick<ChatMessage, "id" | "createdAt">>,
) {
  const message: ChatMessage = {
    id: input.id ?? crypto.randomUUID(),
    projectId: input.projectId,
    role: input.role,
    text: input.text,
    createdAt: input.createdAt ?? nowIso(),
  };

  sql`
    INSERT INTO chat_messages (id, project_id, role, text, created_at)
    VALUES (${message.id}, ${message.projectId}, ${message.role}, ${message.text}, ${message.createdAt})
  `;

  return message;
}

export function listChatMessages(sql: SqlExecutor, projectId: string) {
  const rows = sql<MessageRow>`
    SELECT *
    FROM chat_messages
    WHERE project_id = ${projectId}
    ORDER BY created_at ASC
  `;

  return rows.map((row) => ({
    id: row.id,
    projectId: row.project_id,
    role: row.role,
    text: row.text,
    createdAt: row.created_at,
  }));
}

export function saveRoadmap(sql: SqlExecutor, projectId: string, roadmap: ProjectRoadmap) {
  sql`DELETE FROM milestones WHERE project_id = ${projectId}`;
  sql`DELETE FROM tasks WHERE project_id = ${projectId}`;
  sql`DELETE FROM risks WHERE project_id = ${projectId}`;

  roadmap.milestones.forEach((milestone, milestoneIndex) => {
    const milestoneId = milestone.id || crypto.randomUUID();

    sql`
      INSERT INTO milestones (id, project_id, title, goal, sort_order)
      VALUES (${milestoneId}, ${projectId}, ${milestone.title}, ${milestone.goal}, ${milestoneIndex})
    `;

    milestone.tasks.forEach((task, taskIndex) => {
      sql`
        INSERT INTO tasks (
          id,
          project_id,
          milestone_id,
          title,
          description,
          priority,
          estimate,
          status,
          sort_order
        )
        VALUES (
          ${task.id || crypto.randomUUID()},
          ${projectId},
          ${milestoneId},
          ${task.title},
          ${task.description},
          ${task.priority},
          ${task.estimate},
          ${task.status},
          ${taskIndex}
        )
      `;
    });
  });

  roadmap.risks.forEach((risk, riskIndex) => {
    sql`
      INSERT INTO risks (id, project_id, title, impact, mitigation, sort_order)
      VALUES (
        ${risk.id || crypto.randomUUID()},
        ${projectId},
        ${risk.title},
        ${risk.impact},
        ${risk.mitigation},
        ${riskIndex}
      )
    `;
  });

  updateProject(sql, projectId, {
    assumptions: roadmap.assumptions,
    summary: roadmap.summary,
    nextBestStep: roadmap.nextBestStep,
    stage: "ready",
    status: "active",
    unansweredQuestions: [],
  });
}

export function loadRoadmap(sql: SqlExecutor, projectId: string) {
  const project = getProject(sql, projectId);
  if (!project) {
    return null;
  }

  const milestoneRows = sql<MilestoneRow>`
    SELECT *
    FROM milestones
    WHERE project_id = ${projectId}
    ORDER BY sort_order ASC
  `;

  if (!milestoneRows.length) {
    return null;
  }

  const taskRows = sql<TaskRow>`
    SELECT *
    FROM tasks
    WHERE project_id = ${projectId}
    ORDER BY sort_order ASC
  `;

  const riskRows = sql<RiskRow>`
    SELECT *
    FROM risks
    WHERE project_id = ${projectId}
    ORDER BY sort_order ASC
  `;

  const milestones: Milestone[] = milestoneRows.map((row) => ({
    id: row.id,
    title: row.title,
    goal: row.goal,
    sortOrder: row.sort_order,
    tasks: taskRows
      .filter((task) => task.milestone_id === row.id)
      .map((task) => ({
        id: task.id,
        milestoneId: task.milestone_id,
        title: task.title,
        description: task.description,
        priority: task.priority,
        estimate: task.estimate,
        status: task.status,
        sortOrder: task.sort_order,
      })),
  }));

  const risks: Risk[] = riskRows.map((row) => ({
    id: row.id,
    title: row.title,
    impact: row.impact,
    mitigation: row.mitigation,
    sortOrder: row.sort_order,
  }));

  return {
    summary: project.summary,
    assumptions: project.assumptions,
    milestones,
    risks,
    nextBestStep: project.nextBestStep,
  } satisfies ProjectRoadmap;
}

export function updateTaskStatus(sql: SqlExecutor, taskId: string, status: TaskStatus) {
  sql`
    UPDATE tasks
    SET status = ${status}
    WHERE id = ${taskId}
  `;
}
