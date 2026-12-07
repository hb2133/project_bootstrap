import type { AddonConfig, AddonProfileConfig } from '@/managers/data/addon/AddonDataTypes';

// 애드온 하나의 정보. 키는 애드온 이름(supabase 등)이다.
export class AddonInfo
{
    public readonly Key: string;
    // 사람이 읽는 이름. 데이터에 없으면 애드온 이름.
    public readonly Label: string;
    // 한 줄 설명. 데이터에 없으면 null.
    public readonly Summary: string | null;
    // 이 애드온을 넣을 수 있는 타입. 데이터 파일에 적힌 순서다.
    public readonly ProjectTypes: string[];
    // 타입마다 다른 구성. 데이터 파일의 모양 그대로 둔다.
    private readonly ProfilesByType = new Map<string, AddonProfileConfig>();

    public constructor(Key: string, Source: AddonConfig)
    {
        this.Key = Key;
        this.Label = Source.label ?? Key;
        this.Summary = Source.summary ?? null;
        this.ProjectTypes = Object.keys(Source.profiles ?? {});
        Object.entries(Source.profiles ?? {}).forEach(([projectType, profile]) => this.ProfilesByType.set(projectType, profile));
    }

    // 그 타입에 넣을 때의 구성. 넣을 수 없는 타입이면 null.
    public FindProfile(ProjectType: string): AddonProfileConfig | null
    {
        return this.ProfilesByType.get(ProjectType) ?? null;
    }
}
