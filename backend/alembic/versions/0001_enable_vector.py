"""Enable pgvector for tenant-filtered embedding storage.

Revision ID: 0001_enable_vector
Revises:
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0001_enable_vector"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS vector")


def downgrade() -> None:
    # The extension may be shared by other objects; leave it installed on downgrade.
    pass
