import { useQuery } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { CardShell } from "@/client/components/CardShell";
import { StatTile } from "@/client/components/StatTile";
import {
  moreDetailsClass,
  StatGridSkeleton,
} from "@/client/features/dashboard/cardParts";
import { getDataforseoUsage } from "@/serverFunctions/dataforseoUsage";

// Below this the next audit or rank-tracker run can stop part way.
const LOW_BALANCE_USD = 5;

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function money(value: number | null): string {
  if (value === null) return "—";
  if (value > 0 && value < 0.01) return "<$0.01";
  return usd.format(value);
}

function checkedTime(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleTimeString(undefined, {
        hour: "2-digit",
        minute: "2-digit",
      });
}

/**
 * Self-host only: the server's own DataForSEO account, shared by every
 * project. Hidden on hosted OpenSEO, which bills through credits instead.
 */
export function DataforseoUsageCard() {
  const usageQuery = useQuery({
    queryKey: ["dataforseoUsage"],
    queryFn: () => getDataforseoUsage(),
    staleTime: 60_000,
  });
  const usage = usageQuery.data;
  if (usage?.status === "self_host_only") return null;

  const low = usage?.balance != null && usage.balance < LOW_BALANCE_USD;
  return (
    <CardShell
      title="DataForSEO balance"
      stamp={
        usage
          ? `DataForSEO account · all projects · checked ${checkedTime(usage.checkedAt)}`
          : undefined
      }
      action={
        <a
          href="https://app.dataforseo.com/"
          target="_blank"
          rel="noopener noreferrer"
          className={moreDetailsClass}
        >
          DataForSEO
          <ExternalLink className="size-3" />
        </a>
      }
    >
      {usageQuery.isError || usage?.status === "unavailable" ? (
        <p className="text-sm text-muted-foreground">
          Couldn&rsquo;t read the DataForSEO account
          {usage?.providerHttpStatus
            ? ` (HTTP ${usage.providerHttpStatus})`
            : ""}
          . This doesn&rsquo;t mean the balance is zero; check the API
          credentials before running paid research.
        </p>
      ) : !usage ? (
        <StatGridSkeleton />
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <StatTile
            label="Remaining"
            value={money(usage.balance)}
            tone={low ? "destructive" : undefined}
            hint={low ? "Running low: top up soon" : undefined}
          />
          <StatTile
            label="Spent last 24 h"
            value={money(usage.rollingDaySpend)}
          />
          <StatTile
            label="Deposited in total"
            value={money(usage.depositedTotal)}
          />
        </div>
      )}
    </CardShell>
  );
}
