import type {
    FieldHintView,
    NameCheckResult,
    RootCheckResult,
    SegmentView,
} from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTypes';

// ProjectFieldsSection이 기억하는 것. 정의(모양과 처음 값)만 둔다.
// 실제 값은 Controller가 보관하고, UIStateEdit.ProjectFieldsSection의 setter로만 바꾼다.
// 칸 이름은 그 요소의 이름표(data-ue-name)다. 같은 꼴이 반복되는 요소(Screen.<id>)는 묶음 하나다.
// 계산해서 정하는 칸(IsInvalid, Segments, Hint.View)은 설정 검사(CheckSetupAction)가 기록하고, Section은 그대로 그린다.
export interface ProjectFieldsSectionState
{
    // 이름 칸 (ProjectName). IsInvalid는 이름 규칙에 걸렸는지.
    ProjectName: { Value: string; IsInvalid: boolean };
    // 위치 칸 (TargetPath). 비어 있으면 화면이 열릴 때 받는 목록의 기본 위치로 채운다.
    TargetPath: { Value: string };
    // 브라우저 확장의 화면 고르기 (Screen.<id>). Selected는 고른 화면의 Id. Segments는 보이는 선택지와 고름 표시이고, 확장 타입이 아니면 비어 있다.
    Screen: { Selected: string; Segments: SegmentView[] };
    // "기존 폴더에 추가" (EnableReuse로 켜고 DisableReuse로 끈다). 이름이나 위치를 바꾸면 꺼진다.
    Reuse: { IsOn: boolean };
    // 이름과 위치 칸 아래의 안내 (Hint). RootCheck, NameCheck는 확인 결과이고, View는 지금 보이는 안내(없으면 null)다.
    // 각 결과는 어떤 값으로 확인했는지 함께 담고 있어서, 값이 바뀐 뒤의 옛 결과는 쓰이지 않는다.
    Hint: { RootCheck: RootCheckResult | null; NameCheck: NameCheckResult | null; View: FieldHintView | null };
}

export const InitialProjectFieldsSectionState: ProjectFieldsSectionState = {
    ProjectName: { Value: '', IsInvalid: false },
    TargetPath: { Value: '' },
    // 고를 수 있는 화면 목록(Setup의 WxtEntryOptions)의 첫 항목.
    Screen: { Selected: 'popup', Segments: [] },
    Reuse: { IsOn: false },
    Hint: { RootCheck: null, NameCheck: null, View: null },
};
