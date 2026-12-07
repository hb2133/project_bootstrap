import { AppShell } from '@/app/frontend/shell/AppShell';
import { BootstrapBasePanel } from '@/panels/base/BootstrapBasePanel/BootstrapBasePanel';

// 첫 BasePanel을 골라 AppShell 안에 넣는다. 화면이 하나뿐인 앱이라 고를 것은 이것 하나다.
export function App()
{
    return (
        <AppShell>
            <BootstrapBasePanel />
        </AppShell>
    );
}
