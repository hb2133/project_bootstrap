import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { GetSupabasePublicEnvironment } from "@/core/addons/supabase/SupabaseEnvironment";
import type { Database } from "@/core/addons/supabase/generated/Database.types";

export interface SupabaseAuthStorage
{
    getItem(Key: string): string | null | Promise<string | null>;
    setItem(Key: string, Value: string): void | Promise<void>;
    removeItem(Key: string): void | Promise<void>;
}

let RendererClient: SupabaseClient<Database> | null = null;

function GetDefaultRendererStorage(): SupabaseAuthStorage | undefined
{
    if(typeof window === "undefined")
    {
        return undefined;
    }

    return window.localStorage;
}

export function GetSupabaseRendererClient(
    Storage: SupabaseAuthStorage | undefined = GetDefaultRendererStorage(),
): SupabaseClient<Database>
{
    if(RendererClient === null)
    {
        const Environment = GetSupabasePublicEnvironment();
        RendererClient = createClient<Database>(
            Environment.Url,
            Environment.PublishableKey,
            {
                auth: {
                    storage: Storage,
                    autoRefreshToken: Storage !== undefined,
                    persistSession: Storage !== undefined,
                    detectSessionInUrl: false,
                },
            },
        );
    }

    return RendererClient;
}

