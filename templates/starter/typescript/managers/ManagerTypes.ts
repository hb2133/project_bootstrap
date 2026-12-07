// Manager의 유형. 어느 것에도 해당하지 않으면 Manager로 만들지 않는다.
// enum이 아니라 상수 객체로 적었다. 프레임워크 도구가 어떤 TypeScript 설정을 넣어도 컴파일되게 하려는 것이다.
export const ManagerType = {
    // 기준 데이터형. 파일로 둔 기준 데이터를 읽어 들고 있으면서 조회하게 해 준다. managers/data 아래에 둔다.
    ReferenceData: 'ReferenceData',
    // 보관형. 화면보다 오래 남아야 하는 상태를 보관한다.
    Keeper: 'Keeper',
    // 외부 연동형. core의 외부 연동 구현(파일, 네트워크, 플랫폼 API)을 부른다. Action이 외부 연동을 쓰는 길이며, 외부 호출이 하나뿐이어도 만든다. 호출을 둘 이상 묶거나 그 순서를 세우는 일도 맡는다.
    Integration: 'Integration',
    // 규칙형. 어디서 물어도 같은 답이 나와야 하는 정책, 검증, 계산을 맡는다.
    Rule: 'Rule',
    // 지휘형. 다른 Manager들의 순서를 지휘한다.
    Conductor: 'Conductor',
    // 헬퍼형. 앱의 내용과 무관하게 여러 곳이 쓰는 도우미 기능을 맡는다. 역할별로 나눈다. managers/helper 아래에 둔다.
    Helper: 'Helper',
    // 명령형. 밖에서 온 명령을 받아 다른 Manager에게 시킨다. 명령의 설명, 인자, 실행할 함수를 함께 가진다. managers/command 아래에 둔다.
    Command: 'Command',
} as const;

export type ManagerType = typeof ManagerType[keyof typeof ManagerType];
