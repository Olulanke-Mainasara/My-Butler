"use client";

import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts";
import { naira, shortDate } from "@/components/Custom-UI/Dashboard/kit";

type Point = { day: string; total: number };

/**
 * One series of daily naira totals as columns: earnings for a brand, sales
 * for the admin. Follows the dataviz mark specs: columns at most 24px wide
 * with a 4px rounded top and a square base, a hairline grid, compact axis
 * ticks, a tooltip per column, and the same numbers as a table for screen
 * readers. One series, so no legend: the panel title says what's plotted.
 */
export function DailyChart({ data, label }: { data: Point[]; label: string }) {
  const max = Math.max(0, ...data.map((d) => d.total));

  return (
    <figure className="w-full">
      <div className="h-56 w-full text-neutral-500 md:h-64" aria-hidden="true">
        <BarChart
          responsive
          data={data}
          margin={{ top: 8, right: 0, bottom: 0, left: 0 }}
          barCategoryGap={2}
          style={{ width: "100%", height: "100%" }}
        >
          <CartesianGrid vertical={false} strokeWidth={1} stroke="var(--chart-grid)" />
          <XAxis
            dataKey="day"
            tickFormatter={shortDate}
            tickLine={false}
            axisLine={false}
            minTickGap={24}
            tick={{ fill: "currentColor", fontSize: 12 }}
            tickMargin={8}
          />
          <YAxis
            tickFormatter={(v: number) => naira(v, { compact: true })}
            tickLine={false}
            axisLine={false}
            width={56}
            allowDecimals={false}
            domain={[0, max === 0 ? 1000 : "auto"]}
            tick={{ fill: "currentColor", fontSize: 12 }}
          />
          <Tooltip
            cursor={{ className: "fill-neutral-900/5 dark:fill-white/5" }}
            content={({ active, payload }) => (
              <ChartTooltip active={active} point={payload?.[0]?.payload as Point | undefined} label={label} />
            )}
          />
          <Bar
            dataKey="total"
            name={label}
            maxBarSize={24}
            radius={[4, 4, 0, 0]}
            fill="var(--chart-series)"
            isAnimationActive={false}
          />
        </BarChart>
      </div>
      {/* sr-only goes on a wrapper, not the table: a table grows to fit its
          rows whatever height it's given, so a hidden 30-row table still
          stretched the page and added an empty scroll below it. */}
      <div className="sr-only">
        <table>
          <caption>{label} by day</caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">{label}</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.day}>
                <td>{shortDate(d.day)}</td>
                <td>{naira(d.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

function ChartTooltip({
  active,
  point,
  label,
}: {
  active?: boolean;
  point?: Point;
  /** The series name, e.g. "Earned". */
  label: string;
}) {
  if (!active || !point) return null;
  return (
    <div className="rounded-xl border bg-lightSurface px-3 py-2 text-sm shadow-sm dark:bg-darkSurface">
      <p className="text-neutral-500">{shortDate(point.day)}</p>
      <p className="font-semibold">
        {naira(point.total)} <span className="font-normal text-neutral-500">{label.toLowerCase()}</span>
      </p>
    </div>
  );
}
