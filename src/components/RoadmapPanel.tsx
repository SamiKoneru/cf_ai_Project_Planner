import { scopeLabels, type ProjectRecord, type ProjectRoadmap, type TaskStatus } from "../types";

type RoadmapPanelProps = {
  project: ProjectRecord | null;
  roadmap: ProjectRoadmap | null;
  busy: boolean;
  onGeneratePlan: () => Promise<void>;
  onUpdateTaskStatus: (taskId: string, status: TaskStatus) => Promise<void>;
};

const statusOrder: TaskStatus[] = ["todo", "in_progress", "done"];

export function RoadmapPanel({
  project,
  roadmap,
  busy,
  onGeneratePlan,
  onUpdateTaskStatus,
}: RoadmapPanelProps) {
  return (
    <section className="panel roadmap-panel">
      <div className="panel-header roadmap-header">
        <div>
          <p className="eyebrow">Execution Board</p>
          <h2>{project?.title ?? "Roadmap appears here"}</h2>
          <p className="panel-copy">
            {project?.summary ??
              "Once the plan is generated, this panel will show milestones, tasks, risks, and the next best step."}
          </p>
        </div>
        <button className="primary-button" type="button" disabled={!project || busy} onClick={onGeneratePlan}>
          {busy ? "Working..." : roadmap ? "Regenerate Plan" : "Generate Plan"}
        </button>
      </div>

      <div className="summary-grid">
        <article className="card accent-card">
          <span className="card-label">Next Best Step</span>
          <p>{roadmap?.nextBestStep ?? project?.nextBestStep ?? "Start a project to get a focused next step."}</p>
        </article>

        <article className="card">
          <span className="card-label">Scope</span>
          <p>{project ? scopeLabels[project.scope] : "No active project"}</p>
        </article>

        <article className="card">
          <span className="card-label">Assumptions</span>
          <p>{roadmap?.assumptions.length ?? project?.assumptions.length ?? 0}</p>
        </article>
      </div>

      <div className="roadmap-grid">
        <div className="stack">
          <section className="card stack-card">
            <div className="card-header">
              <h3>Milestones</h3>
              <span>{roadmap?.milestones.length ?? 0}</span>
            </div>

            {roadmap ? (
              roadmap.milestones.map((milestone) => (
                <article key={milestone.id} className="milestone-card">
                  <header>
                    <h4>{milestone.title}</h4>
                    <p>{milestone.goal}</p>
                  </header>

                  <div className="task-list">
                    {milestone.tasks.map((task) => (
                      <div key={task.id} className="task-card">
                        <div className="task-copy">
                          <strong>{task.title}</strong>
                          <p>{task.description}</p>
                        </div>
                        <div className="task-meta">
                          <span>{task.priority}</span>
                          <span>{task.estimate}</span>
                        </div>
                        <div className="status-row">
                          {statusOrder.map((status) => (
                            <button
                              key={status}
                              type="button"
                              className={task.status === status ? "status-chip active" : "status-chip"}
                              onClick={() => onUpdateTaskStatus(task.id, status)}
                              disabled={busy}
                            >
                              {status.replace("_", " ")}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              ))
            ) : (
              <p className="placeholder-copy">
                Generate a roadmap to populate milestones and tasks.
              </p>
            )}
          </section>
        </div>

        <div className="stack">
          <section className="card stack-card">
            <div className="card-header">
              <h3>Risks</h3>
              <span>{roadmap?.risks.length ?? 0}</span>
            </div>
            {roadmap?.risks.length ? (
              roadmap.risks.map((risk) => (
                <article key={risk.id} className="risk-card">
                  <strong>{risk.title}</strong>
                  <p>{risk.impact}</p>
                  <small>{risk.mitigation}</small>
                </article>
              ))
            ) : (
              <p className="placeholder-copy">Risks appear once the planner has built the roadmap.</p>
            )}
          </section>

          <section className="card stack-card">
            <div className="card-header">
              <h3>Unanswered Questions</h3>
              <span>{project?.unansweredQuestions.length ?? 0}</span>
            </div>
            {project?.unansweredQuestions.length ? (
              project.unansweredQuestions.map((question) => <p key={question}>{question}</p>)
            ) : (
              <p className="placeholder-copy">No open clarifying questions right now.</p>
            )}
          </section>
        </div>
      </div>
    </section>
  );
}
