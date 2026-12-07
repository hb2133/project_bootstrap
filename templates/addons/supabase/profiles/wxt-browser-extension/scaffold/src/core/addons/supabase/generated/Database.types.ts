// Placeholder only. Replace this file with `supabase gen types` after the schema is agreed and migrated.
export type Json =
    | string
    | number
    | boolean
    | null
    | { [Key: string]: Json | undefined }
    | Json[];

export interface Database
{
    public: {
        Tables: Record<string, never>;
        Views: Record<string, never>;
        Functions: Record<string, never>;
        Enums: Record<string, never>;
        CompositeTypes: Record<string, never>;
    };
}

