import { BrowserWindow } from 'electron';

// 메인 프로세스가 자기 창의 화면을 읽고 조작한다. 메인 프로세스에서만 쓴다.
// 이름표(data-ue-name)가 붙은 요소만 다룬다. 사람이 할 수 있는 것만 한다: 꺼져 있거나 다른 것에 가려진 요소는 조작하지 않는다.

export type ScreenElementKind = 'input' | 'textarea' | 'select' | 'checkbox' | 'radio' | 'button' | 'text';

// 화면의 요소 하나. Page와 Component는 그 요소가 들어 있는 Panel과 Section의 이름이다.
export type ScreenElement = {
    Page: string | null;
    Component: string | null;
    Name: string;
    Kind: ScreenElementKind;
    // 입력 요소의 지금 값. 체크박스와 라디오는 'true' 또는 'false'. 입력 요소가 아니면 null.
    Value: string | null;
    Text: string;
    IsDisabled: boolean;
    // 지금 누를 수 있는 자리에 있는지. 보이지 않거나 다른 것에 가려져 있으면 false.
    IsReachable: boolean;
};

export type ScreenOperationStatus =
    | 'Ok'
    | 'NoScreen'
    | 'NotFound'
    | 'Ambiguous'
    | 'Disabled'
    | 'Covered'
    | 'NotFillable'
    | 'NoSuchOption'
    | 'BadValue';

export type ScreenOperationResult = {
    Status: ScreenOperationStatus;
    // Read일 때는 화면의 요소 전부. Fill과 Click일 때는 조작한 뒤의 그 요소 하나.
    Elements: ScreenElement[];
    // Target과 이름이 같은 요소의 수.
    MatchCount: number;
};

type ScreenOperationRequest = {
    Operation: 'Read' | 'Fill' | 'Click';
    // "<이름>" 또는 "<Section 이름>/<이름>".
    Target: string;
    Value: string;
};

// 화면(렌더러)에서 도는 함수. 글로 바뀌어 창에 넘어가므로 이 함수 밖의 것을 쓰지 않는다.
function OperateInPage(Request: ScreenOperationRequest): ScreenOperationResult
{
    const KindOf = (Item: HTMLElement): ScreenElementKind =>
    {
        if (Item instanceof HTMLInputElement)
        {
            if (Item.type === 'checkbox' || Item.type === 'radio')
            {
                return Item.type;
            }

            return Item.type === 'button' || Item.type === 'submit' ? 'button' : 'input';
        }

        if (Item instanceof HTMLTextAreaElement)
        {
            return 'textarea';
        }

        if (Item instanceof HTMLSelectElement)
        {
            return 'select';
        }

        return Item instanceof HTMLButtonElement ? 'button' : 'text';
    };
    const IsDisabled = (Item: HTMLElement): boolean =>
        (Item as HTMLButtonElement).disabled === true || Item.getAttribute('aria-disabled') === 'true';
    // 보이는 자리의 한가운데를 눌렀을 때 이 요소에 닿는지. 화면 밖에 있으면(스크롤하면 보이면) 닿는 것으로 본다.
    const IsReachable = (Item: HTMLElement): boolean =>
    {
        const Box = Item.getBoundingClientRect();

        if (Box.width === 0 || Box.height === 0 || getComputedStyle(Item).visibility === 'hidden')
        {
            return false;
        }

        const X = Box.left + Box.width / 2;
        const Y = Box.top + Box.height / 2;

        if (X < 0 || Y < 0 || X > window.innerWidth || Y > window.innerHeight)
        {
            return true;
        }

        const Top = document.elementFromPoint(X, Y);

        return Top != null && (Item.contains(Top) || Top.contains(Item));
    };
    const Describe = (Item: HTMLElement): ScreenElement =>
    {
        const Kind = KindOf(Item);
        const IsToggle = Kind === 'checkbox' || Kind === 'radio';
        const HasValue = Kind === 'input' || Kind === 'textarea' || Kind === 'select';

        return {
            Page: Item.closest('[data-ue-page]')?.getAttribute('data-ue-page') ?? null,
            Component: Item.closest('[data-ue-component]')?.getAttribute('data-ue-component') ?? null,
            Name: Item.getAttribute('data-ue-name') ?? '',
            Kind,
            Value: IsToggle ? String((Item as HTMLInputElement).checked) : (HasValue ? (Item as HTMLInputElement).value : null),
            Text: (Item.innerText ?? '').trim().slice(0, 2000),
            IsDisabled: IsDisabled(Item),
            IsReachable: IsReachable(Item),
        };
    };
    const Named = Array.from(document.querySelectorAll<HTMLElement>('[data-ue-name]'));

    if (Request.Operation === 'Read')
    {
        return { Status: 'Ok', Elements: Named.map(Describe), MatchCount: Named.length };
    }

    const Separator = Request.Target.lastIndexOf('/');
    const ComponentName = Separator >= 0 ? Request.Target.slice(0, Separator) : null;
    const ElementName = Request.Target.slice(Separator + 1);
    const Matches = Named.filter((Item) =>
        Item.getAttribute('data-ue-name') === ElementName
        && (ComponentName == null || Item.closest('[data-ue-component]')?.getAttribute('data-ue-component') === ComponentName));
    const Finish = (Status: ScreenOperationStatus): ScreenOperationResult =>
        ({ Status, Elements: Matches.length === 1 ? Matches.map(Describe) : [], MatchCount: Matches.length });
    const Item = Matches.length === 1 ? Matches[0] : undefined;

    if (Item == null)
    {
        return Finish(Matches.length === 0 ? 'NotFound' : 'Ambiguous');
    }

    const Kind = KindOf(Item);

    if (IsDisabled(Item))
    {
        return Finish('Disabled');
    }

    Item.scrollIntoView({ block: 'center', inline: 'center' });

    if (IsReachable(Item) === false)
    {
        return Finish('Covered');
    }

    if (Request.Operation === 'Click')
    {
        Item.click();

        return Finish('Ok');
    }

    if (Kind === 'checkbox' || Kind === 'radio')
    {
        // 라디오는 사람도 끌 수 없다. 끄려면 같은 묶음의 다른 라디오를 켠다.
        if (Request.Value !== 'true' && (Kind === 'radio' || Request.Value !== 'false'))
        {
            return Finish('BadValue');
        }

        if (String((Item as HTMLInputElement).checked) !== Request.Value)
        {
            Item.click();
        }

        return Finish('Ok');
    }

    if (Kind !== 'input' && Kind !== 'textarea' && Kind !== 'select')
    {
        return Finish('NotFillable');
    }

    if (Kind === 'select' && Array.from((Item as HTMLSelectElement).options).some((Option) => Option.value === Request.Value) === false)
    {
        return Finish('NoSuchOption');
    }

    // 값을 요소의 원래 setter로 넣고 이벤트를 일으킨다. 그래야 화면 프레임워크가 사람이 친 것으로 받아들인다.
    const Prototype = Kind === 'select'
        ? HTMLSelectElement.prototype
        : (Kind === 'textarea' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype);

    Item.focus();
    Object.getOwnPropertyDescriptor(Prototype, 'value')?.set?.call(Item, Request.Value);
    Item.dispatchEvent(new Event('input', { bubbles: true }));
    Item.dispatchEvent(new Event('change', { bubbles: true }));

    return Finish('Ok');
}

async function Operate(Request: ScreenOperationRequest): Promise<ScreenOperationResult>
{
    const Screen = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows().find((OpenWindow) => OpenWindow.isDestroyed() === false) ?? null;

    if (Screen == null)
    {
        return { Status: 'NoScreen', Elements: [], MatchCount: 0 };
    }

    return await Screen.webContents.executeJavaScript(`(${OperateInPage.toString()})(${JSON.stringify(Request)})`, true) as ScreenOperationResult;
}

// 지금 화면에서 이름표가 붙은 요소를 모두 읽는다.
export function ReadScreen(): Promise<ScreenOperationResult>
{
    return Operate({ Operation: 'Read', Target: '', Value: '' });
}

// 입력 요소에 값을 넣는다. 체크박스와 라디오는 'true' 또는 'false'를 받는다.
export function FillOnScreen(Target: string, Value: string): Promise<ScreenOperationResult>
{
    return Operate({ Operation: 'Fill', Target, Value });
}

// 요소를 누른다.
export function ClickOnScreen(Target: string): Promise<ScreenOperationResult>
{
    return Operate({ Operation: 'Click', Target, Value: '' });
}
