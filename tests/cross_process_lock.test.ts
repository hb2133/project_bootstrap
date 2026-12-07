// 프로세스 사이의 잠금 (core/infra/CrossProcessLock.ts).
// 잡혀 있으면 다른 곳은 잡지 못하고, 놓거나 그 프로세스가 끝나면 다시 잡을 수 있어야 한다.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import test from 'node:test';
import { TryAcquireLock } from '@/core/infra/CrossProcessLock';

const LockName = `project-bootstrap-lock-test-${process.pid}`;

test('잡혀 있으면 다시 잡지 못하고, 놓으면 다시 잡을 수 있다', async () =>
{
    const First = await TryAcquireLock(LockName);

    assert.ok(First != null);
    assert.equal(await TryAcquireLock(LockName), null);

    await First.Release();

    const Again = await TryAcquireLock(LockName);

    assert.ok(Again != null);
    await Again.Release();
});

test('다른 프로세스가 잡고 있으면 잡지 못하고, 그 프로세스가 끝나면 OS가 풀어 준다', async () =>
{
    // 다른 Node.js 프로세스가 같은 주소를 listen한 채로 있다가 강제로 끝난다. 놓는 코드는 돌지 않는다.
    const Script = [
        "const net = require('net');",
        "const crypto = require('crypto');",
        "const os = require('os');",
        `const Name = ${JSON.stringify(LockName)} + '-' + crypto.createHash('sha256').update(os.homedir()).digest('hex').slice(0, 16);`,
        "const Address = process.platform === 'win32' ? '\\\\\\\\.\\\\pipe\\\\' + Name : '\\0' + Name;",
        "net.createServer().listen(Address, () => process.stdout.write('ready\\n'));",
    ].join('\n');
    const Holder = spawn(process.execPath, ['-e', Script], { stdio: ['ignore', 'pipe', 'inherit'] });
    const Exited = new Promise<void>((Resolve) => Holder.once('exit', () => Resolve()));

    try
    {
        await new Promise<void>((Resolve) => Holder.stdout.once('data', () => Resolve()));
        assert.equal(await TryAcquireLock(LockName), null);
    }
    finally
    {
        Holder.kill('SIGKILL');
        await Exited;
    }

    const After = await TryAcquireLock(LockName);

    assert.ok(After != null);
    await After.Release();
});
