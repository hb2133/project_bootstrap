import path from 'path';
import { EngineProfile } from '@/core/config/RuntimeProfile';
import { IsFile, JoinRelative, ReadText } from '@/core/infra/FileSystemAdapter';

// 엔진 폴더를 환경 변수(EngineProfile.EngineRootVariable)로 바꿔 실행했을 때의 그 폴더. 바꾸지 않았으면 null.
export function ReadEngineRootOverride(): string | null
{
    const Override = (process.env[EngineProfile.EngineRootVariable] ?? '').trim();

    return Override === '' ? null : path.resolve(Override);
}

// 바꾼 엔진 폴더에 그 이름의 데이터 파일이 있으면 그 내용. 엔진 폴더를 바꾸지 않았거나 그 파일이 없으면 null이고,
// 그때는 코드와 함께 묶인 데이터를 쓴다. 템플릿과 데이터를 함께 바꿔 볼 때 쓴다 (예: 만든 뒤 검증이 실패하는 엔진 사본).
// 데이터 Manager는 처음 쓸 때 한 번만 읽으므로, 실행 중에 환경 변수나 파일을 바꿔도 반영되지 않는다.
export function ReadEngineDataOverride<TValue>(DataName: string): Record<string, TValue> | null
{
    const EngineRoot = ReadEngineRootOverride();

    if (EngineRoot == null)
    {
        return null;
    }

    const FilePath = JoinRelative(EngineRoot, `${EngineProfile.DataPath}/${DataName}.json`);

    if (IsFile(FilePath) === false)
    {
        return null;
    }

    try
    {
        return JSON.parse(ReadText(FilePath)) as Record<string, TValue>;
    }
    catch (Problem)
    {
        throw new Error(`Engine data file is not valid JSON: ${FilePath} (${Problem instanceof Error ? Problem.message : String(Problem)})`);
    }
}
