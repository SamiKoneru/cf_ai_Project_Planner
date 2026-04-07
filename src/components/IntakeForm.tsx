import { useState } from "react";

import { scopeLabels, type ScopeOption, type StartProjectInput } from "../types";

type IntakeFormProps = {
  onSubmit: (input: StartProjectInput) => Promise<void>;
  busy: boolean;
};

const defaultForm: StartProjectInput = {
  title: "",
  idea: "",
  targetUsers: "",
  constraints: "",
  preferredStack: "Cloudflare Agents, Workers AI, React",
  successCriteria: "",
  scope: "weekend-mvp",
};

const exampleIdeas = [
  "Turn rough app ideas into milestones, tasks, and launch risks.",
  "Help solo builders scope a side project into a realistic first release.",
  "Convert product concepts into an MVP roadmap with execution steps.",
];

export function IntakeForm({ onSubmit, busy }: IntakeFormProps) {
  const [form, setForm] = useState<StartProjectInput>(defaultForm);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onSubmit(form);
  }

  function update<K extends keyof StartProjectInput>(key: K, value: StartProjectInput[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  return (
    <section className="panel intake-panel">
      <div className="panel-header">
        <p className="eyebrow">Planner Intake</p>
        <h2>Turn a rough project idea into a concrete execution plan.</h2>
        <p className="panel-copy">
          Start with the project, the user, and the scope target. The planner will use
          that as the seed for chat clarification and roadmap generation.
        </p>
      </div>

      <div className="idea-examples">
        {exampleIdeas.map((example) => (
          <button
            key={example}
            className="ghost-chip"
            type="button"
            onClick={() => update("idea", example)}
          >
            {example}
          </button>
        ))}
      </div>

      <form className="intake-form" onSubmit={handleSubmit}>
        <label>
          <span>Project title</span>
          <input
            value={form.title}
            onChange={(event) => update("title", event.target.value)}
            placeholder="Project Planner"
            required
          />
        </label>

        <label className="full-width">
          <span>What are you building?</span>
          <textarea
            value={form.idea}
            onChange={(event) => update("idea", event.target.value)}
            placeholder="Describe the product idea, the workflow, and why it matters."
            rows={6}
            required
          />
        </label>

        <label>
          <span>Target users</span>
          <input
            value={form.targetUsers}
            onChange={(event) => update("targetUsers", event.target.value)}
            placeholder="Solo founders, students, hiring teams..."
          />
        </label>

        <label>
          <span>Primary success signal</span>
          <input
            value={form.successCriteria}
            onChange={(event) => update("successCriteria", event.target.value)}
            placeholder="User finishes a roadmap in under 5 minutes"
          />
        </label>

        <label className="full-width">
          <span>Constraints or non-negotiables</span>
          <textarea
            value={form.constraints}
            onChange={(event) => update("constraints", event.target.value)}
            placeholder="No auth, must stay on Cloudflare, has to ship this weekend..."
            rows={4}
          />
        </label>

        <label className="full-width">
          <span>Preferred stack</span>
          <input
            value={form.preferredStack}
            onChange={(event) => update("preferredStack", event.target.value)}
            placeholder="Cloudflare Agents, Workers AI, React"
          />
        </label>

        <div className="full-width">
          <span className="field-label">Planning horizon</span>
          <div className="scope-grid">
            {(Object.keys(scopeLabels) as ScopeOption[]).map((scope) => (
              <button
                key={scope}
                type="button"
                className={scope === form.scope ? "scope-pill active" : "scope-pill"}
                onClick={() => update("scope", scope)}
              >
                <strong>{scopeLabels[scope]}</strong>
                <span>
                  {scope === "weekend-mvp"
                    ? "Fastest shippable version"
                    : scope === "two-weeks"
                      ? "Solid first release"
                      : "A fuller milestone roadmap"}
                </span>
              </button>
            ))}
          </div>
        </div>

        <button className="primary-button" type="submit" disabled={busy}>
          {busy ? "Starting planner..." : "Start Planning"}
        </button>
      </form>
    </section>
  );
}
