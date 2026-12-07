export type AppRouteIntent = {
    PanelId: string;
    Payload?: unknown;
};

export class AppNavigator
{
    public Navigate(Intent: AppRouteIntent): void
    {
        void Intent;
    }
}
