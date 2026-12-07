// 타입 문서 8-1의 `services/` 줄은 시작 코드가 core/services에 넣어 둔 것을 적는다.
// 문서에 적힌 것과 시작 코드가 실제로 넣는 파일이 같은지 타입마다 맞댄다.
// 시작 코드의 core/services에 파일을 더하거나 빼면 문서의 그 줄도 함께 고쳐야 한다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ProjectTypeDataManager } from '@/managers/data/project_type/ProjectTypeDataManager';
import { EngineRoot } from './EngineTestSupport';

const TypeData = ProjectTypeDataManager.GetInstance();
const RulesFolder = (ProjectType: string) => path.join(EngineRoot, 'templates', 'types', ProjectType, 'AgentWorks', 'docs', 'project-rules');

// 그 타입의 타입 문서. 공용 문서(CORE) 말고 하나뿐이다.
function ReadTypeDocument(ProjectType: string): string[]
{
    const Names = fs.readdirSync(RulesFolder(ProjectType))
        .filter((Name) => /^ARCHITECTURE_RULES_PANEL_SECTION_.+_V1\.md$/.test(Name) && Name.includes('_CORE_') === false);

    assert.equal(Names.length, 1, ProjectType);

    return fs.readFileSync(path.join(RulesFolder(ProjectType), Names[0]), 'utf8').split(/\r?\n/);
}

test('타입 문서의 services 줄에 적힌 것과 시작 코드가 core/services에 넣는 파일이 같다', () =>
{
    assert.ok(TypeData.Keys.length > 0);
    TypeData.Keys.forEach((ProjectType) =>
    {
        const Lines = ReadTypeDocument(ProjectType).filter((Line) => Line.startsWith('- `services/`:'));

        assert.equal(Lines.length, 1, ProjectType);

        const Shipped = TypeData.GetInfo(ProjectType).ScaffoldFiles
            .map((Spec) => Spec.path)
            .filter((FilePath) => /(^|\/)core\/services\//.test(FilePath))
            .map((FilePath) => path.posix.basename(FilePath))
            .filter((Name) => Name !== '.gitkeep')
            .sort();
        // 백틱으로 적힌 파일 이름. 줄 맨 앞의 `services/`는 파일 이름이 아니라서 걸리지 않는다.
        const Written = Array.from(Lines[0].matchAll(/`([^`]+\.(?:ts|dart))`/g)).map((Match) => Match[1]).sort();

        assert.deepEqual(Written, Shipped, ProjectType);
        assert.equal(Lines[0].includes('현 버전에서 들어 있는 것은 없다'), Shipped.length === 0, ProjectType);
    });
});
