import {
  collection,
  getDocs,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { db } from './firebase';
import type { Account, Trade } from './types';

type TradingData = { accounts: Account[]; trades: Trade[] };

const numberValue = (...values: unknown[]): number | null => {
  for (const value of values) {
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value);
  }
  return null;
};

const stringValue = (...values: unknown[]): string | null => {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value;
    if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  }
  return null;
};

const dateValue = (...values: unknown[]): string => {
  for (const value of values) {
    if (value && typeof value === 'object' && 'toDate' in value && typeof (value as {toDate?: unknown}).toDate === 'function') {
      return (value as {toDate: () => Date}).toDate().toISOString();
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
      const millis = value < 100000000000 ? value * 1000 : value;
      const date = new Date(millis);
      if (!Number.isNaN(date.getTime())) return date.toISOString();
    }
    if (typeof value === 'string' && value.trim()) {
      const numeric = Number(value);
      if (Number.isFinite(numeric) && value.trim().length >= 9) {
        const date = new Date(numeric < 100000000000 ? numeric * 1000 : numeric);
        if (!Number.isNaN(date.getTime())) return date.toISOString();
      }
      const date = new Date(value);
      if (!Number.isNaN(date.getTime())) return date.toISOString();
    }
  }
  return new Date(0).toISOString();
};

const docNumber = (id: string, fallback: number): number => {
  const parsed = Number(id);
  return Number.isSafeInteger(parsed) ? parsed : fallback;
};

function accountFromData(id: string, data: DocumentData, snapshot: DocumentData | undefined, index: number): Account {
  const login = stringValue(data.login, data.account, data.accountNumber, id);
  const balance = numberValue(snapshot?.balance, data.balance);
  const equity = numberValue(snapshot?.equity, data.equity);
  return {
    id: docNumber(id, index + 1),
    name: stringValue(data.name, data.accountName, login) || 'MT5 Account',
    source: 'mt5',
    login,
    server: stringValue(data.server, snapshot?.server),
    currency: stringValue(data.currency, snapshot?.currency) || 'USD',
    balance,
    equity,
    leverage: numberValue(data.leverage, snapshot?.leverage),
    margin_mode: stringValue(data.margin_mode, data.marginMode),
    trade_mode: stringValue(data.trade_mode, data.tradeMode) || 'unknown',
    ea_seen_at: stringValue(data.ea_seen_at, data.eaSeenAt),
    last_sync_at: stringValue(data.last_sync_at, data.lastSyncAt, snapshot?.updatedAt),
  };
}

function latestSnapshot(docs: QueryDocumentSnapshot<DocumentData>[]): DocumentData | undefined {
  if (!docs.length) return undefined;
  const getTime = (data: DocumentData) => {
    const value = data.updatedAt ?? data.timestamp ?? data.time ?? data.date;
    if (value && typeof value === 'object' && 'toMillis' in value && typeof value.toMillis === 'function') return value.toMillis();
    const n = numberValue(value);
    if (n !== null) return n < 100000000000 ? n * 1000 : n;
    const parsed = value ? new Date(String(value)).getTime() : 0;
    return Number.isFinite(parsed) ? parsed : 0;
  };
  return docs.map(d => d.data()).sort((a, b) => getTime(b) - getTime(a))[0];
}

function tradeFromData(
  id: string,
  data: DocumentData,
  account: Account,
  index: number,
  isOpenPosition = false,
): Trade {
  const rawDirection = (stringValue(data.type, data.direction, data.side) || 'BUY').toUpperCase();
  const direction = rawDirection === 'SELL' || rawDirection === 'SHORT' ? 'short' : 'long';
  const closePrice = numberValue(data.closePrice, data.close_price, data.exitPrice, data.exit_price);
  const closeTimeRaw = data.closeTime ?? data.close_time ?? data.closedAt ?? data.closeTimestamp;
  const pnl = numberValue(data.pnl, data.net_pnl, data.profit, data.netProfit) ?? 0;
  const isClosed = !isOpenPosition && (closePrice !== null || closeTimeRaw != null || data.status === 'closed');
  const openPrice = numberValue(data.openPrice, data.open_price, data.entryPrice, data.entry_price) ?? 0;
  const sl0 = numberValue(data.sl0, data.slO, data.initial_sl, data.initialSL);
  const tp0 = numberValue(data.tp0, data.tpO, data.initial_tp, data.initialTP);
  const slLive = numberValue(data.slLive, data.sl_live, data.final_sl, data.finalSL);
  const tpLive = numberValue(data.tpLive, data.tp_live, data.final_tp, data.finalTP);
  const opened = dateValue(data.openTime, data.open_time, data.openTimestamp, data.date, data.timestamp, data.createdAt);
  const closed = closeTimeRaw == null ? null : dateValue(closeTimeRaw);
  const posId = numberValue(data.posId, data.position_id, data.positionId, id);
  const r = numberValue(data.rr, data.r_multiple, data.realizedR);
  const symbol = stringValue(data.symbol, data.asset, data.instrument) || '—';
  const volume = numberValue(data.volume, data.lotSize, data.lots) ?? 0;
  const tradeId = docNumber(id, index + 1);

  return {
    id: tradeId,
    account_id: account.id,
    source: 'mt5',
    symbol,
    instrument: symbol,
    direction,
    status: isClosed ? 'closed' : 'open',
    volume,
    position_id: posId,
    open_time: opened,
    close_time: closed,
    entry_price: openPrice,
    exit_price: closePrice,
    initial_sl: sl0,
    initial_tp: tp0,
    final_sl: slLive,
    final_tp: tpLive,
    risk_sl: sl0,
    sl_source: stringValue(data.sl_source, data.slSource, data.slReason),
    sl_delay_seconds: numberValue(data.sl_delay_seconds, data.slDelaySeconds),
    close_reason: stringValue(data.close_reason, data.closeReason, data.reason),
    commission: numberValue(data.commission) ?? 0,
    swap: numberValue(data.swap) ?? 0,
    gross_pnl: numberValue(data.gross_pnl, data.grossPnl, pnl) ?? pnl,
    net_pnl: pnl,
    floating_pnl: isClosed ? null : numberValue(data.floating_pnl, data.floatingPnl),
    r_multiple: r,
    points: numberValue(data.points),
    mfe_points: numberValue(data.mfe_points, data.mfePoints),
    mae_points: numberValue(data.mae_points, data.maePoints),
    holding_seconds: numberValue(data.holding_seconds, data.holdingSeconds),
    session: stringValue(data.session),
    journal: {
      trade_id: tradeId,
      setup: stringValue(data.setup),
      emotions: Array.isArray(data.emotions) ? data.emotions.filter((v): v is string => typeof v === 'string') : [],
      mistakes: Array.isArray(data.mistakes) ? data.mistakes.filter((v): v is string => typeof v === 'string') : [],
      notes: stringValue(data.notes),
      rating: numberValue(data.rating),
      followed_plan: typeof data.followed_plan === 'boolean' ? data.followed_plan : null,
      ai_feedback: null,
      ai_feedback_at: null,
    },
    screenshot_count: 0,
    screenshots: [],
    account: { id: account.id, name: account.name, currency: account.currency },
    deals: [],
  };
}

/**
 * Read-only bridge to the existing DASTRADE Firestore layout:
 * users/{uid}/accounts/{login}/{trades,snapshots,ptrack}.
 * It never writes to Firestore and never changes EA documents.
 */
export async function getTradingData(uid: string): Promise<TradingData> {
  if (!uid) throw new Error('Utilisateur Firebase non connecté.');

  const accountsSnapshot = await getDocs(collection(db, 'users', uid, 'accounts'));
  const accounts: Account[] = [];
  const trades: Trade[] = [];

  await Promise.all(accountsSnapshot.docs.map(async (accountDoc, accountIndex) => {
    const accountPath = collection(db, 'users', uid, 'accounts', accountDoc.id, 'snapshots');
    const [snapshots, closedTrades, trackedPositions] = await Promise.all([
      getDocs(accountPath),
      getDocs(collection(db, 'users', uid, 'accounts', accountDoc.id, 'trades')),
      getDocs(collection(db, 'users', uid, 'accounts', accountDoc.id, 'ptrack')),
    ]);

    const account = accountFromData(accountDoc.id, accountDoc.data(), latestSnapshot(snapshots.docs), accountIndex);
    accounts.push(account);

    closedTrades.docs.forEach((tradeDoc, index) => {
      trades.push(tradeFromData(tradeDoc.id, tradeDoc.data(), account, index, false));
    });

    trackedPositions.docs.forEach((positionDoc, index) => {
      const positionData = positionDoc.data();
      const positionId = stringValue(positionData.posId, positionData.position_id, positionDoc.id);
      const alreadyPresent = trades.some(t => String(t.position_id) === positionId && t.account_id === account.id);
      if (!alreadyPresent) {
        trades.push(tradeFromData(positionDoc.id, positionData, account, closedTrades.size + index, true));
      }
    });
  }));

  trades.sort((a, b) => new Date(b.open_time).getTime() - new Date(a.open_time).getTime());
  accounts.sort((a, b) => a.name.localeCompare(b.name));
  return { accounts, trades };
}

export function summarizeTrades(trades: Trade[]) {
  const closed = trades.filter(t => t.status === 'closed');
  const wins = closed.filter(t => t.net_pnl > 0).length;
  const losses = closed.filter(t => t.net_pnl < 0).length;
  const netPnl = closed.reduce((sum, t) => sum + t.net_pnl, 0);
  const rTrades = closed.filter(t => t.r_multiple !== null);
  return {
    total_trades: closed.length,
    wins,
    losses,
    win_rate: closed.length ? (wins / closed.length) * 100 : 0,
    net_pnl: netPnl,
    avg_r: rTrades.length ? rTrades.reduce((sum, t) => sum + (t.r_multiple ?? 0), 0) / rTrades.length : 0,
  };
}
