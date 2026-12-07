// npm 레지스트리에 직접 묻는다. npm 프로그램을 실행하지 않으므로 Node.js가 없는 PC에서도 되고, 기다리는 시간을 정할 수 있다.

const RegistryUrl = 'https://registry.npmjs.org';

// 패키지의 최신판이 요구하는 Node.js 범위(engines.node). 예: ">=22", "^20.19.0 || ^22.13.0 || >=24".
// 패키지가 적어 두지 않았거나, 네트워크가 안 되거나, TimeoutMs 안에 답이 오지 않으면 null.
export async function FetchNodeEngineRange(PackageName: string, TimeoutMs: number): Promise<string | null>
{
    try
    {
        // 범위가 붙은 이름(@a/b)의 빗금은 %2F로 적는다.
        const Address = `${RegistryUrl}/${PackageName.replace('/', '%2F')}/latest`;
        const Response = await fetch(Address, { signal: AbortSignal.timeout(TimeoutMs) });

        if (Response.ok === false)
        {
            return null;
        }

        const Manifest = await Response.json() as { engines?: { node?: unknown } } | null;
        const Range = Manifest?.engines?.node;

        if (typeof Range !== 'string' || Range.trim() === '')
        {
            return null;
        }

        return Range;
    }
    catch
    {
        return null;
    }
}
