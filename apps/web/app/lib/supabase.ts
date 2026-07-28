import { createClient } from "@supabase/supabase-js";

// Server-only client using the service-role key. Never import this from a
// client component — it must only run inside route handlers.
export function getSupabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !key) {
    throw new Error("SUPABASE_URL / SUPABASE_SERVICE_KEY are not set");
  }
  return createClient(url, key, { auth: { persistSession: false } });
}
