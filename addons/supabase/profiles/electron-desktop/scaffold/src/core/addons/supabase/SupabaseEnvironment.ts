export interface SupabasePublicEnvironment
{
    Url: string;
    PublishableKey: string;
}

let ConfiguredEnvironment: SupabasePublicEnvironment | null = null;

export function ConfigureSupabaseEnvironment(
    Url: string,
    PublishableKey: string,
): SupabasePublicEnvironment
{
    if(Url.length === 0 || PublishableKey.length === 0)
    {
        throw new Error("Supabase URL and publishable key are required.");
    }

    ConfiguredEnvironment = {
        Url,
        PublishableKey,
    };
    return ConfiguredEnvironment;
}

export function IsSupabaseConfigured(): boolean
{
    return ConfiguredEnvironment !== null;
}

export function GetSupabasePublicEnvironment(): SupabasePublicEnvironment
{
    if(ConfiguredEnvironment === null)
    {
        throw new Error(
            "Call ConfigureSupabaseEnvironment before creating the Electron renderer client.",
        );
    }

    return ConfiguredEnvironment;
}

