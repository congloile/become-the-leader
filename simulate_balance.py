"""Enumerate all valid ten-round choice sequences for each country and difficulty.
Early Game Over paths are counted with their remaining choices, so each full
sequence has equal weight. These are not empirical human-player win rates.
"""
from itertools import product
from collections import Counter
from game_engine import COUNTRY_CONFIGS, DIFFICULTY_RULES, load_scenarios, new_game, play_choice


def main():
    for country in COUNTRY_CONFIGS:
        scenarios = load_scenarios(country)
        choices = [[choice["id"] for choice in scenario["choices"]] for scenario in scenarios]
        for difficulty in DIFFICULTY_RULES:
            counts = Counter()
            for path in product(*choices):
                game = new_game(difficulty, country)
                for choice in path:
                    play_choice(game, choice, scenarios)
                    assert all(type(v) is int and 0 <= v <= 100 for v in game["indicators"].values())
                    if game["status"] != "playing":
                        break
                assert game["status"] in ("victory", "defeat", "game_over")
                counts[game["status"]] += 1
            total = sum(counts.values())
            print(f"{country:12} {difficulty:6} paths={total:4} "
                  f"victories={counts['victory']:3} win rate={counts['victory']/total:7.2%}")


if __name__ == "__main__":
    main()
