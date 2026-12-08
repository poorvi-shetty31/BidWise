from flask import Blueprint, request, jsonify
from sqlalchemy.exc import IntegrityError

from app import db
from app.models.project import TeamMember, Project

team_bp = Blueprint("team", __name__)


VALID_AVAILABILITY = [
    "Available",
    "Busy",
    "On Leave"
]


def prepare_skills(value):
    if isinstance(value, str):
        return [
            skill.strip()
            for skill in value.split(",")
            if skill.strip()
        ]

    if isinstance(value, list):
        return [
            str(skill).strip()
            for skill in value
            if str(skill).strip()
        ]

    return []


def assign_projects(member, project_ids):
    if not isinstance(project_ids, list):
        raise ValueError("Project IDs must be provided as a list.")

    projects = []

    for project_id in project_ids:
        project = db.session.get(Project, project_id)

        if not project:
            raise ValueError(
                f"Project with ID {project_id} does not exist."
            )

        projects.append(project)

    member.projects = projects


@team_bp.route("/team-members", methods=["GET"])
def get_team_members():
    members = TeamMember.query.order_by(
        TeamMember.created_at.desc()
    ).all()

    return jsonify({
        "success": True,
        "members": [
            member.to_dict()
            for member in members
        ]
    }), 200


@team_bp.route("/team-members", methods=["POST"])
def create_team_member():
    data = request.get_json(silent=True) or {}

    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    role = str(data.get("role", "")).strip()

    if not name or not email or not role:
        return jsonify({
            "success": False,
            "message": "Name, email and role are required."
        }), 400

    availability = data.get("availability", "Available")

    if availability not in VALID_AVAILABILITY:
        return jsonify({
            "success": False,
            "message": "Invalid availability status."
        }), 400

    try:
        hourly_rate = float(data.get("hourly_rate", 0))

        if hourly_rate < 0:
            raise ValueError()

    except (TypeError, ValueError):
        return jsonify({
            "success": False,
            "message": "Hourly rate must be a valid non-negative number."
        }), 400

    member = TeamMember(
        name=name,
        email=email,
        role=role,
        skills=prepare_skills(data.get("skills", [])),
        availability=availability,
        hourly_rate=hourly_rate
    )

    try:
        assign_projects(
            member,
            data.get("project_ids", [])
        )

        db.session.add(member)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Team member created successfully.",
            "member": member.to_dict()
        }), 201

    except ValueError as error:
        db.session.rollback()

        return jsonify({
            "success": False,
            "message": str(error)
        }), 400

    except IntegrityError:
        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "A team member with this email already exists."
        }), 409

    except Exception as error:
        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Failed to create team member.",
            "error": str(error)
        }), 500


@team_bp.route("/team-members/<int:member_id>", methods=["PUT"])
def update_team_member(member_id):
    member = db.session.get(TeamMember, member_id)

    if not member:
        return jsonify({
            "success": False,
            "message": "Team member not found."
        }), 404

    data = request.get_json(silent=True) or {}

    if "name" in data:
        member.name = str(data["name"]).strip()

    if "email" in data:
        member.email = str(data["email"]).strip().lower()

    if "role" in data:
        member.role = str(data["role"]).strip()

    if "skills" in data:
        member.skills = prepare_skills(data["skills"])

    if "availability" in data:
        if data["availability"] not in VALID_AVAILABILITY:
            return jsonify({
                "success": False,
                "message": "Invalid availability status."
            }), 400

        member.availability = data["availability"]

    if "hourly_rate" in data:
        try:
            rate = float(data["hourly_rate"])

            if rate < 0:
                raise ValueError()

            member.hourly_rate = rate

        except (TypeError, ValueError):
            return jsonify({
                "success": False,
                "message": "Hourly rate must be a valid non-negative number."
            }), 400

    try:
        if "project_ids" in data:
            assign_projects(
                member,
                data["project_ids"]
            )

        if not member.name or not member.email or not member.role:
            return jsonify({
                "success": False,
                "message": "Name, email and role cannot be empty."
            }), 400

        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Team member updated successfully.",
            "member": member.to_dict()
        }), 200

    except ValueError as error:
        db.session.rollback()

        return jsonify({
            "success": False,
            "message": str(error)
        }), 400

    except IntegrityError:
        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Another team member already uses this email."
        }), 409

    except Exception as error:
        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Failed to update team member.",
            "error": str(error)
        }), 500


@team_bp.route("/team-members/<int:member_id>", methods=["DELETE"])
def delete_team_member(member_id):
    member = db.session.get(TeamMember, member_id)

    if not member:
        return jsonify({
            "success": False,
            "message": "Team member not found."
        }), 404

    try:
        db.session.delete(member)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Team member deleted successfully."
        }), 200

    except Exception as error:
        db.session.rollback()

        return jsonify({
            "success": False,
            "message": "Failed to delete team member.",
            "error": str(error)
        }), 500