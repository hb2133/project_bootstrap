import { ClickOnScreen, FillOnScreen, ReadScreen } from '@/core/infra/ScreenOperator';
import type { ScreenElement, ScreenOperationResult } from '@/core/infra/ScreenOperator';
import { CommandManager } from '@/managers/command/CommandManager';
import type { CommandTable } from '@/managers/command/CommandManagerTypes';

// 떠 있는 화면을 사람처럼 조작하는 명령. 이름표(data-ue-name)가 붙은 요소를 읽고, 값을 넣고, 누른다.
// 조작은 사람이 한 것과 같은 길(Section -> UIStateEdit의 setter 또는 Action)을 지난다. 꺼져 있거나 가려진 요소는 조작하지 않는다.
export class ScreenCommandManager extends CommandManager
{
    public readonly Commands: CommandTable = {
        Read: {
            Summary: 'Reads every named element on the current screen. For each element it returns the Panel, Section, name, kind, value, text, whether it is disabled, and whether it can be clicked.',
            Args: {},
            Run: () => this.Read(),
        },
        Fill: {
            Summary: 'Puts a value into an input element. Returns that element after the operation.',
            Args: {
                Target: { Kind: 'string', Summary: 'Element name. If several elements share the name, write "<Section name>/<name>".' },
                Value: { Kind: 'string', Summary: 'Value to put in. A checkbox takes true or false, a radio button takes true.' },
            },
            Run: (Args) => this.Fill(Args.Target as string, Args.Value as string),
        },
        Click: {
            Summary: 'Clicks an element. Returns that element after the operation.',
            Args: {
                Target: { Kind: 'string', Summary: 'Element name. If several elements share the name, write "<Section name>/<name>".' },
            },
            Run: (Args) => this.Click(Args.Target as string),
        },
    };

    public async Read(): Promise<ScreenElement[]>
    {
        return this.Unwrap('', await ReadScreen()).Elements;
    }

    public async Fill(Target: string, Value: string): Promise<ScreenElement>
    {
        return this.OneOf(Target, await FillOnScreen(Target, Value));
    }

    public async Click(Target: string): Promise<ScreenElement>
    {
        return this.OneOf(Target, await ClickOnScreen(Target));
    }

    // 조작한 요소 하나를 꺼낸다.
    private OneOf(Target: string, Result: ScreenOperationResult): ScreenElement
    {
        const Operated = this.Unwrap(Target, Result).Elements[0];

        if (Operated == null)
        {
            throw new Error(`Screen: "${Target}" did not come back after the operation.`);
        }

        return Operated;
    }

    // 조작하지 못한 까닭을 오류로 바꾼다.
    private Unwrap(Target: string, Result: ScreenOperationResult): ScreenOperationResult
    {
        const Problems: Record<string, string> = {
            NoScreen: 'Screen: no window can be reached. The app is not running, or it runs with the command channel closed (core/config/CommandProfile.ts).',
            NotFound: `Screen: no element is named "${Target}".`,
            Ambiguous: `Screen: ${Result.MatchCount} elements are named "${Target}". Write it as "<Section>/<name>".`,
            Disabled: `Screen: "${Target}" is disabled.`,
            Covered: `Screen: "${Target}" is hidden or covered by something else.`,
            NotFillable: `Screen: "${Target}" does not take a value.`,
            NoSuchOption: `Screen: "${Target}" has no such option.`,
            BadValue: `Screen: "${Target}" does not take that value. A checkbox takes true or false, a radio button takes true.`,
        };

        if (Result.Status !== 'Ok')
        {
            throw new Error(Problems[Result.Status] ?? `Screen: ${Result.Status}.`);
        }

        return Result;
    }
}
