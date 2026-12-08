
import { useEffect, useMemo, useState } from "react";
import CocomoEstimator from "./CocomoEstimator";
import {
  Calculator,
  Clock,
  Users,
  IndianRupee,
  TrendingUp,
  AlertCircle,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Save,
  History,
  FolderKanban,
  Loader2,
  Trash2,
} from "lucide-react";

const API = "http://127.0.0.1:5000/api/v1";

const complexityFactors = {
  Low: 1,
  Medium: 1.5,
  High: 2,
};

const formatCurrency = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(Number(value)) ? Number(value) : 0);

function InputField({ label, value, onChange, min = 0, max, suffix }) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-slate-600">
        {label}
      </label>
      <div className="relative">
        <input
          type="number"
          min={min}
          max={max}
          value={value}
          onChange={(e) => {
            const next = e.target.value === "" ? 0 : Number(e.target.value);
            onChange(
              max !== undefined
                ? Math.min(max, Math.max(min, next))
                : Math.max(min, next)
            );
          }}
          className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />
        {suffix && (
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-slate-400">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
}

export default function CostEstimator() {
  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [projectsLoading, setProjectsLoading] = useState(true);

  const [complexity, setComplexity] = useState("Medium");
  const [teamSize, setTeamSize] = useState(4);
  const [hours, setHours] = useState(500);
  const [hourlyRate, setHourlyRate] = useState(500);
  const [infrastructure, setInfrastructure] = useState(10000);
  const [contingency, setContingency] = useState(10);
  const [targetMargin, setTargetMargin] = useState(25);

  const [proposedBid, setProposedBid] = useState(600000);
  const [minimumMargin, setMinimumMargin] = useState(20);
  const [cocomoResults, setCocomoResults] = useState(null);

  const [estimates, setEstimates] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Fetch projects from Flask
  useEffect(() => {
    const loadProjects = async () => {
      try {
        setProjectsLoading(true);
        const response = await fetch(`${API}/projects`);

        if (!response.ok) {
          throw new Error("Could not load projects.");
        }

        const data = await response.json();
        const loadedProjects = data.projects || [];

        setProjects(loadedProjects);

        if (loadedProjects.length > 0) {
          setSelectedProjectId(String(loadedProjects[0].id));
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setProjectsLoading(false);
      }
    };

    loadProjects();
  }, []);

  const selectedProject = projects.find(
    (project) => String(project.id) === String(selectedProjectId)
  );

  // Manual estimation calculations
  const complexityFactor = complexityFactors[complexity];
  const adjustedHours = hours * complexityFactor;
  const productiveHoursPerDay = 6;

  const estimatedDays =
    teamSize > 0
      ? adjustedHours / (teamSize * productiveHoursPerDay)
      : 0;

  const estimatedWeeks = estimatedDays / 5;

  const developmentCost = adjustedHours * hourlyRate;
  const infrastructureCost = infrastructure;

  const contingencyCost =
    (developmentCost + infrastructureCost) * (contingency / 100);

  const totalCost =
    developmentCost + infrastructureCost + contingencyCost;

  const recommendedBid =
    targetMargin < 100 ? totalCost / (1 - targetMargin / 100) : 0;

  const expectedProfit = recommendedBid - totalCost;

  const actualMargin =
    recommendedBid > 0 ? (expectedProfit / recommendedBid) * 100 : 0;

  // COCOMO and conservative cost calculations
  const cocomoDevelopmentCost =
    cocomoResults?.estimatedCost ?? developmentCost;

  const cocomoBaseCost = cocomoDevelopmentCost + infrastructureCost;
  const cocomoContingencyCost = cocomoBaseCost * (contingency / 100);
  const cocomoTotalCost = cocomoBaseCost + cocomoContingencyCost;

  const conservativeCost = Math.max(totalCost, cocomoTotalCost);

  const estimationGap =
    cocomoResults && developmentCost > 0
      ? (Math.abs(cocomoDevelopmentCost - developmentCost) /
          developmentCost) *
        100
      : 0;

  let riskLevel = "Low";
  let riskDescription = "Both estimation methods are reasonably close.";

  if (estimationGap > 50) {
    riskLevel = "High";
    riskDescription =
      "There is a significant difference between the two estimates. Review project scope and effort.";
  } else if (estimationGap > 20) {
    riskLevel = "Medium";
    riskDescription =
      "The estimates differ noticeably. Review resource requirements before accepting.";
  }

  const bidProfit = proposedBid - conservativeCost;
  const bidMargin =
    proposedBid > 0 ? (bidProfit / proposedBid) * 100 : 0;

  const isLossMaking = proposedBid <= conservativeCost;

  let recommendation = "ACCEPT";
  let recommendationDescription =
    "The proposed bid meets your minimum profit margin and estimation risk is manageable.";

  if (proposedBid <= 0) {
    recommendation = "REJECT";
    recommendationDescription = "Enter a valid proposed bid amount.";
  } else if (isLossMaking) {
    recommendation = "REJECT";
    recommendationDescription =
      "The client's offer does not cover the conservative estimated project cost.";
  } else if (bidMargin < minimumMargin) {
    recommendation = "RENEGOTIATE";
    recommendationDescription =
      "The proposed bid is profitable but does not meet your minimum profit margin.";
  } else if (riskLevel === "High") {
    recommendation = "RENEGOTIATE";
    recommendationDescription =
      "The estimation gap is high. Review project scope and costs before proceeding.";
  }

  const riskStyles = {
    Low: "bg-emerald-100 text-emerald-700",
    Medium: "bg-amber-100 text-amber-700",
    High: "bg-red-100 text-red-700",
  };

  const recommendationStyles = {
    ACCEPT: "border-emerald-200 bg-emerald-50 text-emerald-800",
    RENEGOTIATE: "border-amber-200 bg-amber-50 text-amber-800",
    REJECT: "border-red-200 bg-red-50 text-red-800",
  };

  // Load saved estimates for selected project
  const loadEstimates = async (projectId) => {
    if (!projectId) {
      setEstimates([]);
      return;
    }

    try {
      setHistoryLoading(true);
      const response = await fetch(
        `${API}/projects/${projectId}/estimates`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not load saved estimates.");
      }

      setEstimates(data.estimates || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    if (selectedProjectId) {
      loadEstimates(selectedProjectId);
    } else {
      setEstimates([]);
    }
  }, [selectedProjectId]);

  // Save current estimation
  const handleSaveEstimate = async () => {
    if (!selectedProjectId) {
      setError("Please select a project first.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    const inputs = {
      complexity,
      teamSize,
      hours,
      hourlyRate,
      infrastructure,
      contingency,
      targetMargin,
      proposedBid,
      minimumMargin,
    };

    const results = {
      adjustedHours,
      estimatedDays,
      estimatedWeeks,
      developmentCost,
      infrastructureCost,
      contingencyCost,
      totalCost,
      recommendedBid,
      expectedProfit,
      actualMargin,
      cocomoResults: cocomoResults || null,
      cocomoDevelopmentCost,
      cocomoTotalCost,
      conservativeCost,
      estimationGap,
      riskLevel,
      recommendation,
      recommendationDescription,
      bidProfit,
      bidMargin,
    };

    try {
      const response = await fetch(
        `${API}/projects/${selectedProjectId}/estimates`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            estimate_type: cocomoResults
              ? "Manual + COCOMO"
              : "Manual",
            inputs,
            results,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not save estimate.");
      }

      setMessage("Cost estimate saved successfully!");
      await loadEstimates(selectedProjectId);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Delete a saved estimate
  const handleDeleteEstimate = async (estimateId) => {
    if (!window.confirm("Delete this saved estimate?")) return;

    setDeletingId(estimateId);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API}/estimates/${estimateId}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not delete estimate.");
      }

      setMessage("Estimate deleted successfully.");
      await loadEstimates(selectedProjectId);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  const selectedProjectBudget = useMemo(
    () => Number(selectedProject?.budget || 0),
    [selectedProject]
  );

  return (
    <div className="mx-auto max-w-[1500px] space-y-7 p-5 sm:p-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          Cost Estimator
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Estimate project costs, compare COCOMO results and evaluate bids.
        </p>
      </div>

      {/* PROJECT SELECTION */}
      <section className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
            <FolderKanban size={22} />
          </div>
          <div>
            <h3 className="font-bold text-slate-900">
              Select Project
            </h3>
            <p className="text-xs text-slate-400">
              Estimates are saved separately for each project.
            </p>
          </div>
        </div>

        {projectsLoading ? (
          <p className="mt-5 flex items-center gap-2 text-sm text-slate-500">
            <Loader2 size={17} className="animate-spin" />
            Loading projects...
          </p>
        ) : projects.length === 0 ? (
          <div className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
            No projects found. Create a project first from the Projects page.
          </div>
        ) : (
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-600">
                Project
              </label>
              <select
                value={selectedProjectId}
                onChange={(e) => {
                  setSelectedProjectId(e.target.value);
                  setMessage("");
                  setError("");
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
              >
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name} — {project.client}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs text-slate-500">Project Budget</p>
              <p className="mt-2 text-xl font-bold text-slate-900">
                {formatCurrency(selectedProjectBudget)}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {selectedProject?.client || ""}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* FEEDBACK */}
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {message && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 size={18} />
          {message}
        </div>
      )}

      {/* QUICK METRICS */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <Calculator className="text-blue-600" size={20} />
          <p className="mt-3 text-sm text-slate-500">Estimated Effort</p>
          <h3 className="mt-2 text-2xl font-bold text-slate-900">
            {adjustedHours.toLocaleString("en-IN")} hrs
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Complexity-adjusted effort
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <Clock className="text-blue-600" size={20} />
          <p className="mt-3 text-sm text-slate-500">Project Duration</p>
          <h3 className="mt-2 text-2xl font-bold text-slate-900">
            {estimatedWeeks.toFixed(1)} weeks
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Based on current team capacity
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <Users className="text-blue-600" size={20} />
          <p className="mt-3 text-sm text-slate-500">Team Capacity</p>
          <h3 className="mt-2 text-2xl font-bold text-slate-900">
            {teamSize} members
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            {teamSize * productiveHoursPerDay} productive hours/day
          </p>
        </div>
      </div>

      {/* MANUAL ESTIMATOR */}
      <div className="grid gap-6 xl:grid-cols-3">
        <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">
          <div>
            <h3 className="font-bold text-slate-900">
              Project Estimation Inputs
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Configure the project parameters.
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Project Complexity
            </label>
            <select
              value={complexity}
              onChange={(e) => setComplexity(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
            >
              <option value="Low">Low - Simple functionality</option>
              <option value="Medium">Medium - Moderate functionality</option>
              <option value="High">High - Complex functionality</option>
            </select>
            <p className="mt-2 text-xs text-slate-400">
              Complexity multiplier: {complexityFactor}x
            </p>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-semibold text-slate-800">
              Development Resources
            </h4>
            <div className="grid gap-5 sm:grid-cols-2">
              <InputField
                label="Base Development Hours"
                value={hours}
                onChange={setHours}
                min={1}
                suffix="hrs"
              />
              <InputField
                label="Team Size"
                value={teamSize}
                onChange={setTeamSize}
                min={1}
                suffix="members"
              />
              <InputField
                label="Hourly Development Rate"
                value={hourlyRate}
                onChange={setHourlyRate}
                min={1}
                suffix="₹ / hr"
              />
              <InputField
                label="Infrastructure & Tools Cost"
                value={infrastructure}
                onChange={setInfrastructure}
                suffix="₹"
              />
            </div>
          </div>

          <div>
            <h4 className="mb-4 text-sm font-semibold text-slate-800">
              Financial Parameters
            </h4>
            <div className="grid gap-5 sm:grid-cols-2">
              <InputField
                label="Contingency Allowance"
                value={contingency}
                onChange={setContingency}
                max={100}
                suffix="%"
              />
              <InputField
                label="Target Profit Margin"
                value={targetMargin}
                onChange={setTargetMargin}
                min={1}
                max={80}
                suffix="%"
              />
            </div>
          </div>

          <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
            <div className="flex items-center gap-2 text-blue-800">
              <AlertCircle size={17} />
              <p className="text-sm font-semibold">
                Estimation Assumptions
              </p>
            </div>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-blue-800">
              <li>• Low complexity uses a 1x effort multiplier.</li>
              <li>• Medium complexity uses a 1.5x effort multiplier.</li>
              <li>• High complexity uses a 2x effort multiplier.</li>
              <li>• Each team member contributes 6 productive hours per day.</li>
              <li>• A working week consists of 5 days.</li>
              <li>• Contingency is calculated on development and infrastructure costs.</li>
            </ul>
          </div>
        </section>

        {/* FINANCIAL SUMMARY */}
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <h3 className="font-bold text-slate-900">
              Estimation Summary
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Live financial calculations
            </p>
          </div>

          {[
            ["Development Cost", developmentCost],
            ["Infrastructure Cost", infrastructureCost],
            ["Contingency Cost", contingencyCost],
            ["Total Estimated Cost", totalCost],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl bg-slate-50 p-4">
              <p className="text-xs text-slate-500">{label}</p>
              <p className="mt-2 text-xl font-bold text-slate-900">
                {formatCurrency(value)}
              </p>
            </div>
          ))}

          <div className="rounded-xl bg-blue-600 p-5 text-white">
            <div className="flex items-center gap-2 text-blue-100">
              <IndianRupee size={17} />
              <p className="text-sm">Recommended Bid Amount</p>
            </div>
            <p className="mt-3 text-2xl font-bold">
              {formatCurrency(recommendedBid)}
            </p>
            <p className="mt-2 text-xs text-blue-100">
              Based on {targetMargin}% target profit margin
            </p>
          </div>

          <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4">
            <div className="flex items-center gap-2 text-emerald-700">
              <TrendingUp size={17} />
              <p className="text-xs">Expected Profit</p>
            </div>
            <p className="mt-2 text-xl font-bold text-emerald-700">
              {formatCurrency(expectedProfit)}
            </p>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <span className="text-sm text-slate-500">
              Actual Profit Margin
            </span>
            <span className="font-bold text-emerald-600">
              {actualMargin.toFixed(1)}%
            </span>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <span className="text-sm text-slate-500">
              Estimated Duration
            </span>
            <span className="font-semibold text-slate-800">
              {estimatedDays.toFixed(1)} working days
            </span>
          </div>
        </section>
      </div>

      {/* COCOMO ESTIMATOR */}
      <CocomoEstimator onEstimateChange={setCocomoResults} />

      {/* MANUAL VS COCOMO */}
      {cocomoResults && (
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Manual vs COCOMO Comparison
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Compare both estimation methods.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[550px] text-left">
              <thead className="bg-slate-50">
                <tr className="text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3">Metric</th>
                  <th className="px-4 py-3">Manual</th>
                  <th className="px-4 py-3">COCOMO</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                <tr>
                  <td className="px-4 py-4 font-medium">Development Effort</td>
                  <td className="px-4 py-4">
                    {(adjustedHours / 160).toFixed(2)} PM
                  </td>
                  <td className="px-4 py-4 font-semibold text-indigo-600">
                    {Number(cocomoResults.effort || 0).toFixed(2)} PM
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-4 font-medium">Development Duration</td>
                  <td className="px-4 py-4">
                    {(estimatedDays / 22).toFixed(2)} months
                  </td>
                  <td className="px-4 py-4 font-semibold text-indigo-600">
                    {Number(cocomoResults.developmentTime || 0).toFixed(2)} months
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-4 font-medium">Development Cost</td>
                  <td className="px-4 py-4">
                    {formatCurrency(developmentCost)}
                  </td>
                  <td className="px-4 py-4 font-semibold text-indigo-600">
                    {formatCurrency(cocomoResults.estimatedCost)}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-4 font-medium">Average Team Size</td>
                  <td className="px-4 py-4">{teamSize} members</td>
                  <td className="px-4 py-4 font-semibold text-indigo-600">
                    {Number(cocomoResults.averageTeamSize || 0).toFixed(2)} people
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-blue-50 p-5">
              <p className="text-sm text-blue-800">Manual Development Cost</p>
              <p className="mt-2 text-xl font-bold text-blue-900">
                {formatCurrency(developmentCost)}
              </p>
            </div>
            <div className="rounded-xl bg-indigo-50 p-5">
              <p className="text-sm text-indigo-800">COCOMO Development Cost</p>
              <p className="mt-2 text-xl font-bold text-indigo-900">
                {formatCurrency(cocomoResults.estimatedCost)}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 p-5">
            <p className="text-sm font-semibold text-slate-800">
              Difference in Development Cost
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {formatCurrency(
                Math.abs(Number(cocomoResults.estimatedCost || 0) - developmentCost)
              )}
            </p>
          </div>
        </section>
      )}

      {/* BID DECISION ENGINE */}
      <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
            <ShieldAlert size={23} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Bid Decision Engine
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Evaluate the client's offer before accepting the project.
            </p>
          </div>
        </div>

        <div className="grid gap-5 rounded-xl border border-slate-100 bg-slate-50 p-5 sm:grid-cols-2">
          <InputField
            label="Client's Proposed Bid Amount"
            value={proposedBid}
            onChange={setProposedBid}
            min={0}
            suffix="₹"
          />
          <InputField
            label="Minimum Acceptable Profit Margin"
            value={minimumMargin}
            onChange={setMinimumMargin}
            min={0}
            max={99}
            suffix="%"
          />
        </div>

        <div>
          <h4 className="mb-4 text-sm font-semibold text-slate-800">
            Financial Analysis
          </h4>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ["Manual Total Cost", totalCost],
              ["COCOMO Total Cost", cocomoTotalCost],
              ["Conservative Estimated Cost", conservativeCost],
              ["Proposed Bid", proposedBid],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-slate-200 p-4">
                <p className="text-xs text-slate-500">{label}</p>
                <p className="mt-2 text-lg font-bold text-slate-900">
                  {formatCurrency(value)}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 p-5">
            <p className="text-sm text-slate-500">Expected Profit / Loss</p>
            <p className={`mt-2 text-xl font-bold ${bidProfit >= 0 ? "text-emerald-600" : "text-red-600"}`}>
              {formatCurrency(bidProfit)}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-5">
            <p className="text-sm text-slate-500">Expected Profit Margin</p>
            <p className={`mt-2 text-xl font-bold ${bidMargin >= minimumMargin ? "text-emerald-600" : "text-amber-600"}`}>
              {bidMargin.toFixed(2)}%
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Minimum required: {minimumMargin}%
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-5">
            <p className="text-sm text-slate-500">Estimation Risk</p>
            <span className={`mt-2 inline-flex rounded-full px-3 py-1 text-sm font-semibold ${riskStyles[riskLevel]}`}>
              {cocomoResults ? riskLevel : "Pending COCOMO"}
            </span>
            <p className="mt-2 text-xs text-slate-400">
              Estimation gap: {estimationGap.toFixed(1)}%
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm font-semibold text-slate-800">
            Risk Assessment
          </p>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {cocomoResults
              ? riskDescription
              : "Waiting for COCOMO results. Risk will be assessed after the second estimation method is available."}
          </p>
        </div>

        <div className={`rounded-2xl border p-6 ${recommendationStyles[recommendation]}`}>
          <div className="flex items-center gap-3">
            {recommendation === "ACCEPT" ? (
              <CheckCircle2 size={30} />
            ) : recommendation === "REJECT" ? (
              <XCircle size={30} />
            ) : (
              <RefreshCw size={30} />
            )}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider">
                Final Recommendation
              </p>
              <h3 className="mt-1 text-2xl font-extrabold">
                {recommendation}
              </h3>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed">
            {recommendationDescription}
          </p>
          <div className="mt-5 grid gap-3 border-t border-black/5 pt-4 sm:grid-cols-2">
            <div>
              <p className="text-xs opacity-70">Break-even Bid Amount</p>
              <p className="mt-1 font-bold">{formatCurrency(conservativeCost)}</p>
            </div>
            <div>
              <p className="text-xs opacity-70">Recommended Minimum Bid</p>
              <p className="mt-1 font-bold">
                {minimumMargin < 100
                  ? formatCurrency(conservativeCost / (1 - minimumMargin / 100))
                  : "Not available"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SAVE ESTIMATE */}
      <section className="rounded-2xl border border-blue-200 bg-white p-6 shadow-sm">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              Save Cost Estimation
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Save the current calculations to {selectedProject?.name || "your selected project"}.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSaveEstimate}
            disabled={!selectedProjectId || saving || projectsLoading}
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Save size={18} />
            )}
            {saving ? "Saving..." : "Save Estimate"}
          </button>
        </div>
      </section>

      {/* SAVED ESTIMATE HISTORY */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
              <History size={21} />
            </div>
            <div>
              <h3 className="font-bold text-slate-900">
                Saved Estimate History
              </h3>
              <p className="mt-1 text-xs text-slate-400">
                Previous estimates for the selected project.
              </p>
            </div>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            {estimates.length} saved
          </span>
        </div>

        {historyLoading ? (
          <p className="mt-6 flex items-center gap-2 text-sm text-slate-500">
            <Loader2 size={17} className="animate-spin" />
            Loading estimate history...
          </p>
        ) : estimates.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-slate-200 p-8 text-center">
            <History className="mx-auto text-slate-300" size={30} />
            <p className="mt-3 text-sm font-medium text-slate-600">
              No saved estimates yet
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Save your first estimation to see it here.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {estimates.map((estimate) => (
              <div
                key={estimate.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-slate-800">
                      Estimate #{estimate.id}
                    </p>
                    <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
                      {estimate.estimate_type}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {estimate.created_at
                      ? new Date(estimate.created_at).toLocaleString("en-IN")
                      : "Date unavailable"}
                  </p>
                  <p className="mt-2 text-sm text-slate-600">
                    Total cost:{" "}
                    <strong>
                      {formatCurrency(estimate.results?.totalCost)}
                    </strong>
                    {" · "}
                    Recommended bid:{" "}
                    <strong>
                      {formatCurrency(estimate.results?.recommendedBid)}
                    </strong>
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Decision: {estimate.results?.recommendation || "Not available"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleDeleteEstimate(estimate.id)}
                  disabled={deletingId === estimate.id}
                  className="flex items-center justify-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  {deletingId === estimate.id ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Trash2 size={15} />
                  )}
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
