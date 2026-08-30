export
{
    ConfigureSupabaseEnvironment,
    GetSupabasePublicEnvironment,
    IsSupabaseConfigured,
} from "@/core/addons/supabase/SupabaseEnvironment";
export { SupabaseError, ToSupabaseError } from "@/core/addons/supabase/SupabaseError";
export
{
    GetSupabaseRendererClient,
    type SupabaseAuthStorage,
} from "@/core/addons/supabase/SupabaseRendererClient";
export
{
    SupabaseAuthGateway,
    type SupabaseAuthIdentity,
} from "@/core/addons/supabase/auth/SupabaseAuthGateway";
export type { Database, Json } from "@/core/addons/supabase/generated/Database.types";

