import csv
import json
from io import StringIO
from typing import Any

from fastapi import APIRouter, Body, File, HTTPException, UploadFile
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select

from tj.api.deps import DB
from tj.models import Account, Trade, TradeJournal
from tj.services.trades import query_trades, trade_to_dict

router = APIRouter(prefix="/api", tags=["import"])


class ImportResult(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    imported: int = Field(default=0)
    updated: int = Field(default=0)
    errors: list[str] = Field(default_factory=list)


@router.post("/import/trades/csv")
async def import_trades_csv(session: DB, file: UploadFile = File(...)) -> ImportResult:
    """Import trades from a CSV file."""
    if not file.filename or not file.filename.lower().endswith('.csv'):
        raise HTTPException(400, "File must be a CSV")

    content = await file.read()
    try:
        text = content.decode('utf-8')
    except UnicodeDecodeError:
        text = content.decode('latin-1')

    reader = csv.DictReader(StringIO(text))
    result = ImportResult()

    for row in reader:
        try:
            # Map CSV columns to trade fields
            symbol = row.get('symbol') or row.get('Symbol')
            if not symbol:
                result.errors.append(f"Row missing 'symbol': {row}")
                continue

            direction = (row.get('direction') or row.get('Direction') or 'long').lower()
            if direction in ('buy', 'long', 'b', 'l'):
                direction = 'long'
            elif direction in ('sell', 'short', 's'):
                direction = 'short'

            entry_price = float(row.get('entry_price') or row.get('EntryPrice') or row.get('entry_price') or 0)
            volume = float(row.get('volume') or row.get('Volume') or row.get('volume') or 0)

            exit_price_str = row.get('exit_price') or row.get('ExitPrice') or row.get('exit_price')
            exit_price = float(exit_price_str) if exit_price_str else None

            pnl_str = row.get('pnl') or row.get('P&L') or row.get('pnl')
            pnl = float(pnl_str) if pnl_str else None

            open_time_str = row.get('open_time') or row.get('OpenTime') or row.get('open_time')

            # Calculate net_pnl
            net_pnl = pnl if pnl is not None else 0.0

            # Create trade
            from datetime import datetime, timezone
            from zoneinfo import ZoneInfo

            open_time = datetime.now(timezone.utc)
            if open_time_str:
                try:
                    open_time = datetime.fromisoformat(str(open_time_str).replace('Z', '+00:00'))
                except ValueError:
                    pass

            from tj.models import Trade as TradeModel
            trade = TradeModel(
                account_id=1,  # Default account
                source="manual",
                symbol=symbol.upper(),
                instrument=symbol.upper(),
                direction=direction,
                status="closed" if exit_price or pnl else "open",
                volume=volume,
                open_time=open_time,
                close_time=open_time if exit_price else None,
                entry_price=entry_price,
                exit_price=exit_price,
                net_pnl=net_pnl,
            )

            session.add(trade)
            session.flush()
            result.imported += 1

        except Exception as e:
            result.errors.append(f"Row error: {e}")

    if result.errors:
        session.rollback()
    else:
        session.commit()

    return result


@router.post("/import/accounts/json")
async def import_accounts_json(session: DB, file: UploadFile = File(...)) -> ImportResult:
    """Import accounts from a JSON file."""
    content = await file.read()
    try:
        data = json.loads(content.decode('utf-8'))
    except json.JSONDecodeError as e:
        raise HTTPException(400, f"Invalid JSON: {e}")

    if not isinstance(data, list):
        data = [data]

    result = ImportResult()

    for item in data:
        try:
            name = item.get('name')
            if not name:
                result.errors.append(f"Account missing 'name': {item}")
                continue

            account = Account(
                name=name,
                currency=item.get('currency', 'USD'),
                broker=item.get('broker'),
                source=item.get('source', 'manual'),
                active=item.get('active', True),
            )
            session.add(account)
            session.flush()
            result.imported += 1

        except Exception as e:
            result.errors.append(f"Account error: {e}")

    if result.errors:
        session.rollback()
    else:
        session.commit()

    return result


@router.get("/export/trades/json")
def export_trades_json(session: DB, account_id: int | None = None, limit: int = 1000) -> dict[str, Any]:
    """Export trades to JSON format."""
    f = type('Filter', (), {'account_id': account_id, 'date_from': None, 'date_to': None})()
    trades, _ = query_trades(session, f, sort="time", limit=limit)
    tz = type('TZ', (), {'key': 'UTC'})()
    return {"trades": [trade_to_dict(t, tz) for t in trades]}


@router.get("/export/trades/csv")
def export_trades_csv(session: DB, account_id: int | None = None) -> dict[str, Any]:
    """Export trades to CSV format."""
    f = type('Filter', (), {'account_id': account_id, 'date_from': None, 'date_to': None})()
    trades, _ = query_trades(session, f, sort="time", limit=1000)

    fieldnames = [
        'id', 'symbol', 'instrument', 'direction', 'status', 'volume',
        'open_time', 'close_time', 'entry_price', 'exit_price',
        'initial_sl', 'initial_tp', 'final_sl', 'final_tp',
        'gross_pnl', 'net_pnl', 'r_multiple', 'holding_seconds', 'session'
    ]

    output = StringIO()
    writer = csv.DictWriter(output, fieldnames=fieldnames)
    writer.writeheader()

    for t in trades:
        row = {
            'id': t.id,
            'symbol': t.symbol,
            'instrument': t.instrument,
            'direction': t.direction,
            'status': t.status,
            'volume': t.volume,
            'open_time': t.open_time.isoformat() if t.open_time else '',
            'close_time': t.close_time.isoformat() if t.close_time else '',
            'entry_price': t.entry_price,
            'exit_price': t.exit_price,
            'initial_sl': t.initial_sl,
            'initial_tp': t.initial_tp,
            'final_sl': t.final_sl,
            'final_tp': t.final_tp,
            'gross_pnl': t.gross_pnl,
            'net_pnl': t.net_pnl,
            'r_multiple': t.r_multiple,
            'holding_seconds': t.holding_seconds,
            'session': t.session,
        }
        writer.writerow(row)

    return {"csv": output.getvalue()}