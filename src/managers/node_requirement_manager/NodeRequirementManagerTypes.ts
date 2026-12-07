// NodeRequirementManager가 내놓는 자료형.

// 어떤 패키지가 요구하는 Node.js 버전 범위. npm에 적힌 engines.node 값 그대로다.
// 예: ">=22", "^20.19.0 || ^22.13.0 || >=24".
export interface NodeEngineRange
{
    Package: string;
    Range: string;
}

// Node.js가 맞춰야 하는 조건. 둘 다 만족해야 한다.
// Ranges는 만들 때 npm에 물어서 알아낸 것이다. 이 도구를 고치지 않아도 프레임워크가 요구 버전을 올리면 따라간다.
// Minimum은 타입 데이터의 node_minimum(조사해 둔 가장 낮은 버전)이다. npm에 묻지 못해도 이 값은 본다.
export interface NodeRequirement
{
    Ranges: NodeEngineRange[];
    Minimum: string | null;
}
