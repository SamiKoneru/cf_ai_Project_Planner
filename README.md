# cf_ai_project_planner

An AI-powered project planner built entirely on Cloudflare. It turns a rough product idea into a scoped execution roadmap with milestones, tasks, risks, and a concrete next step — using a stateful Agent (Durable Object) for orchestration, Workers AI (Llama 3.3) for planning, a React chat interface for user input, and built-in SQLite for persistent memory.

## What the app does

1. **Intake** — Collects a project brief (title, idea, target users, constraints, stack, success criteria, scope).
2. **Clarify** — A planning-coach chat refines the brief, asks follow-up questions, and updates the project record after each message.
3. **Plan** — Generates a structured roadmap: summary, assumptions, ordered milestones with prioritized tasks, risks with mitigations, and a single next best step.
4. **Track** — Tasks can be moved through `todo → in_progress → done`; the next-best-step updates automatically.
5. **Nudge** — After roadmap generation, the Agent schedules a 24-hour follow-up message to keep momentum.

## Assignment component mapping

| Requirement | Implementation |
|---|---|
| **LLM** | Workers AI — `@cf/meta/llama-3.3-70b-instruct-fp8-fast` via `workers-ai-provider` (`src/server.ts`) |
| **Workflow / coordination** | `ProjectPlannerAgent` Durable Object orchestrates multi-step planning (refine brief → generate reply / roadmap → persist → schedule nudge) |
| **User input (chat)** | React frontend with intake form + planning chat, connected over WebSocket via `useAgent` from `agents/react` |
| **Memory / state** | Agent `setState` for live UI sync + built-in SQLite tables (projects, chat_messages, milestones, tasks, risks) for durable persistence |

## Project structure

```text
src/
├── server.ts              # ProjectPlannerAgent (Durable Object) + default fetch handler
├── app.tsx                # React shell: useAgent, state management, layout
├── main.tsx               # Vite entry, mounts <App />
├── db.ts                  # SQLite schema, CRUD for projects/chat/milestones/tasks/risks
├── types.ts               # Domain types and constants
├── styles.css             # Global UI styles
├── utils/
│   └── plan-schema.ts     # Zod schemas for intake, refined brief, and roadmap
├── prompts/
│   ├── chat-system.ts     # System prompt for the planning coach
│   ├── clarify.ts         # Prompt builder for brief refinement
│   └── generate-roadmap.ts# Prompt builder for roadmap generation
├── workflows/
│   └── generate-plan.ts   # AI workflow functions: refine brief, generate reply, generate roadmap, build nudge
└── components/
    ├── IntakeForm.tsx      # Project intake form with scope selector
    ├── ChatPanel.tsx       # Planning chat thread + composer
    └── RoadmapPanel.tsx    # Milestones, tasks, risks, next-best-step display
```

## Running locally

Prerequisites: **Node.js 18+** and **npm**.

```bash
# 1. Install dependencies
npm install

# 2. Start the local dev server (Vite + Wrangler)
npm run dev

# 3. Open the URL printed by Vite (typically http://localhost:5173)
```

Once the app loads:

1. Fill out the **intake form** and click **Start Planning**.
2. Use the **planning chat** to clarify constraints and scope.
3. Click **Generate Plan** to produce the roadmap.
4. Move tasks through `todo → in_progress → done` on the execution board.

## Deploying

```bash
npm run deploy
```

This builds the Vite frontend and deploys the Worker + Durable Object via Wrangler.

## Next improvements

- Richer roadmap revision flows after plan generation.
- Multiple planner instances or saved project switching.
- Streaming AI responses in the chat panel.
