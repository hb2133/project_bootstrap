export interface SupabasePublicEnvironment
{
    Url: string;
    PublishableKey: string;
}

interface WxtSupabaseImportMeta
{
    env: {
        WXT_SUPABASE_URL?: string;
        WXT_SUPABASE_PUBLISHABLE_KEY?: string;
    };
}

function GetWxtEnvironmentVariables(): WxtSupabaseImportMeta["env"]
{
    return (import.meta as unknown as WxtSupabaseImportMeta).env;
}

export function IsSupabaseConfigured(): boolean
{
    const EnvironmentVariables = GetWxtEnvironmentVariables();
    return (
        (EnvironmentVariables.WXT_SUPABASE_URL ?? "").length > 0
        && (EnvironmentVariables.WXT_SUPABASE_PUBLISHABLE_KEY ?? "").length > 0
    );
}

export function GetSupabasePublicEnvironment(): SupabasePublicEnvironment
{
    const EnvironmentVariables = GetWxtEnvironmentVariables();
    const Url = EnvironmentVariables.WXT_SUPABASE_URL ?? "";
    const PublishableKey = EnvironmentVariables.WXT_SUPABASE_PUBLISHABLE_KEY ?? "";

    if(Url.length === 0 || PublishableKey.length === 0)
    {
        throw new Error(
            "WXT_SUPABASE_URL and WXT_SUPABASE_PUBLISHABLE_KEY are required.",
        );
    }

    return {
        Url,
        PublishableKey,
    };
}
