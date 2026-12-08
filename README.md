# BidWise
### Software Project Bidding & Profitability Analyzer

BidWise is a full-stack web application developed to simplify software project estimation, bidding, profitability analysis, and project management.

The platform brings cost estimation, project planning, bid management, team coordination, and financial reporting together in one centralized workspace.

## Features

- **Interactive Dashboard** – Project statistics, financial summaries, charts, and analytical insights.
- **Project Management** – Create, update, view, and delete projects.
- **Cost Estimation** – Manual estimation and COCOMO-based estimation using module-level KLOC inputs.
- **Bid Decision Engine** – Evaluate estimated project costs and support bidding decisions.
- **Estimation History** – Save and review previous cost estimates.
- **Proposal & Bid Management** – Organize and manage project proposals and bids.
- **Team Management** – Maintain team information and coordinate resources.
- **Project Planning** – Organize project activities and monitor progress.
- **Reports & Analytics** – Generate PDF reports covering projects, finances, task progress, and teams.
- **Workspace Settings** – Manage workspace preferences, profile display, and notification preferences.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js, Vite |
| Styling | CSS, Tailwind CSS |
| Backend | Python, Flask |
| Database | SQLite |
| ORM | Flask-SQLAlchemy |
| API Communication | REST APIs |
| Charts | Recharts |
| Icons | Lucide React |
| Cross-Origin Support | Flask-CORS |

## Project Structure

```text
BidWise/
│
├── backend/
│   ├── app/
│   │   ├── models/
│   │   │   └── project.py
│   │   ├── routes/
│   │   │   ├── health.py
│   │   │   ├── projects.py
│   │   │   ├── proposals.py
│   │   │   ├── tasks.py
│   │   │   └── team.py
│   │   └── __init__.py
│   ├── requirements.txt
│   └── run.py
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── App.jsx
│   │   ├── CostEstimator.jsx
│   │   ├── CocomoEstimator.jsx
│   │   ├── DashboardInsights.jsx
│   │   ├── ProfitabilityPage.jsx
│   │   ├── ProjectPlanning.jsx
│   │   ├── ProposalsPage.jsx
│   │   ├── ReportsPage.jsx
│   │   ├── SettingsPage.jsx
│   │   ├── TeamManagement.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
└── .gitignore
```

## Getting Started

### Prerequisites

Make sure you have installed:

- Python 3.11 or later
- Node.js and npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/poorvi-shetty31/BidWise.git
cd BidWise
```

### 2. Start the backend

Open a terminal:

```bash
cd backend
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate it on Windows:

```bash
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Run the Flask application:

```bash
python run.py
```

Backend URL:

`http://127.0.0.1:5000`

### 3. Start the frontend

Open a second terminal from the project root:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Frontend URL:

`http://localhost:5173`

Keep both terminals running while using the application.

## Database

BidWise uses SQLite with Flask-SQLAlchemy for database operations. The database is maintained locally by the backend.

A local database file is not included in the repository.

## Reports

BidWise supports PDF report generation for:

- Project information
- Financial analysis
- Task progress
- Team information

## Future Scope

Potential enhancements include:

- Advanced predictive cost estimation.
- Enhanced financial forecasting.
- Multi-user authentication and role-based access.
- Cloud database integration.
- Deployment for wider team collaboration.

## Contributors

Developed as an academic Software Project Management project.

## Repository

[GitHub – BidWise](https://github.com/poorvi-shetty31/BidWise)

## License

This project is intended for academic and educational purposes.
