import Addons from '@/assets/text_data/json_data/addons.json';
import { ReadEngineDataOverride } from '@/core/infra/EngineOverride';
import type { AddonConfig, AddonProfileConfig } from '@/managers/data/addon/AddonDataTypes';
import { AddonInfo } from '@/managers/data/addon/AddonInfo';
import { JsonDataManager } from '@/managers/data/JsonDataManager';
import type { GenerationContext } from '@/managers/generation_manager/GenerationManagerTypes';

// 애드온 데이터(addons.json)를 맡는다. 키가 애드온 이름이고, 값에 타입별 구성이 중첩되어 붙는 묶음 데이터다.
// 원본 말고, 빠진 값을 채우고 타입별 구성을 찾기 쉽게 한 정보(AddonInfo)를 가공해 함께 들고 있다.
export class AddonDataManager extends JsonDataManager<AddonConfig>
{
    // 실행 문맥의 타입에 그 애드온을 넣을 때의 구성. 애드온이 데이터에 없거나 그 타입에 넣을 수 없으면 null.
    public static ProfileOf(Context: GenerationContext, Addon: string): AddonProfileConfig | null
    {
        return AddonDataManager.GetInstance().FindInfo(Addon)?.FindProfile(Context.Request.ProjectType) ?? null;
    }

    protected readonly DataName = 'addons';

    private LoadedInfos: Map<string, AddonInfo> | null = null;

    // 데이터 파일에 적힌 순서다.
    public get Infos(): AddonInfo[]
    {
        return Array.from(this.InfosByKey.values());
    }

    // 없으면 null.
    public FindInfo(Key: string): AddonInfo | null
    {
        return this.InfosByKey.get(Key) ?? null;
    }

    // 없으면 멈춘다. 있는지 이미 확인한 애드온에 쓴다.
    public GetInfo(Key: string): AddonInfo
    {
        // 없는 키면 바탕 클래스가 어느 데이터의 어느 키인지 알리며 멈춘다.
        this.Get(Key);

        return this.InfosByKey.get(Key) as AddonInfo;
    }

    // 엔진 폴더를 바꿔 실행했고 그 폴더에 같은 이름의 데이터 파일이 있으면 그것이 먼저다.
    protected ReadSource(): Record<string, AddonConfig>
    {
        return ReadEngineDataOverride<AddonConfig>(this.DataName) ?? Addons;
    }

    private get InfosByKey(): Map<string, AddonInfo>
    {
        if (this.LoadedInfos == null)
        {
            this.LoadedInfos = new Map(this.Keys.map((Key) => [Key, new AddonInfo(Key, this.Get(Key))]));
        }

        return this.LoadedInfos;
    }
}
