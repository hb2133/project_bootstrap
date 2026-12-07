// 폴더 아래의 실행 파일로 돌고 있는 프로세스 찾기 (core/infra/WindowsProcesses.ts).
// Windows에 딸린 ping을 임시 폴더에 복사해 실제로 돌려 본다.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { FindProcessesUnder } from '@/core/infra/WindowsProcesses';
import { WithTempDirectory } from './EngineTestSupport';

const IsWindows = process.platform === 'win32';

test('그 폴더 아래의 실행 파일로 도는 프로세스만 찾는다', { skip: IsWindows === false }, async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        // [ ]는 PowerShell의 -like에서 와일드카드다. 글자 그대로 비교해야 한다.
        // 이름이 같은 앞부분으로 시작하는 옆 폴더(run[1]-other)는 그 폴더 아래가 아니다.
        const Folder = path.join(Directory, 'run[1]');
        const Sibling = path.join(Directory, 'run[1]-other');
        const Program = path.join(Sibling, 'tool.exe');

        fs.mkdirSync(Folder, { recursive: true });
        fs.mkdirSync(Sibling, { recursive: true });
        fs.copyFileSync(path.join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'PING.EXE'), Program);

        const Child = spawn(Program, ['-n', '30', '127.0.0.1'], { stdio: 'ignore', windowsHide: true });
        const Exited = new Promise<void>((Resolve) => Child.once('exit', () => Resolve()));

        try
        {
            await new Promise((Resolve) => setTimeout(Resolve, 500));

            assert.deepEqual(await FindProcessesUnder(Folder), []);

            const Found = await FindProcessesUnder(Sibling);

            assert.equal(Found.length, 1, JSON.stringify(Found));
            assert.equal(Found[0].Id, Child.pid);
            assert.equal(Found[0].Name, 'tool');
            assert.equal(Found[0].Path.toLowerCase(), Program.toLowerCase());
        }
        finally
        {
            Child.kill();
            await Exited;
        }

        // 끝난 프로세스가 목록에서 빠지기까지 잠깐 걸릴 수 있다 (테스트를 한꺼번에 돌려 PC가 바쁠 때 한 번 남아 보였다).
        let After = await FindProcessesUnder(Sibling);

        for (let Tries = 0; Tries < 10 && After.length > 0; Tries += 1)
        {
            await new Promise((Resolve) => setTimeout(Resolve, 300));
            After = await FindProcessesUnder(Sibling);
        }

        assert.deepEqual(After, []);
    });
});
