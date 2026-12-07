/**
 * Cloudflare direct-deployment contract:
 * - This runtime can be deployed from the local project without Git or a remote repository.
 * - Run `npm run cloudflare:check` for a quick check without a build, and `npm run cloudflare:verify` before uploading.
 * - Authenticate once with the Cloudflare CLI that vinext installed, then run `npm run cloudflare:deploy`.
 * - Keep credentials outside source files and generated documentation.
 */
export const CloudflareWorkerProfile = "cloudflare-direct" as const;

export interface WorkerHealthPayload
{
    Status: "ok";
    Runtime: "cloudflare-workers";
    Profile: typeof CloudflareWorkerProfile;
}

export function CreateWorkerHealthPayload(): WorkerHealthPayload
{
    return {
        Status: "ok",
        Runtime: "cloudflare-workers",
        Profile: CloudflareWorkerProfile,
    };
}
