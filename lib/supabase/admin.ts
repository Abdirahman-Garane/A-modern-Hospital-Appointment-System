import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Service-role client. Used ONLY inside Server Actions for operations the
 * anon-key client cannot perform (creating/deleting auth users). Never used
 * for reading or mutating application tables.
 */
export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}
