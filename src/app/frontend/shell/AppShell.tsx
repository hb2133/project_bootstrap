import type { PropsWithChildren } from 'react';
import { GlobalStyles } from '@/design/GlobalDesign.global';
import './AppShell.css';

// 창 전체에 유지되는 셸. 입구(App.tsx)가 넣어 준 BasePanel을 담는다. Panel을 직접 가져오지 않는다.
// 제목 표시줄은 그리지 않는다. 창의 기본 제목 표시줄을 쓴다.
export function AppShell(Props: PropsWithChildren)
{
    return (
        <div className="AppShell">
            <GlobalStyles />
            <div className="AppShell__body">
                {Props.children}
            </div>
        </div>
    );
}
