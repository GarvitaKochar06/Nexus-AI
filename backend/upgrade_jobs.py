"""Run once before upgrading existing SQLite/PostgreSQL databases."""
from sqlalchemy import inspect
from app.core.database import engine
from app.models.entities import JobApplication

def upgrade():
    with engine.begin() as conn:
        inspector = inspect(conn)
        if inspector.has_table("job_applications"):
            present = {c["name"] for c in inspector.get_columns("job_applications")}
            for name in ("location", "work_mode", "salary_range", "application_url", "deadline"):
                if name not in present:
                    kind = JobApplication.__table__.c[name].type.compile(dialect=engine.dialect)
                    conn.exec_driver_sql(f"ALTER TABLE job_applications ADD COLUMN {name} {kind}")

if __name__ == "__main__":
    upgrade()
