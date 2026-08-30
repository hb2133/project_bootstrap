import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { GetSupabasePublicEnvironment } from "@/core/addons/supabase/SupabaseEnvironment";
import type { Database } from "@/core/addons/supabase/generated/Database.types";

export async function CreateSupabaseServerClient()
{
    const Environment = GetSupabasePublicEnvironment();
    const CookieStore = await cookies();

    return createServerClient<Database>(
        Environment.Url,
        Environment.PublishableKey,
        {
            cookies: {
                getAll()
                {
                    return CookieStore.getAll();
                },
                setAll(CookiesToSet)
                {
                    try
                    {
                        CookiesToSet.forEach(({ name, value, options }) =>
                        {
                            CookieStore.set(name, value, options);
                        });
                    }
                    catch
                    {
                        // Server Components cannot always write cookies.
                        // Add a project-level proxy when Auth session refresh is required.
                    }
                },
            },
        },
    );
}

