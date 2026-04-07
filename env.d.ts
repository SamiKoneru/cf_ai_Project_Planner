/// <reference types="@cloudflare/workers-types" />

declare global {
  interface Env {
    AI: Ai;
    ASSETS: Fetcher;
    ProjectPlannerAgent: DurableObjectNamespace;
  }
}

export {};
