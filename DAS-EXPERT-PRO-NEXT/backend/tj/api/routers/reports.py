from typing import Any

from fastapi import APIRouter

from tj.api.deps import DB, Filter
from tj.services.trades import query_trades, trade_to_dict
from tj.services.analytics import summarize, rows_from_trades
from tj.models import Trade

router = APIRouter(prefix="/api", tags=["reports"])


# Dimension types for reports
DIMENSIONS = {
    "symbol": "Symbol",
    "account": "Account",
    "weekday": "Weekday",
    "month": "Month",
    "day": "Day",
    "direction": "Direction",
    "playbook": "Playbook",
}


@router.get("/reports/overview")
def get_reports_overview(session: DB, f: Filter) -> dict[str, Any]:
    """Get reports overview summary."""
    trades, _ = query_trades(session, f)
    rows = rows_from_trades(trades)
    summary = summarize(rows)

    return {
        "summary": summary,
        "total_trades": len(trades),
        "win_rate": summary["win_rate"] if summary["trades"] > 0 else None,
        "net_pnl": summary["net_pnl"],
        "total_r": summary["total_r"],
        "avg_r": summary["avg_r"],
        "profit_factor": summary["profit_factor"],
    }


@router.get("/analysis")
def get_analysis(
    session: DB,
    f: Filter,
    primary: str = "symbol",
    secondary: str | None = None,
    dimension: str | None = None,
) -> dict[str, Any]:
    """Get trade analysis grouped by dimension."""
    trades, _ = query_trades(session, f)
    rows = rows_from_trades(trades)

    if primary == "symbol":
        return _analyze_by_symbol(rows, secondary)
    elif primary == "direction":
        return _analyze_by_direction(rows)
    elif primary == "weekday":
        return _analyze_by_weekday(rows)
    elif primary == "month":
        return _analyze_by_month(rows)
    elif primary == "day":
        return _analyze_by_day(rows)
    elif primary == "account":
        return _analyze_by_account(rows)
    elif primary == "playbook":
        return _analyze_by_playbook(rows)

    return {"groups": [], "summary": summarize(rows)}


def _analyze_by_symbol(rows, secondary: str | None = None) -> dict[str, Any]:
    from collections import defaultdict

    groups = defaultdict(lambda: {"trades": 0, "net_pnl": 0, "win_rate": 0, "avg_r": None, "_r_sum": 0, "_r_count": 0, "_wins": 0, "volume": 0})

    for row in rows:
        symbol = row.instrument if hasattr(row, 'instrument') else (row.get("instrument", row.get("symbol", "Unknown")))
        groups[symbol]["trades"] += 1
        pnl = row.net_pnl if hasattr(row, 'net_pnl') else row.get("net_pnl", 0) or 0
        groups[symbol]["net_pnl"] += pnl
        if pnl > 0:
            groups[symbol]["_wins"] += 1

        # Handle volume
        volume = row.volume if hasattr(row, 'volume') else row.get("volume", 0) or 0
        groups[symbol]["volume"] += volume

        r = row.r_multiple if hasattr(row, 'r_multiple') else row.get("r_multiple")
        if r is not None:
            groups[symbol]["_r_sum"] += r
            groups[symbol]["_r_count"] += 1

    # Calculate win rates and avg_r
    for symbol, data in groups.items():
        if data["trades"] > 0:
            data["win_rate"] = data["_wins"] / data["trades"]
        if data["_r_count"] > 0:
            data["avg_r"] = data["_r_sum"] / data["_r_count"]
        del data["_r_sum"]
        del data["_r_count"]
        del data["_wins"]

    summary = summarize(rows)
    return {
        "groups": [{"row": k, **v} for k, v in sorted(groups.items())],
        "summary": summary
    }


def _analyze_by_direction(rows) -> dict[str, Any]:
    groups = {"long": {"trades": 0, "net_pnl": 0, "win_rate": 0, "avg_r": None, "_r_sum": 0, "_r_count": 0, "_wins": 0},
              "short": {"trades": 0, "net_pnl": 0, "win_rate": 0, "avg_r": None, "_r_sum": 0, "_r_count": 0, "_wins": 0}}

    for row in rows:
        direction = row.direction if hasattr(row, 'direction') else (row.get("direction", "long"))
        if direction in groups:
            groups[direction]["trades"] += 1
            pnl = row.net_pnl if hasattr(row, 'net_pnl') else row.get("net_pnl", 0) or 0
            groups[direction]["net_pnl"] += pnl
            if pnl > 0:
                groups[direction]["_wins"] += 1

            r = row.r_multiple if hasattr(row, 'r_multiple') else row.get("r_multiple")
            if r is not None:
                groups[direction]["_r_sum"] += r
                groups[direction]["_r_count"] += 1

    for direction in groups:
        if groups[direction]["trades"] > 0:
            groups[direction]["win_rate"] = groups[direction]["_wins"] / groups[direction]["trades"]
        if groups[direction]["_r_count"] > 0:
            groups[direction]["avg_r"] = groups[direction]["_r_sum"] / groups[direction]["_r_count"]
        del groups[direction]["_r_sum"]
        del groups[direction]["_r_count"]
        del groups[direction]["_wins"]

    summary = summarize(rows)
    return {
        "groups": [{"row": k, **v} for k, v in groups.items() if v["trades"] > 0],
        "summary": summary
    }


def _analyze_by_weekday(rows) -> dict[str, Any]:
    from collections import defaultdict
    from zoneinfo import ZoneInfo

    # Get timezone for weekday conversion
    tz = ZoneInfo("UTC")

    groups = defaultdict(lambda: {"trades": 0, "net_pnl": 0, "win_rate": 0, "avg_r": None, "_r_sum": 0, "_r_count": 0, "_wins": 0})

    WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

    for row in rows:
        open_time = row.open_time if hasattr(row, 'open_time') else row.get("open_time")
        if hasattr(open_time, 'astimezone'):
            day_idx = open_time.astimezone(tz).weekday()
            day = WEEKDAYS[day_idx]
        else:
            day = "Mon"  # fallback

        groups[day]["trades"] += 1
        pnl = row.net_pnl if hasattr(row, 'net_pnl') else row.get("net_pnl", 0) or 0
        groups[day]["net_pnl"] += pnl
        if pnl > 0:
            groups[day]["_wins"] += 1

        r = row.r_multiple if hasattr(row, 'r_multiple') else row.get("r_multiple")
        if r is not None:
            groups[day]["_r_sum"] += r
            groups[day]["_r_count"] += 1

    for day in groups:
        if groups[day]["trades"] > 0:
            groups[day]["win_rate"] = groups[day]["_wins"] / groups[day]["trades"]
        if groups[day]["_r_count"] > 0:
            groups[day]["avg_r"] = groups[day]["_r_sum"] / groups[day]["_r_count"]
        del groups[day]["_r_sum"]
        del groups[day]["_r_count"]
        del groups[day]["_wins"]

    summary = summarize(rows)
    return {
        "groups": [{"row": k, **v} for k, v in sorted(groups.items(), key=lambda x: WEEKDAYS.index(x[0])) if v["trades"] > 0],
        "summary": summary
    }


def _analyze_by_month(rows) -> dict[str, Any]:
    from collections import defaultdict
    from zoneinfo import ZoneInfo

    tz = ZoneInfo("UTC")

    groups = defaultdict(lambda: {"trades": 0, "net_pnl": 0, "win_rate": 0, "avg_r": None, "_r_sum": 0, "_r_count": 0, "_wins": 0})

    for row in rows:
        close_time = row.close_time if hasattr(row, 'close_time') else row.get("close_time")
        if hasattr(close_time, 'astimezone'):
            month = close_time.astimezone(tz).strftime("%Y-%m")
        else:
            month = "Unknown"

        groups[month]["trades"] += 1
        pnl = row.net_pnl if hasattr(row, 'net_pnl') else row.get("net_pnl", 0) or 0
        groups[month]["net_pnl"] += pnl
        if pnl > 0:
            groups[month]["_wins"] += 1

        r = row.r_multiple if hasattr(row, 'r_multiple') else row.get("r_multiple")
        if r is not None:
            groups[month]["_r_sum"] += r
            groups[month]["_r_count"] += 1

    for month in groups:
        if groups[month]["trades"] > 0:
            groups[month]["win_rate"] = groups[month]["_wins"] / groups[month]["trades"]
        if groups[month]["_r_count"] > 0:
            groups[month]["avg_r"] = groups[month]["_r_sum"] / groups[month]["_r_count"]
        del groups[month]["_r_sum"]
        del groups[month]["_r_count"]
        del groups[month]["_wins"]

    summary = summarize(rows)
    return {
        "groups": [{"row": k, **v} for k, v in sorted(groups.items()) if v["trades"] > 0],
        "summary": summary
    }


def _analyze_by_account(rows) -> dict[str, Any]:
    from collections import defaultdict

    groups = defaultdict(lambda: {"trades": 0, "net_pnl": 0, "win_rate": 0, "avg_r": None, "_r_sum": 0, "_r_count": 0, "_wins": 0})

    for row in rows:
        # Use symbol as account identifier since TradeRow doesn't have account info
        account = row.instrument if hasattr(row, 'instrument') else (row.get("instrument", row.get("symbol", "Unknown")))
        groups[account]["trades"] += 1
        pnl = row.net_pnl if hasattr(row, 'net_pnl') else row.get("net_pnl", 0) or 0
        groups[account]["net_pnl"] += pnl
        if pnl > 0:
            groups[account]["_wins"] += 1

        r = row.r_multiple if hasattr(row, 'r_multiple') else row.get("r_multiple")
        if r is not None:
            groups[account]["_r_sum"] += r
            groups[account]["_r_count"] += 1

    for account in groups:
        if groups[account]["trades"] > 0:
            groups[account]["win_rate"] = groups[account]["_wins"] / groups[account]["trades"]
        if groups[account]["_r_count"] > 0:
            groups[account]["avg_r"] = groups[account]["_r_sum"] / groups[account]["_r_count"]
        del groups[account]["_r_sum"]
        del groups[account]["_r_count"]
        del groups[account]["_wins"]

    summary = summarize(rows)
    return {
        "groups": [{"row": k, **v} for k, v in sorted(groups.items()) if v["trades"] > 0],
        "summary": summary
    }


def _analyze_by_day(rows) -> dict[str, Any]:
    from collections import defaultdict
    from zoneinfo import ZoneInfo

    tz = ZoneInfo("UTC")

    groups = defaultdict(lambda: {"trades": 0, "net_pnl": 0, "win_rate": 0, "avg_r": None, "_r_sum": 0, "_r_count": 0, "_wins": 0})

    for row in rows:
        close_time = row.close_time if hasattr(row, 'close_time') else row.get("close_time")
        if hasattr(close_time, 'astimezone'):
            day = close_time.astimezone(tz).strftime("%Y-%m-%d")
        else:
            day = "Unknown"

        groups[day]["trades"] += 1
        pnl = row.net_pnl if hasattr(row, 'net_pnl') else row.get("net_pnl", 0) or 0
        groups[day]["net_pnl"] += pnl
        if pnl > 0:
            groups[day]["_wins"] += 1

        r = row.r_multiple if hasattr(row, 'r_multiple') else row.get("r_multiple")
        if r is not None:
            groups[day]["_r_sum"] += r
            groups[day]["_r_count"] += 1

    for day in groups:
        if groups[day]["trades"] > 0:
            groups[day]["win_rate"] = groups[day]["_wins"] / groups[day]["trades"]
        if groups[day]["_r_count"] > 0:
            groups[day]["avg_r"] = groups[day]["_r_sum"] / groups[day]["_r_count"]
        del groups[day]["_r_sum"]
        del groups[day]["_r_count"]
        del groups[day]["_wins"]

    summary = summarize(rows)
    return {
        "groups": [{"row": k, **v} for k, v in sorted(groups.items()) if v["trades"] > 0],
        "summary": summary
    }


def _analyze_by_playbook(rows) -> dict[str, Any]:
    from collections import defaultdict

    groups = defaultdict(lambda: {"trades": 0, "net_pnl": 0, "win_rate": 0, "avg_r": None, "_r_sum": 0, "_r_count": 0, "_wins": 0})

    for row in rows:
        # Get setup from TradeRow.setup attribute
        playbook = row.setup if hasattr(row, 'setup') else (row.get("setup") or "(untagged)")
        groups[playbook]["trades"] += 1
        pnl = row.net_pnl if hasattr(row, 'net_pnl') else row.get("net_pnl", 0) or 0
        groups[playbook]["net_pnl"] += pnl
        if pnl > 0:
            groups[playbook]["_wins"] += 1

        r = row.r_multiple if hasattr(row, 'r_multiple') else row.get("r_multiple")
        if r is not None:
            groups[playbook]["_r_sum"] += r
            groups[playbook]["_r_count"] += 1

    for playbook in groups:
        if groups[playbook]["trades"] > 0:
            groups[playbook]["win_rate"] = groups[playbook]["_wins"] / groups[playbook]["trades"]
        if groups[playbook]["_r_count"] > 0:
            groups[playbook]["avg_r"] = groups[playbook]["_r_sum"] / groups[playbook]["_r_count"]
        del groups[playbook]["_r_sum"]
        del groups[playbook]["_r_count"]
        del groups[playbook]["_wins"]

    summary = summarize(rows)
    return {
        "groups": [{"row": k, **v} for k, v in sorted(groups.items()) if v["trades"] > 0],
        "summary": summary
    }