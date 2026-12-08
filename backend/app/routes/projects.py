
from flask import Blueprint, request, jsonify

from app import db
from app.models.project import Project, CostEstimate

projects_bp = Blueprint("projects", __name__)


@projects_bp.route("/projects", methods=["GET"])
def get_projects():
    try:
        projects = Project.query.order_by(
            Project.created_at.desc()
        ).all()

        return jsonify({
            "success": True,
            "projects": [project.to_dict() for project in projects]
        }), 200

    except Exception as e:
        return jsonify({
            "success": False,
            "message": str(e)
        }), 500


@projects_bp.route("/projects", methods=["POST"])
def create_project():
    data = request.get_json(silent=True) or {}

    name = str(data.get("name", "")).strip()
    client = str(data.get("client", "")).strip()

    try:
        budget = float(data.get("budget", 0))
    except (TypeError, ValueError):
        return jsonify({
            "success": False,
            "message": "Invalid budget"
        }), 400

    if not name or not client or budget <= 0:
        return jsonify({
            "success": False,
            "message": "Name, client and a positive budget are required."
        }), 400

    project = Project(
        name=name,
        client=client,
        budget=budget,
        complexity=data.get("complexity", "Medium"),
        deadline=data.get("deadline"),
        status="Draft",
        profit=0.0,
        color="blue"
    )

    try:
        db.session.add(project)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Project created successfully",
            "project": project.to_dict()
        }), 201

    except Exception as e:
        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Failed to create project.",
            "error": str(e)
        }), 500


@projects_bp.route("/projects/<int:project_id>", methods=["PUT"])
def update_project(project_id):
    project = db.session.get(Project, project_id)

    if not project:
        return jsonify({
            "success": False,
            "message": "Project not found"
        }), 404

    data = request.get_json(silent=True) or {}

    if "name" in data:
        project.name = str(data["name"]).strip()

    if "client" in data:
        project.client = str(data["client"]).strip()

    if "budget" in data:
        try:
            budget = float(data["budget"])

            if budget <= 0:
                raise ValueError()

            project.budget = budget

        except (TypeError, ValueError):
            return jsonify({
                "success": False,
                "message": "Invalid budget"
            }), 400

    if "complexity" in data:
        project.complexity = data["complexity"]

    if "deadline" in data:
        project.deadline = data["deadline"]

    if "status" in data:
        project.status = data["status"]

    try:
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Project updated successfully",
            "project": project.to_dict()
        }), 200

    except Exception as e:
        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Failed to update project.",
            "error": str(e)
        }), 500


@projects_bp.route("/projects/<int:project_id>", methods=["DELETE"])
def delete_project(project_id):
    project = db.session.get(Project, project_id)

    if not project:
        return jsonify({
            "success": False,
            "message": "Project not found"
        }), 404

    try:
        db.session.delete(project)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Project deleted successfully"
        }), 200

    except Exception as e:
        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Failed to delete project.",
            "error": str(e)
        }), 500


# COST ESTIMATE ROUTES


@projects_bp.route(
    "/projects/<int:project_id>/estimates",
    methods=["GET"]
)
def get_project_estimates(project_id):
    project = db.session.get(Project, project_id)

    if not project:
        return jsonify({
            "success": False,
            "message": "Project not found"
        }), 404

    estimates = CostEstimate.query.filter_by(
        project_id=project_id
    ).order_by(CostEstimate.created_at.desc()).all()

    return jsonify({
        "success": True,
        "estimates": [estimate.to_dict() for estimate in estimates]
    }), 200


@projects_bp.route(
    "/projects/<int:project_id>/estimates",
    methods=["POST"]
)
def save_project_estimate(project_id):
    project = db.session.get(Project, project_id)

    if not project:
        return jsonify({
            "success": False,
            "message": "Project not found"
        }), 404

    data = request.get_json(silent=True) or {}

    inputs = data.get("inputs")
    results = data.get("results")

    if not isinstance(inputs, dict) or not isinstance(results, dict):
        return jsonify({
            "success": False,
            "message": "Valid inputs and results objects are required."
        }), 400

    estimate = CostEstimate(
        project_id=project_id,
        estimate_type=str(
            data.get("estimate_type", "Manual + COCOMO")
        ),
        inputs=inputs,
        results=results
    )

    try:
        db.session.add(estimate)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Cost estimate saved successfully",
            "estimate": estimate.to_dict()
        }), 201

    except Exception as e:
        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Failed to save cost estimate.",
            "error": str(e)
        }), 500


@projects_bp.route(
    "/estimates/<int:estimate_id>",
    methods=["GET"]
)
def get_estimate(estimate_id):
    estimate = db.session.get(CostEstimate, estimate_id)

    if not estimate:
        return jsonify({
            "success": False,
            "message": "Estimate not found"
        }), 404

    return jsonify({
        "success": True,
        "estimate": estimate.to_dict()
    }), 200


@projects_bp.route(
    "/estimates/<int:estimate_id>",
    methods=["DELETE"]
)
def delete_estimate(estimate_id):
    estimate = db.session.get(CostEstimate, estimate_id)

    if not estimate:
        return jsonify({
            "success": False,
            "message": "Estimate not found"
        }), 404

    try:
        db.session.delete(estimate)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Cost estimate deleted successfully"
        }), 200

    except Exception as e:
        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Failed to delete estimate.",
            "error": str(e)
        }), 500
