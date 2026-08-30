import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { GetSupabasePublicEnvironment } from "@/core/addons/supabase/SupabaseEnvironment";
import { WxtSupabaseAuthStorage } from "@/core/addons/supabase/auth/WxtSupabaseAuthStorage";
import type { Database } from "@/core/addons/supabase/generated/Database.types";

let ExtensionClient: SupabaseClient<Database> | null = null;

export function GetSupabaseExtensionClient(): SupabaseClient<Database>
{
    if(ExtensionClient === null)
    {
        const Environment = GetSupabasePublicEnvironment();
        ExtensionClient = createClient<Database>(
            Environment.Url,
            Environment.PublishableKey,
            {
                auth: {
                    storage: new WxtSupabaseAuthStorage(),
                    autoRefreshToken: true,
                    persistSession: true,
                    detectSessionInUrl: false,
                },
            },
        );
    }

    return ExtensionClient;
}

