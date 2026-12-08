
import { useEffect, useMemo, useState } from "react";
import {
  Users, UserPlus, Search, Pencil, Trash2, X,
  BriefcaseBusiness, Clock3, CheckCircle2,
  AlertCircle, RefreshCw, Code2
} from "lucide-react";

const API_URL = "http://127.0.0.1:5000/api/v1";

const emptyForm = {
  name: "",
  email: "",
  role: "Developer",
  skills: "",
  availability: "Available",
  hourly_rate: "",
  project_ids: [],
};

const roles = [
  "Project Manager",
  "Software Developer",
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "UI/UX Designer",
  "QA Tester",
  "DevOps Engineer",
  "Data Analyst",
  "Other",
];

const availabilityOptions = ["Available", "Busy", "On Leave"];

function currency(value) {
  return Number(value || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });
}

function StatCard({ title, value, subtitle, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{title}</p>
        <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
          <Icon size={21} />
        </div>
      </div>
      <h3 className="mt-5 text-2xl font-bold text-slate-900">{value}</h3>
      <p className="mt-2 text-xs text-slate-400">{subtitle}</p>
    </div>
  );
}

function statusStyle(status) {
  if (status === "Available") return "bg-emerald-50 text-emerald-700";
  if (status === "Busy") return "bg-amber-50 text-amber-700";
  return "bg-slate-100 text-slate-600";
}

export default function TeamManagement() {
  const [members, setMembers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [availabilityFilter, setAvailabilityFilter] = useState("All");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchData = async () => {
    setLoading(true);
    setError("");

    try {
      const [memberResponse, projectResponse] = await Promise.all([
        fetch(`${API_URL}/team-members`),
        fetch(`${API_URL}/projects`),
      ]);

      const memberData = await memberResponse.json();
      const projectData = await projectResponse.json();

      if (!memberResponse.ok || !memberData.success) {
        throw new Error(memberData.message || "Could not load team members.");
      }

      if (!projectResponse.ok || !projectData.success) {
        throw new Error(projectData.message || "Could not load projects.");
      }

      setMembers(memberData.members || []);
      setProjects(projectData.projects || []);
    } catch (err) {
      setError(err.message || "Could not connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const availableCount = members.filter(
    (member) => member.availability === "Available"
  ).length;

  const busyCount = members.filter(
    (member) => member.availability === "Busy"
  ).length;

  const allocatedCount = members.filter(
    (member) => (member.project_ids || []).length > 0
  ).length;

  const filteredMembers = useMemo(() => {
    const term = search.toLowerCase().trim();

    return members.filter((member) => {
      const matchesSearch =
        !term ||
        member.name.toLowerCase().includes(term) ||
        member.email.toLowerCase().includes(term) ||
        member.role.toLowerCase().includes(term) ||
        (member.skills || []).some((skill) =>
          skill.toLowerCase().includes(term)
        );

      const matchesRole =
        roleFilter === "All" || member.role === roleFilter;

      const matchesAvailability =
        availabilityFilter === "All" ||
        member.availability === availabilityFilter;

      return matchesSearch && matchesRole && matchesAvailability;
    });
  }, [members, search, roleFilter, availabilityFilter]);

  const openCreate = () => {
    setEditingMember(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const openEdit = (member) => {
    setEditingMember(member);
    setForm({
      name: member.name || "",
      email: member.email || "",
      role: member.role || "Developer",
      skills: (member.skills || []).join(", "),
      availability: member.availability || "Available",
      hourly_rate: member.hourly_rate ?? "",
      project_ids: member.project_ids || [],
    });
    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingMember(null);
  };

  const updateField = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const toggleProject = (projectId) => {
    setForm((current) => {
      const exists = current.project_ids.includes(projectId);

      return {
        ...current,
        project_ids: exists
          ? current.project_ids.filter((id) => id !== projectId)
          : [...current.project_ids, projectId],
      };
    });
  };

  const saveMember = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      role: form.role,
      skills: form.skills.split(",").map((skill) => skill.trim()).filter(Boolean),
      availability: form.availability,
      hourly_rate: Number(form.hourly_rate || 0),
      project_ids: form.project_ids,
    };

    try {
      const isEditing = Boolean(editingMember);

      const response = await fetch(
        isEditing
          ? `${API_URL}/team-members/${editingMember.id}`
          : `${API_URL}/team-members`,
        {
          method: isEditing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not save team member.");
      }

      setSuccess(
        isEditing
          ? "Team member updated successfully."
          : "Team member added successfully."
      );

      setModalOpen(false);
      setEditingMember(null);
      await fetchData();
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const deleteMember = async (member) => {
    if (
      !window.confirm(
        `Delete ${member.name} from your team? This cannot be undone.`
      )
    ) return;

    setDeletingId(member.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/team-members/${member.id}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not delete team member.");
      }

      setMembers((current) =>
        current.filter((item) => item.id !== member.id)
      );
      setSuccess(`${member.name} was removed from the team.`);
    } catch (err) {
      setError(err.message || "Could not delete team member.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-[1500px] space-y-7 p-5 sm:p-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Team Management
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Manage your people, skills, availability and project assignments.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={fetchData}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            <RefreshCw size={17} />
            Refresh
          </button>

          <button
            onClick={openCreate}
            className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700"
          >
            <UserPlus size={18} />
            Add Member
          </button>
        </div>
      </div>

      {success && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {success}
          <button onClick={() => setSuccess("")}><X size={16} /></button>
        </div>
      )}

      {error && !modalOpen && (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          <span>{error}</span>
          <button onClick={() => setError("")}><X size={16} /></button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Members"
          value={loading ? "—" : members.length}
          subtitle="Registered team members"
          icon={Users}
        />
        <StatCard
          title="Available"
          value={loading ? "—" : availableCount}
          subtitle="Ready for project allocation"
          icon={CheckCircle2}
        />
        <StatCard
          title="Currently Busy"
          value={loading ? "—" : busyCount}
          subtitle="Members marked as busy"
          icon={Clock3}
        />
        <StatCard
          title="Project Allocated"
          value={loading ? "—" : allocatedCount}
          subtitle="Members assigned to at least one project"
          icon={BriefcaseBusiness}
        />
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:p-6">
          <div>
            <h3 className="font-bold text-slate-900">Team Directory</h3>
            <p className="mt-1 text-xs text-slate-400">
              Browse and manage everyone in your workspace.
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-[1fr_190px_190px]">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, email, role or skill..."
                className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-blue-500"
            >
              <option value="All">All roles</option>
              {roles.map((role) => (
                <option key={role} value={role}>{role}</option>
              ))}
            </select>

            <select
              value={availabilityFilter}
              onChange={(event) => setAvailabilityFilter(event.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-blue-500"
            >
              <option value="All">All availability</option>
              {availabilityOptions.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-slate-400">
            Loading team members...
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <Users size={26} />
            </div>
            <h3 className="font-semibold text-slate-800">
              {members.length === 0 ? "No team members yet" : "No matching members"}
            </h3>
            <p className="mt-2 text-sm text-slate-400">
              {members.length === 0
                ? "Add your first team member to start managing resources."
                : "Try changing your search or filters."}
            </p>
            {members.length === 0 && (
              <button
                onClick={openCreate}
                className="mt-5 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Add First Member
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left">
              <thead className="bg-slate-50">
                <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="px-6 py-4">Team Member</th>
                  <th className="px-6 py-4">Role</th>
                  <th className="px-6 py-4">Skills</th>
                  <th className="px-6 py-4">Availability</th>
                  <th className="px-6 py-4">Projects</th>
                  <th className="px-6 py-4">Hourly Rate</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredMembers.map((member) => (
                  <tr key={member.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                          {member.name.slice(0, 1).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-800">
                            {member.name}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {member.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-5 text-sm text-slate-600">
                      {member.role}
                    </td>

                    <td className="max-w-[220px] px-6 py-5">
                      <div className="flex flex-wrap gap-1.5">
                        {(member.skills || []).slice(0, 3).map((skill) => (
                          <span
                            key={skill}
                            className="rounded-md bg-slate-100 px-2 py-1 text-[11px] text-slate-600"
                          >
                            {skill}
                          </span>
                        ))}
                        {(member.skills || []).length > 3 && (
                          <span className="text-xs text-slate-400">
                            +{member.skills.length - 3}
                          </span>
                        )}
                        {(member.skills || []).length === 0 && (
                          <span className="text-xs text-slate-400">Not added</span>
                        )}
                      </div>
                    </td>

                    <td className="px-6 py-5">
                      <span className={`rounded-full px-3 py-1.5 text-[11px] font-semibold ${statusStyle(member.availability)}`}>
                        {member.availability}
                      </span>
                    </td>

                    <td className="px-6 py-5 text-sm text-slate-600">
                      {(member.projects || []).length}
                    </td>

                    <td className="px-6 py-5 text-sm font-medium text-slate-700">
                      {currency(member.hourly_rate)}/hr
                    </td>

                    <td className="px-6 py-5">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEdit(member)}
                          title="Edit member"
                          className="rounded-lg border border-blue-100 p-2 text-blue-600 hover:bg-blue-50"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          onClick={() => deleteMember(member)}
                          disabled={deletingId === member.id}
                          title="Delete member"
                          className="rounded-lg border border-red-100 p-2 text-red-500 hover:bg-red-50 disabled:opacity-50"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && filteredMembers.length > 0 && (
          <div className="border-t border-slate-100 px-6 py-4 text-xs text-slate-400">
            Showing {filteredMembers.length} of {members.length} team members
          </div>
        )}
      </section>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {editingMember ? "Edit Team Member" : "Add Team Member"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Enter member details and allocate projects.
                </p>
              </div>
              <button
                onClick={closeModal}
                disabled={saving}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={saveMember} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Full Name *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(event) => updateField("name", event.target.value)}
                    placeholder="e.g. Alex Johnson"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Email Address *
                  </label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(event) => updateField("email", event.target.value)}
                    placeholder="alex@example.com"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Role *
                  </label>
                  <select
                    value={form.role}
                    onChange={(event) => updateField("role", event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                  >
                    {roles.map((role) => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Availability
                  </label>
                  <select
                    value={form.availability}
                    onChange={(event) => updateField("availability", event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                  >
                    {availabilityOptions.map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Hourly Rate (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.hourly_rate}
                    onChange={(event) => updateField("hourly_rate", event.target.value)}
                    placeholder="e.g. 500"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Skills
                  </label>
                  <input
                    value={form.skills}
                    onChange={(event) => updateField("skills", event.target.value)}
                    placeholder="React, Python, SQL"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                  <p className="mt-1 text-[11px] text-slate-400">
                    Separate skills with commas.
                  </p>
                </div>
              </div>

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <label className="text-sm font-semibold text-slate-700">
                    Assign to Projects
                  </label>
                  <span className="text-xs text-slate-400">
                    {form.project_ids.length} selected
                  </span>
                </div>

                {projects.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 p-5 text-center text-sm text-slate-400">
                    No projects available. Create a project first.
                  </div>
                ) : (
                  <div className="max-h-44 space-y-2 overflow-y-auto rounded-xl border border-slate-200 p-3">
                    {projects.map((project) => (
                      <label
                        key={project.id}
                        className="flex cursor-pointer items-center gap-3 rounded-lg p-2 hover:bg-slate-50"
                      >
                        <input
                          type="checkbox"
                          checked={form.project_ids.includes(project.id)}
                          onChange={() => toggleProject(project.id)}
                          className="h-4 w-4 rounded border-slate-300 text-blue-600"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-700">
                            {project.name}
                          </p>
                          <p className="text-xs text-slate-400">
                            {project.client}
                          </p>
                        </div>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600">
                  {error}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {saving ? "Saving..." : editingMember ? "Save Changes" : "Add Member"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
