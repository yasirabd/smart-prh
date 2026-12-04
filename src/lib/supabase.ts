import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null | undefined;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

/** Browser Supabase client using the anon key only. Null when not configured. */
export function getSupabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  client =
    url && key
      ? createClient(url, key, {
          auth: { persistSession: false, autoRefreshToken: false },
          realtime: {
            // Notice a dead socket quickly so reconnects happen within seconds.
            heartbeatIntervalMs: 5_000,
            reconnectAfterMs: (tries: number) =>
              [1000, 2000, 3000, 5000][tries - 1] ?? 5000,
          },
        })
      : null;
  return client;
}
