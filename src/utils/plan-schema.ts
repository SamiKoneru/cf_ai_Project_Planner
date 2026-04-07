import { z } from "zod";

import { estimateValues, priorityValues, scopeValues, taskStatusValues } from "../types";

export const startProjectSchema = z.object({
  title: z.string().trim().min(3).max(80),
  idea: z.string().trim().min(20).max(4000),
  targetUsers: z.string().trim().max(500).default(""),
  constraints: z.string().trim().max(1000).default(""),
  preferredStack: z.string().trim().max(500).default(""),
  successCriteria: z.string().trim().max(1000).default(""),
  scope: z.enum(scopeValues),
});

export const refinedBriefSchema = z.object({
  title: z.string().min(3),
  idea: z.string().min(10),
  targetUsers: z.string(),
  constraints: z.string(),
  preferredStack: z.string(),
  successCriteria: z.string(),
  scope: z.enum(scopeValues),
  summary: z.string().min(10),
  unansweredQuestions: z.array(z.string()).max(5).default([]),
});

export const roadmapSchema = z.object({
  summary: z.string().min(10),
  assumptions: z.array(z.string()).default([]),
  milestones: z
    .array(
      z.object({
        title: z.string().min(3),
        goal: z.string().min(3),
        tasks: z
          .array(
            z.object({
              title: z.string().min(3),
              description: z.string().min(3),
              priority: z.enum(priorityValues),
              estimate: z.enum(estimateValues),
              status: z.enum(taskStatusValues).default("todo"),
            }),
          )
          .min(1),
      }),
    )
    .min(1),
  risks: z
    .array(
      z.object({
        title: z.string().min(3),
        impact: z.string().min(3),
        mitigation: z.string().min(3),
      }),
    )
    .default([]),
  nextBestStep: z.string().min(3),
});
