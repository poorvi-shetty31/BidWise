
from datetime import datetime

from app import db


# Association table: projects <-> team members
project_team = db.Table(
    "project_team",
    db.Column("project_id", db.Integer, db.ForeignKey("projects.id"), primary_key=True),
    db.Column("member_id", db.Integer, db.ForeignKey("team_members.id"), primary_key=True),
)


class Project(db.Model):
    __tablename__ = "projects"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    client = db.Column(db.String(150))
    budget = db.Column(db.Float, default=0)
    profit = db.Column(db.Float, default=0)
    status = db.Column(db.String(50), default="Planning")
    color = db.Column(db.String(30), default="#6366f1")
    complexity = db.Column(db.String(50), default="Medium")
    deadline = db.Column(db.String(50))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    estimates = db.relationship(
        "CostEstimate", backref="project", lazy=True,
        cascade="all, delete-orphan"
    )
    proposals = db.relationship(
        "Proposal", backref="project", lazy=True,
        cascade="all, delete-orphan"
    )
    team_members = db.relationship(
        "TeamMember", secondary=project_team,
        back_populates="projects"
    )
    tasks = db.relationship(
        "Task", back_populates="project", lazy=True,
        cascade="all, delete-orphan"
    )

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "client": self.client,
            "budget": self.budget,
            "profit": self.profit,
            "status": self.status,
            "color": self.color,
            "complexity": self.complexity,
            "deadline": self.deadline,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "team_members": [member.id for member in self.team_members],
        }


class CostEstimate(db.Model):
    __tablename__ = "cost_estimates"

    id = db.Column(db.Integer, primary_key=True)
    project_id = db.Column(db.Integer, db.ForeignKey("projects.id"), nullable=False)
    estimate_type = db.Column(db.String(50))
    inputs = db.Column(db.JSON)
    results = db.Column(db.JSON)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id": self.id,
            "project_id": self.project_id,
            "estimate_type": self.estimate_type,
            "inputs": self.inputs,
            "results": self.results,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class Proposal(db.Model):
    __tablename__ = "proposals"

    id = db.Column(db.Integer, primary_key=True)
    project_id = db.Column(db.Integer, db.ForeignKey("projects.id"), nullable=False)
    title = db.Column(db.String(200), nullable=False)
    client = db.Column(db.String(150))
    proposed_amount = db.Column(db.Float, default=0)
    estimated_cost = db.Column(db.Float, default=0)
    expected_profit = db.Column(db.Float, default=0)
    profit_margin = db.Column(db.Float, default=0)
    status = db.Column(db.String(50), default="Draft")
    notes = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(
        db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    def to_dict(self):
        return {
            "id": self.id,
            "project_id": self.project_id,
            "title": self.title,
            "client": self.client,
            "proposed_amount": self.proposed_amount,
            "estimated_cost": self.estimated_cost,
            "expected_profit": self.expected_profit,
            "profit_margin": self.profit_margin,
            "status": self.status,
            "notes": self.notes,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class TeamMember(db.Model):
    __tablename__ = "team_members"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(150), nullable=False)
    email = db.Column(db.String(150), unique=True, nullable=False)
    role = db.Column(db.String(100))
    skills = db.Column(db.JSON, default=list)
    availability = db.Column(db.String(50), default="Available")
    hourly_rate = db.Column(db.Float, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    projects = db.relationship(
        "Project", secondary=project_team,
        back_populates="team_members"
    )
    tasks = db.relationship(
        "Task", back_populates="assignee", lazy=True
    )

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "role": self.role,
            "skills": self.skills or [],
            "availability": self.availability,
            "hourly_rate": self.hourly_rate,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "project_ids": [project.id for project in self.projects],
            "projects": [
                {"id": project.id, "name": project.name}
                for project in self.projects
            ],
        }


class Task(db.Model):
    __tablename__ = "tasks"

    id = db.Column(db.Integer, primary_key=True)
    project_id = db.Column(
        db.Integer, db.ForeignKey("projects.id"), nullable=False
    )
    assigned_to_id = db.Column(
        db.Integer, db.ForeignKey("team_members.id"), nullable=True
    )

    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    priority = db.Column(db.String(20), default="Medium")
    status = db.Column(db.String(30), default="To Do")
    start_date = db.Column(db.String(20))
    due_date = db.Column(db.String(20))

    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(
        db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    project = db.relationship("Project", back_populates="tasks")
    assignee = db.relationship("TeamMember", back_populates="tasks")

    def to_dict(self):
        return {
            "id": self.id,
            "project_id": self.project_id,
            "project_name": self.project.name if self.project else None,
            "assigned_to_id": self.assigned_to_id,
            "assigned_to": self.assignee.name if self.assignee else None,
            "title": self.title,
            "description": self.description,
            "priority": self.priority,
            "status": self.status,
            "start_date": self.start_date,
            "due_date": self.due_date,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
