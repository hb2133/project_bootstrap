// 외부 명령 실행기: 여러 명령을 한꺼번에 돌릴 때의 취소, 그리고 엔진이 동기 실행을 쓰지 않는다는 것.
// 실행기 하나가 여러 명령을 한꺼번에 받을 수 있다. 전에는 Node.js 요구 버전을 알아볼 때 그렇게 돌렸다.
// 지금은 그 조회를 명령으로 하지 않고 npm 레지스트리에 직접 묻는다. 실행기의 이 동작은 그대로 지킨다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { RunCancelledError } from '@/core/infra/ProcessErrors';
import { ProcessRunner } from '@/core/infra/ProcessRunner';
import { EngineRoot } from './EngineTestSupport';

const CancelDeadlineMs = 8_000;

test('먼저 끝난 명령이 아직 도는 명령의 기록을 지우지 않는다', async () =>
{
    const Runner = new ProcessRunner();
    const Ignore = (): void => undefined;
    const Short = Runner.Run(['node', '-e', ''], process.cwd(), Ignore);
    // 나중에 시작한 명령이 "지금 도는 명령"으로 기록된다. 20초 동안 끝나지 않는다.
    const Long = Runner.Run(['node', '-e', 'setTimeout(() => {}, 20000)'], process.cwd(), Ignore);
    const Started = Date.now();

    await Short;
    Runner.Cancel();

    // 기록이 지워졌다면 취소가 긴 명령을 끝내지 못하고, 20초를 다 기다린 뒤에야 돌아온다.
    await assert.rejects(Long, RunCancelledError);
    assert.ok(Date.now() - Started < CancelDeadlineMs, `취소한 뒤 ${Date.now() - Started}ms 만에 끝났다`);
});

test('엔진의 코드는 외부 프로그램을 동기로 실행하지 않는다', () =>
{
    // 창이 있는 메인 프로세스에서 spawnSync로 띄운 PowerShell이 끝났는데도 spawnSync가 돌아오지 않아 앱이 멈춘 적이 있다 (2026-10-17 Windows Sandbox).
    // 돌아오더라도 그동안 창이 멈춘다. 그래서 src 아래에서는 기다리는 방식(spawn)만 쓴다. 테스트 코드는 대상이 아니다.
    const SourceRoot = path.join(EngineRoot, 'src');
    const List = (Directory: string): string[] => fs.readdirSync(Directory, { withFileTypes: true }).flatMap((Entry) =>
        Entry.isDirectory() ? List(path.join(Directory, Entry.name)) : [path.join(Directory, Entry.name)]);
    const Found = List(SourceRoot)
        .filter((File) => /\.tsx?$/.test(File))
        .flatMap((File) => fs.readFileSync(File, 'utf8').split(/\r?\n/)
            .filter((Line) => Line.trim().startsWith('//') === false && /\b(spawnSync|execSync|execFileSync)\b/.test(Line))
            .map((Line) => `${path.relative(SourceRoot, File)}: ${Line.trim()}`));

    assert.deepEqual(Found, []);
});
