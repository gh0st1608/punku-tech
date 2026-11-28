import type { ExecutionDetails, ExecutionRecord } from "@aief/contracts";
import type { AppEnvironment } from "../src/config/app-environment";
import type { OpenCodeGateway } from "../src/modules/opencode/application/opencode.gateway";
import type { ExecutionsRepository } from "../src/modules/executions/application/executions.repository";
import { ExecutionsService } from "../src/modules/executions/application/executions.service";

const execution: ExecutionDetails = {
  id: "execution-1",
  name: "Read-only repository overview",
  requirement: "Summarize the backend and frontend without changing files.",
  status: "CREATED",
  budgetUsd: 0.5,
  workspaceBranch: null,
  startedAt: null,
  finishedAt: null,
  createdAt: "2026-11-28T00:00:00.000Z",
  tasks: [],
  events: [],
};

const environment: AppEnvironment = {
  apiPort: 3000,
  databaseUrl: "postgresql://localhost:5432/aief",
  corsOrigins: [],
  defaultExecutionBudgetUsd: null,
  opencodeBaseUrl: "http://127.0.0.1:4096",
  opencodePassword: null,
  opencodeRequiredVersion: "2.4.2",
  opencodeWorkspaceRoot: "C:/workspace",
  opencodeWorktreeRoot: "C:/worktrees",
  modelTariffs: [],
};

describe("ExecutionsService planning", () => {
  it("limits planner choices to task agents supported by the execution contract", async () => {
    const repository = {
      findDetails: jest.fn().mockResolvedValue(execution),
      beginPlanningIfCreated: jest.fn().mockResolvedValue(execution as ExecutionRecord),
      persistPlan: jest.fn().mockResolvedValue({ ...execution, status: "PLANNED" }),
      failPlanningIfActive: jest.fn().mockResolvedValue(undefined),
    } as unknown as ExecutionsRepository;
    const openCode = {
      health: jest
        .fn()
        .mockResolvedValue({ status: "ready", version: "2.4.2", requiredVersion: "2.4.2" }),
      defaultModel: jest.fn().mockResolvedValue({ id: "gpt-6-luna", providerID: "openai" }),
      listAgents: jest.fn().mockResolvedValue([
        { id: "orchestrator", name: "Orchestrator", description: null, mode: "primary" },
        { id: "backend", name: "Backend", description: null, mode: "subagent" },
        { id: "documentation", name: "Documentation", description: null, mode: "subagent" },
        { id: "explore", name: "Explore", description: null, mode: "subagent" },
        { id: "build", name: "Build", description: null, mode: "subagent" },
      ]),
      createSession: jest
        .fn()
        .mockResolvedValue({ id: "session-1", title: "Plan", agentId: "orchestrator" }),
      generate: jest
        .fn()
        .mockResolvedValueOnce("The requested summary is ready.")
        .mockResolvedValueOnce(
          JSON.stringify({
            tasks: [
              {
                key: "T1",
                agentId: "documentation",
                title: "Summarize repository structure",
                description: "Inspect the repository and report the relevant source paths.",
                acceptanceCriteria: ["The summary cites backend and frontend source paths."],
                dependsOn: [],
              },
            ],
          }),
        ),
    } as unknown as OpenCodeGateway;
    const service = new ExecutionsService(repository, environment, openCode, {} as never);

    await service.plan(execution.id);

    const prompt = jest.mocked(openCode.generate).mock.calls[0][1];
    expect(prompt).toContain(
      "For task agentId, choose only from this exact list: backend, documentation.",
    );
    expect(prompt).not.toContain("explore");
    expect(prompt).not.toContain("build");
    expect(openCode.generate).toHaveBeenCalledTimes(2);
    expect(jest.mocked(openCode.generate).mock.calls[1][1]).toContain(
      "The previous response did not satisfy the required plan contract.",
    );
    expect(openCode.createSession).toHaveBeenCalledWith({
      title: `Plan: ${execution.name}`,
      agentId: "orchestrator",
      model: { id: "gpt-6-luna", providerID: "openai" },
    });
    expect(repository.persistPlan).toHaveBeenCalledWith(
      execution.id,
      [
        expect.objectContaining({
          agentId: "documentation",
          sequence: 0,
          dependsOn: [],
        }),
      ],
      "session-1",
    );
  });
});
