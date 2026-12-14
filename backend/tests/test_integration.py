"""
Integration test for live Postgres + Neo4j services (run in CI with docker services).
"""

import os
import pytest


@pytest.mark.integration
@pytest.mark.asyncio
async def test_health_and_db_integration():
    if not os.getenv("DATABASE_URL") or not os.getenv("NEO4J_URI"):
        pytest.skip("DATABASE_URL / NEO4J_URI not set")

    from agent.db_utils import test_connection
    from agent.graph_utils import test_graph_connection

    assert await test_connection() is True
    assert await test_graph_connection() is True
