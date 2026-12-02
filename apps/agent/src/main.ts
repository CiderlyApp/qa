/**
 * TCAC Workspace Agent.
 */
const bootstrap = async (): Promise<void> => {
  const agentId = process.env.AGENT_ID ?? 'agent-local-dev';
  console.log(`[CaseFlow Agent] Initialized with ID: ${agentId}`);
};

bootstrap().catch((err: unknown) => {
  console.error('[CaseFlow Agent] Startup error:', err);
  process.exit(1);
});