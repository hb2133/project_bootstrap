import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import test from 'node:test';
import { EnsureDirectory } from '@/core/infra/FileSystemAdapter';
import { WithTempDirectory } from './EngineTestSupport';

test('드라이브 루트도 기존 폴더로 사용한다', () =>
{
    const Root = path.parse(process.cwd()).root;

    assert.doesNotThrow(() => EnsureDirectory(Root));
    assert.ok(fs.statSync(Root).isDirectory());
});

test('없는 하위 폴더는 만들고 기존 폴더는 재사용하며 파일 충돌은 거절한다', async () =>
{
    await WithTempDirectory(async (Directory) =>
    {
        const Target = path.join(Directory, 'parent', 'child');
        EnsureDirectory(Target);
        assert.ok(fs.statSync(Target).isDirectory());

        const File = path.join(Target, 'keep.txt');
        fs.writeFileSync(File, 'keep');
        EnsureDirectory(Target);
        assert.equal(fs.readFileSync(File, 'utf8'), 'keep');
        assert.throws(() => EnsureDirectory(File));
        assert.equal(fs.readFileSync(File, 'utf8'), 'keep');
    });
});
