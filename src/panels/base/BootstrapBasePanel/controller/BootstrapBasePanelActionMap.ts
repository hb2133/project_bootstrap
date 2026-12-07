import { createContext, useContext } from 'react';
import type { BoundActions } from '@/panels/ActionTypes';
import { CopyCommandAction } from '@/panels/base/BootstrapBasePanel/controller/actions/command/CopyCommandAction';
import { BrowseTargetAction } from '@/panels/base/BootstrapBasePanel/controller/actions/project/BrowseTargetAction';
import { CheckNameAction } from '@/panels/base/BootstrapBasePanel/controller/actions/project/CheckNameAction';
import { CheckProjectRootAction } from '@/panels/base/BootstrapBasePanel/controller/actions/project/CheckProjectRootAction';
import { CancelRunAction } from '@/panels/base/BootstrapBasePanel/controller/actions/run/CancelRunAction';
import { PrepareCreateAction } from '@/panels/base/BootstrapBasePanel/controller/actions/run/PrepareCreateAction';
import { PrepareDryRunAction } from '@/panels/base/BootstrapBasePanel/controller/actions/run/PrepareDryRunAction';
import { RecordRunEventAction } from '@/panels/base/BootstrapBasePanel/controller/actions/run/RecordRunEventAction';
import { ReturnToSetupAction } from '@/panels/base/BootstrapBasePanel/controller/actions/run/ReturnToSetupAction';
import { RevealProjectAction } from '@/panels/base/BootstrapBasePanel/controller/actions/run/RevealProjectAction';
import { ShowRunStateAction } from '@/panels/base/BootstrapBasePanel/controller/actions/run/ShowRunStateAction';
import { StartGenerationAction } from '@/panels/base/BootstrapBasePanel/controller/actions/run/StartGenerationAction';
import { CheckSetupAction } from '@/panels/base/BootstrapBasePanel/controller/actions/setup/CheckSetupAction';
import { PickTypeAction } from '@/panels/base/BootstrapBasePanel/controller/actions/setup/PickTypeAction';
import { PrepareSetupAction } from '@/panels/base/BootstrapBasePanel/controller/actions/setup/PrepareSetupAction';
import { CheckToolsAction } from '@/panels/base/BootstrapBasePanel/controller/actions/tools/CheckToolsAction';
import { ConfirmToolResetAction } from '@/panels/base/BootstrapBasePanel/controller/actions/tools/ConfirmToolResetAction';
import { InstallToolsAction } from '@/panels/base/BootstrapBasePanel/controller/actions/tools/InstallToolsAction';
import { OpenToolDownloadAction } from '@/panels/base/BootstrapBasePanel/controller/actions/tools/OpenToolDownloadAction';
import { OpenToolStatusAction } from '@/panels/base/BootstrapBasePanel/controller/actions/tools/OpenToolStatusAction';
import { RecordToolEventAction } from '@/panels/base/BootstrapBasePanel/controller/actions/tools/RecordToolEventAction';

// BootstrapBasePanel의 Action 등록표. 이 화면이 하는 일(동사)의 목차다. actions/의 영역 폴더마다 한 묶음으로 모으고, 묶음 앞에 폴더 이름을 단다.
// Controller가 이 표를 묶어서 내놓고, root와 Section은 묶인 것만 부른다 (UseBootstrapBasePanelActions).
// 입력 칸이나 스위치의 값을 그대로 기록하는 일은 여기에 없다. Controller의 UIStateEdit로 기록한다.
// 화면에 보일 값을 계산해서 정하는 일은 Action이다 (CheckSetup, ShowRunState). 값을 바꾼 곳이 이어서 부른다.
// Action은 다른 Action을 부르지 않는다. 한 일에 Action이 여럿 필요하면 부르는 곳이 앞 Action이 끝난 뒤에 다음 Action을 부른다.
export const BootstrapBasePanelActionMap = {
    // setup/ — 설정 화면. 준비는 화면이 열릴 때 Controller가 부르고, 타입 고르기는 타입 카드가, 검사는 설정 화면에 보이는 것을 바꾼 곳이 이어서 부른다.
    PrepareSetup: new PrepareSetupAction(),
    PickType: new PickTypeAction(),
    CheckSetup: new CheckSetupAction(),

    // project/ — 이름과 위치. 이름 확인은 이름이나 타입을 바꾼 곳이 이어서 부르고, 폴더 확인은 입력이 멈춘 뒤에 Controller가 부른다.
    BrowseTarget: new BrowseTargetAction(),
    CheckName: new CheckNameAction(),
    CheckProjectRoot: new CheckProjectRootAction(),

    // tools/ — 필요한 도구. 설정(타입, 프레임워크 초기화, Git, 추가 기능)을 바꾼 곳이 이어서 CheckTools를 부른다.
    CheckTools: new CheckToolsAction(),
    InstallTools: new InstallToolsAction(),
    OpenToolDownload: new OpenToolDownloadAction(),
    // 설치의 진행. 구독 Controller가 이벤트를 받을 때마다 부른다
    RecordToolEvent: new RecordToolEventAction(),
    // 도구 상태 창. 여는 것은 도구 상태 버튼이 부르고, 지우기 전의 확인은 그 창이 이 화면에 요청한다
    OpenToolStatus: new OpenToolStatusAction(),
    ConfirmToolReset: new ConfirmToolResetAction(),

    // command/ — 실행 명령 창
    CopyCommand: new CopyCommandAction(),

    // run/ — 실행. 만들기와 미리 실행은 부르는 곳이 확인(PrepareCreate, PrepareDryRun)의 Success(true)를 받은 뒤에 StartGeneration을 부른다.
    PrepareDryRun: new PrepareDryRunAction(),
    PrepareCreate: new PrepareCreateAction(),
    StartGeneration: new StartGenerationAction(),
    CancelRun: new CancelRunAction(),
    RevealProject: new RevealProjectAction(),
    // 실행을 마친 화면의 설정으로 돌아가기와 새 프로젝트, 그 화면의 만들기가 확인에서 막혔을 때. 부른 곳이 이어서 도구를 다시 확인한다.
    ReturnToSetup: new ReturnToSetupAction(),
    // 엔진이 알린 진행은 구독 Controller가 기록하게 하고, 실행 상태가 바뀐 곳은 이어서 ShowRunState를 부른다.
    RecordRunEvent: new RecordRunEventAction(),
    ShowRunState: new ShowRunStateAction(),
};

// Controller가 이 표로 묶은 Action. root와 Section이 부른다.
export type BootstrapBasePanelActions = BoundActions<typeof BootstrapBasePanelActionMap>;

// Section이 root를 거치지 않고 묶인 Action을 쓰는 길. root가 Controller의 묶음을 이 Provider로 건넨다.
export const BootstrapBasePanelActionBundle = createContext<BootstrapBasePanelActions | null>(null);

export function UseBootstrapBasePanelActions(): BootstrapBasePanelActions
{
    const Actions = useContext(BootstrapBasePanelActionBundle);

    if (Actions == null)
    {
        throw new Error('UseBootstrapBasePanelActions was called outside BootstrapBasePanel.');
    }

    return Actions;
}
