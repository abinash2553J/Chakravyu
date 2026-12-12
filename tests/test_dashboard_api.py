import pytest
from fastapi import HTTPException

from api import CascadeRequest, build_dashboard_data, simulate_scenarios


def test_dashboard_data_is_built_from_processed_datasets():
    data = build_dashboard_data()

    assert len(data["storms"]) == 8
    assert len(data["rain"]) == 8
    assert len(data["assets"]) == 5001
    assert data["edges"] == 2185
    assert data["rainCount"] == 20456
    assert data["boundaries"][0]["rings"]
    assert data["simulatorNodes"]


def test_cascade_endpoint_logic_uses_real_dependency_graph():
    data = build_dashboard_data()
    request = CascadeRequest(
        scenario_a_seeds=[data["simulatorNodes"][0]["id"]],
        scenario_b_seeds=[data["simulatorNodes"][1]["id"]],
        max_stages=2,
        min_weight=0.7,
    )

    result = simulate_scenarios(request)

    assert result["scenario_a"]["summary_metrics"]["initial_failures"] == 1
    assert result["scenario_b"]["summary_metrics"]["initial_failures"] == 1
    assert result["scenario_a"]["impact_paths"][0]["stage"] == 0
    assert result["comparison_metrics"]


def test_cascade_rejects_unknown_seed_nodes():
    request = CascadeRequest(
        scenario_a_seeds=["not-an-asset"],
        scenario_b_seeds=["not-an-asset"],
        max_stages=2,
        min_weight=0.7,
    )

    with pytest.raises(HTTPException) as error:
        simulate_scenarios(request)

    assert error.value.status_code == 422
