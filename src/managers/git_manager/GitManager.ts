import { JoinPath, PathExists, ReadTextNormalized, WriteText } from '@/core/infra/FileSystemAdapter';
import { CaptureCommand, FindExecutable } from '@/core/infra/ProcessRunner';
import { WxtProjectType } from '@/define/GenerationTypes';
import type { GenerationContext } from '@/managers/generation_manager/GenerationManagerTypes';
import { Manager } from '@/managers/Manager';
import { ManagerType } from '@/managers/ManagerTypes';

const ManagedBlockHeader = '# project-bootstrap managed';
// Git이 커밋에 쓸 작성자와 커미터를 정할 수 있는지 묻는 명령. 설정이 없으면 실패한다.
const IdentityQueries = ['GIT_AUTHOR_IDENT', 'GIT_COMMITTER_IDENT'];
const IdentityCheckTimeoutMs = 10_000;
// 브라우저 확장에서 Git에 넣지 않는 것. WXT 예제의 .gitignore에는 환경값 파일이 빠져 있다.
// .env*: 환경값 파일 전부. .env.publish와 `wxt submit init`이 만드는 .env.submit에는 스토어 제출용 비밀값이 들어간다.
// 웹 앱은 create-next-app이 같은 줄(.env*)을 넣어 준다.
const WxtIgnoredEntries = ['web-ext.config.ts', '.env*'];
// 데스크톱 앱(Electron)에서 Git에 넣지 않는 것. 둘 다 빌드 결과물이다.
// Electron Forge의 템플릿이 .webpack을 빠뜨리는 버전이 있어서 직접 넣는다. 빠지면 빌드 결과물이 커밋되고 린트 대상이 된다.
const ElectronIgnoredEntries = ['.webpack/', 'out/'];
const TypeIgnoredEntries: Record<string, string[]> = {
    [WxtProjectType]: WxtIgnoredEntries,
    'electron-desktop': ElectronIgnoredEntries,
};

// .gitignore 정리와, 이 PC의 Git이 커밋 작성자를 정할 수 있는지 묻는 일을 맡는다.
// 저장소 초기화와 첫 커밋의 Git 명령은 타입의 클래스(ProjectBuilder.InitRepository)에 날것으로 적혀 있다.
export class GitManager extends Manager
{
    public readonly Type = ManagerType.Integration;

    // 엔진이 관리하는 제외 항목을 .gitignore에 덧붙인다. 이미 있는 항목은 다시 넣지 않는다.
    public EnsureGitignoreEntries(Context: GenerationContext): void
    {
        if (Context.Request.DryRun)
        {
            return;
        }

        const GitignorePath = JoinPath(Context.ProjectRoot, '.gitignore');
        const ManagedEntries = [
            'log/',
            ...(TypeIgnoredEntries[Context.Request.ProjectType] ?? []),
        ];
        const Existing = PathExists(GitignorePath) ? ReadTextNormalized(GitignorePath) : '';
        // 줄 단위로 비교한다. 글자가 들어 있는지만 보면 ".env.example" 같은 다른 줄 때문에 ".env*"를 빠뜨린다.
        const ExistingLines = Existing.split('\n').map((Line) => Line.trim());
        const MissingEntries = ManagedEntries.filter((Entry) => ExistingLines.includes(Entry) === false);

        if (MissingEntries.length === 0)
        {
            return;
        }

        const Prefix = Existing !== '' && Existing.endsWith('\n') === false ? '\n' : '';

        WriteText(GitignorePath, `${Existing}${Prefix}${[ManagedBlockHeader, ...MissingEntries].join('\n')}\n`);
    }

    // 이 저장소에서 Git이 커밋의 작성자와 커미터를 정할 수 있는지. 전역 설정, 저장소 설정, 환경 변수를 모두 반영한다.
    // 첫 커밋을 만들기 전에 타입의 클래스(ProjectBuilder.InitRepository)가 묻는다.
    public async HasIdentity(ProjectRoot: string): Promise<boolean>
    {
        const Git = FindExecutable(process.platform === 'win32' ? 'git.exe' : 'git');

        if (Git == null)
        {
            return false;
        }

        for (const Query of IdentityQueries)
        {
            if (await CaptureCommand(Git, ['var', Query], IdentityCheckTimeoutMs, ProjectRoot) == null)
            {
                return false;
            }
        }

        return true;
    }
}
