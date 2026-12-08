
from flask import Flask
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
import os

db = SQLAlchemy()


def create_app():
    app = Flask(__name__)

    CORS(app)

    database_path = os.path.abspath(
        os.path.join(os.path.dirname(__file__), "..", "bidwise.db")
    )

    app.config["SQLALCHEMY_DATABASE_URI"] = (
        "sqlite:///" + database_path.replace("\\", "/")
    )
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

    db.init_app(app)

    from app.models.project import (
        Project,
        CostEstimate,
        Proposal,
        TeamMember,
        Task,
    )

    from app.routes.health import health_bp
    from app.routes.projects import projects_bp
    from app.routes.proposals import proposals_bp
    from app.routes.team import team_bp
    from app.routes.tasks import tasks_bp

    app.register_blueprint(health_bp, url_prefix="/api/v1")
    app.register_blueprint(projects_bp, url_prefix="/api/v1")
    app.register_blueprint(proposals_bp, url_prefix="/api/v1")
    app.register_blueprint(team_bp, url_prefix="/api/v1")
    app.register_blueprint(tasks_bp, url_prefix="/api/v1")

    with app.app_context():
        db.create_all()

    return app
