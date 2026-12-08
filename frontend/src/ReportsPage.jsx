
import { useEffect, useState } from "react";
import { jsPDF } from "jspdf";
import {
  FileText,
  Download,
  FolderKanban,
  Users,
  ListTodo,
  TrendingUp,
  RefreshCw,
  FileDown,
  Loader2,
} from "lucide-react";

const API = "http://127.0.0.1:5000/api/v1";

const getArray = (data, keys) => {
  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
  }
  return [];
};

const currency = (value) =>
  `INR ${Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  })}`;

const cleanText = (value) =>
  String(value ?? "N/A")
    .replace(/₹/g, "INR ")
    .replace(/[–—]/g, "-")
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[^\x20-\x7E]/g, "");

const reportCards = [
  {
    id: "projects",
    title: "Project Report",
    description: "Project details, client information, budgets and statuses.",
    icon: FolderKanban,
    color: "#6366f1",
  },
  {
    id: "financial",
    title: "Financial Report",
    description: "Proposal amounts, estimated costs, profits and margins.",
    icon: TrendingUp,
    color: "#059669",
  },
  {
    id: "team",
    title: "Team Report",
    description: "Team members, roles, skills and project allocations.",
    icon: Users,
    color: "#d97706",
  },
  {
    id: "tasks",
    title: "Task Progress Report",
    description: "Task assignments, priorities, due dates and completion.",
    icon: ListTodo,
    color: "#db2777",
  },
];

export default function ReportsPage() {
  const [data, setData] = useState({
    projects: [],
    proposals: [],
    members: [],
    tasks: [],
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const endpoints = [
        `${API}/projects`,
        `${API}/proposals`,
        `${API}/team-members`,
        `${API}/tasks`,
      ];

      const responses = await Promise.all(
        endpoints.map((url) => fetch(url))
      );

      for (const response of responses) {
        if (!response.ok) {
          throw new Error("Unable to retrieve report data from the backend.");
        }
      }

      const results = await Promise.all(
        responses.map((response) => response.json())
      );

      if (results.some((result) => !result.success)) {
        throw new Error("One or more report data requests failed.");
      }

      setData({
        projects: getArray(results[0], ["projects", "data"]),
        proposals: getArray(results[1], ["proposals", "data"]),
        members: getArray(results[2], ["team_members", "members", "data"]),
        tasks: getArray(results[3], ["tasks", "data"]),
      });
    } catch (err) {
      console.error("Report loading error:", err);
      setError(err.message || "Unable to load report data. Check Flask.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const addHeader = (doc, title) => {
    doc.setFillColor(17, 24, 39);
    doc.rect(0, 0, 210, 43, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(23);
    doc.text("BidWise", 14, 17);

    doc.setFontSize(13);
    doc.setFont("helvetica", "normal");
    doc.text(cleanText(title), 14, 27);

    doc.setFontSize(9);
    doc.setTextColor(203, 213, 225);
    doc.text(
      `Generated: ${new Date().toLocaleString("en-IN")}`,
      14,
      36
    );

    return 55;
  };

  const addSection = (doc, title, rows, startY) => {
    let y = startY;
    const left = 14;
    const contentWidth = doc.internal.pageSize.getWidth() - 28;
    const bottomLimit = 276;

    const addNewPage = () => {
      doc.addPage();
      y = 20;
    };

    const addSectionHeading = () => {
      if (y + 15 > bottomLimit) addNewPage();

      doc.setFillColor(239, 246, 255);
      doc.roundedRect(left, y - 5, contentWidth, 11, 2, 2, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(30, 64, 175);
      doc.text(cleanText(title), left + 3, y + 2);

      y += 15;
    };

    addSectionHeading();

    if (!rows.length) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text("No records available.", left + 4, y);
      return y + 15;
    }

    rows.forEach((row, index) => {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);

      const rawLines = cleanText(row).split("\n");
      const lines = rawLines.flatMap((line) =>
        doc.splitTextToSize(line, contentWidth - 12)
      );

      const lineHeight = 4.8;
      const rowHeight = lines.length * lineHeight + 8;

      if (y + rowHeight > bottomLimit) {
        addNewPage();
      }

      if (index % 2 === 0) {
        doc.setFillColor(248, 250, 252);
        doc.roundedRect(
          left,
          y - 3,
          contentWidth,
          rowHeight,
          1.5,
          1.5,
          "F"
        );
      }

      doc.setTextColor(51, 65, 85);

      doc.text(lines, left + 4, y + 2, {
        lineHeightFactor: 1.3,
      });

      y += rowHeight + 3;
    });

    return y + 7;
  };

  const addFooter = (doc) => {
    const pages = doc.getNumberOfPages();

    for (let page = 1; page <= pages; page++) {
      doc.setPage(page);

      doc.setDrawColor(226, 232, 240);
      doc.line(14, 283, 196, 283);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(120, 130, 145);

      doc.text(
        "BidWise | Smart Project Bidding & Profitability Analyzer",
        14,
        289
      );

      doc.text(
        `Page ${page} of ${pages}`,
        196,
        289,
        { align: "right" }
      );
    }
  };

  const downloadReport = async (type) => {
    try {
      setDownloading(type);
      setError("");

      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const projects = data.projects;
      const proposals = data.proposals;
      const members = data.members;
      const tasks = data.tasks;

      const report = reportCards.find((item) => item.id === type);

      let y = addHeader(doc, report.title);

      if (type === "projects") {
        const totalBudget = projects.reduce(
          (sum, item) => sum + Number(item.budget || 0),
          0
        );

        const active = projects.filter((p) =>
          ["active", "in progress", "approved"].includes(
            String(p.status || "").toLowerCase()
          )
        ).length;

        y = addSection(
          doc,
          "PROJECT OVERVIEW",
          [
            `Total Projects: ${projects.length}`,
            `Active Projects: ${active}`,
            `Total Registered Budget: ${currency(totalBudget)}`,
          ],
          y
        );

        y = addSection(
          doc,
          "PROJECT DIRECTORY",
          projects.map((p) =>
            `${p.name || "Unnamed"}\nClient: ${p.client || "N/A"} | Budget: ${currency(p.budget)}\nStatus: ${p.status || "N/A"} | Complexity: ${p.complexity || "N/A"} | Deadline: ${p.deadline || "N/A"}`
          ),
          y
        );
      }

      if (type === "financial") {
        const accepted = proposals.filter((p) =>
          ["accepted", "approved", "won"].includes(
            String(p.status || "").toLowerCase()
          )
        );

        const revenue = accepted.reduce(
          (sum, p) => sum + Number(p.proposed_amount || 0),
          0
        );

        const costs = accepted.reduce(
          (sum, p) => sum + Number(p.estimated_cost || 0),
          0
        );

        const profit = revenue - costs;

        const margin =
          revenue > 0 ? ((profit / revenue) * 100).toFixed(1) : "0.0";

        y = addSection(
          doc,
          "FINANCIAL OVERVIEW",
          [
            `Total Proposals: ${proposals.length}`,
            `Accepted Proposals: ${accepted.length}`,
            `Accepted Proposal Revenue: ${currency(revenue)}`,
            `Estimated Costs of Accepted Proposals: ${currency(costs)}`,
            `Calculated Profit: ${currency(profit)}`,
            `Calculated Profit Margin: ${margin}%`,
          ],
          y
        );

        y = addSection(
          doc,
          "PROPOSAL FINANCIAL REGISTER",
          proposals.map((p) =>
            `${p.title || "Untitled"}\nClient: ${p.client || "N/A"} | Bid: ${currency(p.proposed_amount)} | Cost: ${currency(p.estimated_cost)}\nExpected Profit: ${currency(p.expected_profit)} | Margin: ${Number(p.profit_margin || 0).toFixed(1)}% | Status: ${p.status || "N/A"}`
          ),
          y
        );
      }

      if (type === "team") {
        const allocated = members.filter(
          (m) => (m.project_ids || m.projects || []).length > 0
        ).length;

        y = addSection(
          doc,
          "TEAM OVERVIEW",
          [
            `Total Team Members: ${members.length}`,
            `Members With Project Allocations: ${allocated}`,
            `Available Members: ${members.filter(
              (m) => m.availability === "Available"
            ).length}`,
          ],
          y
        );

        y = addSection(
          doc,
          "TEAM MEMBER DIRECTORY",
          members.map((m) => {
            const projectNames = (m.projects || [])
              .map((p) => typeof p === "object" ? p.name : p)
              .join(", ");

            const skills = Array.isArray(m.skills)
              ? m.skills.join(", ")
              : m.skills || "N/A";

            return `${m.name || "Unnamed"}\nEmail: ${m.email || "N/A"} | Role: ${m.role || "N/A"}\nSkills: ${skills || "N/A"}\nAvailability: ${m.availability || "N/A"} | Hourly Rate: ${currency(m.hourly_rate)}\nProjects: ${projectNames || "None"}`;
          }),
          y
        );
      }

      if (type === "tasks") {
        const completed = tasks.filter(
          (t) => t.status === "Completed"
        ).length;

        const overdue = tasks.filter(
          (t) =>
            t.due_date &&
            t.due_date < new Date().toISOString().slice(0, 10) &&
            t.status !== "Completed"
        ).length;

        y = addSection(
          doc,
          "TASK OVERVIEW",
          [
            `Total Tasks: ${tasks.length}`,
            `Completed: ${completed}`,
            `In Progress: ${tasks.filter(
              (t) => t.status === "In Progress"
            ).length}`,
            `To Do: ${tasks.filter(
              (t) => t.status === "To Do"
            ).length}`,
            `Overdue: ${overdue}`,
            `Completion: ${
              tasks.length
                ? ((completed / tasks.length) * 100).toFixed(1)
                : 0
            }%`,
          ],
          y
        );

        y = addSection(
          doc,
          "TASK REGISTER",
          tasks.map((t) =>
            `${t.title || "Untitled"}\nProject: ${t.project_name || "N/A"} | Assigned To: ${t.assigned_to || "Unassigned"}\nPriority: ${t.priority || "N/A"} | Status: ${t.status || "N/A"}\nStart: ${t.start_date || "N/A"} | Due: ${t.due_date || "N/A"}`
          ),
          y
        );
      }

      addFooter(doc);

      const today = new Date()
        .toLocaleDateString("en-IN")
        .replaceAll("/", "-");

      doc.save(`BidWise_${type}_Report_${today}.pdf`);
    } catch (err) {
      console.error("PDF generation error:", err);
      setError(err.message || "Unable to generate PDF.");
    } finally {
      setDownloading("");
    }
  };

  const stats = [
    {
      label: "Projects",
      value: data.projects.length,
      icon: FolderKanban,
      color: "#6366f1",
    },
    {
      label: "Proposals",
      value: data.proposals.length,
      icon: FileText,
      color: "#059669",
    },
    {
      label: "Team Members",
      value: data.members.length,
      icon: Users,
      color: "#d97706",
    },
    {
      label: "Tasks",
      value: data.tasks.length,
      icon: ListTodo,
      color: "#db2777",
    },
  ];

  return (
    <div className="mx-auto max-w-[1500px] space-y-7 p-5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">
            Reports & Analytics
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Generate business reports and export your BidWise data as PDFs.
          </p>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh Data
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">
                  {item.label}
                </p>
                <div
                  className="rounded-xl p-2.5"
                  style={{
                    color: item.color,
                    backgroundColor: `${item.color}15`,
                  }}
                >
                  <Icon size={21} />
                </div>
              </div>

              <h3 className="mt-4 text-3xl font-bold text-slate-900">
                {loading ? "—" : item.value}
              </h3>
              <p className="mt-2 text-xs text-slate-400">
                Live database records
              </p>
            </div>
          );
        })}
      </div>

      <div>
        <div className="mb-4">
          <h3 className="text-lg font-bold text-slate-900">
            Available Reports
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Select a report to generate and download a PDF document.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {reportCards.map((report) => {
            const Icon = report.icon;

            return (
              <div
                key={report.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-4">
                  <div
                    className="rounded-xl p-3"
                    style={{
                      color: report.color,
                      backgroundColor: `${report.color}15`,
                    }}
                  >
                    <Icon size={25} />
                  </div>

                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
                    PDF Export
                  </span>
                </div>

                <h3 className="mt-5 text-lg font-bold text-slate-900">
                  {report.title}
                </h3>

                <p className="mt-2 min-h-10 text-sm leading-relaxed text-slate-500">
                  {report.description}
                </p>

                <button
                  onClick={() => downloadReport(report.id)}
                  disabled={loading || Boolean(downloading)}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {downloading === report.id ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Generating PDF...
                    </>
                  ) : (
                    <>
                      <Download size={17} />
                      Download PDF Report
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-blue-100 bg-blue-50 p-5">
        <div className="flex items-start gap-3">
          <FileDown size={22} className="mt-1 shrink-0 text-blue-600" />
          <div>
            <h3 className="font-bold text-blue-900">
              About your reports
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-blue-800">
              Reports use the latest data retrieved from your BidWise
              database. Each PDF includes a generation date, report
              summary, detailed records and page numbers. Currency is
              displayed in INR for consistent PDF compatibility.
            </p>
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-slate-400">
        BidWise Reports & Analytics | Generated from live project data
      </p>
    </div>
  );
}
