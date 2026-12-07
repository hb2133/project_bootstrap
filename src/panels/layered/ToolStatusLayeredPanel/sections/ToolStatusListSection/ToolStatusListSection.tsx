import { UseToolStatusLayeredPanelActions } from '@/panels/layered/ToolStatusLayeredPanel/controller/ToolStatusLayeredPanelActionMap';
import type { ToolStatusMessage, ToolStatusTone } from '@/panels/layered/ToolStatusLayeredPanel/controller/ToolStatusLayeredPanelTypes';
import type { ToolStatusListSectionState } from '@/panels/layered/ToolStatusLayeredPanel/controller/state/ToolStatusListSectionState';
import { ToolGlyph } from '@/panels/layered/ToolStatusLayeredPanel/sections/ToolStatusListSection/fragments/ToolGlyph';

type ToolStatusListSectionProps = {
    LoadingLabel: string;
    State: ToolStatusListSectionState;
};

// 처음 목록을 받는 동안 보여 주는 빈 줄의 수. 도구 수와 같게 둔다.
const PlaceholderCount = 3;

// 오른쪽 한 마디 앞의 작은 기호. 준비됨은 체크, 쓸 수 없음은 느낌표, 없음은 가로줄.
function StateIcon(Props: { Tone: ToolStatusTone })
{
    return (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {Props.Tone === 'ok' && <path d="M3.8 8.4l2.7 2.7 5.7-6.2" />}
            {Props.Tone === 'warn' && <path d="M8 4.2v4.6M8 11.6v.1" />}
            {Props.Tone === 'off' && <path d="M4.5 8h7" />}
        </svg>
    );
}

function FolderIcon()
{
    return (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true">
            <path d="M1.8 4.2c0-.7.5-1.2 1.2-1.2h3l1.4 1.6H13c.7 0 1.2.5 1.2 1.2v6c0 .7-.5 1.2-1.2 1.2H3c-.7 0-1.2-.5-1.2-1.2z" />
        </svg>
    );
}

function TrashIcon()
{
    return (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2.8 4.3h10.4M6.3 4.3V2.9h3.4v1.4M4.2 4.3l.6 8.3c.1.7.6 1.2 1.3 1.2h3.8c.7 0 1.2-.5 1.3-1.2l.6-8.3" />
            <path d="M6.7 7v4.2M9.3 7v4.2" />
        </svg>
    );
}

function MessageIcon(Props: { Tone: ToolStatusMessage['Tone'] })
{
    return (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="8" cy="8" r="6.2" strokeWidth="1.4" />
            {Props.Tone === 'ok' && <path d="M5.3 8.2l1.9 1.9 3.6-3.9" />}
            {Props.Tone === 'error' && <path d="M8 4.9v3.6M8 10.9v.1" />}
        </svg>
    );
}

// 도구마다 한 줄: 아이콘, 이름과 잡힌 위치, 오른쪽에 버전(준비되지 않았으면 상태). 이 앱이 설치한 도구에만 지우기 버튼이 있다.
// 상태는 기호와 색, 오른쪽 한 마디로 알린다.
export function ToolStatusListSection(Props: ToolStatusListSectionProps)
{
    const Actions = UseToolStatusLayeredPanelActions();
    const State = Props.State;

    return (
        <div className="ToolStatus__content" data-ue-component="ToolStatusListSection" data-ue-root>
            {State.Tool.Rows == null && (
                <ul className="ToolStatus__list" aria-busy="true" aria-label={Props.LoadingLabel} data-ue-name="Loading">
                    {Array.from({ length: PlaceholderCount }, (_Unused, Index) => (
                        <li key={Index} className="ToolStatus__row ToolStatus__row--placeholder" aria-hidden="true">
                            <span className="ToolStatus__tile" />
                            <span className="ToolStatus__bones"><i /><i /></span>
                        </li>
                    ))}
                </ul>
            )}
            {State.Tool.Rows != null && (
                <ul className="ToolStatus__list">
                    {State.Tool.Views.map((Row) => (
                        <li key={Row.Id} className="ToolStatus__row" data-tone={Row.Tone} data-ue-name={`Tool-${Row.Id}`}>
                            <span className="ToolStatus__tile" data-tone={Row.Tone}><ToolGlyph Id={Row.Id} /></span>
                            <div className="ToolStatus__body">
                                <span className="ToolStatus__name">{Row.Name}</span>
                                {Row.Location != null && (
                                    <span className="ToolStatus__path" title={Row.FullLocation ?? undefined}><FolderIcon /><span className="Mono">{Row.Location}</span></span>
                                )}
                            </div>
                            <span className="ToolStatus__detail" data-tone={Row.Tone}><StateIcon Tone={Row.Tone} />{Row.Detail}</span>
                            {/* 지우기 버튼이 없는 줄도 같은 자리를 비워 두어, 오른쪽 한 마디가 줄마다 같은 세로선에 선다. */}
                            <div className="ToolStatus__action">
                                {Row.CanReset && (
                                    // 휴지통 아이콘만 있는 버튼. 글은 마우스를 올렸을 때와 화면 읽기 프로그램에만 준다.
                                    <button
                                        className="ToolStatus__reset"
                                        type="button"
                                        data-ue-name={`Reset-${Row.Id}`}
                                        data-busy={Row.IsResetting}
                                        disabled={Row.IsResetDisabled}
                                        title={Row.ResetTitle}
                                        aria-label={Row.ResetTitle}
                                        onClick={() => void Actions.ResetTool({ ToolId: Row.Id })}
                                    >
                                        {Row.IsResetting && <span className="ToolStatus__spinner" aria-hidden="true" />}
                                        {Row.IsResetting === false && <TrashIcon />}
                                    </button>
                                )}
                            </div>
                        </li>
                    ))}
                </ul>
            )}
            {State.Message.Value != null && (
                <p className="ToolStatus__message" data-tone={State.Message.Value.Tone} role="status" data-ue-name="Message">
                    <MessageIcon Tone={State.Message.Value.Tone} />
                    <span>{State.Message.Value.Text}</span>
                </p>
            )}
        </div>
    );
}
