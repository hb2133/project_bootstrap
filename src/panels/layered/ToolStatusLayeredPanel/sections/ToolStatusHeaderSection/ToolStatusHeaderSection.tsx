type ToolStatusHeaderSectionProps = {
    TitleId: string;
    Title: string;
};

// 아래 버튼 줄의 "도구 상태" 버튼과 같은 모양.
function PanelIcon()
{
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 6.5h16M4 12h16M4 17.5h16" />
            <circle cx="8.5" cy="6.5" r="2" fill="var(--card)" />
            <circle cx="15.5" cy="12" r="2" fill="var(--card)" />
            <circle cx="10.5" cy="17.5" r="2" fill="var(--card)" />
        </svg>
    );
}

// 창의 머리: 아이콘과 제목. 몇 개가 준비됐는지는 아래 줄마다 보이므로 따로 적지 않는다.
export function ToolStatusHeaderSection(Props: ToolStatusHeaderSectionProps)
{
    return (
        <header className="ToolStatus__header" data-ue-component="ToolStatusHeaderSection" data-ue-root>
            <span className="ToolStatus__headerIcon"><PanelIcon /></span>
            <h2 className="ToolStatus__title" id={Props.TitleId} data-ue-name="ToolStatusTitle">{Props.Title}</h2>
        </header>
    );
}
