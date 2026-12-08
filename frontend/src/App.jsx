import { useEffect, useState } from "react";
import CostEstimator from "./CostEstimator";
import ProposalsPage from "./ProposalsPage";
import ProfitabilityPage from "./ProfitabilityPage";
import TeamManagement from "./TeamManagement";
import ProjectPlanning from "./ProjectPlanning";
import ReportsPage from "./ReportsPage";
import DashboardInsights from "./DashboardInsights";
import SettingsPage from "./SettingsPage";
import {
  LayoutDashboard,
  FolderKanban,
  FileText,
  Calculator,
  ChartNoAxesCombined,
  Settings,
  Search,
  Bell,
  Plus,
  TrendingUp,
  CheckCircle2,
  CircleDollarSign,
  BriefcaseBusiness,
  Users,
  ListTodo,
  ChevronDown,
  X,
  Pencil,
  Trash2,
} from "lucide-react";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const API_URL = "http://127.0.0.1:5000/api/v1";

const pageDescriptions = {
  Dashboard: "Track projects, evaluate bids and monitor profitability.",
  Projects: "Manage all your software development projects.",
  "Proposals & Bids": "Prepare, review and manage project proposals.",
  "Cost Estimator": "Estimate project effort, resources and development costs.",
  Profitability: "Analyse project revenue, costs and expected profit.",
  "Team Management": "Manage your team and allocate project resources.",
  "Project Planning": "Plan project tasks, assign team members and track progress.",
  Reports: "Generate project, financial, team and task reports.",
  Settings: "Configure your BidWise workspace.",
};

function SidebarItem({ icon: Icon, label, active = false, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition-all ${
        active
          ? "bg-blue-600 text-white shadow-lg shadow-blue-950/30"
          : "text-slate-400 hover:bg-slate-800 hover:text-white"
      }`}
    >
      <Icon size={19} />
      <span className="font-medium">{label}</span>
    </button>
  );
}

function StatCard({ title, value, change, icon: Icon }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
          <Icon size={21} />
        </div>
      </div>

      <h3 className="mt-5 text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </h3>

      <p className="mt-3 text-xs leading-5 text-slate-400">{change}</p>
    </div>
  );
}

function ProjectTable({ projects, onEdit, onDelete, deletingId }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[850px] text-left">
        <thead className="bg-slate-50">
          <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <th className="px-6 py-4">Project name</th>
            <th className="px-6 py-4">Client</th>
            <th className="px-6 py-4">Bid amount</th>
            <th className="px-6 py-4">Profit margin</th>
            <th className="px-6 py-4">Status</th>
            <th className="px-6 py-4 text-right">Actions</th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {projects.map((project) => (
            <tr
              key={project.id}
              className="transition hover:bg-slate-50/80"
            >
              <td className="px-6 py-5">
                <div>
                  <span className="text-sm font-semibold text-slate-800">
                    {project.name}
                  </span>
                  <p className="mt-1 text-xs text-slate-400">
                    {project.complexity || "Medium"} complexity
                  </p>
                </div>
              </td>

              <td className="px-6 py-5 text-sm text-slate-500">
                {project.client}
              </td>

              <td className="px-6 py-5 text-sm font-semibold text-slate-800">
                {Number(project.budget).toLocaleString("en-IN", {
                  style: "currency",
                  currency: "INR",
                  maximumFractionDigits: 0,
                })}
              </td>

              <td className="px-6 py-5 text-sm font-semibold text-emerald-600">
                {project.profit || "Pending"}
              </td>

              <td className="px-6 py-5">
                <span
                  className={`rounded-full px-3 py-1.5 text-[11px] font-semibold ${
                    project.color === "emerald"
                      ? "bg-emerald-50 text-emerald-700"
                      : project.color === "amber"
                      ? "bg-amber-50 text-amber-700"
                      : "bg-blue-50 text-blue-700"
                  }`}
                >
                  {project.status || "Draft"}
                </span>
              </td>

              <td className="px-6 py-5">
                <div className="flex items-center justify-end gap-2">
                  <button
                    onClick={() => onEdit(project)}
                    title="Edit project"
                    className="rounded-lg border border-blue-100 p-2 text-blue-600 transition hover:bg-blue-50"
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    onClick={() => onDelete(project)}
                    disabled={deletingId === project.id}
                    title="Delete project"
                    className="rounded-lg border border-red-100 p-2 text-red-500 transition hover:bg-red-50 disabled:opacity-50"
                  >
                    {deletingId === project.id ? (
                      <span className="text-xs">...</span>
                    ) : (
                      <Trash2 size={16} />
                    )}
                  </button>
                </div>
              </td>
            </tr>
          ))}

          {projects.length === 0 && (
            <tr>
              <td
                colSpan="6"
                className="px-6 py-12 text-center text-sm text-slate-400"
              >
                No projects yet. Create your first project to get started.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function App() {
  const [projects, setProjects] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [activePage, setActivePage] = useState("Dashboard");
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [savingProject, setSavingProject] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [projectError, setProjectError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [readNotificationIds, setReadNotificationIds] = useState([]);
  const [profileOpen, setProfileOpen] = useState(false);

  const formatCurrency = (amount) =>
    Number(amount || 0).toLocaleString("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    });

  const normalizedStatus = (status) =>
    String(status || "Draft").trim().toLowerCase();
    // SEARCH PROJECTS
  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filteredProjects = projects.filter((project) => {
    if (!normalizedSearch) return true;

    return [
      project.name,
      project.client,
      project.status,
      project.complexity,
    ].some((value) =>
      String(value || "").toLowerCase().includes(normalizedSearch)
    );
  });

  // PROJECT NOTIFICATIONS
  const notifications = projects.flatMap((project) => {
    const items = [];
    const status = normalizedStatus(project.status);

    if (["draft", "submitted", "under review"].includes(status)) {
      items.push({
        id: `status-${project.id}`,
        title: "Project needs attention",
        message: `${project.name} is currently ${project.status || "Draft"}.`,
        date: project.updated_at || project.created_at,
      });
    }

    if (project.deadline) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const deadline = new Date(project.deadline);
      deadline.setHours(0, 0, 0, 0);

      if (!Number.isNaN(deadline.getTime())) {
        const daysRemaining = Math.ceil(
          (deadline - today) / (1000 * 60 * 60 * 24)
        );

        if (daysRemaining < 0) {
          items.push({
            id: `overdue-${project.id}`,
            title: "Project deadline overdue",
            message: `${project.name} has passed its deadline.`,
            date: project.deadline,
          });
        } else if (daysRemaining <= 7) {
          items.push({
            id: `upcoming-${project.id}`,
            title: "Upcoming project deadline",
            message:
              daysRemaining === 0
                ? `${project.name} is due today.`
                : `${project.name} is due in ${daysRemaining} day(s).`,
            date: project.deadline,
          });
        }
      }
    }

    return items;
  });

  const unreadNotifications = notifications.filter(
    (notification) => !readNotificationIds.includes(notification.id)
  );

  const markAllNotificationsRead = () => {
    setReadNotificationIds(
      notifications.map((notification) => notification.id)
    );
  };

  const openSearchResult = () => {
    setActivePage("Projects");
    setSearchOpen(false);
  };

  const formatNotificationDate = (date) => {
    if (!date) return "";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "";

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const activeBids = projects.filter((project) =>
    ["draft", "submitted", "under review"].includes(
      normalizedStatus(project.status)
    )
  );

  const totalProjectBudget = projects.reduce(
    (total, project) => total + (Number(project.budget) || 0),
    0
  );

  const expectedProfit = projects.reduce((total, project) => {
    const profitValue = Number(
      String(project.profit ?? "").replace(/[₹,\s]/g, "")
    );

    return Number.isFinite(profitValue) ? total + profitValue : total;
  }, 0);

  const statusGroups = [
    {
      label: "Active",
      color: "#2563eb",
      count: projects.filter((project) =>
        ["active", "in progress", "approved"].includes(
          normalizedStatus(project.status)
        )
      ).length,
    },
    {
      label: "Completed",
      color: "#10b981",
      count: projects.filter(
        (project) => normalizedStatus(project.status) === "completed"
      ).length,
    },
    {
      label: "Under Review",
      color: "#f59e0b",
      count: projects.filter((project) =>
        ["under review", "submitted"].includes(
          normalizedStatus(project.status)
        )
      ).length,
    },
    {
      label: "Draft / Other",
      color: "#cbd5e1",
      count: projects.filter(
        (project) =>
          ![
            "active",
            "in progress",
            "approved",
            "completed",
            "under review",
            "submitted",
          ].includes(normalizedStatus(project.status))
      ).length,
    },
  ];

  const statusTotal = statusGroups.reduce(
    (total, group) => total + group.count,
    0
  );

  let statusGradientPosition = 0;

  const statusGradient = statusTotal
    ? `conic-gradient(${statusGroups
        .map((group) => {
          const start = statusGradientPosition;
          statusGradientPosition +=
            (group.count / statusTotal) * 100;

          return `${group.color} ${start}% ${statusGradientPosition}%`;
        })
        .join(", ")})`
    : "#e2e8f0";

  const chartData = (() => {
    const now = new Date();
    const months = [];

    for (let offset = 6; offset >= 0; offset -= 1) {
      const date = new Date(
        now.getFullYear(),
        now.getMonth() - offset,
        1
      );

      const monthKey = `${date.getFullYear()}-${String(
        date.getMonth() + 1
      ).padStart(2, "0")}`;

      months.push({
        month: date.toLocaleString("en-IN", {
          month: "short",
        }),
        monthKey,
        budget: 0,
      });
    }

    projects.forEach((project) => {
      if (!project.created_at) return;

      const createdDate = new Date(project.created_at);

      if (Number.isNaN(createdDate.getTime())) return;

      const monthKey = `${createdDate.getFullYear()}-${String(
        createdDate.getMonth() + 1
      ).padStart(2, "0")}`;

      const month = months.find(
        (item) => item.monthKey === monthKey
      );

      if (month) {
        month.budget += Number(project.budget) || 0;
      }
    });

    return months;
  })();

  const fetchProjects = async () => {
    try {
      setProjectError("");

      const response = await fetch(`${API_URL}/projects`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not load projects.");
      }

      setProjects(data.projects || []);
    } catch (error) {
      console.error("Failed to load projects:", error);
      setProjectError(
        error.message ||
          "Could not connect to the BidWise server. Make sure Flask is running."
      );
    } finally {
      setLoadingProjects(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const openCreateModal = () => {
    setEditingProject(null);
    setProjectError("");
    setSuccessMessage("");
    setIsModalOpen(true);
  };

  const openEditModal = (project) => {
    setEditingProject(project);
    setProjectError("");
    setSuccessMessage("");
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (savingProject) return;
    setIsModalOpen(false);
    setEditingProject(null);
  };

  const handleSaveProject = async (event) => {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);

    const projectData = {
      name: String(formData.get("name") || "").trim(),
      client: String(formData.get("client") || "").trim(),
      budget: Number(formData.get("budget")),
      complexity: formData.get("complexity"),
      deadline: formData.get("deadline") || null,
    };

    if (editingProject) {
      projectData.status = formData.get("status");
    }

    if (
      !projectData.name ||
      !projectData.client ||
      !Number.isFinite(projectData.budget) ||
      projectData.budget <= 0
    ) {
      setProjectError("Please enter valid project details and budget.");
      return;
    }

    setSavingProject(true);
    setProjectError("");
    setSuccessMessage("");

    try {
      const isEditing = Boolean(editingProject);

      const url = isEditing
        ? `${API_URL}/projects/${editingProject.id}`
        : `${API_URL}/projects`;

      const response = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(projectData),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message ||
            (isEditing
              ? "Failed to update project."
              : "Failed to create project.")
        );
      }

      if (isEditing) {
        setProjects((currentProjects) =>
          currentProjects.map((project) =>
            project.id === editingProject.id
              ? data.project
              : project
          )
        );

        setSuccessMessage("Project updated successfully.");
      } else {
        setProjects((currentProjects) => [
          data.project,
          ...currentProjects,
        ]);

        setSuccessMessage("Project created successfully.");
      }

      setIsModalOpen(false);
      setEditingProject(null);
    } catch (error) {
      console.error("Project save failed:", error);
      setProjectError(error.message || "Failed to save project.");
    } finally {
      setSavingProject(false);
    }
  };

  const handleDeleteProject = async (project) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${project.name}"?\n\nThis action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(project.id);
    setProjectError("");
    setSuccessMessage("");

    try {
      const response = await fetch(
        `${API_URL}/projects/${project.id}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to delete project.");
      }

      setProjects((currentProjects) =>
        currentProjects.filter(
          (item) => item.id !== project.id
        )
      );

      setSuccessMessage(
        `"${project.name}" has been deleted successfully.`
      );
    } catch (error) {
      console.error("Project deletion failed:", error);
      setProjectError(error.message || "Failed to delete project.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* SIDEBAR */}
      <aside className="hidden w-64 shrink-0 flex-col bg-[#111827] px-5 py-7 lg:flex">
        <div className="mb-12 flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
            <ChartNoAxesCombined size={23} />
          </div>

          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">
              BidWise
            </h1>
            <p className="text-[10px] tracking-widest text-slate-400">
              SMARTER PROJECT BIDDING
            </p>
          </div>
        </div>

        <p className="mb-4 px-3 text-[10px] font-bold tracking-[2px] text-slate-500">
          WORKSPACE
        </p>

        <nav className="space-y-2">
          <SidebarItem
            icon={LayoutDashboard}
            label="Dashboard"
            active={activePage === "Dashboard"}
            onClick={() => setActivePage("Dashboard")}
          />

          <SidebarItem
            icon={FolderKanban}
            label="Projects"
            active={activePage === "Projects"}
            onClick={() => setActivePage("Projects")}
          />

          <SidebarItem
            icon={FileText}
            label="Proposals & Bids"
            active={activePage === "Proposals & Bids"}
            onClick={() => setActivePage("Proposals & Bids")}
          />

          <SidebarItem
            icon={Calculator}
            label="Cost Estimator"
            active={activePage === "Cost Estimator"}
            onClick={() => setActivePage("Cost Estimator")}
          />

          <SidebarItem
            icon={ChartNoAxesCombined}
            label="Profitability"
            active={activePage === "Profitability"}
            onClick={() => setActivePage("Profitability")}
          />
          <SidebarItem
            icon={ListTodo}
            label="Project Planning"
            active={activePage === "Project Planning"}
            onClick={() => setActivePage("Project Planning")}
            />
            <SidebarItem
  icon={FileText}
  label="Reports"
  active={activePage === "Reports"}
  onClick={() => setActivePage("Reports")}
/>

        </nav>

        <div className="mt-10">
          <p className="mb-4 px-3 text-[10px] font-bold tracking-[2px] text-slate-500">
            PREFERENCES
          </p>

          <div className="space-y-2">
            <SidebarItem
              icon={Users}
              label="Team Management"
              active={activePage === "Team Management"}
              onClick={() => setActivePage("Team Management")}
            />

            <SidebarItem
              icon={Settings}
              label="Settings"
              active={activePage === "Settings"}
              onClick={() => setActivePage("Settings")}
            />
          </div>
        </div>

        <div className="mt-auto rounded-2xl border border-slate-700 bg-slate-800/70 p-4">
          <div className="mb-3 flex items-center gap-2">
            <div className="rounded-lg bg-blue-500/20 p-2 text-blue-400">
              <BriefcaseBusiness size={17} />
            </div>

            <span className="text-xs font-semibold text-white">
              Need assistance?
            </span>
          </div>

          <p className="mb-3 text-xs leading-relaxed text-slate-400">
            Make smarter bidding decisions with BidWise.
          </p>

          <button className="text-xs font-semibold text-blue-400 hover:text-blue-300">
            Explore features →
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="min-w-0 flex-1">
        {/* CREATE / EDIT PROJECT MODAL */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm">
            <div className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {editingProject ? "Edit Project" : "Create New Project"}
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    {editingProject
                      ? "Update the project information below."
                      : "Enter the project details to get started."}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-lg px-3 py-2 text-xl text-slate-400 hover:bg-slate-100"
                >
                  <X size={20} />
                </button>
              </div>

              <form
                key={editingProject?.id || "new-project"}
                onSubmit={handleSaveProject}
                className="space-y-5"
              >
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Project Name *
                  </label>

                  <input
                    name="name"
                    required
                    defaultValue={editingProject?.name || ""}
                    placeholder="e.g. E-commerce Platform"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Client Name *
                  </label>

                  <input
                    name="client"
                    required
                    defaultValue={editingProject?.client || ""}
                    placeholder="Enter client or company name"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Estimated Budget (₹) *
                  </label>

                  <input
                    name="budget"
                    type="number"
                    min="1"
                    step="1"
                    required
                    defaultValue={editingProject?.budget ?? ""}
                    placeholder="e.g. 500000"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Project Complexity
                  </label>

                  <select
                    name="complexity"
                    required
                    defaultValue={editingProject?.complexity || "Medium"}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Expected Deadline
                  </label>

                  <input
                    name="deadline"
                    type="date"
                    defaultValue={editingProject?.deadline || ""}
                    min={new Date().toISOString().split("T")[0]}
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                {editingProject && (
                  <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">
                      Project Status
                    </label>

                    <select
                      name="status"
                      defaultValue={editingProject.status || "Draft"}
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                    >
                      <option value="Draft">Draft</option>
                      <option value="Submitted">Submitted</option>
                      <option value="Under Review">Under Review</option>
                      <option value="Approved">Approved</option>
                      <option value="Active">Active</option>
                      <option value="Completed">Completed</option>
                      <option value="On Hold">On Hold</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </div>
                )}

                {projectError && (
                  <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                    {projectError}
                  </p>
                )}

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={savingProject}
                    className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={savingProject}
                    className="flex-1 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {savingProject
                      ? "Saving..."
                      : editingProject
                      ? "Save Changes"
                      : "Create Project"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* TOP NAVBAR */}
        <header className="sticky top-0 z-10 flex h-[76px] items-center justify-between border-b border-slate-200 bg-white px-5 sm:px-8">
          <div>
            <p className="text-sm font-semibold text-slate-800">
              {activePage === "Dashboard"
                ? "Workspace Overview"
                : activePage}
            </p>

            <p className="text-xs text-slate-400">
              {pageDescriptions[activePage]}
            </p>
          </div>

                    <div className="flex items-center gap-3">
            {/* SEARCH */}
            <div className="relative">
              <button
                onClick={() => {
                  setSearchOpen((current) => !current);
                  setNotificationsOpen(false);
                }}
                aria-label="Search projects"
                className="rounded-xl border border-slate-200 p-2.5 text-slate-500 transition hover:bg-slate-50"
              >
                <Search size={19} />
              </button>

              {searchOpen && (
                <div className="absolute right-0 top-12 z-50 w-80 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-slate-900">
                      Search Projects
                    </h3>

                    <button
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery("");
                      }}
                      aria-label="Close search"
                      className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                    >
                      <X size={17} />
                    </button>
                  </div>

                  <input
                    autoFocus
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search by name, client, status..."
                    className="mt-3 w-full rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />

                  <div className="mt-3 max-h-64 overflow-y-auto">
                    {normalizedSearch ? (
                      filteredProjects.length > 0 ? (
                        filteredProjects.map((project) => (
                          <button
                            key={project.id}
                            onClick={openSearchResult}
                            className="w-full rounded-xl px-3 py-3 text-left transition hover:bg-slate-50"
                          >
                            <p className="text-sm font-semibold text-slate-800">
                              {project.name}
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                              {project.client || "No client"} ·{" "}
                              {project.status || "Draft"}
                            </p>
                          </button>
                        ))
                      ) : (
                        <p className="py-5 text-center text-sm text-slate-400">
                          No matching projects found.
                        </p>
                      )
                    ) : (
                      <p className="py-4 text-center text-xs text-slate-400">
                        Enter a project name, client, status or complexity.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* NOTIFICATIONS */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotificationsOpen((current) => !current);
                  setSearchOpen(false);
                }}
                aria-label="Notifications"
                className="relative rounded-xl border border-slate-200 p-2.5 text-slate-500 transition hover:bg-slate-50"
              >
                <Bell size={19} />

                {unreadNotifications.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                    {unreadNotifications.length}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 top-12 z-50 w-80 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-slate-900">
                      Notifications
                    </h3>

                    {unreadNotifications.length > 0 && (
                      <button
                        onClick={markAllNotificationsRead}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="mt-3 max-h-80 space-y-2 overflow-y-auto">
                    {notifications.length > 0 ? (
                      notifications.map((notification) => {
                        const isRead = readNotificationIds.includes(
                          notification.id
                        );

                        return (
                          <button
                            key={notification.id}
                            onClick={() => {
                              setReadNotificationIds((current) =>
                                current.includes(notification.id)
                                  ? current
                                  : [...current, notification.id]
                              );
                              setActivePage("Projects");
                              setNotificationsOpen(false);
                            }}
                            className={`w-full rounded-xl p-3 text-left transition hover:bg-slate-50 ${
                              isRead ? "bg-white" : "bg-blue-50"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-semibold text-slate-800">
                                {notification.title}
                              </p>

                              {!isRead && (
                                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                              )}
                            </div>

                            <p className="mt-1 text-xs leading-relaxed text-slate-600">
                              {notification.message}
                            </p>

                            <p className="mt-2 text-[11px] text-slate-400">
                              {formatNotificationDate(notification.date)}
                            </p>
                          </button>
                        );
                      })
                    ) : (
                      <p className="py-6 text-center text-sm text-slate-400">
                        You're all caught up. No notifications.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="relative border-l border-slate-200 pl-3">
  <button
    type="button"
    onClick={() => {
      setProfileOpen((current) => !current);
      setSearchOpen(false);
      setNotificationsOpen(false);
    }}
    aria-label="Open administrator profile"
    aria-expanded={profileOpen}
    className="flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-slate-50"
  >
    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
      PW
    </div>

    <div className="hidden text-left sm:block">
      <p className="text-xs font-semibold text-slate-800">
        Project Admin
      </p>
      <p className="text-[10px] text-slate-400">
        Administrator
      </p>
    </div>

    <ChevronDown
      size={15}
      className={`text-slate-400 transition-transform ${
        profileOpen ? "rotate-180" : ""
      }`}
    />
  </button>

  {profileOpen && (
    <div className="absolute right-0 top-14 z-50 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
      <div className="border-b border-slate-100 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">
            PW
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-800">
              Project Admin
            </p>
            <p className="text-xs text-slate-400">
              Administrator
            </p>
          </div>
        </div>
      </div>

      <div className="p-2">
        <button
          type="button"
          onClick={() => {
            setActivePage("Settings");
            setProfileOpen(false);
          }}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
        >
          <Settings size={17} />
          Workspace Settings
        </button>
      </div>

      <div className="border-t border-slate-100 px-4 py-3">
        <p className="text-[11px] text-slate-400">
          BidWise Workspace
        </p>
      </div>
    </div>
  )}
</div>
          </div>
        </header>

        {/* GLOBAL FEEDBACK */}
        <div className="px-5 pt-4 sm:px-8">
          {successMessage && !isModalOpen && (
            <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              <span>{successMessage}</span>
              <button
                onClick={() => setSuccessMessage("")}
                className="ml-3"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {projectError && !isModalOpen && (
            <div className="mt-2 flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
              <span>{projectError}</span>
              <button
                onClick={() => setProjectError("")}
                className="ml-3"
              >
                <X size={16} />
              </button>
            </div>
          )}
        </div>

        {/* DASHBOARD */}
        {activePage === "Dashboard" && (
          <div className="mx-auto max-w-[1500px] space-y-7 p-5 sm:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                  Dashboard
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Track projects, evaluate bids and monitor profitability.
                </p>
              </div>

              <button
                onClick={openCreateModal}
                className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
              >
                <Plus size={18} />
                New Project
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="Total Projects"
                value={
                  loadingProjects
                    ? "—"
                    : projects.length.toString().padStart(2, "0")
                }
                change="Live database count"
                icon={FolderKanban}
              />

              <StatCard
                title="Active Bids"
                value={
                  loadingProjects
                    ? "—"
                    : activeBids.length.toString().padStart(2, "0")
                }
                change="Draft, submitted or under review"
                icon={FileText}
              />

              <StatCard
                title="Total Project Budget"
                value={
                  loadingProjects
                    ? "—"
                    : formatCurrency(totalProjectBudget)
                }
                change="Sum of registered project budgets"
                icon={CircleDollarSign}
              />

              <StatCard
                title="Recorded Expected Profit"
                value={
                  loadingProjects
                    ? "—"
                    : expectedProfit > 0
                    ? formatCurrency(expectedProfit)
                    : "—"
                }
                change="Based on numeric project profit values"
                icon={TrendingUp}
              />
            </div>
            <DashboardInsights />

            <div className="grid gap-6 xl:grid-cols-3">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm xl:col-span-2 sm:p-6">
                <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-900">
                      Project Budget Analytics
                    </h3>

                    <p className="mt-1 text-xs text-slate-400">
                      Budgets of projects created during the last seven months
                    </p>
                  </div>

                  <div className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600">
                    Last 7 months
                  </div>
                </div>

                <div className="mb-5 flex gap-5">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                    Project budget
                  </div>
                </div>

                <div className="h-[280px] w-full">
                  {chartData.every((item) => item.budget === 0) ? (
                    <div className="flex h-full items-center justify-center text-sm text-slate-400">
                      Project budget activity will appear here once projects are created.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData}>
                        <defs>
                          <linearGradient
                            id="revenueFill"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="0%"
                              stopColor="#2563eb"
                              stopOpacity={0.2}
                            />
                            <stop
                              offset="95%"
                              stopColor="#2563eb"
                              stopOpacity={0}
                            />
                          </linearGradient>
                        </defs>

                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke="#e2e8f0"
                        />

                        <XAxis
                          dataKey="month"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: "#94a3b8", fontSize: 12 }}
                          dy={10}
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
                          formatter={(value) =>
                            `₹${Number(value).toLocaleString("en-IN")}`
                          }
                          contentStyle={{
                            borderRadius: "12px",
                            border: "1px solid #e2e8f0",
                            fontSize: "12px",
                          }}
                        />

                        <Area
                          type="monotone"
                          dataKey="budget"
                          stroke="#2563eb"
                          strokeWidth={2.5}
                          fill="url(#revenueFill)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="font-bold text-slate-900">
                  Project Overview
                </h3>

                <p className="mt-1 text-xs text-slate-400">
                  Current project distribution
                </p>

                <div className="my-8 flex items-center justify-center">
                  <div
                    className="relative flex h-44 w-44 items-center justify-center rounded-full"
                    style={{ background: statusGradient }}
                  >
                    <div className="flex h-32 w-32 flex-col items-center justify-center rounded-full bg-white">
                      <span className="text-3xl font-bold text-slate-900">
                        {projects.length}
                      </span>

                      <span className="text-xs text-slate-400">
                        Total projects
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  {statusGroups.map(({ label, count, color }) => (
                    <div
                      key={label}
                      className="flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                        {label}
                      </div>

                      <span className="text-sm font-semibold text-slate-800">
                        {count}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5 sm:px-6">
                <div>
                  <h3 className="font-bold text-slate-900">
                    Recent Project Bids
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    Monitor your latest project proposals
                  </p>
                </div>

                <button
                  onClick={() => setActivePage("Projects")}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                >
                  View all projects →
                </button>
              </div>

              {loadingProjects ? (
                <p className="px-6 py-12 text-center text-sm text-slate-400">
                  Loading projects...
                </p>
              ) : (
                                <ProjectTable
                  projects={filteredProjects}
                  onEdit={openEditModal}
                  onDelete={handleDeleteProject}
                  deletingId={deletingId}
                />
              )}
            </section>

            <footer className="flex flex-wrap items-center justify-between gap-2 pb-3 text-xs text-slate-400">
              <p>© 2026 BidWise. All rights reserved.</p>

              <p className="flex items-center gap-1">
                Built for smarter decisions
                <CheckCircle2 size={13} className="text-emerald-500" />
              </p>
            </footer>
          </div>
        )}

        {/* PROJECTS PAGE */}
        {activePage === "Projects" && (
          <div className="mx-auto max-w-[1500px] space-y-7 p-5 sm:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                  All Projects
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  View and manage all your registered projects.
                </p>
              </div>

              <button
                onClick={openCreateModal}
                className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
              >
                <Plus size={18} />
                New Project
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <StatCard
                title="Total Projects"
                value={projects.length.toString().padStart(2, "0")}
                change="All registered"
                icon={FolderKanban}
              />

              <StatCard
                title="Approved Projects"
                value={projects
                  .filter(
                    (project) =>
                      normalizedStatus(project.status) === "approved"
                  )
                  .length.toString()
                  .padStart(2, "0")}
                change="Approved bids"
                icon={CheckCircle2}
              />

              <StatCard
                title="Draft Projects"
                value={projects
                  .filter(
                    (project) =>
                      normalizedStatus(project.status) === "draft"
                  )
                  .length.toString()
                  .padStart(2, "0")}
                change="Awaiting review"
                icon={FileText}
              />
            </div>

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-100 p-5 sm:px-6">
                <h3 className="font-bold text-slate-900">
                  Project Directory
                </h3>

                <p className="mt-1 text-xs text-slate-400">
                  {filteredProjects.length} matching project(s)
                </p>
              </div>

              {loadingProjects ? (
                <p className="px-6 py-12 text-center text-sm text-slate-400">
                  Loading projects...
                </p>
              ) : (
                <ProjectTable
  projects={projects.slice(0, 5)}
  onEdit={openEditModal}
  onDelete={handleDeleteProject}
  deletingId={deletingId}
/>
              )}
            </section>
          </div>
        )}

        {/* PROPOSALS & BIDS */}
        {activePage === "Proposals & Bids" && <ProposalsPage />}

        {/* COST ESTIMATOR */}
        {activePage === "Cost Estimator" && <CostEstimator />}

        {/* PROFITABILITY */}
        {activePage === "Team Management" && <TeamManagement />}
        {activePage === "Profitability" && <ProfitabilityPage />}
        {activePage === "Project Planning" && <ProjectPlanning />}
        {activePage === "Reports" && <ReportsPage />}
        {activePage === "Settings" && <SettingsPage />}

        {/* OTHER MODULE PAGES */}
        {activePage !== "Dashboard" &&
          activePage !== "Projects" &&
          activePage !== "Proposals & Bids" &&
          activePage !== "Cost Estimator" &&
          activePage !== "Team Management" &&
          activePage !== "Profitability" &&
          activePage !== "Project Planning" &&
          activePage !== "Reports" &&
          activePage !== "Settings" && (
            <div className="mx-auto max-w-[1500px] p-5 sm:p-8">
              <h2 className="text-2xl font-bold text-slate-900">
                {activePage}
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                {pageDescriptions[activePage]}
              </p>

              <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-10 text-center">
                <p className="text-slate-500">
                  This module is coming soon.
                </p>
              </div>
            </div>
          )}
      </main>
    </div>
  );
}

export default App;