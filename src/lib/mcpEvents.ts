/**
 * Browser-session MCP request log for the homepage observability showcase.
 *
 * Privacy: only minimal, non-sensitive metadata is recorded — the JSON-RPC
 * method, the tool name for `tools/call`, the outcome, the measured duration
 * and the local timestamp. Arguments, prompts, responses and error text are
 * never recorded. The log lives in memory for the current tab session only;
 * it is never persisted and never sent anywhere.
 *
 * Safety: recording is best-effort and can never change MCP request handling.
 * The wrapped request is awaited exactly once and its error is rethrown
 * untouched; recorder or subscriber failures are swallowed.
 */

export interface McpRequestEvent {
  id: number;
  /** JSON-RPC method, e.g. "initialize", "tools/list", "tools/call". */
  method: string;
  /** Tool name, only for tools/call events. */
  tool?: string;
  ok: boolean;
  durationMs: number;
  /** Epoch milliseconds at request start. */
  at: number;
}

/** Ring-buffer bound — the log never grows beyond this. */
export const MCP_EVENT_LIMIT = 40;

let events: McpRequestEvent[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

function clock(): number {
  return typeof performance !== "undefined" && typeof performance.now === "function"
    ? performance.now()
    : Date.now();
}

function emit(): void {
  for (const listener of listeners) {
    try {
      listener();
    } catch {
      // A listener must never break an MCP request or another listener.
    }
  }
}

/** Current session events, oldest first. Never undefined. */
export function getMcpEvents(): readonly McpRequestEvent[] {
  return events;
}

/** Subscribe to log changes; returns an unsubscribe function. */
export function subscribeMcpEvents(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Clears the log (tests and explicit resets). */
export function clearMcpEvents(): void {
  events = [];
  emit();
}

/** Records one completed or failed MCP request. Never throws. */
export function recordMcpEvent(event: Omit<McpRequestEvent, "id">): void {
  try {
    events = [...events.slice(-(MCP_EVENT_LIMIT - 1)), { ...event, id: nextId++ }];
    emit();
  } catch {
    // Recording is observability, not correctness — swallow.
  }
}

/**
 * Wraps one MCP request so its metadata is logged without changing behaviour.
 * `toolName` is only meaningful for `tools/call`.
 */
export async function trackMcpRequest<T>(
  method: string,
  toolName: string | undefined,
  run: () => Promise<T>,
): Promise<T> {
  const at = Date.now();
  const start = clock();
  try {
    const result = await run();
    recordMcpEvent({ method, tool: toolName, ok: true, durationMs: clock() - start, at });
    return result;
  } catch (error) {
    recordMcpEvent({ method, tool: toolName, ok: false, durationMs: clock() - start, at });
    throw error;
  }
}
