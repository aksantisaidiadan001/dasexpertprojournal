from typing import Any, Literal

from fastapi import APIRouter, Body, HTTPException, Query
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select

from tj.api.deps import DB
from tj.models import Account
from tj.services.trades import account_to_dict

router = APIRouter(prefix="/api", tags=["accounts"])


class AccountCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str = Field(..., min_length=1, max_length=128)
    currency: str = Field(default="USD", min_length=3, max_length=8)
    broker: str | None = Field(default=None, max_length=128)
    active: bool = Field(default=True)


class AccountUpdate(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    name: str | None = Field(default=None, min_length=1, max_length=128)
    currency: str | None = Field(default=None, min_length=3, max_length=8)
    broker: str | None = Field(default=None, max_length=128)
    active: bool | None = Field(default=None)


def _get(session: DB, account_id: int) -> Account:
    a = session.get(Account, account_id)
    if a is None:
        raise HTTPException(404, f"Account {account_id} not found")
    return a


@router.get("/accounts")
def list_accounts(session: DB) -> dict[str, list[dict[str, Any]]]:
    """List all trading accounts."""
    accounts = session.query(Account).all()
    return {"accounts": [account_to_dict(a) for a in accounts]}


@router.get("/accounts/{account_id}")
def get_account(session: DB, account_id: int) -> dict[str, Any]:
    """Get a specific account."""
    return account_to_dict(_get(session, account_id))


@router.post("/accounts")
def create_account(session: DB, body: AccountCreate = Body(...)) -> dict[str, Any]:
    """Create a new trading account."""
    # Check for duplicate name
    existing = session.scalar(select(Account).where(Account.name == body.name))
    if existing:
        raise HTTPException(400, f"Account with name '{body.name}' already exists")

    account = Account(
        name=body.name,
        currency=body.currency,
        broker=body.broker,
        source="manual",
        active=body.active,
        login=None,
        server=None,
    )
    session.add(account)
    session.commit()
    session.refresh(account)
    return {"account": account_to_dict(account)}


@router.put("/accounts/{account_id}")
def update_account(session: DB, account_id: int, body: AccountUpdate = Body(...)) -> dict[str, Any]:
    """Update an account."""
    account = _get(session, account_id)
    data = body.model_dump(exclude_unset=True)
    for field, value in data.items():
        setattr(account, field, value)
    session.commit()
    session.refresh(account)
    return {"account": account_to_dict(account)}


@router.delete("/accounts/{account_id}")
def delete_account(session: DB, account_id: int) -> dict[str, Any]:
    """Delete a trading account."""
    account = _get(session, account_id)
    session.delete(account)
    session.commit()
    return {"deleted": account_id}