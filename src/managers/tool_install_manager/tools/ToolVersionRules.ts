import type { ToolMessage } from '@/define/MessageTypes';
import { NodeRequirementManager } from '@/managers/node_requirement_manager/NodeRequirementManager';
import type { NodeEngineRange, NodeRequirement } from '@/managers/node_requirement_manager/NodeRequirementManagerTypes';

// 도구의 버전을 읽고 견주는 규칙. 이 PC를 들여다보지 않는다. 받은 값으로 판단만 한다.
// 판정의 까닭은 문장이 아니라 값(ToolMessage)으로 돌려준다.

export type SemanticVersion = [number, number, number];

const SemanticVersionPattern = /(?:^|\s)v?(\d+)\.(\d+)\.(\d+)(?:[-+\s]|$)/;

export function ParseSemanticVersion(Value: string): SemanticVersion | null
{
    const Match = SemanticVersionPattern.exec(Value.trim());

    return Match == null ? null : [Number(Match[1]), Number(Match[2]), Number(Match[3])];
}

// 버전 출력에서 보여 줄 버전 숫자만 꺼낸다 (예: "git version 2.55.0.windows.3" → "2.55.0"). 없으면 null.
// 판정에는 쓰지 않는다. 판정은 ParseSemanticVersion으로 한다.
export function FindVersionText(Output: string | null): string | null
{
    if (Output == null)
    {
        return null;
    }

    const Match = /(\d+\.\d+\.\d+)/.exec(Output);

    if (Match == null)
    {
        return null;
    }

    return Match[1];
}

function FormatVersion(Version: SemanticVersion): string
{
    return Version.join('.');
}

function IsOlder(Installed: SemanticVersion, Required: SemanticVersion): boolean
{
    for (let Index = 0; Index < 3; Index += 1)
    {
        if (Installed[Index] !== Required[Index])
        {
            return Installed[Index] < Required[Index];
        }
    }

    return false;
}

// `--version` 출력이 최소 버전을 만족하는지 본다. 문제가 없으면 null.
export function DescribeVersionIssue(VersionOutput: string | null, Required: SemanticVersion): ToolMessage | null
{
    const Installed = VersionOutput == null ? null : ParseSemanticVersion(VersionOutput);

    if (Installed == null)
    {
        return { Key: 'VersionUnread', Required: FormatVersion(Required) };
    }

    if (IsOlder(Installed, Required))
    {
        return { Key: 'VersionTooOld', Current: FormatVersion(Installed), Required: FormatVersion(Required), Packages: [] };
    }

    return null;
}

// 낮은 버전이 "깔려 있는" 경우만 true. 버전을 읽지 못했으면 깔려 있다고 볼 수 없으므로 false다.
// 이 값이 true면 설치가 아니라 업그레이드를 시도하므로, 없는 것을 업그레이드하려다 실패하지 않게 구분한다.
export function IsInstalledButOlder(VersionOutput: string | null, Required: SemanticVersion): boolean
{
    const Installed = VersionOutput == null ? null : ParseSemanticVersion(VersionOutput);

    return Installed != null && IsOlder(Installed, Required);
}

// 조사해 둔 가장 낮은 버전(타입 데이터의 node_minimum)도 범위 하나로 보고 함께 판정한다. 이름이 비어 있는 것이 그 값이다.
function ListEffectiveRanges(Requirement: NodeRequirement): NodeEngineRange[]
{
    return Requirement.Minimum == null
        ? Requirement.Ranges
        : [...Requirement.Ranges, { Package: '', Range: `>=${Requirement.Minimum}` }];
}

export function HasNodeRequirement(Requirement: NodeRequirement | null | undefined): Requirement is NodeRequirement
{
    return Requirement != null && ListEffectiveRanges(Requirement).length > 0;
}

// 설치된 Node.js가 요구 조건을 만족하는지 본다. 문제가 없으면 null.
// 조건은 "22 이상"처럼 하나가 아니라 "20.19 이상의 20, 22.13 이상의 22, 또는 24 이상"처럼 여러 구간일 수 있다.
// 그래서 지금 버전보다 높으면서 모두를 만족하는 가장 낮은 버전을 찾아 "필요 … 이상"으로 알린다.
export function DescribeNodeRequirementIssue(VersionOutput: string | null, Requirement: NodeRequirement): ToolMessage | null
{
    const Ranges = ListEffectiveRanges(Requirement);
    const Installed = VersionOutput == null ? null : ParseSemanticVersion(VersionOutput);

    if (Installed == null)
    {
        return { Key: 'VersionUnread', Required: NodeRequirementManager.GetInstance().FindLowestSatisfyingVersion(Ranges, '0.0.0') };
    }

    const Current = FormatVersion(Installed);
    const Unsatisfied = NodeRequirementManager.GetInstance().FindUnsatisfiedRanges(Current, Ranges);

    if (Unsatisfied.length === 0)
    {
        return null;
    }

    const Lowest = NodeRequirementManager.GetInstance().FindLowestSatisfyingVersion(Ranges, Current);
    const Names = Unsatisfied.map((Item) => Item.Package).filter((Name) => Name !== '');

    if (Lowest == null)
    {
        return { Key: 'VersionNoMatch', Current, Ranges: Unsatisfied.map((Item) => `${Item.Package} ${Item.Range}`.trim()) };
    }

    return { Key: 'VersionTooOld', Current, Required: Lowest, Packages: Names };
}

// Node.js가 깔려 있지만 요구 조건에 맞지 않는 경우만 true. 버전을 읽지 못했으면 false다 (IsInstalledButOlder와 같은 뜻).
export function IsNodeInstalledButUnsupported(VersionOutput: string | null, Requirement: NodeRequirement): boolean
{
    const Installed = VersionOutput == null ? null : ParseSemanticVersion(VersionOutput);

    return Installed != null && NodeRequirementManager.GetInstance().FindUnsatisfiedRanges(FormatVersion(Installed), ListEffectiveRanges(Requirement)).length > 0;
}
