// 만들기 전에, 설치될 패키지가 요구하는 Node.js 버전을 npm 레지스트리에 물어서 점검하는 부분.
// 요구 버전을 도구에 적어 두지 않으므로, 프레임워크가 요구 버전을 올려도 도구를 고칠 필요가 없다.
// 테스트는 레지스트리에 묻지 않는다. 답을 정해 둔 것을 끼우고(UseNodeRangeSource), Node.js도 버전을 정해 둔 것을 끼운다.
import assert from 'node:assert/strict';
import test from 'node:test';
import { SayMessage } from '@/core/localization/MessageTable';
import { Strings } from '@/core/localization/Strings';
import type { ToolMessage } from '@/define/MessageTypes';
import { AddonDataManager } from '@/managers/data/addon/AddonDataManager';
import { ProjectTypeDataManager } from '@/managers/data/project_type/ProjectTypeDataManager';
import { NodeRequirementManager } from '@/managers/node_requirement_manager/NodeRequirementManager';
import type { NodeEngineRange } from '@/managers/node_requirement_manager/NodeRequirementManagerTypes';
import { CatalogManager } from '@/managers/process_bridge/catalog_manager/CatalogManager';
import { ToolInstallManager } from '@/managers/tool_install_manager/ToolInstallManager';
import type { NodeRangeSource, ToolTarget } from '@/managers/tool_install_manager/ToolInstallManagerTypes';
import { NodeJs } from '@/managers/tool_install_manager/tools/NodeJs';
import type { ToolJudgement } from '@/managers/tool_install_manager/tools/RequiredTool';
import { DescribeNodeRequirementIssue, IsNodeInstalledButUnsupported } from '@/managers/tool_install_manager/tools/ToolVersionRules';
import { OfflineNodeRangeSource } from './EngineTestSupport';

const Catalog = CatalogManager.GetInstance();
const Tools = ToolInstallManager.GetInstance();
// 2026-10-05에 npm이 실제로 답한 값.
const Wxt: NodeEngineRange = { Package: 'wxt', Range: '>=22' };
const Eslint: NodeEngineRange = { Package: 'eslint', Range: '^20.19.0 || ^22.13.0 || >=24' };
const Next: NodeEngineRange = { Package: 'next', Range: '>=20.9.0' };
// 프레임워크를 초기화하는 브라우저 확장. Node.js가 필요한 설정이다.
const WxtTarget: ToolTarget = { ProjectType: 'wxt-browser-extension', InitFramework: true, Git: false, Addons: [] };

// 버전을 정해 둔 Node.js. 이 PC를 들여다보지 않는다. 판정은 진짜 Node.js의 것을 그대로 쓴다.
class FixedNodeJs extends NodeJs
{
    private readonly Version: string | null;

    public constructor(Version: string | null)
    {
        super();
        this.Version = Version;
    }

    public override Find(): Promise<void>
    {
        this.Found = this.Commands;
        this.VersionOutput = this.Version;

        return Promise.resolve();
    }
}

// npm 레지스트리를 흉내 낸다. Answers에 있는 패키지는 그 범위를 답하고, 없는 패키지는 알아내지 못한 것으로 답한다.
function CreateRegistry(Answers: Record<string, string>, Asked: string[]): NodeRangeSource
{
    return (PackageName: string) =>
    {
        Asked.push(PackageName);

        return Promise.resolve(Object.prototype.hasOwnProperty.call(Answers, PackageName) ? Answers[PackageName] : null);
    };
}

// 레지스트리의 답을 정해 두고 초기화한 뒤에 Work를 실행한다. 끝나면 아무것도 알아내지 못하는 것으로 되돌린다.
async function WithRegistry(Answers: Record<string, string>, Work: (Asked: string[]) => Promise<void> | void): Promise<void>
{
    const Asked: string[] = [];

    Tools.UseNodeRangeSource(CreateRegistry(Answers, Asked));

    try
    {
        await Tools.Initialize();
        await Work(Asked);
    }
    finally
    {
        Tools.UseNodeRangeSource(OfflineNodeRangeSource);
    }
}

// 그 버전의 Node.js가 깔린 PC에서, 이 설정으로 Node.js를 판정한 결과.
// 판정의 까닭(값)을 화면의 한국어로 바꾼다. 아래 검사는 사람이 읽는 문장으로 견준다.
function InKorean(Message: ToolMessage | null): string | null
{
    return Message == null ? null : SayMessage(Strings.ToolMessages, Message);
}

interface SpokenJudgement
{
    Issue: string | null;
    IsOutdated: boolean;
}

function Spoken(Judgement: ToolJudgement): SpokenJudgement
{
    return { Issue: InKorean(Judgement.Issue), IsOutdated: Judgement.IsOutdated };
}

async function JudgeNode(Version: string | null, Target: ToolTarget): Promise<SpokenJudgement>
{
    const Restore = await Tools.ReplaceTool(new FixedNodeJs(Version));

    try
    {
        const Result = Tools.JudgeTools(Target).find((Item) => Item.Tool.Id === 'node');

        assert.ok(Result != null, 'Node.js가 필요한 설정이어야 한다');

        return Spoken(Result.Judgement);
    }
    finally
    {
        Restore();
    }
}

// 어느 타입과 추가 기능에서든 설치될 수 있는 패키지 전체.
function ListAllPackages(): string[]
{
    const AllAddons = AddonDataManager.GetInstance().Infos.map((Info) => Info.Key);
    const Names = ProjectTypeDataManager.GetInstance().Infos.flatMap((Info) => Catalog.ListNodeRequirementPackages(Info.Key, AllAddons));

    return Array.from(new Set(Names));
}

test('타입과 고른 애드온이 설치하는 주요 패키지를 모은다', () =>
{
    assert.deepEqual(Catalog.ListNodeRequirementPackages('wxt-browser-extension', []), ['wxt', 'eslint', 'typescript-eslint']);
    assert.deepEqual(
        Catalog.ListNodeRequirementPackages('wxt-browser-extension', ['supabase']),
        ['wxt', 'eslint', 'typescript-eslint', '@supabase/supabase-js'],
    );
    // 애드온의 package_dependencies는 따로 적지 않아도 들어간다. vinext는 초기화 명령으로 설치되므로 애드온 데이터에 적어 둔다.
    assert.deepEqual(
        Catalog.ListNodeRequirementPackages('nodejs-front', ['supabase', 'cloudflare-workers']),
        ['next', '@supabase/supabase-js', '@supabase/ssr', 'vinext'],
    );
    assert.deepEqual(Catalog.ListNodeRequirementPackages('flutter-desktop', []), []);
    // 그 타입에 없는 애드온은 무시한다.
    assert.deepEqual(Catalog.ListNodeRequirementPackages('wxt-browser-extension', ['cloudflare-workers']), ['wxt', 'eslint', 'typescript-eslint']);
});

test('조사해 둔 가장 낮은 버전이 타입마다 적혀 있다', () =>
{
    // 만들어진 프로젝트의 node_modules 전체를 조사해 얻은 값 (2026-10-05).
    assert.equal(Catalog.FindNodeMinimum('nodejs-front'), '20.19.0');
    assert.equal(Catalog.FindNodeMinimum('wxt-browser-extension'), '22.13.0');
});

test('npm의 답에서 범위만 읽는다', () =>
{
    assert.equal(NodeRequirementManager.GetInstance().ParseEngineRange(['">=22"']), '>=22');
    assert.equal(NodeRequirementManager.GetInstance().ParseEngineRange(['npm notice something', '"^20.19.0 || ^22.13.0 || >=24"']), '^20.19.0 || ^22.13.0 || >=24');
    // 요구 버전을 적지 않은 패키지는 아무것도 출력하지 않는다.
    assert.equal(NodeRequirementManager.GetInstance().ParseEngineRange([]), null);
    assert.equal(NodeRequirementManager.GetInstance().ParseEngineRange(['""']), null);
    assert.equal(NodeRequirementManager.GetInstance().ParseEngineRange(['"not a range !!"']), null);
    assert.equal(NodeRequirementManager.GetInstance().ParseEngineRange(['{"error":{"code":"E404"}}']), null);
});

test('초기화 때 패키지마다 한 번씩 묻고, 알아내지 못한 패키지는 뺀다', async () =>
{
    // typescript-eslint는 답하지 않는다. 범위로 읽히지 않는 답(next)도 버린다.
    await WithRegistry({ wxt: Wxt.Range, eslint: Eslint.Range, next: 'not a range !!' }, async (Asked) =>
    {
        const AskedAtInitialize = [...Asked];

        // 어느 타입과 추가 기능을 고를지 모르므로, 설치될 수 있는 패키지를 모두 묻는다. 같은 패키지를 두 번 묻지 않는다.
        assert.deepEqual([...AskedAtInitialize].sort(), ListAllPackages().sort());
        ['wxt', 'eslint', 'typescript-eslint', 'next', '@supabase/supabase-js', '@supabase/ssr', 'vinext']
            .forEach((PackageName) => assert.ok(AskedAtInitialize.includes(PackageName), PackageName));

        assert.equal(Tools.DescribeNodeEngineRanges(WxtTarget), 'wxt >=22, eslint ^20.19.0 || ^22.13.0 || >=24');
        assert.equal(NodeRequirementManager.GetInstance().FormatNodeEngineRanges([Wxt, Eslint]), 'wxt >=22, eslint ^20.19.0 || ^22.13.0 || >=24');
        // 답을 하나도 받지 못한 타입에는 알릴 범위가 없다.
        assert.equal(Tools.DescribeNodeEngineRanges({ ...WxtTarget, ProjectType: 'nodejs-front' }), null);
        // Node.js를 쓰지 않는 설정에도 없다.
        assert.equal(Tools.DescribeNodeEngineRanges({ ...WxtTarget, InitFramework: false }), null);
        assert.equal(Tools.DescribeNodeEngineRanges({ ...WxtTarget, ProjectType: 'flutter-desktop' }), null);

        // 초기화를 다시 불러도, 판단을 해도 다시 묻지 않는다.
        await Tools.Initialize();
        await JudgeNode('v24.19.0', WxtTarget);
        assert.deepEqual(Asked, AskedAtInitialize);
    });
});

test('범위를 알아내지 못하면 조사해 둔 값만 남는다', async () =>
{
    // 네트워크가 안 되는 PC다. 레지스트리가 아무것도 답하지 않는다.
    await WithRegistry({}, async (Asked) =>
    {
        const WithSupabase: ToolTarget = { ...WxtTarget, Addons: ['supabase'] };

        assert.ok(Asked.length > 0);
        assert.equal(Tools.DescribeNodeEngineRanges(WithSupabase), null);
        // 조사해 둔 가장 낮은 버전(22.13.0)으로는 판단한다. 기준이 된 패키지가 없으므로 이름은 붙지 않는다.
        assert.deepEqual(await JudgeNode('v22.12.0', WithSupabase), { Issue: '현재 22.12.0 / 필요 22.13.0 이상', IsOutdated: true });
        assert.deepEqual(await JudgeNode('v22.13.0', WithSupabase), { Issue: null, IsOutdated: false });
    });
});

test('모든 범위를 만족하는 가장 낮은 버전을 찾는다', () =>
{
    assert.deepEqual(NodeRequirementManager.GetInstance().FindUnsatisfiedRanges('20.11.0', [Wxt, Eslint]), [Wxt, Eslint]);
    assert.deepEqual(NodeRequirementManager.GetInstance().FindUnsatisfiedRanges('22.5.0', [Wxt, Eslint]), [Eslint]);
    assert.deepEqual(NodeRequirementManager.GetInstance().FindUnsatisfiedRanges('24.19.0', [Wxt, Eslint]), []);

    assert.equal(NodeRequirementManager.GetInstance().FindLowestSatisfyingVersion([Wxt, Eslint], '20.11.0'), '22.13.0');
    // 23은 ESLint가 받지 않는 구간이라 24로 넘어간다.
    assert.equal(NodeRequirementManager.GetInstance().FindLowestSatisfyingVersion([Wxt, Eslint], '23.5.0'), '24.0.0');
    assert.equal(NodeRequirementManager.GetInstance().FindLowestSatisfyingVersion([Next], '18.20.4'), '20.9.0');
    // 이미 만족하면 그 버전 그대로다.
    assert.equal(NodeRequirementManager.GetInstance().FindLowestSatisfyingVersion([Wxt, Eslint], '24.19.0'), '24.19.0');
    // "초과"로 적힌 범위는 그 바로 다음 버전이 경계다.
    assert.equal(NodeRequirementManager.GetInstance().FindLowestSatisfyingVersion([{ Package: 'strict', Range: '>20.0.0' }], '18.20.4'), '20.0.1');
    assert.equal(NodeRequirementManager.GetInstance().FindLowestSatisfyingVersion([{ Package: 'strict', Range: '>20' }], '18.20.4'), '21.0.0');
    // 위쪽이 막힌 범위는 지금 버전보다 높은 답이 없다.
    assert.equal(NodeRequirementManager.GetInstance().FindLowestSatisfyingVersion([{ Package: 'old', Range: '>=10.16.0 <=14.x.x' }], '24.19.0'), null);
});

test('Node.js가 요구 조건에 맞지 않으면 필요한 버전과 기준이 된 패키지를 알린다', () =>
{
    const Requirement = { Ranges: [Wxt, Eslint], Minimum: '22.13.0' };

    assert.equal(InKorean(DescribeNodeRequirementIssue('v20.11.0\n', Requirement)), '현재 20.11.0 / 필요 22.13.0 이상 (wxt, eslint 기준)');
    assert.equal(InKorean(DescribeNodeRequirementIssue('v22.5.0', Requirement)), '현재 22.5.0 / 필요 22.13.0 이상 (eslint 기준)');
    assert.equal(InKorean(DescribeNodeRequirementIssue('v23.5.0', Requirement)), '현재 23.5.0 / 필요 24.0.0 이상 (eslint 기준)');
    assert.equal(InKorean(DescribeNodeRequirementIssue('v22.13.0', Requirement)), null);
    assert.equal(InKorean(DescribeNodeRequirementIssue('v24.19.0', Requirement)), null);
    assert.equal(InKorean(DescribeNodeRequirementIssue(null, Requirement)), '버전 확인 실패 (필요: 22.13.0 이상)');

    assert.equal(IsNodeInstalledButUnsupported('v20.11.0', Requirement), true);
    assert.equal(IsNodeInstalledButUnsupported('v24.19.0', Requirement), false);
    // 버전을 읽지 못했으면 깔려 있다고 볼 수 없다. 업그레이드가 아니라 설치로 가야 한다.
    assert.equal(IsNodeInstalledButUnsupported(null, Requirement), false);
});

test('조사해 둔 가장 낮은 버전은 npm의 답과 함께 본다', () =>
{
    // 웹 앱: next는 20.9 이상이면 된다고 하지만, next가 끌고 오는 패키지 중에 20.19 이상을 요구하는 것이 있다.
    const WebApp = { Ranges: [Next], Minimum: '20.19.0' };

    assert.equal(InKorean(DescribeNodeRequirementIssue('v20.10.0', WebApp)), '현재 20.10.0 / 필요 20.19.0 이상');
    assert.equal(InKorean(DescribeNodeRequirementIssue('v20.19.0', WebApp)), null);
    // npm에 묻지 못했을 때도 조사해 둔 값으로 본다.
    assert.equal(InKorean(DescribeNodeRequirementIssue('v20.10.0', { Ranges: [], Minimum: '22.13.0' })), '현재 20.10.0 / 필요 22.13.0 이상');
    // 프레임워크가 요구 버전을 올리면, 도구를 고치지 않아도 그 값을 따른다.
    assert.equal(
        InKorean(DescribeNodeRequirementIssue('v24.19.0', { Ranges: [{ Package: 'wxt', Range: '>=26' }], Minimum: '22.13.0' })),
        '현재 24.19.0 / 필요 26.0.0 이상 (wxt 기준)',
    );
    assert.equal(
        InKorean(DescribeNodeRequirementIssue('v24.19.0', { Ranges: [{ Package: 'old', Range: '>=10.16.0 <=14.x.x' }], Minimum: null })),
        '현재 24.19.0 / 맞는 버전 없음 (old >=10.16.0 <=14.x.x)',
    );
});

test('Node.js를 레지스트리가 답한 요구 조건으로 판정한다', async () =>
{
    await WithRegistry({ wxt: '>=999' }, async () =>
    {
        const Impossible = await JudgeNode('v24.19.0', WxtTarget);

        assert.equal(Impossible.Issue, '현재 24.19.0 / 필요 999.0.0 이상 (wxt 기준)');
        assert.equal(Impossible.IsOutdated, true);
        // 버전을 읽지 못했으면 깔려 있다고 볼 수 없다. 낮은 버전으로 보지 않는다.
        assert.deepEqual(await JudgeNode(null, WxtTarget), { Issue: '버전 확인 실패 (필요: 999.0.0 이상)', IsOutdated: false });
    });

    await WithRegistry({ wxt: '>=1', '@supabase/supabase-js': '>=30' }, async () =>
    {
        // 레지스트리의 답이 느슨해도, 조사해 둔 가장 낮은 버전(22.13.0)은 함께 본다.
        assert.equal((await JudgeNode('v22.13.0', WxtTarget)).Issue, null);
        assert.equal((await JudgeNode('v22.12.0', WxtTarget)).Issue, '현재 22.12.0 / 필요 22.13.0 이상');
        // 추가 기능이 설치하는 패키지의 범위는 그 추가 기능을 골랐을 때만 본다.
        assert.equal((await JudgeNode('v24.19.0', WxtTarget)).Issue, null);
        assert.equal(
            (await JudgeNode('v24.19.0', { ...WxtTarget, Addons: ['supabase'] })).Issue,
            '현재 24.19.0 / 필요 30.0.0 이상 (@supabase/supabase-js 기준)',
        );
    });
});

test('요구 조건을 받지 못하면 Node.js를 기본 최소 버전으로 판정한다', async () =>
{
    // 판정에 조건이 오지 않는 것은 도구를 직접 판정시킬 때뿐이다. Manager는 타입마다 조사해 둔 값을 언제나 넘긴다.
    const Old = new FixedNodeJs('v20.8.0');
    const Enough = new FixedNodeJs('v20.9.0');

    await Old.Find();
    await Enough.Find();

    assert.deepEqual(Spoken(Old.Judge({ NodeRequirement: null })), { Issue: '현재 20.8.0 / 필요 20.9.0 이상', IsOutdated: true });
    assert.equal(Spoken(Old.Judge({ NodeRequirement: { Ranges: [], Minimum: null } })).Issue, '현재 20.8.0 / 필요 20.9.0 이상');
    assert.equal(Enough.Judge({ NodeRequirement: null }).Issue, null);
    assert.equal(Enough.Judge({ NodeRequirement: { Ranges: [], Minimum: null } }).Issue, null);
});
