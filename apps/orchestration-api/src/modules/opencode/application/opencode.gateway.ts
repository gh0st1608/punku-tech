import type { AgentId } from "@aief/contracts";

export const OPENCODE_GATEWAY = Symbol("OPENCODE_GATEWAY");

export type OpenCodeHealth = {
  status: "ready" | "incompatible" | "unavailable";
  version: string | null;
  requiredVersion: string;
};

export type OpenCodeAgent = {
  id: string;
  name: string;
  description: string | null;
  mode: string;
};

export type OpenCodeModel = { id: string; providerID: string };

export type OpenCodeSession = {
  id: string;
  title: string | null;
  agentId: string | null;
};

export type OpenCodeAssistantResult = {
  finish: string | null;
  summary: string | null;
  artifactPaths: string[];
};

export type OpenCodeSessionEvent = {
  id: string;
  type: string;
  createdAt: Date;
  sessionId: string;
  usage?: {
    messageId: string;
    inputTokens: number | null;
    outputTokens: number | null;
    reasoningTokens: number | null;
    cacheReadTokens: number | null;
    cacheWriteTokens: number | null;
    reportedCostUsd: number | null;
    provider: string | null;
    model: string | null;
    estimatedCostUsd: number | null;
    rateVersion: string | null;
  };
};

export interface OpenCodeGateway {
  health(): Promise<OpenCodeHealth>;
  listAgents(directory?: string): Promise<OpenCodeAgent[]>;
  defaultModel(directory?: string): Promise<OpenCodeModel | null>;
  createSession(input: {
    title: string;
    agentId: AgentId;
    directory?: string;
    model?: OpenCodeModel | null;
  }): Promise<OpenCodeSession>;
  generate(sessionId: string, prompt: string): Promise<string>;
  prompt(sessionId: string, prompt: string): Promise<void>;
  hasPrompt(sessionId: string, prompt: string): Promise<boolean>;
  wait(sessionId: string): Promise<void>;
  interrupt(sessionId: string): Promise<boolean>;
  latestAssistantResult(sessionId: string): Promise<OpenCodeAssistantResult | null>;
  assistantMessageModel?(
    sessionId: string,
    messageId: string,
  ): Promise<{ provider: string; model: string } | null>;
  subscribeSessionEvents(signal: AbortSignal): AsyncIterable<OpenCodeSessionEvent>;
}
