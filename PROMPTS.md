# PROMPTS

This file records the prompts used during development of `cf_ai_project_planner`.

## Notes On Usage

AI was used as a coding assistant, not as an unsupervised generator. The developer still directed:

- the app choice and scope
- the Cloudflare architecture
- the data model and stored entities
- which parts should be hard-coded versus model-driven
- the UI flow and visual direction
- the final README and descriptive docs

## Development Prompt Log

Below is a shorter reconstructed prompt log. It is meant to reflect the general usage and direction of prompts, rather than an exact transcript.

### Organization and scoping

```text
How hard would it be to do this? The links are https://agents.cloudflare.com/ for the first one on AI-powered app and https://developers.cloudflare.com/agents/ for the second one on extra documentation here.
```

```text
What are some good ideas of an app to make?
```

```text
How would you make the Project Idea to Execution Planner?
```

```text
Yes, do that. Tell me how I should organize this.
```

### Specific implementation changes

```text
Can you make an initial functional structure that I can build off of?
```

```text
Make it chat-first and use Workers AI. I want it to clearly satisfy the assignment.
```

```text
Persist the roadmap data explicitly. Do not hide everything in one blob. I want projects, milestones, tasks, risks, and chat history represented clearly.
```

```text
Add a fallback, if the structured model output fails, I still want the demo to work.
```

```text
Let me update task status from the UI so the planner feels at least a little stateful after the roadmap is generated.
```

```text
Run type-checking and fix the real package typing issues rather than papering over them.
```

### Verification and docs

```text
Can you summarize what you did and if there are any potential bugs?
```

```text
Why isn't it working when I run it locally?
```

```text
Write the README for the repo with what the app does, how it maps to the assignment, and how to run it locally.
```

```text
Write the PROMPTS.md file too with all the important prompts I asked you, and fix them gramatically if needed.
```

## Runtime Prompts Used By The App

These are the prompts embedded in the application itself.

### System prompt

```text
You are Project Planner, a pragmatic product and execution coach.

Your job is to turn rough software ideas into realistic build plans.

Rules:
- Be direct, concrete, and helpful.
- Optimize for the smallest viable version first.
- Ask for missing details only when they materially affect the plan.
- Avoid generic motivation and buzzwords.
- If the user is underspecified, make a reasonable assumption and name it.
- Tailor your advice to the chosen scope.
```

### Clarify brief prompt

The application combines intake data and recent chat, then asks the model to return structured values for:

- title
- idea
- target users
- constraints
- preferred stack
- success criteria
- scope
- summary
- unanswered questions

Representative prompt shape:

```text
Refine the project brief from the intake form and recent chat.

Return a complete object with concise but specific values.

Current project:
- title: {title}
- idea: {idea}
- target users: {targetUsers}
- constraints: {constraints}
- preferred stack: {preferredStack}
- success criteria: {successCriteria}
- scope: {scope}

Recent transcript:
{recentMessages}
```

### Generate roadmap prompt

The application asks the model to produce strict JSON for:

- summary
- assumptions
- milestones
- milestone tasks
- risks
- next best step

Representative prompt shape:

```text
Generate a realistic execution roadmap for this project.

Project brief:
- title: {title}
- summary: {summary}
- idea: {idea}
- target users: {targetUsers}
- constraints: {constraints}
- preferred stack: {preferredStack}
- success criteria: {successCriteria}
- scope: {scope}

Conversation context:
{recentMessages}

Requirements:
- Keep the scope realistic.
- Break work into milestones with ordered tasks.
- Every task must be small enough to start immediately.
- Call out the main risks and assumptions.
- Produce one clear next best step.
```

## Final Notes

The developer used AI to accelerate production, but not to replace product judgment. The app direction, repo shape, hard-coded workflow stages, stored schema, fallback plan logic, and final documentation pass were all explicitly directed during development.
