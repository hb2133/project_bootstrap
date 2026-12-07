// 도구 버전 판정을 확인한다.
import assert from 'node:assert/strict';
import test from 'node:test';
import {
    DescribeVersionIssue,
    IsInstalledButOlder,
    ParseSemanticVersion,
} from '@/managers/tool_install_manager/tools/ToolVersionRules';

test('버전 문자열을 숫자 세 개로 읽는다', () =>
{
    assert.deepEqual(ParseSemanticVersion('v24.1.2'), [24, 1, 2]);
    assert.deepEqual(ParseSemanticVersion('v22.17.0\n'), [22, 17, 0]);
    assert.deepEqual(ParseSemanticVersion('git version 2.45.1.windows.1'), null);
});

test('버전으로 읽을 수 없는 값은 null이다', () =>
{
    assert.equal(ParseSemanticVersion('unknown'), null);
});

test('최소 버전보다 낮은 Node.js는 문제로 알린다', () =>
{
    assert.deepEqual(DescribeVersionIssue('v20.8.0\n', [20, 9, 0]), { Key: 'VersionTooOld', Current: '20.8.0', Required: '20.9.0', Packages: [] });
    assert.deepEqual(DescribeVersionIssue('v18.20.4', [20, 9, 0]), { Key: 'VersionTooOld', Current: '18.20.4', Required: '20.9.0', Packages: [] });
});

test('최소 버전 이상이면 문제가 없다', () =>
{
    assert.equal(DescribeVersionIssue('v20.9.0\n', [20, 9, 0]), null);
    assert.equal(DescribeVersionIssue('v24.19.0', [20, 9, 0]), null);
});

test('버전을 확인하지 못하면 문제로 알린다', () =>
{
    assert.deepEqual(DescribeVersionIssue(null, [20, 9, 0]), { Key: 'VersionUnread', Required: '20.9.0' });
    assert.deepEqual(DescribeVersionIssue('unknown', [20, 9, 0]), { Key: 'VersionUnread', Required: '20.9.0' });
});

test('도구 이름이 앞에 붙은 버전 출력도 읽는다', () =>
{
    assert.deepEqual(ParseSemanticVersion('Flutter 3.35.4 • channel stable\n'), [3, 35, 4]);
    assert.equal(DescribeVersionIssue('Flutter 3.35.4 • channel stable\n', [3, 7, 0]), null);
    assert.deepEqual(DescribeVersionIssue('Flutter 2.10.5', [3, 7, 0]), { Key: 'VersionTooOld', Current: '2.10.5', Required: '3.7.0', Packages: [] });
});

test('버전을 읽지 못한 도구는 "깔려 있는 낮은 버전"으로 보지 않는다', () =>
{
    // 이름은 있지만 버전을 내지 않는 명령이 있을 수 있다. 버전 확인이 실패하므로 준비되지 않은 것으로 보되,
    // 깔려 있는지 모르니 upgrade가 아니라 install로 가야 한다.
    assert.notEqual(DescribeVersionIssue(null, [20, 9, 0]), null);
    assert.equal(IsInstalledButOlder(null, [20, 9, 0]), false);
    assert.equal(IsInstalledButOlder('command not found', [20, 9, 0]), false);

    assert.equal(IsInstalledButOlder('v18.20.4', [20, 9, 0]), true);
    assert.equal(IsInstalledButOlder('v24.19.0', [20, 9, 0]), false);
});
