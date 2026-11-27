import type {
  Account,
  Holding,
  MarketAsset,
  SpendingSlice,
  Transaction,
  TxCategory,
  TxMethod,
  TxStatus,
} from './types'

// ---- Transaction filtering / search / pagination ----------------------------

export type PeriodFilter = 'all' | '7d' | '30d' | '90d'

export interface TxFilters {
  query: string
  period: PeriodFilter
  category: TxCategory | ''
  accountId: string | ''
  method: TxMethod | ''
  status: TxStatus | ''
  /** 'in' | 'out' | '' */
  direction: 'in' | 'out' | ''
}

export const EMPTY_TX_FILTERS: TxFilters = {
  query: '',
  period: 'all',
  category: '',
  accountId: '',
  method: '',
  status: '',
  direction: '',
}

function withinPeriod(iso: string, period: PeriodFilter): boolean {
  if (period === 'all') return true
  const days = period === '7d' ? 7 : period === '30d' ? 30 : 90
  const cutoff = Date.now() - days * 86400000
  return new Date(iso).getTime() >= cutoff
}

export function filterTransactions(list: Transaction[], f: TxFilters): Transaction[] {
  const q = f.query.trim().toLowerCase()
  return list.filter((t) => {
    if (q && !(t.description.toLowerCase().includes(q) || t.counterparty.toLowerCase().includes(q))) return false
    if (!withinPeriod(t.date, f.period)) return false
    if (f.category && t.category !== f.category) return false
    if (f.accountId && t.accountId !== f.accountId) return false
    if (f.method && t.method !== f.method) return false
    if (f.status && t.status !== f.status) return false
    if (f.direction === 'in' && t.amount <= 0) return false
    if (f.direction === 'out' && t.amount >= 0) return false
    return true
  })
}

export function sortByDateDesc(list: Transaction[]): Transaction[] {
  return [...list].sort((a, b) => +new Date(b.date) - +new Date(a.date))
}

export function paginate<T>(list: T[], page: number, pageSize: number): T[] {
  const start = (page - 1) * pageSize
  return list.slice(start, start + pageSize)
}

// ---- Totals -----------------------------------------------------------------

function isSameMonth(iso: string): boolean {
  const d = new Date(iso)
  const now = new Date()
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
}

/** Sum of all fiat-BRL account balances + crypto portfolio value. */
export function totalBalance(accounts: Account[], holdings: Holding[]): number {
  const crypto = portfolioValue(holdings)
  return accounts.reduce((sum, a) => {
    if (a.type === 'crypto') return sum + crypto
    if (a.currency === 'USD') return sum + a.balance * 5.42 // mock FX
    return sum + a.balance
  }, 0)
}

export interface MonthFlow {
  income: number
  expense: number
  net: number
}

/** Income / expense totals for the current calendar month (completed only). */
export function monthFlow(transactions: Transaction[]): MonthFlow {
  let income = 0
  let expense = 0
  for (const t of transactions) {
    if (t.status !== 'completed') continue
    if (!isSameMonth(t.date)) continue
    if (t.amount > 0) income += t.amount
    else expense += Math.abs(t.amount)
  }
  return { income, expense, net: income - expense }
}

/** Spending grouped by category (outflows, current month, completed). */
export function spendingByCategory(transactions: Transaction[]): SpendingSlice[] {
  const map = new Map<TxCategory, number>()
  for (const t of transactions) {
    if (t.status !== 'completed') continue
    if (t.amount >= 0) continue
    if (!isSameMonth(t.date)) continue
    if (t.category === 'transfer' || t.category === 'investment') continue
    map.set(t.category, (map.get(t.category) ?? 0) + Math.abs(t.amount))
  }
  return [...map.entries()]
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount)
}

// ---- Portfolio --------------------------------------------------------------

/** Current market value of all holdings (BRL). */
export function portfolioValue(holdings: Holding[]): number {
  return holdings.reduce((sum, h) => sum + h.quantity * h.price, 0)
}

/** Total cost basis (BRL). */
export function portfolioCost(holdings: Holding[]): number {
  return holdings.reduce((sum, h) => sum + h.quantity * h.avgPrice, 0)
}

export interface PortfolioStats {
  value: number
  cost: number
  pnl: number
  pnlPercent: number
}

export function portfolioStats(holdings: Holding[]): PortfolioStats {
  const value = portfolioValue(holdings)
  const cost = portfolioCost(holdings)
  const pnl = value - cost
  return { value, cost, pnl, pnlPercent: cost === 0 ? 0 : (pnl / cost) * 100 }
}

export interface AllocationSlice {
  id: string
  label: string
  value: number
  percent: number
}

/** Allocation by holding (for the donut). */
export function portfolioAllocation(holdings: Holding[]): AllocationSlice[] {
  const total = portfolioValue(holdings)
  return holdings
    .map((h) => {
      const value = h.quantity * h.price
      return { id: h.id, label: h.symbol, value, percent: total === 0 ? 0 : (value / total) * 100 }
    })
    .sort((a, b) => b.value - a.value)
}

export function holdingValue(h: Holding): number {
  return h.quantity * h.price
}

export function holdingPnlPercent(h: Holding): number {
  if (h.avgPrice === 0) return 0
  return ((h.price - h.avgPrice) / h.avgPrice) * 100
}

// ---- Market movers ----------------------------------------------------------

export function topGainers(market: MarketAsset[], n = 3): MarketAsset[] {
  return [...market].sort((a, b) => b.change24h - a.change24h).slice(0, n)
}

export function topLosers(market: MarketAsset[], n = 3): MarketAsset[] {
  return [...market].sort((a, b) => a.change24h - b.change24h).slice(0, n)
}
