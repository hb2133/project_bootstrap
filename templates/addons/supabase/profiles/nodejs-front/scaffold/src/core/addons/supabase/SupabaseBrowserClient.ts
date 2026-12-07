import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

import { GetSupabasePublicEnvironment } from "@/core/addons/supabase/SupabaseEnvironment";
import type { Database } from "@/core/addons/supabase/generated/Database.types";

let BrowserClient: SupabaseClient<Database> | null = null;

export function GetSupabaseBrowserClient(): SupabaseClient<Database>
{
    if(BrowserClient === null)
    {
        const Environment = GetSupabasePublicEnvironment();
        BrowserClient = createBrowserClient<Database>(
            Environment.Url,
            Environment.PublishableKey,
        );
    }

    return BrowserClient;
}

