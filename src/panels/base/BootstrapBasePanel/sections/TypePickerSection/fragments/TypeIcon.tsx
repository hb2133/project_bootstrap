import type { TypeIconId } from '@/panels/base/BootstrapBasePanel/controller/BootstrapBasePanelTypes';

type TypeIconProps = {
    IconId: TypeIconId;
};

function IconShape(Props: TypeIconProps)
{
    switch (Props.IconId)
    {
        case 'Web':
            return (
                <>
                    <rect x="3" y="4.5" width="18" height="15" rx="3" />
                    <path d="M3 9.5h18" />
                    <path d="M6.6 7h.01M9.2 7h.01" strokeWidth="2" />
                </>
            );

        case 'Extension':
            return <path d="M9 4.6a2 2 0 0 1 4 0V6h3.5A1.5 1.5 0 0 1 18 7.5V11h1.4a2 2 0 0 1 0 4H18v3.5a1.5 1.5 0 0 1-1.5 1.5H13v-1.4a2 2 0 0 0-4 0V20H5.5A1.5 1.5 0 0 1 4 18.5V15h1.4a2 2 0 0 0 0-4H4V7.5A1.5 1.5 0 0 1 5.5 6H9z" />;

        case 'Monitor':
            return (
                <>
                    <rect x="3" y="4" width="18" height="12.5" rx="2.5" />
                    <path d="M8.5 20h7M12 16.5V20" />
                </>
            );

        case 'Laptop':
            return (
                <>
                    <path d="M5.5 6.5A1.5 1.5 0 0 1 7 5h10a1.5 1.5 0 0 1 1.5 1.5V15h-13z" />
                    <path d="M2.8 18.5h18.4" />
                </>
            );

        default:
            return (
                <>
                    <rect x="7" y="3" width="10" height="18" rx="2.5" />
                    <path d="M11 17.6h2" />
                </>
            );
    }
}

export function TypeIcon(Props: TypeIconProps)
{
    return (
        <svg
            className="TypePicker__icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
        >
            <IconShape IconId={Props.IconId} />
        </svg>
    );
}
