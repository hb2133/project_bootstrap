// Manager는 클래스마다 인스턴스 하나이고, 뿌리 클래스의 GetInstance로 얻는다 (데이터 Manager도 같은 함수를 물려받는다).
// 시작 폴더에 define이 들어 있는지도 여기서 본다. 둘 다 규칙 문서가 말하는 것이다.
// 이 도구의 바탕 파일은 시작 코드와 한 글자도 다르지 않으므로(tests/data_managers.test.ts), 여기서 본 동작은 새 프로젝트의 것이기도 하다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { AddonDataManager } from '@/managers/data/addon/AddonDataManager';
import { DataTableManager } from '@/managers/data/DataTableManager';
import { JsonDataManager } from '@/managers/data/JsonDataManager';
import { ProjectTypeDataManager } from '@/managers/data/project_type/ProjectTypeDataManager';
import { Manager } from '@/managers/Manager';
import { ManagerType } from '@/managers/ManagerTypes';
import { CreateRequest, RunGeneration, WithTempDirectory } from './EngineTestSupport';

class FirstRuleManager extends Manager
{
    public readonly Type = ManagerType.Rule;
    public Count = 0;
}

class SecondRuleManager extends Manager
{
    public readonly Type = ManagerType.Rule;
}

test('Manager는 클래스마다 인스턴스 하나다', () =>
{
    const First = FirstRuleManager.GetInstance();

    First.Count += 1;
    assert.equal(FirstRuleManager.GetInstance(), First);
    assert.equal(FirstRuleManager.GetInstance().Count, 1);
    assert.notEqual(SecondRuleManager.GetInstance() as unknown, First as unknown);
    assert.equal(SecondRuleManager.GetInstance().Type, ManagerType.Rule);
});

test('데이터 Manager는 뿌리의 GetInstance를 물려받는다', () =>
{
    // 바탕 클래스가 같은 함수를 따로 갖고 있지 않다.
    assert.equal(Object.prototype.hasOwnProperty.call(Manager, 'GetInstance'), true);
    assert.equal(Object.prototype.hasOwnProperty.call(DataTableManager, 'GetInstance'), false);
    assert.equal(Object.prototype.hasOwnProperty.call(JsonDataManager, 'GetInstance'), false);
    assert.equal(ProjectTypeDataManager.GetInstance(), ProjectTypeDataManager.GetInstance());
    assert.notEqual(ProjectTypeDataManager.GetInstance() as unknown, AddonDataManager.GetInstance() as unknown);
});

test('시작 폴더에 define이 다섯 타입 모두 들어 있다', async () =>
{
    const Infos = ProjectTypeDataManager.GetInstance().Infos;

    assert.equal(Infos.length, 5);

    for (const Info of Infos)
    {
        const Root = Info.Key.startsWith('flutter') ? 'lib' : 'src';

        assert.ok(Info.ScaffoldDirs.includes(`${Root}/define`), Info.Key);
        assert.ok(Info.ScaffoldFiles.some((Spec) => Spec.path === `${Root}/define/.gitkeep`), Info.Key);
    }

    // 빈 폴더는 저장소에 들어가지 않으므로 .gitkeep까지 실제로 만들어지는지 본다.
    await WithTempDirectory(async (Directory) =>
    {
        for (const [ProjectType, Root] of [['electron-desktop', 'src'], ['flutter-desktop', 'lib']] as const)
        {
            const ProjectName = `probe_${Root}`;

            await RunGeneration(CreateRequest({ ProjectType, ProjectName, TargetPath: Directory }));
            assert.ok(fs.existsSync(path.join(Directory, ProjectName, Root, 'define', '.gitkeep')), ProjectType);
        }
    });
});
