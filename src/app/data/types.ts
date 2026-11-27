// Domain model for the Fintech / digital-bank + crypto template. Human-readable
// labels render via i18n keys (account types, categories, statuses); raw values
// (names, numbers, amounts) live in the mock data and stores directly.

export type Currency = 'BRL' | 'USD' | 'BTC' | 'ETH' | 'SOL' | 'USDT'

export type AccountType = 'checking' | 'savings' | 'crypto'

export interface Account {
  id: string
  type: AccountType
  /** display name, e.g. "Conta Corrente" */
  name: string
  /** masked account/agency or wallet address */
  number: string
  balance: number
  currency: Currency
  /** hex accent used for cards / chips */
  color: string
}

export type CardBrand = 'visa' | 'mastercard' | 'elo'
export type CardKind = 'physical' | 'virtual'
export type CardStatus = 'active' | 'locked'

export interface Card {
  id: string
  kind: CardKind
  brand: CardBrand
  /** holder name as printed */
  holder: string
  /** last 4 digits */
  last4: string
  /** MM/YY */
  expiry: string
  limit: number
  /** current statement / invoice amount */
  invoice: number
  status: CardStatus
  /** tailwind gradient classes for the visual */
  gradient: string
  accountId: string
}

export type TxCategory =
  | 'income'
  | 'transfer'
  | 'food'
  | 'shopping'
  | 'transport'
  | 'housing'
  | 'health'
  | 'leisure'
  | 'investment'
  | 'crypto'
  | 'bills'

export type TxMethod = 'pix' | 'ted' | 'boleto' | 'card' | 'crypto'
export type TxStatus = 'completed' | 'pending' | 'failed'

export interface Transaction {
  id: string
  description: string
  category: TxCategory
  /** signed amount: positive = inflow, negative = outflow */
  amount: number
  currency: Currency
  /** ISO date/time */
  date: string
  status: TxStatus
  method: TxMethod
  accountId: string
  /** counterparty name (payer/payee) */
  counterparty: string
}

export type BeneficiaryKind = 'pix' | 'bank' | 'crypto'

export interface Beneficiary {
  id: string
  name: string
  kind: BeneficiaryKind
  /** bank name or "Carteira" */
  bank: string
  /** pix key, masked account or wallet address */
  key: string
  /** optional asset symbol for crypto beneficiaries */
  asset?: Currency
}

export type AssetClass = 'stock' | 'crypto' | 'fund'

export interface Holding {
  id: string
  symbol: string
  name: string
  assetClass: AssetClass
  quantity: number
  /** average buy price in BRL */
  avgPrice: number
  /** current price in BRL */
  price: number
  /** 24h variation percent */
  change24h: number
}

export interface MarketAsset {
  id: string
  symbol: string
  name: string
  /** current price in BRL */
  price: number
  /** 24h variation percent */
  change24h: number
  /** market cap in BRL */
  marketCap: number
  /** mini sparkline series (last ~24 points) */
  sparkline: number[]
}

export interface SeriesPoint {
  /** ISO date */
  date: string
  value: number
}

/** Time series of net worth keyed by period. */
export interface NetWorthSeries {
  week: SeriesPoint[]
  month: SeriesPoint[]
  year: SeriesPoint[]
}

export interface SpendingSlice {
  category: TxCategory
  amount: number
}

// ---- Transfer wizard --------------------------------------------------------

export type TransferType = 'pix' | 'ted' | 'boleto' | 'crypto'

export interface TransferDraft {
  /** wizard step 0..3 (type, destination, amount, review) */
  step: number
  type: TransferType | null
  beneficiaryId: string | null
  /** free-typed key/boleto code when no saved beneficiary */
  manualKey: string
  fromAccountId: string
  amount: number
  description: string
  /** asset symbol for crypto transfers */
  asset: Currency | null
}
