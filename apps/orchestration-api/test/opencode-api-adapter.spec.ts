import type { AppEnvironment } from "../src/config/app-environment";
import { OpenCodeApiAdapter } from "../src/modules/opencode/infrastructure/opencode-api.adapter";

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

describe("OpenCodeApiAdapter", () => {
  afterEach(() => jest.restoreAllMocks());

  it("unwraps the session envelope returned by OpenCode", async () => {
    jest.spyOn(global, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          data: { id: "ses_test", title: "Plan", agent: "orchestrator" },
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const adapter = new OpenCodeApiAdapter(environment);
    await expect(
      adapter.createSession({
        title: "Plan",
        agentId: "orchestrator",
        model: { id: "gpt-6-luna", providerID: "openai" },
      }),
    ).resolves.toEqual({ id: "ses_test", title: "Plan", agentId: "orchestrator" });

    const requestInit = jest.mocked(global.fetch).mock.calls[0][1];
    expect(JSON.parse(String(requestInit?.body))).toMatchObject({
      model: { id: "gpt-6-luna", providerID: "openai" },
    });
  });

  it("reads the configured default model from OpenCode", async () => {
    jest
      .spyOn(global, "fetch")
      .mockResolvedValue(
        new Response(JSON.stringify({ data: { id: "gpt-6-luna", providerID: "openai" } }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      );

    const adapter = new OpenCodeApiAdapter(environment);
    await expect(adapter.defaultModel()).resolves.toEqual({
      id: "gpt-6-luna",
      providerID: "openai",
    });
  });

  it("unwraps generated text from the OpenCode response envelope", async () => {
    const timeoutSpy = jest.spyOn(AbortSignal, "timeout");
    jest
      .spyOn(global, "fetch")
      .mockResolvedValue(
        new Response(JSON.stringify({ data: { text: '{"tasks":[]}', tokens: {}, cost: 0 } }), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      );

    const adapter = new OpenCodeApiAdapter(environment);
    await expect(adapter.generate("ses_test", "Create a plan")).resolves.toBe('{"tasks":[]}');
    expect(timeoutSpy).toHaveBeenCalledWith(120_000);
  });
});
