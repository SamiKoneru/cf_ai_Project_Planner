import type { ChatMessage, ProjectRecord } from "../types";

function formatTranscript(messages: ChatMessage[]) {
  return messages
    .slice(-14)
    .map((message) => `${message.role.toUpperCase()}: ${message.text}`)
    .join("\n");
}

export function buildRoadmapPrompt(project: ProjectRecord, messages: ChatMessage[]) {
  return `
Generate a realistic execution roadmap for this project.

Project brief:
- title: ${project.title}
- summary: ${project.summary}
- idea: ${project.idea}
- target users: ${project.targetUsers || "unknown"}
- constraints: ${project.constraints || "none provided"}
- preferred stack: ${project.preferredStack || "no preference"}
- success criteria: ${project.successCriteria || "none provided"}
- scope: ${project.scope}

Conversation context:
${formatTranscript(messages) || "No additional chat context."}

Requirements:
- Keep the scope realistic.
- Break work into milestones with ordered tasks.
- Every task must be small enough to start immediately.
- Call out the main risks and assumptions.
- Produce one clear next best step.
`.trim();
}
