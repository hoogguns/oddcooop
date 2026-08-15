/**
 * Diagnostic utility function to verify Neon database connectivity
 * by executing a SELECT 1 query via the API layer and logging the result to the console.
 */
export async function verifyNeonConnection(): Promise<{
  connected: boolean;
  queryResult: number | null;
  latencyMs?: number;
  message?: string;
  error?: string;
  reason?: string;
}> {
  console.log('🔍 [Neon DB Diagnostic] Initiating database connectivity check (SELECT 1 query)...');
  try {
    const response = await fetch('/api/diagnostics/db-test');
    if (!response.ok) {
      throw new Error(`HTTP error ${response.status}: ${response.statusText}`);
    }
    const data = await response.json();
    if (data.connected && data.queryResult === 1) {
      console.log(`✅ [Neon DB Diagnostic] SUCCESS: Connected to Neon PostgreSQL! SELECT 1 query returned:`, data.queryResult, `(latency: ${data.latencyMs ?? 0}ms)`);
      console.log(`ℹ️ [Neon DB Diagnostic] Status message: ${data.message}`);
    } else if (data.reason === 'DATABASE_URL_NOT_SET' || data.reason === 'PLACEHOLDER_DATABASE_URL') {
      console.warn(`⚠️ [Neon DB Diagnostic] UNPERSISTED FALLBACK MODE: ${data.message}`);
      console.warn(`ℹ️ [Neon DB Diagnostic] Reason code: ${data.reason}. Persistent data operations will return null/in-memory state until a valid DATABASE_URL is supplied.`);
    } else {
      console.error(`❌ [Neon DB Diagnostic] FAILED: SELECT 1 query returned unexpected status:`, data);
      if (data.error) {
        console.error(`❌ [Neon DB Diagnostic] Error details:`, data.error);
      }
    }
    return data;
  } catch (err: any) {
    console.error(`❌ [Neon DB Diagnostic] ERROR executing diagnostic API call:`, err?.message || err);
    return {
      connected: false,
      queryResult: null,
      error: err?.message || String(err),
      message: 'Failed to reach database diagnostic endpoint'
    };
  }
}
