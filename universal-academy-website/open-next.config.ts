import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

/**
 * Prerendered pages are served from Workers static assets (read-only; the demo has no ISR). Everything that
 * changes at runtime (portals, inbox, alumni) is rendered per request and stored in D1 (src/lib/demo-store.ts).
 * R2, the recommended incremental cache, is not enabled on this account.
 */
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});
