import semver from 'semver';
import { Manager } from '@/managers/Manager';
import { ManagerType } from '@/managers/ManagerTypes';
import type { NodeEngineRange } from '@/managers/node_requirement_manager/NodeRequirementManagerTypes';

// Node.js가 맞춰야 하는 버전 조건. 설치될 패키지가 요구하는 범위를 읽고, 어떤 버전이 그 범위를 만족하는지 가린다.
// 범위를 알아 오는 일(npm 레지스트리에 묻기)은 ToolInstallManager가 한다. 여기서는 받은 값으로 판단만 한다.
export class NodeRequirementManager extends Manager
{
    public readonly Type = ManagerType.Rule;

    // JSON으로 적힌 줄들에서 범위를 읽는다. 범위로 읽히는 줄이 없으면 null.
    // 범위가 아닌 값이 섞여 있어도, 범위로 읽히는 줄만 고른다.
    public ParseEngineRange(Lines: string[]): string | null
    {
        for (const Line of Lines)
        {
            try
            {
                const Value: unknown = JSON.parse(Line.trim());

                if (typeof Value === 'string' && Value.trim() !== '' && semver.validRange(Value) != null)
                {
                    return Value;
                }
            }
            catch
            {
                // JSON이 아닌 줄은 건너뛴다.
            }
        }

        return null;
    }

    // 이 버전을 받아들이지 않는 범위.
    public FindUnsatisfiedRanges(Version: string, Ranges: NodeEngineRange[]): NodeEngineRange[]
    {
        return Ranges.filter((Item) => semver.satisfies(Version, Item.Range) === false);
    }

    // AtLeast 이상이면서 모든 범위를 만족하는 가장 낮은 버전. 없으면 null.
    // 범위의 경계("22.13.0 이상" 같은 값)만 후보로 본다. 가장 낮은 답은 언제나 어떤 범위의 아래쪽 경계다.
    public FindLowestSatisfyingVersion(Ranges: NodeEngineRange[], AtLeast: string): string | null
    {
        const Candidates = new Set<string>([AtLeast]);

        Ranges.forEach((Item) =>
        {
            new semver.Range(Item.Range).set.forEach((Comparators) =>
            {
                Comparators.forEach((Comparator) =>
                {
                    if (Comparator.operator === '>=' || Comparator.operator === '')
                    {
                        Candidates.add(Comparator.semver.version);
                    }
                    else if (Comparator.operator === '>')
                    {
                        // "20 초과"의 경계는 그 바로 다음 버전이다.
                        Candidates.add(semver.inc(Comparator.semver.version, 'patch') ?? Comparator.semver.version);
                    }
                });
            });
        });

        return Array.from(Candidates)
            .filter((Candidate) => semver.valid(Candidate) != null && semver.gte(Candidate, AtLeast))
            .sort(semver.compare)
            .find((Candidate) => this.FindUnsatisfiedRanges(Candidate, Ranges).length === 0) ?? null;
    }

    // 로그와 명령 출력에 쓰는 한 줄. 예: "wxt >=22, eslint ^20.19.0 || ^22.13.0 || >=24".
    public FormatNodeEngineRanges(Ranges: NodeEngineRange[]): string
    {
        return Ranges.map((Item) => `${Item.Package} ${Item.Range}`).join(', ');
    }
}
