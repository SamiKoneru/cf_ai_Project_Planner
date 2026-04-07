import { callable, Agent, routeAgentRequest } from "agents";
import { createWorkersAI } from "workers-ai-provider";

import {
  appendChatMessage,
  createProject,
  ensureSchema,
  getProject,
  listChatMessages,
  loadRoadmap,
  saveRoadmap,
  updateProject,
  updateTaskStatus as persistTaskStatus,
} from "./db";
import type { PlannerSnapshot, PlannerState, StartProjectInput, TaskStatus } from "./types";
import { scopeLabels } from "./types";
import { startProjectSchema } from "./utils/plan-schema";
import {
  buildScheduledNudge,
  generatePlannerReply,
  generateRoadmapDraft,
  refineProjectBrief,
} from "./workflows/generate-plan";

const defaultState: PlannerState = {
  currentProjectId: null,
  phase: "intake",
  summary: "Describe the product you want to build and this planner will turn it into milestones, tasks, and a next step.",
  workflowStatus: "idle",
  activeScope: "weekend-mvp",
  lastUpdatedAt: new Date(0).toISOString(),
};

function buildIntakeSeed(input: StartProjectInput) {
  return [
    `Project title: ${input.title}`,
    `Idea: ${input.idea}`,
    `Target users: ${input.targetUsers || "Not specified yet"}`,
    `Constraints: ${input.constraints || "Not specified yet"}`,
    `Preferred stack: ${input.preferredStack || "Not specified yet"}`,
    `Success criteria: ${input.successCriteria || "Not specified yet"}`,
    `Scope: ${scopeLabels[input.scope]}`,
  ].join("\n");
}

export class ProjectPlannerAgent extends Agent<Env, PlannerState> {
  initialState = defaultState;

  private get boundSql() {
    return this.sql.bind(this);
  }

  private ensurePlanner() {
    ensureSchema(this.boundSql);

    if (!this.state.lastUpdatedAt) {
      this.setState(defaultState);
    }
  }

  private model() {
    return createWorkersAI({ binding: this.env.AI })(
      "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
    );
  }

  private setPlannerState(patch: Partial<PlannerState>) {
    this.setState({
      ...this.state,
      ...patch,
      lastUpdatedAt: new Date().toISOString(),
    });
  }

  private getSnapshot(projectId = this.state.currentProjectId): PlannerSnapshot {
    if (!projectId) {
      return {
        state: this.state,
        project: null,
        messages: [],
        roadmap: null,
      };
    }

    return {
      state: this.state,
      project: getProject(this.boundSql, projectId),
      messages: listChatMessages(this.boundSql, projectId),
      roadmap: loadRoadmap(this.boundSql, projectId),
    };
  }

  @callable()
  async bootstrap() {
    this.ensurePlanner();
    return this.getSnapshot();
  }

  @callable()
  async startProject(input: StartProjectInput) {
    this.ensurePlanner();

    const parsed = startProjectSchema.parse(input);
    const summary = `A ${scopeLabels[parsed.scope]} execution plan for ${parsed.title}, focused on ${parsed.targetUsers || "the first target user group"}.`;
    const project = createProject(this.boundSql, parsed, summary);

    appendChatMessage(this.boundSql, {
      projectId: project.id,
      role: "user",
      text: buildIntakeSeed(parsed),
    });

    appendChatMessage(this.boundSql, {
      projectId: project.id,
      role: "assistant",
      text: `I’ve captured the project and I’m treating it as a ${scopeLabels[parsed.scope]} effort. Before we generate the roadmap, tell me the biggest constraint, risk, or non-negotiable requirement for version one.`,
    });

    this.setPlannerState({
      currentProjectId: project.id,
      phase: "clarifying",
      summary,
      workflowStatus: "idle",
      activeScope: parsed.scope,
    });

    return this.getSnapshot(project.id);
  }

  @callable()
  async sendChat(input: { text: string }) {
    this.ensurePlanner();

    const projectId = this.state.currentProjectId;
    if (!projectId) {
      throw new Error("Start a project before chatting.");
    }

    const text = input.text.trim();
    if (!text) {
      return this.getSnapshot(projectId);
    }

    appendChatMessage(this.boundSql, {
      projectId,
      role: "user",
      text,
    });

    const currentProject = getProject(this.boundSql, projectId);
    if (!currentProject) {
      throw new Error("Current project could not be loaded.");
    }

    const messages = listChatMessages(this.boundSql, projectId);
    const roadmap = loadRoadmap(this.boundSql, projectId);
    const refinedProject = await refineProjectBrief({
      model: this.model(),
      project: currentProject,
      messages,
    });

    updateProject(this.boundSql, projectId, {
      title: refinedProject.title,
      idea: refinedProject.idea,
      targetUsers: refinedProject.targetUsers,
      constraints: refinedProject.constraints,
      preferredStack: refinedProject.preferredStack,
      successCriteria: refinedProject.successCriteria,
      scope: refinedProject.scope,
      summary: refinedProject.summary,
      unansweredQuestions: refinedProject.unansweredQuestions,
      stage: roadmap ? "ready" : "clarifying",
    });

    const reply = await generatePlannerReply({
      model: this.model(),
      project: refinedProject,
      messages,
      roadmap,
    });

    appendChatMessage(this.boundSql, {
      projectId,
      role: "assistant",
      text: reply,
    });

    this.setPlannerState({
      summary: refinedProject.summary,
      phase: roadmap ? "ready" : "clarifying",
      workflowStatus: "idle",
      activeScope: refinedProject.scope,
    });

    return this.getSnapshot(projectId);
  }

  @callable()
  async generatePlan() {
    this.ensurePlanner();

    const projectId = this.state.currentProjectId;
    if (!projectId) {
      throw new Error("Start a project before generating a plan.");
    }

    const currentProject = getProject(this.boundSql, projectId);
    if (!currentProject) {
      throw new Error("Current project could not be loaded.");
    }

    this.setPlannerState({
      phase: "planning",
      workflowStatus: "running",
    });

    const messages = listChatMessages(this.boundSql, projectId);
    const refinedProject = await refineProjectBrief({
      model: this.model(),
      project: currentProject,
      messages,
    });

    updateProject(this.boundSql, projectId, {
      title: refinedProject.title,
      idea: refinedProject.idea,
      targetUsers: refinedProject.targetUsers,
      constraints: refinedProject.constraints,
      preferredStack: refinedProject.preferredStack,
      successCriteria: refinedProject.successCriteria,
      scope: refinedProject.scope,
      summary: refinedProject.summary,
      unansweredQuestions: refinedProject.unansweredQuestions,
      stage: "planning",
    });

    const roadmap = await generateRoadmapDraft({
      model: this.model(),
      project: refinedProject,
      messages,
    });

    saveRoadmap(this.boundSql, projectId, roadmap);

    appendChatMessage(this.boundSql, {
      projectId,
      role: "assistant",
      text: `Roadmap ready. I broke this into ${roadmap.milestones.length} milestone${roadmap.milestones.length === 1 ? "" : "s"}. The next best step is: ${roadmap.nextBestStep}`,
    });

    await this.schedule(60 * 60 * 24, "sendProgressNudge", { projectId });

    this.setPlannerState({
      phase: "ready",
      workflowStatus: "complete",
      summary: roadmap.summary,
      activeScope: refinedProject.scope,
    });

    return this.getSnapshot(projectId);
  }

  @callable()
  async updateTaskStatus(input: { taskId: string; status: TaskStatus }) {
    this.ensurePlanner();

    const projectId = this.state.currentProjectId;
    if (!projectId) {
      throw new Error("No active project is loaded.");
    }

    persistTaskStatus(this.boundSql, input.taskId, input.status);

    const roadmap = loadRoadmap(this.boundSql, projectId);
    if (roadmap) {
      const nextOpenTask = roadmap.milestones
        .flatMap((milestone) => milestone.tasks)
        .find((task) => task.status !== "done");

      updateProject(this.boundSql, projectId, {
        nextBestStep: nextOpenTask
          ? `Move "${nextOpenTask.title}" into progress and close it before adding new work.`
          : "All tasks are complete. Capture feedback and draft a v2 roadmap.",
      });
    }

    return this.getSnapshot(projectId);
  }

  async sendProgressNudge(payload: { projectId: string }) {
    this.ensurePlanner();

    const project = getProject(this.boundSql, payload.projectId);
    if (!project) {
      return;
    }

    const roadmap = loadRoadmap(this.boundSql, payload.projectId);
    appendChatMessage(this.boundSql, {
      projectId: payload.projectId,
      role: "assistant",
      text: buildScheduledNudge(roadmap),
    });
  }
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext) {
    const agentResponse = await routeAgentRequest(request, env);
    if (agentResponse) {
      return agentResponse;
    }

    const url = new URL(request.url);
    if (url.pathname === "/api/health") {
      return Response.json({
        ok: true,
        service: "project-planner",
        now: new Date().toISOString(),
      });
    }

    return new Response("Not found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
