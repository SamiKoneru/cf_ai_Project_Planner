import type { ChatMessage, ProjectRecord } from "../types";

function formatTranscript(messages: ChatMessage[]) {
  return messages
    .slice(-10)
    .map((message) => `${message.role.toUpperCase()}: ${message.text}`)
    .join("\n");
}

export function buildClarifyPrompt(project: ProjectRecord, messages: ChatMessage[]) {
  return `
Refine the project brief from the intake form and recent chat.

Return a complete object with concise but specific values.

Current project:
- title: ${project.title}
- idea: ${project.idea}
- target users: ${project.targetUsers || "unknown"}
- constraints: ${project.constraints || "unknown"}
- preferred stack: ${project.preferredStack || "unknown"}
- success criteria: ${project.successCriteria || "unknown"}
- scope: ${project.scope}

Recent transcript:
${formatTranscript(messages) || "No transcript yet."}
`.trim();
}
