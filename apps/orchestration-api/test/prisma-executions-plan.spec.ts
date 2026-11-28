import type { PrismaService } from "../src/modules/prisma/prisma.service";
import { PrismaExecutionsRepository } from "../src/modules/executions/infrastructure/prisma-executions.repository";

describe("execution plan persistence", () => {
  it("allows room for transient connection-pool contention", async () => {
    const now = new Date("2026-11-28T00:00:00.000Z");
    const tx = {
      execution: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
        findUniqueOrThrow: jest.fn().mockResolvedValue({
          id: "execution-1",
          name: "Plan",
          requirement: "Requirement",
          status: "PLANNED",
          budgetUsd: null,
          workspaceBranch: null,
          startedAt: null,
          finishedAt: null,
          createdAt: now,
          tasks: [
            {
              id: "task-1",
              sequence: 0,
              agentId: "documentation",
              title: "Summarize repository",
              description: "Read paths and provide a concise summary.",
              acceptanceCriteria: ["Cite source paths"],
              status: "PENDING",
              dependsOn: [],
              sessionId: null,
              summary: null,
              artifactPaths: [],
              startedAt: null,
              finishedAt: null,
            },
          ],
          events: [],
        }),
      },
      task: { createMany: jest.fn().mockResolvedValue({ count: 1 }) },
      event: { create: jest.fn().mockResolvedValue({}) },
    };
    const transaction = jest.fn(async (callback: (value: typeof tx) => unknown) => callback(tx));
    const prisma = { $transaction: transaction } as unknown as PrismaService;
    const repository = new PrismaExecutionsRepository(prisma);

    await repository.persistPlan(
      "execution-1",
      [
        {
          id: "task-1",
          sequence: 0,
          agentId: "documentation",
          title: "Summarize repository",
          description: "Read paths and provide a concise summary.",
          acceptanceCriteria: ["Cite source paths"],
          dependsOn: [],
        },
      ],
      "session-1",
    );

    expect(transaction).toHaveBeenCalledWith(expect.any(Function), {
      maxWait: 10_000,
      timeout: 15_000,
    });
  });
});
