import { browser } from "wxt/browser";

export class WxtSupabaseAuthStorage
{
    public async getItem(Key: string): Promise<string | null>
    {
        const StoredValues = await browser.storage.local.get(Key);
        const StoredValue: unknown = StoredValues[Key];
        return typeof StoredValue === "string" ? StoredValue : null;
    }

    public async setItem(Key: string, Value: string): Promise<void>
    {
        await browser.storage.local.set({ [Key]: Value });
    }

    public async removeItem(Key: string): Promise<void>
    {
        await browser.storage.local.remove(Key);
    }
}

