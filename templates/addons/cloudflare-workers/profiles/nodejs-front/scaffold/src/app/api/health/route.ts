import { CreateWorkerHealthPayload } from "@/core/addons/cloudflare-workers/WorkerHealth";

// Keep this response stable so a deployment session can verify the running Worker.
export function GET(): Response
{
    return Response.json(
        CreateWorkerHealthPayload(),
        {
            status: 200,
            headers: {
                "Cache-Control": "no-store",
            },
        },
    );
}
