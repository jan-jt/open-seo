import { createServerFn } from "@tanstack/react-start";
import { DataforseoUsageService } from "@/server/features/dataforseo-usage/services/DataforseoUsageService";
import { requireAuthenticatedContext } from "@/serverFunctions/middleware";

// Dashboard card: the self-hosted server's own DataForSEO balance. Free
// account-data read; hosted mode answers `self_host_only` without calling it.
export const getDataforseoUsage = createServerFn({ method: "POST" })
  .middleware(requireAuthenticatedContext)
  .handler(() => DataforseoUsageService.getUsage());
