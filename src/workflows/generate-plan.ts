import { generateObject, generateText } from "ai";

import { buildClarifyPrompt } from "../prompts/clarify";
import { buildRoadmapPrompt } from "../prompts/generate-roadmap";
import { plannerSystemPrompt } from "../prompts/chat-system";
import { refinedBriefSchema, roadmapSchema } from "../utils/plan-schema";
import type { ChatMessage, ProjectRecord, ProjectRoadmap } from "../types";

function transcript(messages: ChatMessage[]) {
  return messages
    .slice(-12)
    .map((message) => `${message.role.toUpperCase()}: ${message.text}`)
    .join("\n");
}

function fallbackRoadmap(project: ProjectRecord): ProjectRoadmap {
  return {
    summary: project.summary,
    assumptions: [
      "The first release can be optimized for one core user flow.",
      "Manual admin work is acceptable before automation is added.",
    ],
    milestones: [
      {
        id: crypto.randomUUID(),
        title: "Define the MVP",
        goal: "Narrow the scope to one user problem and one measurable outcome.",
        sortOrder: 0,
        tasks: [
          {
            id: crypto.randomUUID(),
            milestoneId: "",
            title: "Lock the primary user and use case",
            description: "Turn the idea into one sentence that names the target user and the main value.",
            priority: "high",
            estimate: "S",
            status: "todo",
            sortOrder: 0,
          },
          {
            id: crypto.randomUUID(),
            milestoneId: "",
            title: "List must-have features only",
            description: "Separate required launch features from future nice-to-haves.",
            priority: "high",
            estimate: "S",
            status: "todo",
            sortOrder: 1,
          },
        ],
      },
      {
        id: crypto.randomUUID(),
        title: "Build the first usable version",
        goal: "Create the smallest end-to-end flow that proves the idea.",
        sortOrder: 1,
        tasks: [
          {
            id: crypto.randomUUID(),
            milestoneId: "",
            title: "Set up the Cloudflare app skeleton",
            description: "Create the frontend shell, agent methods, and storage tables.",
            priority: "high",
            estimate: "M",
            status: "todo",
            sortOrder: 0,
          },
          {
            id: crypto.randomUUID(),
            milestoneId: "",
            title: "Implement the core planner loop",
            description: "Collect user input, generate a roadmap, and persist tasks.",
            priority: "high",
            estimate: "L",
            status: "todo",
            sortOrder: 1,
          },
        ],
      },
    ],
    risks: [
      {
        id: crypto.randomUUID(),
        title: "Scope expands too early",
        impact: "The project becomes too broad to finish on time.",
        mitigation: "Keep the first release focused on one main workflow and defer extras.",
        sortOrder: 0,
      },
    ],
    nextBestStep: "Lock the primary user and the one workflow this first version must support.",
  };
}

export async function refineProjectBrief(params: {
  model: any;
  project: ProjectRecord;
  messages: ChatMessage[];
}) {
  const { model, project, messages } = params;

  try {
    const { object } = await generateObject({
      model,
      system: plannerSystemPrompt,
      prompt: buildClarifyPrompt(project, messages),
      schema: refinedBriefSchema,
    });

    return {
      ...project,
      ...object,
    } satisfies ProjectRecord;
  } catch {
    return project;
  }
}

export async function generatePlannerReply(params: {
  model: any;
  project: ProjectRecord;
  messages: ChatMessage[];
  roadmap: ProjectRoadmap | null;
}) {
  const { model, project, messages, roadmap } = params;

  const roadmapContext = roadmap
    ? `
Current roadmap summary:
- next best step: ${roadmap.nextBestStep}
- milestone count: ${roadmap.milestones.length}
`
    : "No roadmap exists yet. Focus on clarifying details before planning.";

  const prompt = `
Project:
- title: ${project.title}
- summary: ${project.summary}
- scope: ${project.scope}
- target users: ${project.targetUsers || "unknown"}
- constraints: ${project.constraints || "unknown"}
- unanswered questions: ${project.unansweredQuestions.join("; ") || "none"}

${roadmapContext}

Recent conversation:
${transcript(messages)}

Respond as the planning coach. Keep it under 120 words, answer the user's latest message directly,
and either ask the single highest-value follow-up question or suggest generating the roadmap.
`.trim();

  try {
    const { text } = await generateText({
      model,
      system: plannerSystemPrompt,
      prompt,
    });

    return text.trim();
  } catch {
    return "I’ve updated the project context. One more useful detail would be the biggest constraint or risk you want the first release to respect.";
  }
}

export async function generateRoadmapDraft(params: {
  model: any;
  project: ProjectRecord;
  messages: ChatMessage[];
}) {
  const { model, project, messages } = params;

  try {
    const { object } = await generateObject({
      model,
      system: plannerSystemPrompt,
      prompt: buildRoadmapPrompt(project, messages),
      schema: roadmapSchema,
    });

    return {
      summary: object.summary,
      assumptions: object.assumptions,
      nextBestStep: object.nextBestStep,
      milestones: object.milestones.map((milestone, milestoneIndex) => ({
        id: crypto.randomUUID(),
        title: milestone.title,
        goal: milestone.goal,
        sortOrder: milestoneIndex,
        tasks: milestone.tasks.map((task, taskIndex) => ({
          id: crypto.randomUUID(),
          milestoneId: "",
          title: task.title,
          description: task.description,
          priority: task.priority,
          estimate: task.estimate,
          status: task.status,
          sortOrder: taskIndex,
        })),
      })),
      risks: object.risks.map((risk, riskIndex) => ({
        id: crypto.randomUUID(),
        title: risk.title,
        impact: risk.impact,
        mitigation: risk.mitigation,
        sortOrder: riskIndex,
      })),
    } satisfies ProjectRoadmap;
  } catch {
    return fallbackRoadmap(project);
  }
}

export function buildScheduledNudge(roadmap: ProjectRoadmap | null) {
  if (!roadmap) {
    return "Quick check-in: define the core user problem before you expand the plan.";
  }

  const nextOpenTask = roadmap.milestones
    .flatMap((milestone) => milestone.tasks)
    .find((task) => task.status !== "done");

  if (!nextOpenTask) {
    return "Quick check-in: the current roadmap is complete. This is a good time to capture a v2 plan.";
  }

  return `Quick check-in: the next task still worth tackling is "${nextOpenTask.title}". Keep the scope tight and close that before adding extras.`;
}
