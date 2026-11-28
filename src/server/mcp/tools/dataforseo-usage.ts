import { z } from "zod";
import { DataforseoUsageService } from "@/server/features/dataforseo-usage/services/DataforseoUsageService";
import { mcpResponse } from "@/server/mcp/formatters";

export const getDataforseoUsageTool = {
  name: "get_dataforseo_usage",
  config: {
    title: "DataForSEO usage",
    description:
      "Checks the self-hosted server's DataForSEO connection, remaining USD balance, lifetime deposits and rolling day/minute spend. Calls only the free account-data endpoint; no SEO research or credits. Account-wide totals, not per-project budgets. Unavailable on hosted OpenSEO to protect its shared provider account.",
    inputSchema: {} as Record<string, never>,
    outputSchema: z.looseObject({
      status: z.enum(["connected", "unavailable", "self_host_only"]),
      checkedAt: z.string(),
      currency: z.literal("USD"),
      balance: z.number().nullable(),
      depositedTotal: z.number().nullable(),
      rollingDaySpend: z.number().nullable(),
      rollingMinuteSpend: z.number().nullable(),
      providerHttpStatus: z.number().nullable(),
    }),
    annotations: {
      readOnlyHint: true,
      openWorldHint: true,
      destructiveHint: false,
    },
  },
  handler: async (_args: Record<string, never>) => {
    const usage = await DataforseoUsageService.getUsage();
    if (usage.status === "self_host_only") {
      return mcpResponse({
        text: "Provider account usage is available only on self-hosted OpenSEO.",
        structuredContent: usage,
      });
    }
    if (usage.status === "connected") {
      return mcpResponse({
        text: `DataForSEO connected. USD balance: ${usage.balance ?? "unknown"}; rolling day spend: ${usage.rollingDaySpend ?? "unknown"}. This free read reports account-wide usage and does not enforce a spending cap.`,
        structuredContent: usage,
      });
    }
    return mcpResponse({
      text: usage.providerHttpStatus
        ? `The server's free DataForSEO account read failed with HTTP ${usage.providerHttpStatus}. Check provider API access and deployed credentials before running paid research. This does not establish that the balance is zero.`
        : "The server could not read DataForSEO account usage. Check configuration and provider availability before paid research; balance is unknown.",
      structuredContent: usage,
    });
  },
};
