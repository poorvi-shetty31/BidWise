import { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  X,
  FileText,
  TrendingUp,
  CircleDollarSign,
  BriefcaseBusiness,
} from "lucide-react";

const API_URL = "http://127.0.0.1:5000/api/v1";
const STATUSES = ["Draft", "Submitted", "Accepted", "Rejected"];

const currency = (value) =>
  Number(value || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });

const emptyForm = {
  project_id: "",
  title: "",
  client: "",
  proposed_amount: "",
  estimated_cost: "",
  status: "Draft",
  notes: "",
};

function SummaryCard({ title, value, note, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
          <Icon size={20} />
        </div>
      </div>
      <p className="mt-5 text-2xl font-bold text-slate-900">{value}</p>
      <p className="mt-2 text-xs text-slate-400">{note}</p>
    </div>
  );
}

export default function ProposalsPage() {
  const [projects, setProjects] = useState([]);
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProposal, setEditingProposal] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const [projectResponse, proposalResponse] = await Promise.all([
        fetch(`${API_URL}/projects`),
        fetch(`${API_URL}/proposals`),
      ]);
      const [projectData, proposalData] = await Promise.all([
        projectResponse.json(),
        proposalResponse.json(),
      ]);
      if (!projectResponse.ok || !projectData.success) {
        throw new Error(projectData.message || "Could not load projects.");
      }
      if (!proposalResponse.ok || !proposalData.success) {
        throw new Error(proposalData.message || "Could not load proposals.");
      }
      setProjects(projectData.projects || []);
      setProposals(proposalData.proposals || []);
    } catch (err) {
      setError(err.message || "Could not connect to the BidWise server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const totals = useMemo(() => {
    const accepted = proposals.filter((p) => p.status === "Accepted");
    return {
      count: proposals.length,
      submitted: proposals.filter((p) => p.status === "Submitted").length,
      accepted: accepted.length,
      profit: accepted.reduce(
        (sum, p) => sum + Number(p.expected_profit || 0),
        0
      ),
    };
  }, [proposals]);

  const openCreate = () => {
    setEditingProposal(null);
    setForm({
      ...emptyForm,
      project_id: projects[0]?.id ? String(projects[0].id) : "",
    });
    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const openEdit = (proposal) => {
    setEditingProposal(proposal);
    setForm({
      project_id: String(proposal.project_id),
      title: proposal.title || "",
      client: proposal.client || "",
      proposed_amount: String(proposal.proposed_amount ?? ""),
      estimated_cost: String(proposal.estimated_cost ?? ""),
      status: proposal.status || "Draft",
      notes: proposal.notes || "",
    });
    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const updateField = (field, value) => {
    setForm((current) => {
      const next = { ...current, [field]: value };
      if (field === "project_id") {
        const selected = projects.find(
          (project) => String(project.id) === String(value)
        );
        next.client = selected?.client || current.client;
      }
      return next;
    });
  };

  const proposed = Number(form.proposed_amount) || 0;
  const cost = Number(form.estimated_cost) || 0;
  const expectedProfit = proposed - cost;
  const margin = proposed > 0 ? (expectedProfit / proposed) * 100 : 0;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (
      !form.project_id ||
      !form.title.trim() ||
      !form.client.trim() ||
      proposed <= 0 ||
      cost < 0 ||
      !Number.isFinite(proposed) ||
      !Number.isFinite(cost)
    ) {
      setError("Please complete all required fields with valid amounts.");
      return;
    }

    const payload = {
      project_id: Number(form.project_id),
      title: form.title.trim(),
      client: form.client.trim(),
      proposed_amount: proposed,
      estimated_cost: cost,
      status: form.status,
      notes: form.notes.trim(),
    };

    setSaving(true);
    try {
      const editing = Boolean(editingProposal);
      const response = await fetch(
        editing
          ? `${API_URL}/proposals/${editingProposal.id}`
          : `${API_URL}/proposals`,
        {
          method: editing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not save proposal.");
      }

      setSuccess(
        editing
          ? "Proposal updated successfully."
          : "Proposal created successfully."
      );
      setModalOpen(false);
      setEditingProposal(null);
      setForm(emptyForm);
      await loadData();
    } catch (err) {
      setError(err.message || "Could not save proposal.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (proposal) => {
    if (
      !window.confirm(
        `Delete "${proposal.title}"? This cannot be undone.`
      )
    ) {
      return;
    }

    setDeletingId(proposal.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/proposals/${proposal.id}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not delete proposal.");
      }

      setProposals((current) =>
        current.filter((item) => item.id !== proposal.id)
      );
      setSuccess("Proposal deleted successfully.");
    } catch (err) {
      setError(err.message || "Could not delete proposal.");
    } finally {
      setDeletingId(null);
    }
  };

  const statusStyle = (status) =>
    ({
      Draft: "bg-slate-100 text-slate-600",
      Submitted: "bg-blue-50 text-blue-700",
      Accepted: "bg-emerald-50 text-emerald-700",
      Rejected: "bg-red-50 text-red-600",
    }[status] || "bg-slate-100 text-slate-600");

  return (
    <div className="mx-auto max-w-[1500px] space-y-7 p-5 sm:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Proposals & Bids
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Create proposals, track bid status and evaluate expected returns.
          </p>
        </div>

        <button
          onClick={openCreate}
          disabled={projects.length === 0}
          className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={18} /> New Proposal
        </button>
      </div>

      {success && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {success}
          <button onClick={() => setSuccess("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {error && !modalOpen && (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard
          title="Total Proposals"
          value={totals.count}
          note="All recorded proposals"
          icon={FileText}
        />
        <SummaryCard
          title="Submitted Bids"
          value={totals.submitted}
          note="Awaiting client response"
          icon={BriefcaseBusiness}
        />
        <SummaryCard
          title="Accepted Bids"
          value={totals.accepted}
          note="Successfully approved"
          icon={TrendingUp}
        />
        <SummaryCard
          title="Accepted Expected Profit"
          value={currency(totals.profit)}
          note="Profit from accepted proposals"
          icon={CircleDollarSign}
        />
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5 sm:px-6">
          <h3 className="font-bold text-slate-900">Proposal Register</h3>
          <p className="mt-1 text-xs text-slate-400">
            Manage proposal values, estimated costs and client decisions.
          </p>
        </div>

        {loading ? (
          <p className="px-6 py-14 text-center text-sm text-slate-400">
            Loading proposals...
          </p>
        ) : proposals.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <FileText className="mx-auto text-slate-300" size={34} />
            <p className="mt-3 font-semibold text-slate-700">
              No proposals yet
            </p>
            <p className="mt-1 text-sm text-slate-400">
              Create a proposal linked to one of your projects.
            </p>
            {projects.length === 0 && (
              <p className="mt-3 text-xs text-amber-600">
                Create a project first to start a proposal.
              </p>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-4">Proposal</th>
                  <th className="px-5 py-4">Project / Client</th>
                  <th className="px-5 py-4">Bid Amount</th>
                  <th className="px-5 py-4">Estimated Cost</th>
                  <th className="px-5 py-4">Expected Profit</th>
                  <th className="px-5 py-4">Margin</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {proposals.map((proposal) => (
                  <tr key={proposal.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <p className="text-sm font-semibold text-slate-800">
                        {proposal.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        #{proposal.id}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-sm text-slate-700">
                        {proposal.project_name ||
                          projects.find(
                            (p) => p.id === proposal.project_id
                          )?.name ||
                          "Project"}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {proposal.client}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                      {currency(proposal.proposed_amount)}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {currency(proposal.estimated_cost)}
                    </td>

                    <td
                      className={`px-5 py-4 text-sm font-semibold ${
                        Number(proposal.expected_profit) >= 0
                          ? "text-emerald-600"
                          : "text-red-600"
                      }`}
                    >
                      {currency(proposal.expected_profit)}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {Number(proposal.profit_margin || 0).toFixed(1)}%
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-3 py-1.5 text-[11px] font-semibold ${statusStyle(
                          proposal.status
                        )}`}
                      >
                        {proposal.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEdit(proposal)}
                          title="Edit proposal"
                          className="rounded-lg border border-blue-100 p-2 text-blue-600 hover:bg-blue-50"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          onClick={() => handleDelete(proposal)}
                          disabled={deletingId === proposal.id}
                          title="Delete proposal"
                          className="rounded-lg border border-red-100 p-2 text-red-500 hover:bg-red-50 disabled:opacity-50"
                        >
                          {deletingId === proposal.id ? (
                            "..."
                          ) : (
                            <Trash2 size={16} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  {editingProposal
                    ? "Edit Proposal"
                    : "Create New Proposal"}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Enter bid details and review the calculated profitability.
                </p>
              </div>

              <button
                onClick={() => !saving && setModalOpen(false)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-slate-700 sm:col-span-2">
                  Linked Project *
                  <select
                    required
                    value={form.project_id}
                    onChange={(e) =>
                      updateField("project_id", e.target.value)
                    }
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none focus:border-blue-500"
                  >
                    <option value="">Select a project</option>
                    {projects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-sm font-semibold text-slate-700 sm:col-span-2">
                  Proposal Title *
                  <input
                    required
                    value={form.title}
                    onChange={(e) => updateField("title", e.target.value)}
                    placeholder="e.g. Website Development Proposal"
                    className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-blue-500"
                  />
                </label>

                <label className="block text-sm font-semibold text-slate-700">
                  Client Name *
                  <input
                    required
                    value={form.client}
                    onChange={(e) => updateField("client", e.target.value)}
                    placeholder="Client or company"
                    className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-blue-500"
                  />
                </label>

                <label className="block text-sm font-semibold text-slate-700">
                  Status
                  <select
                    value={form.status}
                    onChange={(e) => updateField("status", e.target.value)}
                    className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-normal outline-none focus:border-blue-500"
                  >
                    {STATUSES.map((status) => (
                      <option key={status}>{status}</option>
                    ))}
                  </select>
                </label>

                <label className="block text-sm font-semibold text-slate-700">
                  Proposed Bid Amount (₹) *
                  <input
                    required
                    type="number"
                    min="1"
                    step="0.01"
                    value={form.proposed_amount}
                    onChange={(e) =>
                      updateField("proposed_amount", e.target.value)
                    }
                    placeholder="e.g. 250000"
                    className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-blue-500"
                  />
                </label>

                <label className="block text-sm font-semibold text-slate-700">
                  Estimated Project Cost (₹) *
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.estimated_cost}
                    onChange={(e) =>
                      updateField("estimated_cost", e.target.value)
                    }
                    placeholder="e.g. 180000"
                    className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-blue-500"
                  />
                </label>
              </div>

              <div className="grid gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Expected Profit
                  </p>
                  <p
                    className={`mt-1 text-xl font-bold ${
                      expectedProfit >= 0
                        ? "text-emerald-600"
                        : "text-red-600"
                    }`}
                  >
                    {currency(expectedProfit)}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Profit Margin
                  </p>
                  <p className="mt-1 text-xl font-bold text-blue-700">
                    {margin.toFixed(1)}%
                  </p>
                </div>
              </div>

              <label className="block text-sm font-semibold text-slate-700">
                Notes
                <textarea
                  rows="3"
                  value={form.notes}
                  onChange={(e) => updateField("notes", e.target.value)}
                  placeholder="Scope, assumptions or additional details..."
                  className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none focus:border-blue-500"
                />
              </label>

              {error && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                  {error}
                </p>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving || projects.length === 0}
                  className="flex-1 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingProposal
                    ? "Save Changes"
                    : "Create Proposal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}