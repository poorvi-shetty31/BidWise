
from datetime import datetime

from flask import Blueprint, jsonify, request

from app import db
from app.models.project import Project, Task, TeamMember

tasks_bp = Blueprint("tasks", __name__)


@tasks_bp.route("/tasks", methods=["GET"])
def get_tasks():
    try:
        query = Task.query

        project_id = request.args.get("project_id")
        status = request.args.get("status")

        if project_id:
            query = query.filter_by(project_id=project_id)

        if status:
            query = query.filter_by(status=status)

        tasks = query.order_by(Task.created_at.desc()).all()

        return jsonify({
            "success": True,
            "tasks": [task.to_dict() for task in tasks]
        }), 200

    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@tasks_bp.route("/tasks", methods=["POST"])
def create_task():
    try:
        data = request.get_json() or {}

        title = (data.get("title") or "").strip()
        project_id = data.get("project_id")

        if not title or not project_id:
            return jsonify({
                "success": False,
                "error": "Task title and project are required"
            }), 400

        project = db.session.get(Project, project_id)

        if not project:
            return jsonify({
                "success": False,
                "error": "Project not found"
            }), 404

        assigned_to_id = data.get("assigned_to_id")
        if assigned_to_id:
            member = db.session.get(TeamMember, assigned_to_id)
            if not member:
                return jsonify({
                    "success": False,
                    "error": "Assigned team member not found"
                }), 404

        priority = data.get("priority", "Medium")
        status = data.get("status", "To Do")

        if priority not in ["Low", "Medium", "High"]:
            return jsonify({
                "success": False,
                "error": "Invalid priority"
            }), 400

        if status not in ["To Do", "In Progress", "Completed"]:
            return jsonify({
                "success": False,
                "error": "Invalid task status"
            }), 400

        task = Task(
            project_id=project_id,
            assigned_to_id=assigned_to_id,
            title=title,
            description=data.get("description", ""),
            priority=priority,
            status=status,
            start_date=data.get("start_date"),
            due_date=data.get("due_date")
        )

        db.session.add(task)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Task created successfully",
            "task": task.to_dict()
        }), 201

    except Exception as e:
        db.session.rollback()
        return jsonify({"success": False, "error": str(e)}), 500


@tasks_bp.route("/tasks/<int:task_id>", methods=["PUT"])
def update_task(task_id):
    try:
        task = db.session.get(Task, task_id)

        if not task:
            return jsonify({
                "success": False,
                "error": "Task not found"
            }), 404

        data = request.get_json() or {}

        if "title" in data:
            title = (data["title"] or "").strip()
            if not title:
                return jsonify({
                    "success": False,
                    "error": "Task title cannot be empty"
                }), 400
            task.title = title

        if "project_id" in data:
            project = db.session.get(Project, data["project_id"])
            if not project:
                return jsonify({
                    "success": False,
                    "error": "Project not found"
                }), 404
            task.project_id = project.id

        if "assigned_to_id" in data:
            member_id = data["assigned_to_id"]
            if member_id is not None:
                member = db.session.get(TeamMember, member_id)
                if not member:
                    return jsonify({
                        "success": False,
                        "error": "Assigned team member not found"
                    }), 404
            task.assigned_to_id = member_id

        if "priority" in data:
            if data["priority"] not in ["Low", "Medium", "High"]:
                return jsonify({
                    "success": False,
                    "error": "Invalid priority"
                }), 400
            task.priority = data["priority"]

        if "status" in data:
            if data["status"] not in ["To Do", "In Progress", "Completed"]:
                return jsonify({
                    "success": False,
                    "error": "Invalid task status"
                }), 400
            task.status = data["status"]

        for field in ["description", "start_date", "due_date"]:
            if field in data:
                setattr(task, field, data[field])

        task.updated_at = datetime.utcnow()

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Task updated successfully",
            "task": task.to_dict()
        }), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({"success": False, "error": str(e)}), 500


@tasks_bp.route("/tasks/<int:task_id>", methods=["DELETE"])
def delete_task(task_id):
    try:
        task = db.session.get(Task, task_id)

        if not task:
            return jsonify({
                "success": False,
                "error": "Task not found"
            }), 404

        db.session.delete(task)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Task deleted successfully"
        }), 200

    except Exception as e:
        db.session.rollback()
        return jsonify({"success": False, "error": str(e)}), 500


@tasks_bp.route("/tasks/summary", methods=["GET"])
def get_task_summary():
    try:
        tasks = Task.query.all()

        total = len(tasks)
        completed = sum(1 for task in tasks if task.status == "Completed")
        in_progress = sum(1 for task in tasks if task.status == "In Progress")
        todo = sum(1 for task in tasks if task.status == "To Do")

        today = datetime.utcnow().date().isoformat()

        overdue = sum(
            1 for task in tasks
            if task.due_date
            and task.due_date < today
            and task.status != "Completed"
        )

        return jsonify({
            "success": True,
            "summary": {
                "total": total,
                "completed": completed,
                "in_progress": in_progress,
                "todo": todo,
                "overdue": overdue,
                "completion_percentage": round(
                    (completed / total) * 100, 1
                ) if total else 0
            }
        }), 200

    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
