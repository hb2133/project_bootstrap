import { isAuthSessionMissingError, type SupabaseClient } from "@supabase/supabase-js";

import { ToSupabaseError } from "@/core/addons/supabase/SupabaseError";
import type { Database } from "@/core/addons/supabase/generated/Database.types";

export interface SupabaseAuthIdentity
{
    Id: string;
    Email: string | null;
}

export class SupabaseAuthGateway
{
    private readonly Client: SupabaseClient<Database>;

    public constructor(Client: SupabaseClient<Database>)
    {
        this.Client = Client;
    }

    public async GetCurrentIdentity(): Promise<SupabaseAuthIdentity | null>
    {
        const { data, error } = await this.Client.auth.getUser();
        // 로그인하지 않은 상태는 오류가 아니라 사용자가 없는 것이다. supabase-js는 이때 세션이 없다는 오류를 돌려준다.
        if(error !== null && isAuthSessionMissingError(error))
        {
            return null;
        }

        if(error !== null)
        {
            throw ToSupabaseError("Auth.GetCurrentIdentity", error);
        }

        if(data.user === null)
        {
            return null;
        }

        return {
            Id: data.user.id,
            Email: data.user.email ?? null,
        };
    }

    public async SignOut(): Promise<void>
    {
        const { error } = await this.Client.auth.signOut();
        if(error !== null)
        {
            throw ToSupabaseError("Auth.SignOut", error);
        }
    }
}

