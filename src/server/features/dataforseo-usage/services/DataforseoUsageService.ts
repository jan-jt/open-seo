import { fetchUserData } from "@/server/lib/dataforseo/appendix";
import { asAppError } from "@/server/lib/errors";
import { isHostedServerAuthMode } from "@/server/lib/runtime-env";

const spendKeys = [
  "total_serp",
  "total_keywords_data",
  "total_dataforseo_labs",
  "total_backlinks",
  "total_on_page",
  "total_business_data",
  "total_domain_analytics",
  "total_merchant",
  "total_app_data",
  "total_content_analysis",
  "total_content_generation",
  "total_appendix",
];

const moneyValue = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : null;

function spendTotal(stats: Record<string, unknown> | null | undefined) {
  if (!stats) return null;
  const total = moneyValue(stats.total);
  if (total !== null) return total;
  const values = spendKeys.map((key) => moneyValue(stats[key]));
  return values.some((value) => value !== null)
    ? values.reduce<number>((sum, value) => sum + (value ?? 0), 0)
    : null;
}

type DataforseoUsage = {
  status: "connected" | "unavailable" | "self_host_only";
  checkedAt: string;
  currency: "USD";
  balance: number | null;
  depositedTotal: number | null;
  rollingDaySpend: number | null;
  rollingMinuteSpend: number | null;
  providerHttpStatus: number | null;
};

/**
 * Account-wide DataForSEO balance and rolling spend from the free account-data
 * endpoint, for the MCP tool and the dashboard card. Self-host only: hosted
 * OpenSEO shares one provider account, so it never reads it. Only sanitized
 * money figures leave this service, never the provider login or raw fields.
 */
async function getUsage(): Promise<DataforseoUsage> {
  const snapshot = {
    checkedAt: new Date().toISOString(),
    currency: "USD" as const,
    balance: null,
    depositedTotal: null,
    rollingDaySpend: null,
    rollingMinuteSpend: null,
    providerHttpStatus: null,
  };
  if (await isHostedServerAuthMode()) {
    return { ...snapshot, status: "self_host_only" };
  }
  try {
    const account = await fetchUserData();
    if (!account) throw new Error("Empty provider account result");
    const money = account.money;
    return {
      ...snapshot,
      status: "connected",
      balance: moneyValue(money?.balance),
      depositedTotal: moneyValue(money?.total),
      rollingDaySpend: spendTotal(money?.statistics?.day),
      rollingMinuteSpend: spendTotal(money?.statistics?.minute),
    };
  } catch (error) {
    // Provider bodies can contain account details or HTML with IP addresses.
    // Expose only the HTTP status; keep the original error in server logs.
    const rawStatus = asAppError(error)?.details?.providerStatus;
    const httpStatus = rawStatus ? Number(rawStatus) : null;
    console.error("[dataforseo-usage] free account read failed", error);
    return {
      ...snapshot,
      status: "unavailable",
      providerHttpStatus:
        httpStatus && httpStatus >= 100 && httpStatus <= 599
          ? httpStatus
          : null,
    };
  }
}

export const DataforseoUsageService = { getUsage };
