
from flask import Blueprint, request, jsonify
from app import db
from app.models.project import Project, Proposal

proposals_bp = Blueprint("proposals", __name__)

VALID_STATUSES = [
    "Draft",
    "Submitted",
    "Accepted",
    "Rejected"
]


def calculate_financials(proposed_amount, estimated_cost):
    expected_profit = proposed_amount - estimated_cost

    profit_margin = (
        (expected_profit / proposed_amount) * 100
        if proposed_amount > 0
        else 0
    )

    return round(expected_profit, 2), round(profit_margin, 2)


@proposals_bp.route("/proposals", methods=["GET"])
def get_proposals():
    proposals = Proposal.query.order_by(
        Proposal.created_at.desc()
    ).all()

    return jsonify({
        "success": True,
        "proposals": [proposal.to_dict() for proposal in proposals]
    }), 200


@proposals_bp.route("/proposals", methods=["POST"])
def create_proposal():
    data = request.get_json(silent=True) or {}

    project_id = data.get("project_id")

    project = db.session.get(Project, project_id)

    if not project:
        return jsonify({
            "success": False,
            "message": "Please select a valid project."
        }), 404

    title = str(data.get("title", "")).strip()
    client = str(data.get("client", project.client)).strip()

    try:
        proposed_amount = float(data.get("proposed_amount"))
        estimated_cost = float(data.get("estimated_cost"))
    except (TypeError, ValueError):
        return jsonify({
            "success": False,
            "message": "Enter valid proposed amount and estimated cost."
        }), 400

    if (
        not title
        or not client
        or proposed_amount <= 0
        or estimated_cost < 0
    ):
        return jsonify({
            "success": False,
            "message": "Valid title, client, bid amount and estimated cost are required."
        }), 400

    status = data.get("status", "Draft")

    if status not in VALID_STATUSES:
        return jsonify({
            "success": False,
            "message": "Invalid proposal status."
        }), 400

    expected_profit, profit_margin = calculate_financials(
        proposed_amount,
        estimated_cost
    )

    proposal = Proposal(
        project_id=project.id,
        title=title,
        client=client,
        proposed_amount=proposed_amount,
        estimated_cost=estimated_cost,
        expected_profit=expected_profit,
        profit_margin=profit_margin,
        status=status,
        notes=str(data.get("notes", "")).strip()
    )

    try:
        db.session.add(proposal)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Proposal created successfully.",
            "proposal": proposal.to_dict()
        }), 201

    except Exception:
        db.session.rollback()
        return jsonify({
            "success": False,
            "message": "Could not save proposal."
        }), 500


@proposals_bp.route("/proposals/<int:proposal_id>", methods=["PUT"])
def update_proposal(proposal_id):
    proposal = db.session.get(Proposal, proposal_id)

    if not proposal:
        return jsonify({
            "success": False,
            "message": "Proposal not found."
        }), 404

    data = request.get_json(silent=True) or {}

    if "project_id" in data:
        project = db.session.get(Project, data["project_id"])

        if not project:
            return jsonify({
                "success": False,
                "message": "Selected project does not exist."
            }), 404

        proposal.project_id = project.id

    if "title" in data:
        proposal.title = str(data["title"]).strip()

    if "client" in data:
        proposal.client = str(data["client"]).strip()

    if "proposed_amount" in data:
        try:
            proposal.proposed_amount = float(data["proposed_amount"])
        except (TypeError, ValueError):
            return jsonify({
                "success": False,
                "message": "Invalid proposed amount."
            }), 400

    if "estimated_cost" in data:
        try:
            proposal.estimated_cost = float(data["estimated_cost"])
        except (TypeError, ValueError):
            return jsonify({
                "success": False,
                "message": "Invalid estimated cost."
            }), 400

    if "status" in data:
        if data["status"] not in VALID_STATUSES:
            return jsonify({
                "success": False,
                "message": "Invalid proposal status."
            }), 400

        proposal.status = data["status"]

    if "notes" in data:
        proposal.notes = str(data["notes"]).strip()

    if (
        not proposal.title
        or not proposal.client
        or proposal.proposed_amount <= 0
        or proposal.estimated_cost < 0
    ):
        return jsonify({
            "success": False,
            "message": "Please provide valid proposal details."
        }), 400

    (
        proposal.expected_profit,
        proposal.profit_margin
    ) = calculate_financials(
        proposal.proposed_amount,
        proposal.estimated_cost
    )

    try:
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Proposal updated successfully.",
            "proposal": proposal.to_dict()
        }), 200

    except Exception:
        db.session.rollback()
        return jsonify({
            "success": False,
            "message": "Could not update proposal."
        }), 500


@proposals_bp.route("/proposals/<int:proposal_id>", methods=["DELETE"])
def delete_proposal(proposal_id):
    proposal = db.session.get(Proposal, proposal_id)

    if not proposal:
        return jsonify({
            "success": False,
            "message": "Proposal not found."
        }), 404

    try:
        db.session.delete(proposal)
        db.session.commit()

        return jsonify({
            "success": True,
            "message": "Proposal deleted successfully."
        }), 200

    except Exception:
        db.session.rollback()
        return jsonify({
            "success": False,
            "message": "Could not delete proposal."
        }), 500
