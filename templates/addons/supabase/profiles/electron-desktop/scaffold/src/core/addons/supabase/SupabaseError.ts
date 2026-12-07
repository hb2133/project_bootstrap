function ReadStringProperty(Value: unknown, PropertyName: string): string | null
{
    if(typeof Value !== "object" || Value === null || PropertyName in Value === false)
    {
        return null;
    }

    const PropertyValue = (Value as Record<string, unknown>)[PropertyName];
    return typeof PropertyValue === "string" ? PropertyValue : null;
}

export class SupabaseError extends Error
{
    public readonly Operation: string;
    public readonly Code: string | null;
    public readonly OriginalValue: unknown;

    public constructor(
        Operation: string,
        Message: string,
        Code: string | null,
        OriginalValue: unknown,
    )
    {
        super(`[${Operation}] ${Message}`);
        this.name = "SupabaseError";
        this.Operation = Operation;
        this.Code = Code;
        this.OriginalValue = OriginalValue;
    }
}

export function ToSupabaseError(Operation: string, Value: unknown): SupabaseError
{
    if(Value instanceof SupabaseError)
    {
        return Value;
    }

    const Message = Value instanceof Error
        ? Value.message
        : ReadStringProperty(Value, "message") ?? "Unknown Supabase error.";
    const Code = ReadStringProperty(Value, "code");

    return new SupabaseError(Operation, Message, Code, Value);
}

