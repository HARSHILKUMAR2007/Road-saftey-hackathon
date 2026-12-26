"""The study: checks incoming data and compares the two groups.

Fixed before anyone took part:
  Main result   change in mean time to spare (test 2 minus test 1), training group minus quiz group.
  Missed danger counts as a tap at the moment of the crash, so missing is never better than being late.
  Test          two-sided permutation test on that difference, with a bootstrap 95% range.
"""
import math
import random
from itertools import combinations

AGES = {"18-24", "25-34", "35-49", "50+"}
RIDES = {"no", "<1", "1-5", "5+"}
HAZARDS = {"ball", "elder", "busfront", "door", "uturn", "sidecar", "wrongside", "overtake", "leadbrake", "swerve", "darktruck", "cow"}
CALM = {"calm_elder", "calm_cow", "calm_car", "calm_auto"}
UNTRAINED = {"cow", "wrongside"}  # in both tests, never in training


def mean(x):
    x = list(x)
    return math.fsum(x) / len(x)


def about(d):
    if d.get("adult") is not True or d.get("agree") is not True:
        raise ValueError("adults who agree only")
    if d.get("age") not in AGES or d.get("rides") not in RIDES:
        raise ValueError("bad answers")
    return {"age": d["age"], "rides": d["rides"]}


def number(x, lo, hi):
    if isinstance(x, bool) or not isinstance(x, (int, float)) or not math.isfinite(x) or not lo <= x <= hi:
        raise ValueError("number out of range")
    return round(float(x), 3)


def clean(tests):
    """Keep only the fields we expect, with sensible values."""
    if not isinstance(tests, list) or len(tests) != 2:
        raise ValueError("two tests needed")
    out = []
    for t in tests:
        if not isinstance(t, list) or len(t) != 8:
            raise ValueError("eight roads needed")
        rows = []
        for r in t:
            if r["type"] not in HAZARDS | CALM or len(r["taps"]) > 3:
                raise ValueError("bad road")
            row = {"type": r["type"], "seed": int(number(r["seed"], 0, 9999)), "taps": [number(x, -1, 30) for x in r["taps"]]}
            if r["type"] in CALM:
                row["falseAlarm"] = bool(r["falseAlarm"])
            else:
                row.update(spare=number(r["spare"], -10, 10), kmh=number(r["kmh"], 0, 160), avoided=bool(r["avoided"]))
            rows.append(row)
        if sum("spare" in r for r in rows) != 6:
            raise ValueError("six dangers needed")
        out.append(rows)
    return out


def spare(test, only=None):
    return mean(r["spare"] for r in test if "spare" in r and (only is None or r["type"] in only))


def permutation(a, b, seed=1, draws=10000):
    """Two-sided p-value: how often would shuffling people between the groups give a difference this large?"""
    pool, k = a + b, len(a)
    total, ways = sum(pool), math.comb(len(pool), k)
    gap = lambda s: abs(s / k - (total - s) / len(b))
    limit = gap(sum(a)) - 1e-9
    if ways <= 20000:  # few enough to try every possible split
        return sum(gap(sum(c)) >= limit for c in combinations(pool, k)) / ways
    rnd = random.Random(seed)
    return (1 + sum(gap(sum(rnd.sample(pool, k))) >= limit for _ in range(draws))) / (draws + 1)


def compare(a, b, seed=1):
    """Difference in means (a minus b) with its 95% bootstrap range and p-value."""
    rnd = random.Random(seed)
    boots = sorted(sum(rnd.choices(a, k=len(a))) / len(a) - sum(rnd.choices(b, k=len(b))) / len(b) for _ in range(4000))
    return {"diff": mean(a) - mean(b), "lo": boots[100], "hi": boots[3899], "p": permutation(a, b, seed)}


def summary(rows):
    people = [{"group": r["group"], "before": spare(r["tests"][0]), "after": spare(r["tests"][1])} for r in rows]
    out = {"n": len(rows), "people": people, "groups": {}, "effect": None, "types": []}
    for g in ("train", "quiz"):
        R = [r for r in rows if r["group"] == g]
        if not R:
            continue
        side = lambda i, f: mean(mean(f(x) for x in r["tests"][i] if "spare" in x) for r in R)
        out["groups"][g] = {
            "n": len(R),
            "before": mean(spare(r["tests"][0]) for r in R), "after": mean(spare(r["tests"][1]) for r in R),
            "avoidedBefore": side(0, lambda x: x["avoided"]), "avoidedAfter": side(1, lambda x: x["avoided"]),
            "newBefore": mean(spare(r["tests"][0], UNTRAINED) for r in R), "newAfter": mean(spare(r["tests"][1], UNTRAINED) for r in R),
            "alarmsBefore": mean(mean(x["falseAlarm"] for x in r["tests"][0] if "falseAlarm" in x) for r in R),
            "alarmsAfter": mean(mean(x["falseAlarm"] for x in r["tests"][1] if "falseAlarm" in x) for r in R),
        }
    change = {g: [p["after"] - p["before"] for p in people if p["group"] == g] for g in ("train", "quiz")}
    if min(len(change["train"]), len(change["quiz"])) >= 2:
        out["effect"] = compare(change["train"], change["quiz"])
    for t in sorted(HAZARDS):  # what people miss before any training
        X = [x for r in rows for x in r["tests"][0] if x["type"] == t]
        if X:
            out["types"].append({"type": t, "n": len(X), "crashed": mean(not x["avoided"] for x in X), "spare": mean(x["spare"] for x in X)})
    return out
