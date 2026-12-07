type StateGlyphProps = {
    Glyph: 'Check' | 'Cross' | 'Info' | 'None';
};

// 진행 상태를 나타내는 작은 기호.
export function StateGlyph(Props: StateGlyphProps)
{
    if (Props.Glyph === 'None')
    {
        return null;
    }

    return (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {Props.Glyph === 'Check' && <path d="M3.5 8.5l3 3 6-7" />}
            {Props.Glyph === 'Cross' && <path d="M4 4l8 8M12 4l-8 8" />}
            {Props.Glyph === 'Info' && <path d="M8 7.3v4M8 4.6v.2" />}
        </svg>
    );
}
