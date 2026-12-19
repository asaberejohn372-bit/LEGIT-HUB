
import { createClient } from "@supabase/supabase-js";
import "expo-sqlite/localStorage/install";

const supabaseUrl = "https://hbphghcfujxoxldaxjmh.supabase.co";

const supabasePublishableKey =
  "sb_publishable_sZPIT76fLIksYOnIMNQ1fg_Fk__tzfc";

export const supabase = createClient(
  supabaseUrl,
  supabasePublishableKey,
  {
    auth: {
      storage: localStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);
