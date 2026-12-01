"use client";

import { useState } from "react";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "recharts";
import { APPLICATION_STATUSES, type PortalData } from "@/lib/portal/types";
import { PanelHead, ReportNumber } from "./portal-display";
import { date, money } from "./portal-format";

export function ReportDashboard({ data }: { data: PortalData }) {
  const currentYear = String(new Date().getFullYear());
  const years = Array.from(
    new Set([
      currentYear,
      ...data.candidates.map((c) => c.createdAt.slice(0, 4)),
      ...data.transactions.map((t) => t.paidAt.slice(0, 4)),
    ]),
  )
    .filter(Boolean)
    .sort((a, b) => b.localeCompare(a));
  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState("all");
  const [agentFilter, setAgentFilter] = useState("all");
  const [employerFilter, setEmployerFilter] = useState("all");
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  const inPeriod = (value: string) =>
    (year === "all" || value.slice(0, 4) === year) &&
    (month === "all" || value.slice(5, 7) === month);
  const candidates = data.candidates.filter(
    (c) =>
      inPeriod(c.createdAt) &&
      (agentFilter === "all" || String(c.agentId) === agentFilter) &&
      (employerFilter === "all" || String(c.employerId) === employerFilter),
  );
  const candidateIds = new Set(candidates.map((c) => c.id));
  const transactions = data.transactions.filter(
    (t) => candidateIds.has(t.candidateId) && inPeriod(t.paidAt),
  );
  const total = candidates.length;
  const statusData = APPLICATION_STATUSES.map((name, i) => ({
    name,
    value: candidates.filter((c) => c.status === name).length,
    fill: [
      "#94a3b8",
      "#3b82f6",
      "#8b5cf6",
      "#06b6d4",
      "#f59e0b",
      "#10b981",
      "#0f766e",
      "#f43f5e",
    ][i],
  }));
  const agentData = data.agents
    .map((agent) => {
      const rows = candidates.filter((c) => c.agentId === agent.id);
      const ids = new Set(rows.map((c) => c.id));
      const received = transactions
        .filter((t) => ids.has(t.candidateId) && t.direction === "incoming")
        .reduce((sum, t) => sum + t.amount, 0);
      const expenses = transactions
        .filter((t) => ids.has(t.candidateId) && t.direction === "outgoing")
        .reduce((sum, t) => sum + t.amount, 0);
      const commission = rows.reduce(
        (sum, c) => sum + (c.agreedAmount * agent.commissionPct) / 100,
        0,
      );
      const arrived = rows.filter((c) => c.status === "Arrived").length;
      return {
        name: agent.name,
        candidates: rows.length,
        arrived,
        rejected: rows.filter((c) => c.status === "Rejected").length,
        arrivalRate: rows.length
          ? Math.round((arrived / rows.length) * 100)
          : 0,
        commission,
        profit: received - expenses - commission,
      };
    })
    .sort(
      (a, b) => b.arrivalRate - a.arrivalRate || b.candidates - a.candidates,
    );
  const progressStatuses = statusData.filter(
    (s) => !["Arrived", "Rejected"].includes(s.name),
  );
  const bottleneck = [...progressStatuses].sort((a, b) => b.value - a.value)[0];
  const topAgent = agentData.find((a) => a.candidates > 0);
  const approval = candidates.filter((c) =>
    ["Visa approved", "At embassy", "Visa stamped", "Arrived"].includes(
      c.status,
    ),
  ).length;
  const arrived = candidates.filter((c) => c.status === "Arrived").length;
  const rejected = candidates.filter((c) => c.status === "Rejected").length;
  const agreed = candidates.reduce((sum, c) => sum + c.agreedAmount, 0);
  const received = transactions
    .filter((t) => t.direction === "incoming")
    .reduce((sum, t) => sum + t.amount, 0);
  const expenses = transactions
    .filter((t) => t.direction === "outgoing")
    .reduce((sum, t) => sum + t.amount, 0);
  const collectionRate = agreed ? Math.round((received / agreed) * 100) : 0;
  const trendData = months.map((name, index) => {
    const key = String(index + 1).padStart(2, "0"),
      rows = data.candidates.filter(
        (c) =>
          (year === "all" || c.createdAt.slice(0, 4) === year) &&
          c.createdAt.slice(5, 7) === key &&
          (agentFilter === "all" || String(c.agentId) === agentFilter) &&
          (employerFilter === "all" || String(c.employerId) === employerFilter),
      );
    return {
      name: name.slice(0, 3),
      applications: rows.length,
      arrivals: rows.filter((c) => c.status === "Arrived").length,
    };
  });
  const employerData = data.employers
    .map((employer) => {
      const rows = candidates.filter((c) => c.employerId === employer.id),
        ids = new Set(rows.map((c) => c.id)),
        cash = transactions
          .filter((t) => ids.has(t.candidateId) && t.direction === "incoming")
          .reduce((sum, t) => sum + t.amount, 0);
      return {
        name: employer.name,
        country: employer.country,
        candidates: rows.length,
        arrived: rows.filter((c) => c.status === "Arrived").length,
        active: rows.filter((c) => !["Arrived", "Rejected"].includes(c.status))
          .length,
        agreed: rows.reduce((sum, c) => sum + c.agreedAmount, 0),
        cash,
      };
    })
    .filter((row) => row.candidates > 0)
    .sort((a, b) => b.candidates - a.candidates);
  const periodLabel = `${month === "all" ? "All months" : months[Number(month) - 1]} · ${year === "all" ? "All years" : year}`;
  return (
    <div className="print-area space-y-5">
      <section className="rounded-2xl border bg-white p-6 sm:p-8">
        <div className="mb-6 flex flex-col justify-between gap-5 border-b pb-6 sm:flex-row sm:items-start">
          <div>
            <p className="text-sm font-semibold text-[#0d1974]">
              DUROTECH GROUP
            </p>
            <h2 className="mt-2 text-2xl font-bold">
              Business performance report
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {periodLabel} · generated {date(new Date().toISOString())}
            </p>
          </div>
          <div className="grid gap-2 print:hidden sm:grid-cols-2">
            <select
              aria-label="Report year"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="h-10 rounded-xl border bg-white px-3 text-sm"
            >
              <option value="all">All years</option>
              {years.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
            <select
              aria-label="Report month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="h-10 rounded-xl border bg-white px-3 text-sm"
            >
              <option value="all">All months</option>
              {months.map((name, index) => (
                <option key={name} value={String(index + 1).padStart(2, "0")}>
                  {name}
                </option>
              ))}
            </select>
            <select
              aria-label="Report agent"
              value={agentFilter}
              onChange={(e) => setAgentFilter(e.target.value)}
              className="h-10 rounded-xl border bg-white px-3 text-sm"
            >
              <option value="all">All agents</option>
              {data.agents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.name}
                </option>
              ))}
            </select>
            <select
              aria-label="Report employer"
              value={employerFilter}
              onChange={(e) => setEmployerFilter(e.target.value)}
              className="h-10 rounded-xl border bg-white px-3 text-sm"
            >
              <option value="all">All employers</option>
              {data.employers.map((employer) => (
                <option key={employer.id} value={employer.id}>
                  {employer.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <ReportNumber
            label="Active applications"
            value={String(
              candidates.filter(
                (c) =>
                  !(["Arrived", "Rejected"] as string[]).includes(c.status),
              ).length,
            )}
          />
          <ReportNumber
            label="Visa progress rate"
            value={`${total ? Math.round((approval / total) * 100) : 0}%`}
          />
          <ReportNumber
            label="Arrival rate"
            value={`${total ? Math.round((arrived / total) * 100) : 0}%`}
          />
          <ReportNumber label="Collection rate" value={`${collectionRate}%`} />
        </div>
      </section>
      <section className="grid gap-5 xl:grid-cols-2">
        <div className="rounded-2xl border bg-white p-5 sm:p-6">
          <h3 className="font-semibold">Application status</h3>
          <p className="mb-3 text-sm text-slate-500">
            Applications opened in the selected period
          </p>
          <ChartContainer
            config={{
              applications: { label: "Applications", color: "#0d1974" },
            }}
            className="h-[300px] w-full"
          >
            <BarChart
              data={statusData}
              margin={{ left: 0, right: 10, top: 10, bottom: 55 }}
            >
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="name"
                angle={-35}
                textAnchor="end"
                interval={0}
                height={70}
              />
              <YAxis allowDecimals={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="value" name="Applications" radius={[6, 6, 0, 0]}>
                {statusData.map((s) => (
                  <Cell key={s.name} fill={s.fill} />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>
        </div>
        <div className="rounded-2xl border bg-white p-5 sm:p-6">
          <h3 className="font-semibold">Agent profit contribution</h3>
          <p className="mb-3 text-sm text-slate-500">
            Period payments minus expenses and accrued commission
          </p>
          <ChartContainer
            config={{ profit: { label: "Profit", color: "#0d1974" } }}
            className="h-[300px] w-full"
          >
            <BarChart
              data={agentData}
              layout="vertical"
              margin={{ left: 25, right: 20 }}
            >
              <CartesianGrid horizontal={false} />
              <XAxis
                type="number"
                tickFormatter={(value) =>
                  `£${Math.round(Number(value) / 100000)}k`
                }
              />
              <YAxis
                type="category"
                dataKey="name"
                width={105}
                tick={{ fontSize: 11 }}
              />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(value) => money(Number(value))}
                  />
                }
              />
              <Bar
                dataKey="profit"
                fill="var(--color-profit)"
                radius={[0, 6, 6, 0]}
              />
            </BarChart>
          </ChartContainer>
        </div>
      </section>
      <section className="rounded-2xl border bg-white p-5 sm:p-6">
        <h3 className="font-semibold">Monthly application trend</h3>
        <p className="mb-3 text-sm text-slate-500">
          New applications and arrivals across the selected year
        </p>
        <ChartContainer
          config={{
            applications: { label: "Applications", color: "#0d1974" },
            arrivals: { label: "Arrivals", color: "#f0ad24" },
          }}
          className="h-[300px] w-full"
        >
          <LineChart data={trendData} margin={{ left: 0, right: 12, top: 12 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="name" />
            <YAxis allowDecimals={false} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Line
              type="monotone"
              dataKey="applications"
              stroke="var(--color-applications)"
              strokeWidth={3}
              dot={{ r: 3 }}
            />
            <Line
              type="monotone"
              dataKey="arrivals"
              stroke="var(--color-arrivals)"
              strokeWidth={3}
              dot={{ r: 3 }}
            />
          </LineChart>
        </ChartContainer>
      </section>
      <section className="rounded-2xl border bg-white">
        <PanelHead
          title="Agent performance matrix"
          sub={`Placement outcomes and financial contribution · ${periodLabel}`}
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3">Agent</th>
                <th className="px-5 py-3">Candidates</th>
                <th className="px-5 py-3">Arrived</th>
                <th className="px-5 py-3">Rejected</th>
                <th className="px-5 py-3">Arrival rate</th>
                <th className="px-5 py-3">Durotech profit</th>
                <th className="px-6 py-3">Commission due</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {agentData.map((agent) => (
                <tr key={agent.name}>
                  <td className="px-6 py-4 font-semibold">{agent.name}</td>
                  <td className="px-5 py-4">{agent.candidates}</td>
                  <td className="px-5 py-4">{agent.arrived}</td>
                  <td className="px-5 py-4">{agent.rejected}</td>
                  <td className="px-5 py-4">
                    <b>{agent.arrivalRate}%</b>
                  </td>
                  <td
                    className={`px-5 py-4 font-semibold ${agent.profit < 0 ? "text-rose-600" : "text-emerald-700"}`}
                  >
                    {money(agent.profit)}
                  </td>
                  <td className="px-6 py-4 font-semibold text-amber-700">
                    {money(agent.commission)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="rounded-2xl border bg-white">
        <PanelHead
          title="Employer breakdown"
          sub={`Demand, outcomes and collections · ${periodLabel}`}
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-6 py-3">Employer</th>
                <th className="px-5 py-3">Country</th>
                <th className="px-5 py-3">Candidates</th>
                <th className="px-5 py-3">Active</th>
                <th className="px-5 py-3">Arrived</th>
                <th className="px-5 py-3">Agreed value</th>
                <th className="px-6 py-3">Cash collected</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {employerData.map((employer) => (
                <tr key={employer.name}>
                  <td className="px-6 py-4 font-semibold">{employer.name}</td>
                  <td className="px-5 py-4">{employer.country}</td>
                  <td className="px-5 py-4">{employer.candidates}</td>
                  <td className="px-5 py-4">{employer.active}</td>
                  <td className="px-5 py-4 text-emerald-700">
                    {employer.arrived}
                  </td>
                  <td className="px-5 py-4 font-semibold">
                    {money(employer.agreed)}
                  </td>
                  <td className="px-6 py-4 font-semibold text-[#0d1974]">
                    {money(employer.cash)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!employerData.length && (
            <p className="p-8 text-center text-sm text-slate-500">
              No employer data for the selected filters.
            </p>
          )}
        </div>
      </section>
      <section>
        <div className="mb-3">
          <h3 className="font-semibold">Business insights</h3>
          <p className="text-sm text-slate-500">
            Decision prompts calculated from the selected reporting period
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Insight
            label="Pipeline bottleneck"
            value={bottleneck?.name ?? "No active cases"}
            note={`${bottleneck?.value ?? 0} candidates here — prioritise follow-ups at this stage.`}
          />
          <Insight
            label="Leading agent"
            value={topAgent?.name ?? "No agent data"}
            note={`${topAgent?.arrivalRate ?? 0}% arrival rate across ${topAgent?.candidates ?? 0} candidates.`}
          />
          <Insight
            label="Cash collection"
            value={`${collectionRate}%`}
            note={`${money(received)} received against ${money(agreed)} agreed fees.`}
          />
          <Insight
            label="Placement costs"
            value={money(expenses)}
            note={`${money(total ? expenses / total : 0)} average expense per candidate.`}
          />
          <Insight
            label="Rejection rate"
            value={`${total ? Math.round((rejected / total) * 100) : 0}%`}
            note={`${rejected} rejected applications — review source and destination patterns.`}
          />
          <Insight
            label="Upcoming arrivals"
            value={String(
              candidates.filter(
                (c) => c.arrivalDate && new Date(c.arrivalDate) >= new Date(),
              ).length,
            )}
            note="Future arrival dates recorded for applications in this period."
          />
        </div>
      </section>
    </div>
  );
}

function Insight({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note: string;
}) {
  return (
    <div className="rounded-2xl border bg-white p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#0d1974]">
        {label}
      </p>
      <h3 className="mt-2 text-lg font-bold">{value}</h3>
      <p className="mt-1 text-sm text-slate-500">{note}</p>
    </div>
  );
}
