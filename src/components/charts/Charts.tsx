"use client";

import { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export const CHART_COLORS = [
  "#0F6B46",
  "#C9F26B",
  "#F2B84B",
  "#4A9BB8",
  "#D97A6C",
  "#0C2B22",
  "#8E7CC3",
  "#5DA271",
  "#E08E45",
  "#7A8C99",
];

export const STATUS_COLORS: Record<string, string> = {
  REQUESTED: "#4A9BB8",
  APPROVED: "#6366F1",
  REJECTED: "#DC2626",
  SCHEDULED: "#F2B84B",
  COLLECTED: "#0D9488",
  AWAITING_PAYMENT: "#EA8A2A",
  PAID: "#128A5A",
  COMPLETED: "#0C2B22",
  CANCELLED: "#9CA3AF",
};

function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return mounted;
}

type ValueFormatter = (n: number) => string;
const defaultNumber: ValueFormatter = (n) => Number(n ?? 0).toLocaleString("en-US", { maximumFractionDigits: 2 });

interface TooltipEntry {
  name?: string | number;
  value?: number | string | Array<number | string>;
  color?: string;
  payload?: Record<string, unknown>;
}

function ChartTooltip({
  active,
  payload,
  label,
  unit = "kg",
  labelPrefix,
  formatter,
}: {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string | number;
  unit?: string;
  labelPrefix?: string;
  formatter?: ValueFormatter;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const fmt = formatter ?? defaultNumber;
  const title = label !== undefined && label !== "" ? `${labelPrefix ?? ""}${label}` : String(payload[0]?.name ?? "");
  return (
    <div className="min-w-[140px] rounded-xl border border-line bg-white px-3 py-2 text-xs shadow-lg">
      {title ? <p className="mb-1 font-semibold text-ink">{title}</p> : null}
      <div className="space-y-0.5">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted">
              <span className="h-2 w-2 rounded-full" style={{ background: entry.color || CHART_COLORS[idx % CHART_COLORS.length] }} />
              {String(entry.name ?? "")}
            </span>
            <span className="font-semibold text-ink">
              {typeof entry.value === "number" ? fmt(entry.value) : String(entry.value ?? "")} {unit}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function ChartEmpty({ height }: { height: number }) {
  return (
    <div className="flex w-full items-center justify-center text-center text-xs text-muted" style={{ height }}>
      No data recorded yet — this chart fills up as requests are processed.
    </div>
  );
}

const AXIS_TICK = { fontSize: 11, fill: "#62736B" };
const GRID_COLOR = "#ECEAE0";

function hasValues(values: Array<number | undefined | null>): boolean {
  return values.some((v) => Number(v ?? 0) > 0);
}

// ── Vertical bar chart (monthly series) ─────────────────────
export function MonthlyBarChart({
  data,
  color = "#0F6B46",
  unit = "kg",
  height = 260,
  name = "Value",
  formatter,
}: {
  data: { label: string; value: number }[];
  color?: string;
  unit?: string;
  height?: number;
  name?: string;
  formatter?: ValueFormatter;
}) {
  const mounted = useMounted();
  if (!mounted) return <div className="skeleton-shimmer w-full rounded-xl" style={{ height }} />;
  if (!hasValues(data.map((d) => d.value))) return <ChartEmpty height={height} />;
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={GRID_COLOR} />
          <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} />
          <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={52} />
          <Tooltip cursor={{ fill: "rgba(12, 43, 34, 0.05)" }} content={<ChartTooltip unit={unit} formatter={formatter} />} />
          <Bar dataKey="value" name={name} fill={color} radius={[7, 7, 0, 0]} maxBarSize={38} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ── Area chart (monthly trend) ──────────────────────────────
export function MonthlyAreaChart({
  data,
  color = "#0F6B46",
  unit = "kg",
  height = 260,
  name = "Value",
  formatter,
}: {
  data: { label: string; value: number }[];
  color?: string;
  unit?: string;
  height?: number;
  name?: string;
  formatter?: ValueFormatter;
}) {
  const mounted = useMounted();
  if (!mounted) return <div className="skeleton-shimmer w-full rounded-xl" style={{ height }} />;
  if (!hasValues(data.map((d) => d.value))) return <ChartEmpty height={height} />;
  const gid = `area-${color.replace("#", "")}`;
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.32} />
              <stop offset="100%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={GRID_COLOR} />
          <XAxis dataKey="label" tick={AXIS_TICK} axisLine={false} tickLine={false} />
          <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} width={52} />
          <Tooltip content={<ChartTooltip unit={unit} formatter={formatter} />} />
          <Area
            type="monotone"
            dataKey="value"
            name={name}
            stroke={color}
            strokeWidth={2.5}
            fill={`url(#${gid})`}
            dot={{ r: 3, fill: color, strokeWidth: 0 }}
            activeDot={{ r: 5 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// ── Horizontal bar chart (long labels like categories/areas) ─
export function HorizontalBarChart({
  data,
  color = "#0F6B46",
  unit = "kg",
  height,
  name = "Value",
  formatter,
}: {
  data: { name: string; value: number }[];
  color?: string;
  unit?: string;
  height?: number;
  name?: string;
  formatter?: ValueFormatter;
}) {
  const mounted = useMounted();
  const computedHeight = height ?? Math.max(220, data.length * 46 + 40);
  if (!mounted) return <div className="skeleton-shimmer w-full rounded-xl" style={{ height: computedHeight }} />;
  if (!data.length || !hasValues(data.map((d) => d.value))) return <ChartEmpty height={computedHeight} />;
  return (
    <div style={{ height: computedHeight }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 22, left: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={GRID_COLOR} />
          <XAxis type="number" tick={AXIS_TICK} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="name" tick={{ ...AXIS_TICK, fill: "#14231D" }} axisLine={false} tickLine={false} width={138} />
          <Tooltip cursor={{ fill: "rgba(12, 43, 34, 0.05)" }} content={<ChartTooltip unit={unit} formatter={formatter} />} />
          <Bar dataKey="value" name={name} fill={color} radius={[0, 7, 7, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ── Donut chart with custom legend ──────────────────────────
export function DonutChart({
  data,
  colors = CHART_COLORS,
  unit = "kg",
  height = 240,
  formatter,
  showLegend = true,
}: {
  data: { name: string; value: number }[];
  colors?: string[];
  unit?: string;
  height?: number;
  formatter?: ValueFormatter;
  showLegend?: boolean;
}) {
  const mounted = useMounted();
  const fmt = formatter ?? defaultNumber;
  const filtered = data.filter((d) => Number(d.value) > 0);
  if (!mounted) return <div className="skeleton-shimmer w-full rounded-xl" style={{ height }} />;
  if (!filtered.length) return <ChartEmpty height={height} />;
  const total = filtered.reduce((s, d) => s + Number(d.value), 0);

  return (
    <div className="flex w-full flex-col items-center gap-4 sm:flex-row">
      <div style={{ height }} className="relative w-full shrink-0 sm:max-w-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={filtered}
              dataKey="value"
              nameKey="name"
              innerRadius="62%"
              outerRadius="88%"
              paddingAngle={2}
              stroke="#ffffff"
              strokeWidth={2}
              isAnimationActive
            >
              {filtered.map((entry, idx) => (
                <Cell key={entry.name} fill={colors[idx % colors.length]} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip unit={unit} formatter={formatter} />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-xl font-bold leading-none text-ink">{fmt(total)}</span>
          <span className="mt-1 text-[11px] font-medium text-muted">{unit} total</span>
        </div>
      </div>
      {showLegend ? (
        <ul className="w-full min-w-0 flex-1 space-y-2.5">
          {filtered.map((entry, idx) => (
            <li key={entry.name} className="flex items-center justify-between gap-3 text-sm">
              <span className="flex min-w-0 items-center gap-2 text-muted">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: colors[idx % colors.length] }} />
                <span className="truncate">{entry.name}</span>
              </span>
              <span className="shrink-0 font-semibold text-ink">
                {fmt(Number(entry.value))} {unit}
                <span className="ml-1.5 text-[11px] font-normal text-muted">
                  ({total > 0 ? Math.round((Number(entry.value) / total) * 100) : 0}%)
                </span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

// ── HTML status distribution bars ───────────────────────────
export function StatusBars({
  data,
  labels,
  colors = STATUS_COLORS,
  hideZero = false,
}: {
  data: { status: string; count: number }[];
  labels: Record<string, string>;
  colors?: Record<string, string>;
  hideZero?: boolean;
}) {
  const rows = hideZero ? data.filter((d) => d.count > 0) : data;
  const max = Math.max(1, ...rows.map((r) => r.count));
  if (!rows.length) {
    return <p className="py-8 text-center text-xs text-muted">No status data yet.</p>;
  }
  return (
    <ul className="space-y-3">
      {rows.map((row) => {
        const color = colors[row.status] ?? "#0F6B46";
        return (
          <li key={row.status}>
            <div className="mb-1 flex items-center justify-between gap-3 text-xs">
              <span className="flex items-center gap-2 font-medium text-ink">
                <span className="h-2 w-2 rounded-full" style={{ background: color }} />
                {labels[row.status] ?? row.status}
              </span>
              <span className="font-semibold tabular-nums text-muted">{row.count}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-sand">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.max(4, (row.count / max) * 100)}%`, background: color, opacity: row.count === 0 ? 0.25 : 1 }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
