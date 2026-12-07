// 묶은 폴더 맨 위에 놓는 안내 파일(assets/PACKAGE_README.txt)이 실제 구조와 어긋나지 않는지 본다.
// 안내 파일은 "이 폴더의 resources\..."라고 적는다. 그 경로는 묶을 때 resources 아래로 들어가는 폴더여야 한다.
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import test from 'node:test';
import { PackageReadmeName, PackageReadmeSource, PlacePackageReadme } from '../packaging/PackageReadme';
import { EngineRoot, WithTempDirectory } from './EngineTestSupport';

const ReadmeSourcePath = path.join(EngineRoot, PackageReadmeSource);
const Readme = fs.readFileSync(ReadmeSourcePath, 'utf8');
const ForgeConfig = fs.readFileSync(path.join(EngineRoot, 'forge.config.mts'), 'utf8');
const Package = JSON.parse(fs.readFileSync(path.join(EngineRoot, 'package.json'), 'utf8')) as { productName?: string; name: string };

function ListExtraResources(): string[]
{
    const Match = /extraResource:\s*\[([^\]]*)\]/.exec(ForgeConfig);

    assert.ok(Match, 'forge.config.mts에서 extraResource를 찾지 못했다');

    return Array.from(Match[1].matchAll(/'\.\/([^']+)'/g)).map((Entry) => Entry[1]);
}

test('안내 파일이 가리키는 resources 아래의 경로는 묶을 때 실제로 들어가는 것이다', () =>
{
    const Mentioned = Array.from(Readme.matchAll(/resources\\([A-Za-z0-9_.\-\\]+)/g)).map((Entry) => Entry[1]);
    const ExtraResources = ListExtraResources();

    assert.ok(Mentioned.length > 0);

    for (const RelativePath of Mentioned)
    {
        const Parts = RelativePath.split('\\');

        assert.ok(ExtraResources.includes(Parts[0]), `${Parts[0]} 폴더는 묶을 때 resources 아래로 들어가지 않는다`);
        assert.ok(fs.existsSync(path.join(EngineRoot, ...Parts)), `${RelativePath}가 저장소에 없다`);
    }
});

test('안내 파일은 명령의 위치와 목록을 보는 법만 알려 주고, 실행 파일의 이름이 맞다', () =>
{
    const ExecutableName = `${Package.productName ?? Package.name}.exe`;

    assert.ok(Readme.includes(ExecutableName), `${ExecutableName}을 언급하지 않는다`);
    assert.match(Readme, /resources\\bin\\project-bootstrap\.cmd call --list/);
    // 명령의 이름과 인자를 여기에 옮겨 적으면 목록(call --list)과 어긋난다. 명령 이름(Project.Create 등)은 적지 않는다.
    assert.doesNotMatch(Readme, /\b(Project|Tool|Screen)\.[A-Z]/);
});

test('Windows의 묶음에는 폴더 맨 위에 README.txt를 놓는다', async () =>
{
    // 놓는 함수를 실제로 돌려서, 파일이 그 자리에 같은 내용으로 생기는지 본다.
    await WithTempDirectory(async (Directory) =>
    {
        const First = path.join(Directory, 'first');
        const Second = path.join(Directory, 'second');

        fs.mkdirSync(First);
        fs.mkdirSync(Second);

        const Placed = await PlacePackageReadme([First, Second], 'win32', ReadmeSourcePath);

        assert.deepEqual(Placed, [path.join(First, PackageReadmeName), path.join(Second, PackageReadmeName)]);
        assert.equal(fs.readFileSync(path.join(First, PackageReadmeName), 'utf8'), Readme);
        assert.equal(fs.readFileSync(path.join(Second, PackageReadmeName), 'utf8'), Readme);
    });
});

test('다른 플랫폼의 묶음에는 Windows용 안내 파일을 놓지 않는다', async () =>
{
    // 안내 파일은 .exe와 .cmd를 가리킨다. Linux나 macOS의 묶음에는 그 파일들이 없다.
    await WithTempDirectory(async (Directory) =>
    {
        for (const Platform of ['linux', 'darwin'])
        {
            assert.deepEqual(await PlacePackageReadme([Directory], Platform, ReadmeSourcePath), []);
        }

        assert.deepEqual(fs.readdirSync(Directory), []);
    });
});

test('묶을 때의 훅이 놓는 함수를 묶음의 경로와 플랫폼으로 부른다', () =>
{
    // 훅 자체는 Forge가 실행하므로 여기서는 부르는 줄이 있는지만 본다. 실제로 놓이는 것은 위의 두 테스트가 본다.
    assert.match(ForgeConfig, /postPackage:[\s\S]*?await PlacePackageReadme\(packageResult\.outputPaths, packageResult\.platform\);/);
    assert.equal(PackageReadmeSource, './assets/PACKAGE_README.txt');
});
