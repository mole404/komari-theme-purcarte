import { Card, CardContent } from "@/components/ui/card";
import type { NodeData } from "@/types/node";
import { memo, useMemo, type ReactNode } from "react";
import {
  formatBytes,
  formatUptime,
  formatTrafficLimit,
  cn,
} from "@/utils";
import { CircleProgress } from "@/components/ui/progress-circle";
import { useNodeCommons } from "@/hooks/useNodeCommons";
import { useLiveData } from "@/contexts/LiveDataContext";
import { useLocale } from "@/config/hooks";

interface InfoItemProps {
  label: string;
  value: ReactNode;
  className?: string;
}

const InfoItem = ({ label, value, className }: InfoItemProps) => (
  <div className={cn("min-w-0", className)}>
    <p className="text-secondary-foreground">{label}</p>
    {typeof value === "string" ? <p className="break-words">{value}</p> : value}
  </div>
);

interface InstanceProps {
  node: NodeData;
}

const Instance = memo(({ node }: InstanceProps) => {
  const { liveData } = useLiveData();
  const nodeWithStats = useMemo(
    () => ({
      ...node,
      stats: liveData?.[node.uuid],
    }),
    [node, liveData]
  );

  const { stats, isOnline, trafficPercentage } = useNodeCommons(nodeWithStats);
  const { t } = useLocale();

  const swapValue = useMemo(() => {
    if (node.swap_total === 0) return t("node.off");
    if (stats && isOnline) {
      return `${formatBytes(stats.swap)} / ${formatBytes(node.swap_total)}`;
    }
    return `${t("node.notAvailable")} / ${formatBytes(node.swap_total)}`;
  }, [node.swap_total, stats, isOnline, t]);

  return (
    <Card className="h-full">
      <CardContent className="grid grid-cols-2 @md:grid-cols-3 @lg:grid-cols-[minmax(0,240px)_minmax(0,200px)_minmax(0,210px)_minmax(0,170px)] @lg:justify-center @lg:gap-x-28 @lg:pl-12 gap-x-6 gap-y-5 p-5">
        <InfoItem
          label={t("instancePage.cpu")}
          value={`${node.cpu_name} (x${node.cpu_cores})`}
        />
        <InfoItem label={t("instancePage.architecture")} value={node.arch} />
        <InfoItem
          label={t("instancePage.virtualization")}
          value={node.virtualization}
        />
        <InfoItem
          label={t("instancePage.gpu")}
          value={node.gpu_name || t("node.notAvailable")}
        />
        <InfoItem label={t("instancePage.os")} value={node.os} />
        <InfoItem
          label={t("instancePage.kernelVersion")}
          value={node.kernel_version || t("node.notAvailable")}
        />
        <InfoItem
          label={t("instancePage.mem")}
          value={
            stats && isOnline
              ? `${formatBytes(stats.ram)} / ${formatBytes(node.mem_total)}`
              : `${t("node.notAvailable")} / ${formatBytes(node.mem_total)}`
          }
        />
        <InfoItem label={t("instancePage.swap")} value={swapValue} />
        <InfoItem
          label={t("instancePage.disk")}
          value={
            stats && isOnline
              ? `${formatBytes(stats.disk)} / ${formatBytes(node.disk_total)}`
              : `${t("node.notAvailable")} / ${formatBytes(node.disk_total)}`
          }
        />
        <InfoItem
          label={t("instancePage.realtimeNetwork")}
          value={
            stats && isOnline
              ? `${t("node.uploadPrefix")} ${formatBytes(
                  stats.net_out,
                  true
                )} ${t("node.downloadPrefix")} ${formatBytes(
                  stats.net_in,
                  true
                )}`
              : t("node.notAvailable")
          }
        />
        <InfoItem
          label={t("instancePage.totalTraffic")}
          value={
            <div className="flex items-center gap-2">
              {node.traffic_limit !== 0 && isOnline && stats && (
                <CircleProgress
                  value={trafficPercentage}
                  maxValue={100}
                  size={32}
                  strokeWidth={4}
                  showPercentage={true}
                />
              )}
              <div className="min-w-0 leading-snug">
                <p>
                  {stats && isOnline
                    ? `${t("node.uploadPrefix")} ${formatBytes(
                        stats.net_total_up
                      )} ${t("node.downloadPrefix")} ${formatBytes(
                        stats.net_total_down
                      )}`
                    : t("node.notAvailable")}
                </p>
                <p className="text-xs text-secondary-foreground">
                  {formatTrafficLimit(
                    node.traffic_limit,
                    node.traffic_limit_type
                  )}
                </p>
              </div>
            </div>
          }
        />
        <InfoItem
          label={t("instancePage.load")}
          value={
            stats && isOnline
              ? [stats.load, stats.load5, stats.load15]
                  .map((loadValue) => {
                    const num = Number(loadValue);
                    return Number.isFinite(num) ? num.toFixed(2) : "—";
                  })
                  .join(" | ")
              : t("node.notAvailable")
          }
        />
        <InfoItem
          label={t("instancePage.connections")}
          value={
            stats && isOnline
              ? `${t("chart.tcpPrefix")} ${stats.connections} / ${t(
                  "chart.udpPrefix"
                )} ${stats.connections_udp}`
              : t("node.notAvailable")
          }
        />
        <InfoItem
          label={t("instancePage.processes")}
          value={
            stats && isOnline
              ? String(stats.process)
              : t("node.notAvailable")
          }
        />
        <InfoItem
          label={t("instancePage.runtime")}
          value={formatUptime(stats?.uptime || 0)}
        />
        <InfoItem
          label={t("instancePage.lastUpdated")}
          value={
            stats && isOnline
              ? new Date(stats.time).toLocaleString()
              : t("node.notAvailable")
          }
        />
      </CardContent>
    </Card>
  );
});

export default Instance;
