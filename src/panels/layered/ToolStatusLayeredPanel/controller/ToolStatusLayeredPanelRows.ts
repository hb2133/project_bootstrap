import { Strings } from '@/core/localization/Strings';
import type { ToolStatusRow } from '@/managers/process_bridge/tool_readiness_manager/ToolReadinessManagerTypes';
import type { ToolStatusRowView, ToolStatusTone } from '@/panels/layered/ToolStatusLayeredPanel/controller/ToolStatusLayeredPanelTypes';
import type { ToolStatusLayeredPanelState } from '@/panels/layered/ToolStatusLayeredPanel/controller/state/ToolStatusLayeredPanelState';

// Controller의 보조 파일: 도구 줄의 모양. 줄마다 보일 색, 오른쪽 한 마디, 줄인 위치, 지우기 버튼을 상태에서 계산한다.
// 목록이나 지우기, 받는 중 표시를 바꾼 Action이 불러서 그 결과를 기록한다. View는 기록된 칸을 그대로 그린다.

const StateLabels: Record<ToolStatusRow['Presence'], string> = {
    ready: Strings.ToolStatus.Ready,
    missing: Strings.ToolStatus.Missing,
    unanswered: Strings.ToolStatus.Unanswered,
    unlisted: Strings.ToolStatus.Unlisted,
};

const StateTones: Record<ToolStatusRow['Presence'], ToolStatusTone> = {
    ready: 'ok',
    missing: 'off',
    unanswered: 'warn',
    unlisted: 'warn',
};

// 줄에 보일 위치. 길면 앞과 끝을 남기고 가운데를 줄인다. 끝에 실행 파일의 이름이 있어서 끝을 더 남긴다.
// 최대 길이는 창 폭(560px 고정)에서 경로 칸(폴더 아이콘을 빼고 약 300px)에 고정 폭 글꼴로 들어가는 글자 수(약 43자)보다 조금 작게 둔다.
const LocationMaxLength = 40;
const LocationHeadLength = 15;

function ShortenLocation(Location: string): string
{
    if (Location.length <= LocationMaxLength)
    {
        return Location;
    }

    const TailLength = LocationMaxLength - LocationHeadLength - 1;

    return `${Location.slice(0, LocationHeadLength)}…${Location.slice(Location.length - TailLength)}`;
}

export function SelectRowViews(State: ToolStatusLayeredPanelState): ToolStatusRowView[]
{
    const List = State.ToolStatusListSection;
    const ResettingId = List.Reset.ResettingId;
    const IsBusy = State.ToolStatusActionSection.Recheck.IsBusy;

    return (List.Tool.Rows ?? []).map((Row): ToolStatusRowView =>
    {
        let ResetLabel = Strings.ToolStatus.Reset;
        let Location: string | null = null;
        // 준비됐으면 버전, 아니면 상태. 버전을 읽지 못했으면 상태(준비됨)를 쓴다.
        let Detail = StateLabels[Row.Presence];

        if (Row.Location != null)
        {
            Location = ShortenLocation(Row.Location);
        }

        if (Row.Presence === 'ready' && Row.Version != null)
        {
            Detail = Row.Version;
        }

        if (ResettingId === Row.Id)
        {
            ResetLabel = Strings.ToolStatus.Resetting;
        }

        return {
            Id: Row.Id,
            Name: Row.Name,
            Tone: StateTones[Row.Presence],
            Detail,
            Location,
            FullLocation: Row.Location,
            CanReset: Row.CanReset,
            ResetTitle: `${Row.Name} ${ResetLabel}`,
            IsResetting: ResettingId === Row.Id,
            IsResetDisabled: ResettingId != null || IsBusy,
        };
    });
}

// 다시 확인 버튼을 누를 수 있는지. 목록을 받거나 도구를 지우는 동안은 꺼진다.
export function SelectIsRecheckEnabled(State: ToolStatusLayeredPanelState): boolean
{
    return State.ToolStatusActionSection.Recheck.IsBusy === false && State.ToolStatusListSection.Reset.ResettingId == null;
}
