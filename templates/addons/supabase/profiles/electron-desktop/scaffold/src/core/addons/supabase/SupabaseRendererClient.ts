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
let RendererStorage: SupabaseAuthStorage | undefined = undefined;

function GetDefaultRendererStorage(): SupabaseAuthStorage | undefined
{
    if(typeof window === "undefined")
    {
        return undefined;
    }

    return window.localStorage;
}

// The client is created once, on the first call. Pass a custom storage on that call.
// A later call with a different storage stops here instead of silently keeping the first one.
export function GetSupabaseRendererClient(
    Storage?: SupabaseAuthStorage,
): SupabaseClient<Database>
{
    if(RendererClient === null)
    {
        const Environment = GetSupabasePublicEnvironment();
        RendererStorage = Storage ?? GetDefaultRendererStorage();
        RendererClient = createClient<Database>(
            Environment.Url,
            Environment.PublishableKey,
            {
                auth: {
                    storage: RendererStorage,
                    autoRefreshToken: RendererStorage !== undefined,
                    persistSession: RendererStorage !== undefined,
                    detectSessionInUrl: false,
                },
            },
        );
    }
    else if(Storage !== undefined && Storage !== RendererStorage)
    {
        throw new Error("The Supabase client was already created with a different storage. Pass the storage on the first call.");
    }

    return RendererClient;
}

