import { useEffect, useMemo, useState } from "react";
import { useAgent } from "agents/react";

import { ChatPanel } from "./components/ChatPanel";
import { IntakeForm } from "./components/IntakeForm";
import { RoadmapPanel } from "./components/RoadmapPanel";
import type { ProjectPlannerAgent } from "./server";
import type { PlannerSnapshot, PlannerState, StartProjectInput, TaskStatus } from "./types";
import { scopeLabels } from "./types";

const initialPlannerState: PlannerState = {
  currentProjectId: null,
  phase: "intake",
  summary: "Describe the product you want to build and this planner will turn it into milestones, tasks, and a next step.",
  workflowStatus: "idle",
  activeScope: "weekend-mvp",
  lastUpdatedAt: new Date(0).toISOString(),
};

export function App() {
  const [snapshot, setSnapshot] = useState<PlannerSnapshot | null>(null);
  const [busyAction, setBusyAction] = useState<"intake" | "chat" | "plan" | "task" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const agent = useAgent<ProjectPlannerAgent, PlannerState>({
    agent: "ProjectPlannerAgent",
    name: "default-planner",
    onStateUpdate(nextState: PlannerState) {
      setSnapshot((current) =>
        current
          ? {
              ...current,
              state: nextState,
            }
          : null,
      );
    },
  });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const nextSnapshot = await agent.stub.bootstrap();
        if (!cancelled) {
          setSnapshot(nextSnapshot);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "Unable to load planner.");
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  const state = snapshot?.state ?? initialPlannerState;
  const phaseLabel = useMemo(() => state.phase.replace("-", " "), [state.phase]);

  async function runAction<T>(kind: NonNullable<typeof busyAction>, task: () => Promise<T>) {
    setBusyAction(kind);
    setError(null);

    try {
      return await task();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Something went wrong.");
      return null;
    } finally {
      setBusyAction(null);
    }
  }

  async function handleStartProject(input: StartProjectInput) {
    const nextSnapshot = await runAction("intake", () => agent.stub.startProject(input));
    if (nextSnapshot) {
      setSnapshot(nextSnapshot);
    }
  }

  async function handleSendChat(text: string) {
    const nextSnapshot = await runAction("chat", () => agent.stub.sendChat({ text }));
    if (nextSnapshot) {
      setSnapshot(nextSnapshot);
    }
  }

  async function handleGeneratePlan() {
    const nextSnapshot = await runAction("plan", () => agent.stub.generatePlan());
    if (nextSnapshot) {
      setSnapshot(nextSnapshot);
    }
  }

  async function handleUpdateTaskStatus(taskId: string, status: TaskStatus) {
    const nextSnapshot = await runAction("task", () =>
      agent.stub.updateTaskStatus({ taskId, status }),
    );
    if (nextSnapshot) {
      setSnapshot(nextSnapshot);
    }
  }

  return (
    <main className="shell">
      <section className="hero">
        <div>
          <p className="eyebrow">Cloudflare AI Planner</p>
          <h1>Project idea in. Execution plan out.</h1>
          <p className="hero-copy">
            This starter turns a rough product concept into a scoped roadmap with
            milestones, risks, and a concrete next step.
          </p>
        </div>

        <div className="hero-status">
          <div className="status-card">
            <span>Phase</span>
            <strong>{phaseLabel}</strong>
          </div>
          <div className="status-card">
            <span>Scope</span>
            <strong>{scopeLabels[state.activeScope]}</strong>
          </div>
          <div className="status-card">
            <span>Workflow</span>
            <strong>{state.workflowStatus}</strong>
          </div>
        </div>
      </section>

      {error ? <div className="error-banner">{error}</div> : null}

      <div className="content-grid">
        <IntakeForm onSubmit={handleStartProject} busy={busyAction === "intake"} />
        <RoadmapPanel
          project={snapshot?.project ?? null}
          roadmap={snapshot?.roadmap ?? null}
          busy={busyAction === "plan" || busyAction === "task"}
          onGeneratePlan={handleGeneratePlan}
          onUpdateTaskStatus={handleUpdateTaskStatus}
        />
      </div>

      <ChatPanel
        messages={snapshot?.messages ?? []}
        busy={busyAction === "chat"}
        onSend={handleSendChat}
      />
    </main>
  );
}
