
import { useEffect, useState } from "react";
import {
  Users,
  ListTodo,
  CheckCircle2,
  Clock3,
  AlertTriangle,
  CircleDot,
  ArrowRight,
} from "lucide-react";

const API_URL = "http://127.0.0.1:5000/api/v1";

function InsightCard({ title, value, subtitle, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className={`rounded-xl p-2.5 ${color}`}>
          <Icon size={20} />
        </div>
      </div>
      <h3 className="mt-5 text-2xl font-bold text-slate-900">
        {value}
      </h3>
      <p className="mt-2 text-xs text-slate-400">{subtitle}</p>
    </div>
  );
}

export default function DashboardInsights() {
  const [tasks, setTasks] = useState([]);
  const [taskSummary, setTaskSummary] = useState(null);
  const [teamCount, setTeamCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        setError("");

        const [tasksResponse, summaryResponse, teamResponse] =
          await Promise.all([
            fetch(`${API_URL}/tasks`),
            fetch(`${API_URL}/tasks/summary`),
            fetch(`${API_URL}/team-members`),
          ]);

        const [tasksData, summaryData, teamData] = await Promise.all([
          tasksResponse.json(),
          summaryResponse.json(),
          teamResponse.json(),
        ]);

        if (
          !tasksResponse.ok ||
          !summaryResponse.ok ||
          !teamResponse.ok ||
          !tasksData.success ||
          !summaryData.success ||
          !teamData.success
        ) {
          throw new Error("Unable to load workspace activity.");
        }

        setTasks(tasksData.tasks || []);
        setTaskSummary(summaryData.summary);
        setTeamCount((teamData.members || []).length);
      } catch (err) {
        console.error("Dashboard insights error:", err);
        setError(
          "Could not load workspace activity. Please check your backend connection."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const recentTasks = [...tasks]
    .sort((a, b) => {
      return new Date(b.created_at || 0) - new Date(a.created_at || 0);
    })
    .slice(0, 5);

  const completion = taskSummary?.completion_percentage || 0;

  return (
    <section className="space-y-6">
      <div>
        <h3 className="text-lg font-bold text-slate-900">
          Workspace Activity
        </h3>
        <p className="mt-1 text-xs text-slate-400">
          Live overview of your team and project tasks
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <InsightCard
          title="Team Members"
          value={loading ? "—" : teamCount}
          subtitle="Registered team members"
          icon={Users}
          color="bg-violet-50 text-violet-600"
        />

        <InsightCard
          title="Total Tasks"
          value={loading ? "—" : taskSummary?.total ?? 0}
          subtitle="Tasks across all projects"
          icon={ListTodo}
          color="bg-blue-50 text-blue-600"
        />

        <InsightCard
          title="Completed Tasks"
          value={loading ? "—" : taskSummary?.completed ?? 0}
          subtitle="Successfully completed"
          icon={CheckCircle2}
          color="bg-emerald-50 text-emerald-600"
        />

        <InsightCard
          title="Overdue Tasks"
          value={loading ? "—" : taskSummary?.overdue ?? 0}
          subtitle="Require attention"
          icon={AlertTriangle}
          color="bg-red-50 text-red-600"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-1">
          <h3 className="font-bold text-slate-900">
            Task Completion
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Overall task progress
          </p>

          {loading ? (
            <p className="mt-8 text-sm text-slate-400">Loading progress...</p>
          ) : (
            <>
              <div className="my-8 flex items-center justify-center">
                <div
                  className="relative flex h-40 w-40 items-center justify-center rounded-full"
                  style={{
                    background: `conic-gradient(#2563eb ${completion}%, #e2e8f0 ${completion}% 100%)`,
                  }}
                >
                  <div className="flex h-32 w-32 flex-col items-center justify-center rounded-full bg-white">
                    <span className="text-3xl font-bold text-slate-900">
                      {completion}%
                    </span>
                    <span className="text-xs text-slate-400">
                      Completed
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 text-slate-500">
                    <CheckCircle2 size={15} className="text-emerald-500" />
                    Completed
                  </span>
                  <strong>{taskSummary?.completed ?? 0}</strong>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 text-slate-500">
                    <Clock3 size={15} className="text-blue-500" />
                    In Progress
                  </span>
                  <strong>{taskSummary?.in_progress ?? 0}</strong>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 text-slate-500">
                    <CircleDot size={15} className="text-amber-500" />
                    To Do
                  </span>
                  <strong>{taskSummary?.todo ?? 0}</strong>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm xl:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 p-5">
            <div>
              <h3 className="font-bold text-slate-900">Recent Tasks</h3>
              <p className="mt-1 text-xs text-slate-400">
                Latest tasks added to your workspace
              </p>
            </div>
            <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-600">
              {tasks.length} Tasks
            </span>
          </div>

          {loading ? (
            <p className="p-8 text-center text-sm text-slate-400">
              Loading tasks...
            </p>
          ) : recentTasks.length === 0 ? (
            <div className="p-10 text-center">
              <ListTodo className="mx-auto mb-3 text-slate-300" size={30} />
              <p className="text-sm font-medium text-slate-600">
                No tasks yet
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Create tasks in Project Planning to see them here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800">
                      {task.title}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {task.project_name || "Project"} ·{" "}
                      {task.assigned_to || "Unassigned"}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                        task.status === "Completed"
                          ? "bg-emerald-50 text-emerald-700"
                          : task.status === "In Progress"
                          ? "bg-blue-50 text-blue-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {task.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4">
            <span className="text-xs text-slate-400">
              Task data from Project Planning
            </span>
            <span className="flex items-center gap-1 text-xs font-semibold text-blue-600">
              Live workspace data <ArrowRight size={14} />
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
