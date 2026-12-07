import type { ToolId } from '@/define/ToolTypes';

type ToolGlyphProps = {
    Id: ToolId;
};

// 도구마다의 선 아이콘. 공식 로고를 옮기지 않고, 앱의 다른 아이콘(24 격자, 선 1.6)과 같은 결로 그린다.
function GlyphShape(Props: ToolGlyphProps)
{
    switch (Props.Id)
    {
        // 육각형 안의 N
        case 'node':
            return (
                <>
                    <path d="M12 2.9l7.9 4.55v9.1L12 21.1l-7.9-4.55v-9.1z" />
                    <path d="M9.6 15V9.4l4.8 5.2V9" />
                </>
            );

        // 갈라지는 가지
        case 'git':
            return (
                <>
                    <circle cx="7" cy="5.8" r="2.1" />
                    <circle cx="7" cy="18.2" r="2.1" />
                    <circle cx="17" cy="9" r="2.1" />
                    <path d="M7 7.9v8.2" />
                    <path d="M17 11.1c0 3.6-3.4 4.4-8.3 5.6" />
                </>
            );

        // 사선 하나와 그 아래의 꺾쇠
        default:
            return (
                <>
                    <path d="M15.8 3.6L6 13.4" />
                    <path d="M15.8 11.4l-4.8 4.8 4.8 4.8" />
                </>
            );
    }
}

export function ToolGlyph(Props: ToolGlyphProps)
{
    return (
        <svg
            className="ToolStatus__glyph"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <GlyphShape Id={Props.Id} />
        </svg>
    );
}
