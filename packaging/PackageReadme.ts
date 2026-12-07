import fs from 'fs';
import path from 'path';

// 묶은 폴더만 받은 사람은 터미널 명령이 어디 있는지 알 길이 없다. 묶을 때 폴더 맨 위에 안내 파일을 놓는다.
// 내용은 그 폴더 기준의 경로만 적는다. 사용법은 적지 않고 help에 맡긴다.
export const PackageReadmeSource = './assets/PACKAGE_README.txt';
export const PackageReadmeName = 'README.txt';

// 안내 파일을 놓은 경로들을 돌려준다.
// 안내 파일은 Windows의 실행 파일(.exe)과 명령(.cmd)을 가리킨다. 다른 플랫폼의 묶음에는 그 파일들이 없으므로 놓지 않는다.
export async function PlacePackageReadme(outputPaths: string[], platform: string, sourcePath: string = PackageReadmeSource): Promise<string[]>
{
    if (platform !== 'win32')
    {
        return [];
    }

    const Placed: string[] = [];

    for (const OutputPath of outputPaths)
    {
        const Target = path.join(OutputPath, PackageReadmeName);

        await fs.promises.copyFile(sourcePath, Target);
        Placed.push(Target);
    }

    return Placed;
}
