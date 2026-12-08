import { useEffect, useState } from "react";
import {
  Calculator,
  Clock,
  Users,
  IndianRupee,
  Code2,
  Info,
  AlertTriangle,
  TrendingUp,
  Layers,
  CheckCircle2,
} from "lucide-react";

// Basic COCOMO coefficients
const cocomoModes = {
  Organic: {
    a: 2.4,
    b: 1.05,
    c: 2.5,
    d: 0.38,
    description:
      "Small, relatively simple projects with experienced teams.",
  },
  "Semi-detached": {
    a: 3.0,
    b: 1.12,
    c: 2.5,
    d: 0.35,
    description:
      "Medium-sized projects with mixed team experience.",
  },
  Embedded: {
    a: 3.6,
    b: 1.20,
    c: 2.5,
    d: 0.32,
    description:
      "Complex projects with tight hardware or operational constraints.",
  },
};

// Illustrative KLOC assumptions for common software modules.
// These values are configurable estimates, not fixed industry standards.
const projectModules = [
  {
    id: "authentication",
    name: "Authentication & User Management",
    description: "Login, registration, roles and user profiles",
    sizes: { Low: 0.5, Medium: 1.2, High: 2.0 },
  },
  {
    id: "dashboard",
    name: "Dashboard & User Interface",
    description: "Dashboards, navigation and interactive screens",
    sizes: { Low: 0.5, Medium: 1.2, High: 2.2 },
  },
  {
    id: "backend",
    name: "Backend APIs & Business Logic",
    description: "Server-side logic, APIs and application workflows",
    sizes: { Low: 0.8, Medium: 1.8, High: 3.5 },
  },
  {
    id: "database",
    name: "Database Management",
    description: "Database design, queries and data management",
    sizes: { Low: 0.5, Medium: 1.2, High: 2.5 },
  },
  {
    id: "admin",
    name: "Admin Panel",
    description: "Administration, permissions and management tools",
    sizes: { Low: 0.4, Medium: 1.0, High: 1.8 },
  },
  {
    id: "payments",
    name: "Payment Integration",
    description: "Payment gateway and transaction handling",
    sizes: { Low: 0.3, Medium: 0.7, High: 1.4 },
  },
  {
    id: "reports",
    name: "Reports & Analytics",
    description: "Data analysis, charts and report generation",
    sizes: { Low: 0.4, Medium: 1.0, High: 2.0 },
  },
  {
    id: "notifications",
    name: "Notifications",
    description: "Email, SMS and in-app notifications",
    sizes: { Low: 0.2, Medium: 0.5, High: 1.0 },
  },
  {
    id: "integrations",
    name: "Third-Party Integrations",
    description: "External APIs and connected services",
    sizes: { Low: 0.3, Medium: 0.8, High: 1.8 },
  },
  {
    id: "testing",
    name: "Testing & Quality Assurance",
    description: "Automated tests and validation workflows",
    sizes: { Low: 0.4, Medium: 0.9, High: 1.8 },
  },
];

const initialModules = {
  authentication: { selected: true, complexity: "Medium" },
  dashboard: { selected: true, complexity: "Medium" },
  backend: { selected: true, complexity: "Medium" },
  database: { selected: true, complexity: "Medium" },
  admin: { selected: true, complexity: "Medium" },
  payments: { selected: false, complexity: "Medium" },
  reports: { selected: false, complexity: "Medium" },
  notifications: { selected: false, complexity: "Medium" },
  integrations: { selected: false, complexity: "Medium" },
  testing: { selected: false, complexity: "Medium" },
};

export default function CocomoEstimator({ onEstimateChange }) {
  const [mode, setMode] = useState("Organic");
  const [projectType, setProjectType] = useState("small");
  const [teamExperience, setTeamExperience] = useState("experienced");
  const [constraints, setConstraints] = useState("normal");
  const [kloc, setKloc] = useState("10");
  const [hourlyRate, setHourlyRate] = useState("500");

  const [sizeMethod, setSizeMethod] = useState("modules");
  const [modules, setModules] = useState(initialModules);

  const coefficients = cocomoModes[mode];

  // Recommend a COCOMO mode from the project's size, team experience and constraints.
  const suggestedMode =
    constraints === "tight"
      ? "Embedded"
      : projectType === "large" || teamExperience !== "experienced"
        ? "Semi-detached"
        : "Organic";

  const suggestionReason =
    constraints === "tight"
      ? "Strict hardware or operational constraints make the Embedded mode the best fit."
      : projectType === "large"
        ? "Large projects generally need the Semi-detached mode's more conservative effort assumptions."
        : teamExperience !== "experienced"
          ? "A team with mixed or limited experience is better represented by the Semi-detached mode."
          : "A small project handled by an experienced team is a good fit for the Organic mode.";

  // Calculate project size from selected modules
  const moduleBreakdown = projectModules
    .filter((module) => modules[module.id]?.selected)
    .map((module) => ({
      ...module,
      complexity: modules[module.id].complexity,
      estimatedKloc: module.sizes[modules[module.id].complexity],
    }));

  const moduleEstimatedKloc = moduleBreakdown.reduce(
    (total, module) => total + module.estimatedKloc,
    0
  );

  // Validate and select the project size input method
  const manualProjectSize = Math.max(0.1, Number(kloc) || 0.1);

  const projectSize =
    sizeMethod === "modules"
      ? Math.max(0.1, moduleEstimatedKloc)
      : manualProjectSize;

  const developerRate = Math.max(1, Number(hourlyRate) || 1);

  // Convert KLOC into approximate lines of code
  const estimatedLines = projectSize * 1000;

  // Basic COCOMO calculations
  const effort =
    coefficients.a * Math.pow(projectSize, coefficients.b);

  const developmentTime =
    coefficients.c * Math.pow(effort, coefficients.d);

  const averageTeamSize =
    effort / developmentTime;

  // 1 person-month = 160 working hours
  const totalDevelopmentHours = effort * 160;

  const estimatedCost =
    totalDevelopmentHours * developerRate;

  // Calculate sensitivity for different project sizes
  const sensitivitySizes = [1, 2, 5, 10];

  const sensitivityResults = sensitivitySizes.map((size) => {
    const estimatedEffort =
      coefficients.a * Math.pow(size, coefficients.b);

    const estimatedProjectCost =
      estimatedEffort * 160 * developerRate;

    return {
      size,
      effort: estimatedEffort,
      cost: estimatedProjectCost,
    };
  });

  // Send results to parent component
  useEffect(() => {
    onEstimateChange?.({
      effort,
      developmentTime,
      averageTeamSize,
      estimatedCost,
      mode,
      kloc: projectSize,
      estimatedLines,
      totalDevelopmentHours,
    });
  }, [
    effort,
    developmentTime,
    averageTeamSize,
    estimatedCost,
    mode,
    projectSize,
    estimatedLines,
    totalDevelopmentHours,
    onEstimateChange,
  ]);

  const formatCurrency = (value) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number.isFinite(value) ? value : 0);

  const updateModule = (moduleId, updates) => {
    setModules((previous) => ({
      ...previous,
      [moduleId]: {
        ...previous[moduleId],
        ...updates,
      },
    }));
  };

  const selectedModuleCount = moduleBreakdown.length;

  return (
    <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

      {/* HEADER */}
      <div className="flex items-center gap-3">
        <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
          <Code2 size={22} />
        </div>

        <div>
          <h3 className="font-bold text-slate-900">
            COCOMO Estimation Model
          </h3>
          <p className="text-xs text-slate-400">
            Basic Constructive Cost Model (1981)
          </p>
        </div>
      </div>

      {/* PROJECT SIZE ESTIMATOR */}
      <div className="space-y-5 rounded-xl border border-indigo-100 bg-indigo-50/40 p-5">

        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-indigo-100 p-2 text-indigo-600">
            <Layers size={20} />
          </div>

          <div>
            <h4 className="font-semibold text-slate-900">
              Project Size Estimator
            </h4>
            <p className="text-xs text-slate-500">
              Estimate software size using project functionality.
            </p>
          </div>
        </div>

        {/* SIZE ESTIMATION METHOD */}
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Choose Size Estimation Method
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setSizeMethod("modules")}
              className={`rounded-xl border p-4 text-left transition ${
                sizeMethod === "modules"
                  ? "border-indigo-500 bg-white ring-2 ring-indigo-100"
                  : "border-slate-200 bg-white hover:border-indigo-300"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-800">
                  Module-based Estimate
                </span>
                {sizeMethod === "modules" && (
                  <CheckCircle2 size={18} className="text-indigo-600" />
                )}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                Select project modules and their complexity to estimate KLOC.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSizeMethod("manual")}
              className={`rounded-xl border p-4 text-left transition ${
                sizeMethod === "manual"
                  ? "border-indigo-500 bg-white ring-2 ring-indigo-100"
                  : "border-slate-200 bg-white hover:border-indigo-300"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-800">
                  Manual KLOC Input
                </span>
                {sizeMethod === "manual" && (
                  <CheckCircle2 size={18} className="text-indigo-600" />
                )}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                Enter an already estimated software size directly.
              </p>
            </button>
          </div>
        </div>

        {/* MODULE SELECTION */}
        {sizeMethod === "modules" && (
          <div className="space-y-4">

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  Select Project Modules
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Select the functionality your software will include.
                </p>
              </div>

              <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
                {selectedModuleCount} selected
              </span>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {projectModules.map((module) => {
                const moduleState = modules[module.id];
                const isSelected = moduleState.selected;

                return (
                  <div
                    key={module.id}
                    className={`rounded-xl border p-4 transition ${
                      isSelected
                        ? "border-indigo-200 bg-white"
                        : "border-slate-200 bg-white/70"
                    }`}
                  >
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) =>
                          updateModule(module.id, {
                            selected: e.target.checked,
                          })
                        }
                        className="mt-1 h-4 w-4 accent-indigo-600"
                      />

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-slate-800">
                          {module.name}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-500">
                          {module.description}
                        </p>
                      </div>
                    </label>

                    {isSelected && (
                      <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                        <label
                          htmlFor={`complexity-${module.id}`}
                          className="text-xs font-medium text-slate-500"
                        >
                          Complexity
                        </label>

                        <select
                          id={`complexity-${module.id}`}
                          value={moduleState.complexity}
                          onChange={(e) =>
                            updateModule(module.id, {
                              complexity: e.target.value,
                            })
                          }
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-indigo-500"
                        >
                          <option value="Low">Low</option>
                          <option value="Medium">Medium</option>
                          <option value="High">High</option>
                        </select>
                      </div>
                    )}

                    {isSelected && (
                      <p className="mt-2 text-xs font-semibold text-indigo-600">
                        Estimated size:{" "}
                        {module.sizes[moduleState.complexity]} KLOC
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* MODULE ESTIMATE SUMMARY */}
            <div className="rounded-xl border border-indigo-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Estimated Project Size
                  </p>
                  <p className="mt-1 text-2xl font-bold text-indigo-700">
                    {moduleEstimatedKloc.toFixed(2)} KLOC
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Approximately{" "}
                    {Math.round(moduleEstimatedKloc * 1000).toLocaleString("en-IN")}{" "}
                    lines of code
                  </p>
                </div>

                <div className="rounded-xl bg-indigo-50 p-3 text-center">
                  <Layers size={20} className="mx-auto text-indigo-600" />
                  <p className="mt-1 text-lg font-bold text-indigo-700">
                    {selectedModuleCount}
                  </p>
                  <p className="text-xs text-indigo-600">
                    Modules
                  </p>
                </div>
              </div>

              {selectedModuleCount === 0 && (
                <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
                  Select at least one module to generate a meaningful project size estimate.
                </p>
              )}
            </div>

            {/* MODULE BREAKDOWN */}
            {selectedModuleCount > 0 && (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full min-w-[420px] text-left">
                  <thead className="bg-slate-100">
                    <tr className="text-xs text-slate-500">
                      <th className="px-4 py-3">Module</th>
                      <th className="px-4 py-3">Complexity</th>
                      <th className="px-4 py-3 text-right">Estimated KLOC</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100 text-sm">
                    {moduleBreakdown.map((module) => (
                      <tr key={module.id}>
                        <td className="px-4 py-3 font-medium text-slate-700">
                          {module.name}
                        </td>
                        <td className="px-4 py-3 text-slate-500">
                          {module.complexity}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-slate-800">
                          {module.estimatedKloc.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-indigo-50">
                      <td
                        colSpan={2}
                        className="px-4 py-3 font-semibold text-indigo-800"
                      >
                        Total Estimated Size
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-indigo-800">
                        {moduleEstimatedKloc.toFixed(2)} KLOC
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            <p className="text-xs leading-relaxed text-slate-500">
              Module sizes are initial configurable assumptions used for preliminary estimation. Actual code size depends on technology, architecture, implementation choices and project scope.
            </p>
          </div>
        )}

        {/* MANUAL SIZE INPUT */}
        {sizeMethod === "manual" && (
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Project Size (KLOC)
            </label>

            <input
              type="number"
              min="0.1"
              step="0.1"
              value={kloc}
              onChange={(e) => setKloc(e.target.value)}
              onBlur={() => {
                setKloc(String(manualProjectSize));
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
            />

            <p className="mt-1 text-xs text-slate-400">
              1 KLOC = 1,000 lines of code
            </p>
          </div>
        )}

        <div className="flex items-start gap-2 rounded-lg bg-blue-50 p-3 text-xs leading-relaxed text-blue-800">
          <Info size={16} className="mt-0.5 shrink-0" />
          <p>
            The calculated project size automatically feeds into the COCOMO model below. Changing selected modules or their complexity updates the estimation.
          </p>
        </div>
      </div>      {/* SMART COCOMO MODE RECOMMENDATION */}
      <div className="space-y-5 rounded-xl border border-violet-200 bg-violet-50/40 p-5">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-violet-100 p-2 text-violet-600">
            <TrendingUp size={20} />
          </div>
          <div>
            <h4 className="font-semibold text-slate-900">
              Smart COCOMO Mode Recommendation
            </h4>
            <p className="text-xs text-slate-500">
              Get a suggested development mode based on your project profile.
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Project Size
            </label>
            <select
              value={projectType}
              onChange={(e) => setProjectType(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-500"
            >
              <option value="small">Small</option>
              <option value="medium">Medium</option>
              <option value="large">Large</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Team Experience
            </label>
            <select
              value={teamExperience}
              onChange={(e) => setTeamExperience(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-500"
            >
              <option value="experienced">Experienced</option>
              <option value="mixed">Mixed Experience</option>
              <option value="less">Less Experienced</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Project Constraints
            </label>
            <select
              value={constraints}
              onChange={(e) => setConstraints(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-violet-500"
            >
              <option value="normal">Normal Constraints</option>
              <option value="tight">Strict Hardware / Operational Constraints</option>
            </select>
          </div>
        </div>

        <div className="rounded-xl border border-violet-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Recommended COCOMO Mode
              </p>
              <p className="mt-1 text-2xl font-bold text-violet-700">
                {suggestedMode}
              </p>
            </div>

            <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-700">
              Smart Suggestion
            </span>
          </div>

          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            {suggestionReason}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setMode(suggestedMode)}
              disabled={mode === suggestedMode}
              className="rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {mode === suggestedMode
                ? "Suggested Mode Applied"
                : "Apply Suggested Mode"}
            </button>

            <span className="text-xs text-slate-500">
              Current mode: <strong>{mode}</strong>
            </span>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-slate-500">
          This recommendation is a preliminary rule-based suggestion. Review
          the project's actual technical complexity and constraints before
          finalizing the estimation mode.
        </p>
      </div>

      {/* INPUTS */}
      <div>
        <h4 className="mb-4 text-sm font-semibold text-slate-800">
          COCOMO Model Configuration
        </h4>

        <div className="grid gap-5 md:grid-cols-3">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Project Mode
            </label>

            <select
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-indigo-500"
            >
              <option value="Organic">Organic</option>
              <option value="Semi-detached">Semi-detached</option>
              <option value="Embedded">Embedded</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Calculated Project Size (KLOC)
            </label>

            <div className="rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm font-bold text-indigo-700">
              {projectSize.toFixed(2)} KLOC
            </div>

            <p className="mt-1 text-xs text-slate-400">
              {sizeMethod === "modules"
                ? "Automatically calculated from selected modules"
                : "Using your manual KLOC input"}
            </p>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-600">
              Developer Hourly Rate (₹)
            </label>

            <input
              type="number"
              min="1"
              value={hourlyRate}
              onChange={(e) => setHourlyRate(e.target.value)}
              onBlur={() => {
                setHourlyRate(String(developerRate));
              }}
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* PROJECT SIZE INTERPRETATION */}
      <div className="rounded-xl border border-indigo-100 bg-indigo-50 p-4">
        <div className="flex items-center gap-2 text-indigo-800">
          <Info size={18} />
          <p className="text-sm font-semibold">
            Project Size Interpretation
          </p>
        </div>

        <p className="mt-2 text-sm leading-relaxed text-indigo-900">
          Your current project size of{" "}
          <strong>{projectSize.toFixed(2)} KLOC</strong>{" "}
          represents approximately{" "}
          <strong>
            {Math.round(estimatedLines).toLocaleString("en-IN")} lines of code.
          </strong>
        </p>

        <p className="mt-2 text-xs leading-relaxed text-indigo-700">
          {sizeMethod === "modules"
            ? "This value is based on the selected modules and their complexity levels."
            : "This value is based on the manually entered KLOC estimate."}
        </p>
      </div>

      {/* MODE DESCRIPTION */}
      <div className="flex gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <Info size={18} className="shrink-0 text-slate-500" />

        <div>
          <p className="text-sm font-semibold text-slate-900">
            {mode} Project
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            {coefficients.description}
          </p>
        </div>
      </div>

      {/* RESULTS */}
      <div>
        <h4 className="mb-4 text-sm font-semibold text-slate-800">
          COCOMO Results
        </h4>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-5">
            <div className="flex items-center gap-2 text-slate-500">
              <Calculator size={17} />
              <span className="text-xs">Estimated Effort</span>
            </div>

            <p className="mt-3 text-2xl font-bold text-slate-900">
              {effort.toFixed(2)}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Person-months
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-5">
            <div className="flex items-center gap-2 text-slate-500">
              <Clock size={17} />
              <span className="text-xs">Development Time</span>
            </div>

            <p className="mt-3 text-2xl font-bold text-slate-900">
              {developmentTime.toFixed(2)}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Months
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-5">
            <div className="flex items-center gap-2 text-slate-500">
              <Users size={17} />
              <span className="text-xs">Average Team Size</span>
            </div>

            <p className="mt-3 text-2xl font-bold text-slate-900">
              {averageTeamSize.toFixed(2)}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              People
            </p>
          </div>

          <div className="rounded-xl bg-indigo-600 p-5 text-white">
            <div className="flex items-center gap-2 text-indigo-100">
              <IndianRupee size={17} />
              <span className="text-xs">
                Estimated Development Cost
              </span>
            </div>

            <p className="mt-3 text-2xl font-bold">
              {formatCurrency(estimatedCost)}
            </p>

            <p className="mt-1 text-xs text-indigo-100">
              Based on 160 hours per person-month
            </p>
          </div>
        </div>
      </div>      {/* EFFORT AND COST BREAKDOWN */}
      <div className="rounded-xl border border-slate-200 p-5">
        <div className="flex items-center gap-2">
          <TrendingUp size={18} className="text-indigo-600" />
          <h4 className="text-sm font-semibold text-slate-800">
            Effort and Cost Breakdown
          </h4>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-xs text-slate-500">
              Total Development Hours
            </p>
            <p className="mt-1 text-lg font-bold text-slate-900">
              {totalDevelopmentHours.toFixed(0)} hrs
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">
              Developer Hourly Rate
            </p>
            <p className="mt-1 text-lg font-bold text-slate-900">
              {formatCurrency(developerRate)}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">
              Approximate Lines of Code
            </p>
            <p className="mt-1 text-lg font-bold text-slate-900">
              {Math.round(estimatedLines).toLocaleString("en-IN")}
            </p>
          </div>
        </div>
      </div>

      {/* PROJECT SIZE SENSITIVITY */}
      <div className="space-y-4 rounded-xl border border-slate-200 p-5">
        <div>
          <h4 className="text-sm font-semibold text-slate-800">
            Project Size Impact
          </h4>
          <p className="mt-1 text-xs text-slate-500">
            See how changing KLOC affects estimated effort and development cost.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-left">
            <thead className="bg-slate-50">
              <tr className="text-xs uppercase tracking-wide text-slate-500">
                <th className="rounded-l-lg px-4 py-3">Project Size</th>
                <th className="px-4 py-3">Effort</th>
                <th className="rounded-r-lg px-4 py-3">Development Cost</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 text-sm">
              {sensitivityResults.map((result) => (
                <tr
                  key={result.size}
                  className={
                    Math.abs(projectSize - result.size) < 0.001
                      ? "bg-indigo-50"
                      : ""
                  }
                >
                  <td className="px-4 py-3 font-medium text-slate-700">
                    {result.size} KLOC
                    {Math.abs(projectSize - result.size) < 0.001 && (
                      <span className="ml-2 text-xs font-semibold text-indigo-600">
                        Current
                      </span>
                    )}
                  </td>

                  <td className="px-4 py-3 text-slate-600">
                    {result.effort.toFixed(2)} PM
                  </td>

                  <td className="px-4 py-3 font-semibold text-slate-800">
                    {formatCurrency(result.cost)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-xs leading-relaxed text-slate-400">
          These values are illustrative comparisons using the selected project mode and hourly rate. They are not alternative estimates of your actual project size.
        </p>
      </div>

      {/* FORMULAS */}
      <div className="rounded-xl border border-slate-200 p-5">
        <h4 className="mb-3 text-sm font-semibold text-slate-800">
          Model Formulas
        </h4>

        <div className="space-y-2 text-sm text-slate-600">
          <p>
            <strong>Effort:</strong> E = {coefficients.a} × (KLOC)^{coefficients.b}
          </p>

          <p>
            <strong>Development Time:</strong> D = {coefficients.c} × (Effort)^{coefficients.d}
          </p>

          <p>
            <strong>Average Team Size:</strong> E / D
          </p>

          <p>
            <strong>Development Hours:</strong> Effort × 160
          </p>

          <p>
            <strong>Development Cost:</strong> Effort × 160 × Hourly Rate
          </p>
        </div>
      </div>

      {/* MODEL LIMITATIONS */}
      <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
        <AlertTriangle
          size={19}
          className="mt-0.5 shrink-0 text-amber-600"
        />

        <div>
          <p className="text-sm font-semibold text-amber-800">
            Important Estimation Note
          </p>

          <p className="mt-1 text-xs leading-relaxed text-amber-800">
            Basic COCOMO estimates effort from project size and development mode. Module-based KLOC values are preliminary assumptions and should be calibrated against actual project data. The hourly-rate conversion is a simplified cost estimate, not a complete calibrated project budget.
          </p>
        </div>
      </div>

    </section>
  );
}