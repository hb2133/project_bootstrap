export interface SupabasePublicEnvironment
{
    Url: string;
    PublishableKey: string;
}

export function IsSupabaseConfigured(): boolean
{
    return (
        (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").length > 0
        && (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "").length > 0
    );
}

export function GetSupabasePublicEnvironment(): SupabasePublicEnvironment
{
    const Url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
    const PublishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

    if(Url.length === 0 || PublishableKey.length === 0)
    {
        throw new Error(
            "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY are required.",
        );
    }

    return {
        Url,
        PublishableKey,
    };
}

