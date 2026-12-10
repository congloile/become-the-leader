"""Validate the three active country scenario files."""
from game_engine import COUNTRY_CONFIGS, MAX_ROUNDS, load_scenarios

for country in COUNTRY_CONFIGS:
    scenarios = load_scenarios(country)
    assert [s["id"] for s in scenarios] == list(range(1, MAX_ROUNDS + 1))
    for scenario in scenarios:
        choices = scenario["choices"]
        assert len(choices) >= 2
        assert len({c["id"] for c in choices}) == len(choices)
        for choice in choices:
            assert choice["id"] in ("A", "B", "C")
            assert set(choice["effects"]) == {"ECO", "HAP", "ENV", "SEC"}
            assert all(type(v) is int for v in choice["effects"].values())
            assert choice["analysis"]["summary"] and choice["outcome"]["summary"]
            assert set(choice["outcome"]["impacts"]) == set(choice["effects"])
    print(f"PASS: {country}: {len(scenarios)} scenarios, "
          f"{sum(len(s['choices']) for s in scenarios)} choices")
