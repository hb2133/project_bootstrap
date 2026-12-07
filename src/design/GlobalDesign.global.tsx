// 전역 디자인 SSOT. 색상, 간격, 타이포, 반경, 그림자는 여기 정의한 CSS 변수만 사용한다.
// 테마는 라이트 하나만 둔다. 실행 로그만 어두운 배경을 쓴다.
// 글꼴은 따로 싣지 않고 시스템 글꼴을 쓴다. 카드는 그림자가 아니라 테두리로 구분한다.
const GlobalCss = `
:root
{
    --font-ui: "Segoe UI", "Malgun Gothic", system-ui, sans-serif;
    --font-mono: Consolas, "Cascadia Mono", "D2Coding", monospace;

    --text-xs: 12.5px;
    --text-sm: 13.5px;
    --text-md: 14.5px;
    --text-lg: 15px;
    --text-title: 30px;

    --radius-sm: 10px;
    --radius-md: 10px;
    --radius-lg: 16px;
    --radius-xl: 20px;

    --paper: #f6f7fb;
    --card: #ffffff;
    --ink: #1e2233;
    --ink-2: #5b6178;
    --ink-3: #9298ab;
    --line: #e4e7f0;
    --line-2: #cfd4e2;

    --accent: #4b53c4;
    --accent-tint: #eceefb;
    --accent-ring: #a9afee;

    --ok: #4b53c4;
    --ok-tint: #eceefb;
    --warn: #a2691a;
    --warn-tint: #fbf3e9;
    --warn-line: #ecd9b8;
    --err: #c04c40;
    --err-tint: #fff3ee;

    --btn: #4b53c4;
    --btn-hover: #3d44a8;
    --btn-text: #ffffff;
    --btn-soft: #eef0f6;
    --btn-soft-hover: #e4e7f0;
    --btn-soft-text: #4a5068;

    --term: #1b1f3a;
    --term-text: #e6e8f7;
    --term-dim: #8c92b8;
    --term-cmd: #c3c8ff;
    --term-bad: #ffb0a6;
    --term-warn: #f2c879;
    --term-good: #9fd4ff;

    --shadow-card: 0 0 0 1px var(--line);
    --shadow-pop: 0 24px 80px rgba(27, 31, 58, .19), 0 0 0 1px var(--line);
    --scrim: rgba(27, 31, 58, .4);
}

*, *::before, *::after { box-sizing: border-box; }
html, body, #root { height: 100%; margin: 0; }
body
{
    font-family: var(--font-ui);
    font-size: var(--text-md);
    line-height: 1.5;
    color: var(--ink);
    background: var(--paper);
    overflow: hidden;
    -webkit-font-smoothing: antialiased;
    user-select: none;
}
button, input { font: inherit; color: inherit; }
button { cursor: pointer; border: 0; background: none; padding: 0; }
button:disabled { cursor: not-allowed; }
input { user-select: text; }
svg { display: block; }
:focus { outline: none; }
:focus-visible { box-shadow: 0 0 0 3px var(--accent-ring); }
h1, h2, p { margin: 0; }

/* --- 공통 요소 --- */
.Mono { font-family: var(--font-mono); font-size: .92em; }
.Card { background: var(--card); border-radius: var(--radius-lg); box-shadow: var(--shadow-card); overflow: hidden; }
.GroupLabel { margin: 0 0 8px 2px; font-size: 11px; font-weight: 700; letter-spacing: .08em; color: var(--accent); }

.Btn
{
    display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 40px; padding: 0 16px;
    border-radius: var(--radius-md); font-size: var(--text-md); font-weight: 600; white-space: nowrap;
    background: var(--btn-soft); color: var(--btn-soft-text); box-shadow: var(--shadow-card); transition: background .15s, opacity .12s;
}
.Btn svg { width: 15px; height: 15px; }
.Btn:hover:not(:disabled) { background: var(--btn-soft-hover); }
.Btn:disabled { opacity: .45; }
.Btn:focus-visible { box-shadow: 0 0 0 3px var(--accent-ring); }
.Btn--primary { background: var(--btn); color: var(--btn-text); box-shadow: 0 4px 8px rgba(75, 83, 196, .1); padding: 0 24px; }
.Btn--primary:hover:not(:disabled) { background: var(--btn-hover); }
.Btn--primary:disabled { opacity: .32; }
.Btn--ghost { background: transparent; box-shadow: none; color: var(--ink-2); padding: 0 10px; }
.Btn--ghost:hover:not(:disabled) { background: var(--accent-tint); box-shadow: none; color: var(--accent); }
.Btn--small { height: 32px; padding: 0 12px; font-size: var(--text-sm); border-radius: var(--radius-sm); }
.Btn--danger { color: var(--err); }

.Switch
{
    appearance: none; -webkit-appearance: none; flex: none; margin: 0; cursor: pointer;
    width: 40px; height: 24px; border-radius: 999px; background: var(--line-2); position: relative; transition: background .15s;
}
.Switch::after
{
    content: ""; position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 50%;
    background: #fff; box-shadow: 0 1px 3px rgba(0, 0, 0, .3); transition: transform .15s;
}
.Switch:checked { background: var(--btn); }
.Switch:checked::after { transform: translateX(16px); background: var(--btn-text); }

.TextLink { color: var(--accent); font-weight: 600; text-decoration: underline; text-underline-offset: 3px; border-radius: 4px; }

@keyframes Spin { to { transform: rotate(360deg); } }
@keyframes Rise { from { opacity: 0; transform: translateY(6px); } }
@keyframes Fade { from { opacity: 0; } }
@keyframes Indeterminate { from { transform: translateX(-100%); } to { transform: translateX(265%); } }
`;

export function GlobalStyles()
{
    return <style>{GlobalCss}</style>;
}
