import { useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import {
  TrendingUp,
  Wallet,
  CircleDollarSign,
  Percent,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

const API_URL = "http://127.0.0.1:5000/api/v1";

const COLORS = ["#2563eb", "#10b981", "#f59e0b", "#ef4444"];

function currency(value) {
  return Number(value || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });
}

function StatCard({ title, value, subtitle, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`rounded-xl p-2.5 ${color}`}>
          <Icon size={21} />
        </div>
      </div>
      <h3 className="mt-5 break-words text-2xl font-bold text-slate-900">
        {value}
      </h3>
      <p className="mt-3 text-xs text-slate-400">{subtitle}</p>
    </div>
  );
}

export default function ProfitabilityPage() {
  const [proposals, setProposals] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchData = async () => {
    setLoading(true);
    setError("");

    try {
      const [proposalResponse, projectResponse] = await Promise.all([
        fetch(`${API_URL}/proposals`),
        fetch(`${API_URL}/projects`),
      ]);

      const [proposalData, projectData] = await Promise.all([
        proposalResponse.json(),
        projectResponse.json(),
      ]);

      if (!proposalResponse.ok || !proposalData.success) {
        throw new Error(
          proposalData.message || "Could not load proposal data."
        );
      }

      if (!projectResponse.ok || !projectData.success) {
        throw new Error(
          projectData.message || "Could not load project data."
        );
      }

      setProposals(proposalData.proposals || []);
      setProjects(projectData.projects || []);
    } catch (err) {
      console.error("Profitability data error:", err);
      setError(
        err.message ||
          "Could not connect to the server. Make sure Flask is running."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const analytics = useMemo(() => {
    const accepted = proposals.filter(
      (item) => String(item.status || "").toLowerCase() === "accepted"
    );

    const pipeline = proposals.filter((item) =>
      ["draft", "submitted", "under review"].includes(
        String(item.status || "").toLowerCase()
      )
    );

    const revenue = accepted.reduce(
      (sum, item) => sum + Number(item.proposed_amount || 0),
      0
    );

    const cost = accepted.reduce(
      (sum, item) => sum + Number(item.estimated_cost || 0),
      0
    );

    const profit = revenue - cost;
    const margin = revenue > 0 ? (profit / revenue) * 100 : 0;

    const pipelineValue = pipeline.reduce(
      (sum, item) => sum + Number(item.proposed_amount || 0),
      0
    );

    const pipelineProfit = pipeline.reduce(
      (sum, item) =>
        sum +
        (Number(item.proposed_amount || 0) -
          Number(item.estimated_cost || 0)),
      0
    );

    const projectMap = new Map();

    accepted.forEach((item) => {
      const key = item.project_id ?? item.project_name ?? "Unassigned";
      const existing = projectMap.get(key) || {
        name: item.project_name || `Project #${item.project_id}`,
        revenue: 0,
        cost: 0,
        profit: 0,
      };

      existing.revenue += Number(item.proposed_amount || 0);
      existing.cost += Number(item.estimated_cost || 0);
      existing.profit = existing.revenue - existing.cost;
      projectMap.set(key, existing);
    });

    const projectPerformance = Array.from(projectMap.values());

    const chartData = [
      { name: "Revenue", amount: revenue },
      { name: "Estimated Cost", amount: cost },
      { name: "Expected Profit", amount: profit },
    ];

    const costBreakdown = [
      { name: "Estimated Cost", value: cost > 0 ? cost : 0 },
      { name: "Expected Profit", value: profit > 0 ? profit : 0 },
    ].filter((item) => item.value > 0);

    return {
      acceptedCount: accepted.length,
      pipelineCount: pipeline.length,
      revenue,
      cost,
      profit,
      margin,
      pipelineValue,
      pipelineProfit,
      projectPerformance,
      chartData,
      costBreakdown,
    };
  }, [proposals]);

  if (loading) {
    return (
      <div className="flex min-h-[450px] items-center justify-center">
        <div className="text-center">
          <RefreshCw className="mx-auto animate-spin text-blue-600" size={28} />
          <p className="mt-3 text-sm text-slate-500">
            Analysing profitability data...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1500px] space-y-7 p-5 sm:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Profitability Overview
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Analyse accepted bids, estimated costs and expected project returns.
          </p>
        </div>

        <button
          onClick={fetchData}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <RefreshCw size={16} />
          Refresh Data
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Unable to load profitability data</p>
            <p className="mt-1">{error}</p>
          </div>
        </div>
      )}

      {!error && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Confirmed Revenue"
              value={currency(analytics.revenue)}
              subtitle={`${analytics.acceptedCount} accepted proposals`}
              icon={Wallet}
              color="bg-blue-50 text-blue-600"
            />
            <StatCard
              title="Estimated Project Cost"
              value={currency(analytics.cost)}
              subtitle="Costs from accepted proposals"
              icon={CircleDollarSign}
              color="bg-amber-50 text-amber-600"
            />
            <StatCard
              title="Expected Profit"
              value={currency(analytics.profit)}
              subtitle="Revenue minus estimated cost"
              icon={TrendingUp}
              color={
                analytics.profit >= 0
                  ? "bg-emerald-50 text-emerald-600"
                  : "bg-red-50 text-red-600"
              }
            />
            <StatCard
              title="Profit Margin"
              value={`${analytics.margin.toFixed(1)}%`}
              subtitle="Profit as a percentage of revenue"
              icon={Percent}
              color="bg-violet-50 text-violet-600"
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2 sm:p-6">
              <div className="mb-6">
                <h3 className="font-bold text-slate-900">
                  Revenue vs Cost Analysis
                </h3>
                <p className="mt-1 text-xs text-slate-400">
                  Financial breakdown of accepted proposals
                </p>
              </div>

              {analytics.acceptedCount === 0 ? (
                <div className="flex h-[280px] items-center justify-center text-center text-sm text-slate-400">
                  Accept a proposal to view your revenue and cost analysis.
                </div>
              ) : (
                <div className="h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={analytics.chartData}
                      margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#e2e8f0"
                      />
                      <XAxis
                        dataKey="name"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#64748b", fontSize: 11 }}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#94a3b8", fontSize: 11 }}
                        tickFormatter={(value) =>
                          value >= 100000
                            ? `₹${(value / 100000).toFixed(1)}L`
                            : `₹${Math.round(value / 1000)}k`
                        }
                      />
                      <Tooltip
                        formatter={(value) => currency(value)}
                        contentStyle={{
                          borderRadius: "12px",
                          border: "1px solid #e2e8f0",
                          fontSize: "12px",
                        }}
                      />
                      <Bar
                        dataKey="amount"
                        name="Amount"
                        fill="#2563eb"
                        radius={[7, 7, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <h3 className="font-bold text-slate-900">
                Profit Distribution
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Estimated cost and positive profit
              </p>

              {analytics.costBreakdown.length === 0 ? (
                <div className="flex h-[280px] items-center justify-center text-center text-sm text-slate-400">
                  No accepted proposal data available yet.
                </div>
              ) : (
                <>
                  <div className="h-[220px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={analytics.costBreakdown}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={55}
                          outerRadius={85}
                          paddingAngle={4}
                        >
                          {analytics.costBreakdown.map((entry, index) => (
                            <Cell
                              key={entry.name}
                              fill={COLORS[index % COLORS.length]}
                            />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => currency(value)} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="space-y-3">
                    {analytics.costBreakdown.map((item, index) => (
                      <div
                        key={item.name}
                        className="flex items-center justify-between text-xs"
                      >
                        <span className="flex items-center gap-2 text-slate-500">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{
                              backgroundColor: COLORS[index % COLORS.length],
                            }}
                          />
                          {item.name}
                        </span>
                        <strong className="text-slate-800">
                          {currency(item.value)}
                        </strong>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5">
              <h3 className="font-bold text-slate-900">
                Project-wise Profitability
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Performance based on accepted proposals
              </p>
            </div>

            {analytics.projectPerformance.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-400">
                No accepted proposals to analyse. Once a proposal is accepted,
                its project profitability will appear here.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] text-left">
                  <thead className="bg-slate-50">
                    <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      <th className="px-4 py-3">Project</th>
                      <th className="px-4 py-3">Revenue</th>
                      <th className="px-4 py-3">Estimated Cost</th>
                      <th className="px-4 py-3">Expected Profit</th>
                      <th className="px-4 py-3">Margin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {analytics.projectPerformance.map((project) => {
                      const margin =
                        project.revenue > 0
                          ? (project.profit / project.revenue) * 100
                          : 0;

                      return (
                        <tr key={project.name}>
                          <td className="px-4 py-4 text-sm font-semibold text-slate-800">
                            {project.name}
                          </td>
                          <td className="px-4 py-4 text-sm text-slate-600">
                            {currency(project.revenue)}
                          </td>
                          <td className="px-4 py-4 text-sm text-slate-600">
                            {currency(project.cost)}
                          </td>
                          <td
                            className={`px-4 py-4 text-sm font-semibold ${
                              project.profit >= 0
                                ? "text-emerald-600"
                                : "text-red-600"
                            }`}
                          >
                            {currency(project.profit)}
                          </td>
                          <td className="px-4 py-4 text-sm font-semibold text-slate-700">
                            {margin.toFixed(1)}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-5">
              <p className="text-sm font-semibold text-blue-900">
                Active Bid Pipeline
              </p>
              <h3 className="mt-3 text-2xl font-bold text-blue-900">
                {currency(analytics.pipelineValue)}
              </h3>
              <p className="mt-2 text-xs text-blue-700">
                {analytics.pipelineCount} draft or submitted proposals. Not
                included in confirmed revenue.
              </p>
            </div>

            <div className="rounded-2xl border border-violet-100 bg-violet-50/60 p-5">
              <p className="text-sm font-semibold text-violet-900">
                Pipeline Expected Profit
              </p>
              <h3
                className={`mt-3 text-2xl font-bold ${
                  analytics.pipelineProfit >= 0
                    ? "text-violet-900"
                    : "text-red-700"
                }`}
              >
                {currency(analytics.pipelineProfit)}
              </h3>
              <p className="mt-2 text-xs text-violet-700">
                Potential profit if all current draft and submitted bids are
                accepted.
              </p>
            </div>
          </section>

          <p className="pb-3 text-xs leading-5 text-slate-400">
            Note: These figures use proposal bid amounts and estimated costs.
            They represent expected profitability, not actual accounting
            revenue or expenses. Projects without accepted proposals are not
            included in confirmed revenue.
          </p>
        </>
      )}
    </div>
  );
}