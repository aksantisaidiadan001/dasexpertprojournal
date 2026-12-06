# DAS-EXPERT-PRO-NEXT Backend

Local-first AI trading journal backend integrating MIT-licensed modules from:
- LuxAlgo Trade Journal Core (`_sources/luxalgo-trade-journal`)
- MT5 Journal Reference by Gillani (`_sources/mt5-journal-reference`)

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    DAS-EXPERT-PRO-NEXT                          │
│  ┌──────────────────┐  ┌──────────────────┐  ┌────────────────┐ │
│  │  Python Backend  │  │  MCP Server      │  │  SQLite DB     │ │
│  │  (FastAPI)       │  │  (Gillani)       │  │  (SQLAlchemy)  │ │
│  └────────┬─────────┘  └────────┬─────────┘  └───────┬────────┘ │
│           │                     │                    │          │
│  ┌────────▼─────────────────────▼────────────────────▼───────┐  │
│  │              CORE CALCULATION ENGINE                       │  │
│  │  ┌──────────────┐ ┌──────────────┐ ┌──────────────────┐   │  │
│  │  │ Position     │ │ Statistics   │ │ Equity/Edge      │   │  │
│  │  │ Builder      │ │ (Metrics)    │ │ Score/Analytics  │   │  │
│  │  └──────────────┘ └──────────────┘ └──────────────────┘   │  │
│  └────────────────────────────────────────────────────────────┘  │
│           │                     │                    │          │
│  ┌────────▼─────────────────────▼────────────────────▼───────┐  │
│  │                    IMPORT LAYER                            │  │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────────────┐  │  │
│  │  │ MT5     │ │ Trade-  │ │ Trader- │ │ Generic/        │  │  │
│  │  │ (Gillani)│ │ Zella   │ │ vue     │ │ CSV (LuxAlgo)  │  │  │
│  │  └─────────┘ └─────────┘ └─────────┘ └─────────────────┘  │  │
│  └────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

## Local-First Architecture (Windows 8GB RAM Optimized)

- **SQLite** with WAL mode for concurrent access
- **FastAPI + Uvicorn** (single process)
- **MCP stdio** (no network overhead)
- **watchfiles** (Rust-backed, low memory)
- **No cloud dependencies** - all MIT-licensed components

## Key Modules (MIT Licensed)

### Gillani's Code (Adoption)
- `tj/models.py` - SQLAlchemy ORM models (14 tables)
- `tj/db.py` - SQLite engine with WAL mode
- `tj/ingest/mt5_files.py` - MT5 file synchronization (cross-platform file locking)
- `tj/ingest/position_builder.py` - Position/leg building with MFE/MAE tracking
- `tj/services/analytics.py` - Pure statistics functions
- `tj/mcp_server/server.py` - 13 MCP tools + 5 prompts

### LuxAlgo's Code (Port Required)
- FIFO/LIFO/WAVG position matching algorithm (`packages/core/src/round-trips.ts`)
- Edge Score v2 formula (`packages/core/src/edge-score.ts`)
- Import adapters (TradeZella, Tradervue, MetaTrader, IBKR, etc.)

## Running Tests

```bash
cd backend
uv venv
uv pip install -e .[dev]
uv run pytest tests/
```

## License Compliance

See `THIRD_PARTY_NOTICES.md` in the project root for MIT license attributions.