// 웹 앱(NodejsFront)이 starter를 정리할 때 쓰는 내용.

// Next.js 프로젝트의 타입 검사. tsc만 직접 돌리면 자동으로 만들어지는 타입이 낡았을 때 엉뚱한 오류가 난다.
// 1) 개발 서버가 남긴 타입(.next/dev/types)을 지운다. 서버가 꺼진 동안 지운 page를 계속 가리켜 오류를 내기 때문이다.
//    서버가 켜져 있을 때 지워도 문제없고, 다음에 경로가 바뀔 때 서버가 다시 만든다.
// 2) 경로 타입(.next/types)을 다시 만든다. Next.js가 안내하는 방식이다.
// 3) 검사한다.
export const NextTypecheckScript = [
    'node -e "require(\'fs\').rmSync(\'.next/dev/types\',{recursive:true,force:true})"',
    'next typegen',
    'tsc --noEmit',
].join(' && ');

// 객체가 아니면 빈 객체로 본다. package.json의 scripts처럼 없을 수도 있는 값을 펼칠 때 쓴다.
export function AsRecord(Value: unknown): Record<string, unknown>
{
    return typeof Value === 'object' && Value !== null ? Value as Record<string, unknown> : {};
}

// create-next-app이 넣는 README는 다른 배포 서비스를 안내하고 경로도 이 구조와 다르다. 명령만 적은 것으로 바꾼다.
export function BuildNextReadme(ProjectName: string): string
{
    return `# ${ProjectName}

- \`npm run dev\`: start the development server
- \`npm run lint\`: lint
- \`npm run typecheck\`: type check
- \`npm run build\`: production build

The rules for working in this project are in \`AGENTS.md\` and \`AgentWorks/\`.
`;
}
