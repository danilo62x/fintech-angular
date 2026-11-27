import { Injectable, effect, signal } from '@angular/core';
import { ACCOUNTS, BENEFICIARIES, CARDS, TRANSACTIONS } from '@app/data/mock';
import type {
  Account,
  Beneficiary,
  Card,
  Transaction,
  TransferDraft,
  TransferType,
  TxCategory,
  TxMethod,
} from '@app/data/types';

const STORAGE_KEY = 'fin-bank';

const emptyDraft = (fromAccountId: string): TransferDraft => ({
  step: 0,
  type: null,
  beneficiaryId: null,
  manualKey: '',
  fromAccountId,
  amount: 0,
  description: '',
  asset: null,
});

const METHOD_BY_TYPE: Record<TransferType, TxMethod> = {
  pix: 'pix',
  ted: 'ted',
  boleto: 'boleto',
  crypto: 'crypto',
};

interface Persisted {
  accounts: Account[];
  cards: Card[];
  transactions: Transaction[];
  beneficiaries: Beneficiary[];
  draft: TransferDraft;
  lastReceiptId: string | null;
}

function load(): Persisted {
  const fallback: Persisted = {
    accounts: ACCOUNTS,
    cards: CARDS,
    transactions: TRANSACTIONS,
    beneficiaries: BENEFICIARIES,
    draft: emptyDraft('acc-checking'),
    lastReceiptId: null,
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { state?: Partial<Persisted> } & Partial<Persisted>;
      const s = parsed.state ?? parsed;
      return { ...fallback, ...s };
    }
  } catch {}
  return fallback;
}

let seq = 0;
const nextId = (p: string) => `${p}-${Date.now()}-${++seq}`;

@Injectable({ providedIn: 'root' })
export class BankService {
  private initial = load();

  readonly accounts = signal<Account[]>(this.initial.accounts);
  readonly cards = signal<Card[]>(this.initial.cards);
  readonly transactions = signal<Transaction[]>(this.initial.transactions);
  readonly beneficiaries = signal<Beneficiary[]>(this.initial.beneficiaries);
  /** persisted in-progress transfer */
  readonly draft = signal<TransferDraft>(this.initial.draft);
  /** id of the last completed transfer (for the receipt) */
  readonly lastReceiptId = signal<string | null>(this.initial.lastReceiptId);

  constructor() {
    effect(() => {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            accounts: this.accounts(),
            cards: this.cards(),
            transactions: this.transactions(),
            beneficiaries: this.beneficiaries(),
            draft: this.draft(),
            lastReceiptId: this.lastReceiptId(),
          })
        );
      } catch {}
    });
  }

  // ---- accounts ----
  deposit(accountId: string, amount: number, description = 'Depósito') {
    if (amount <= 0) return;
    this.accounts.update((arr) =>
      arr.map((a) => (a.id === accountId ? { ...a, balance: a.balance + amount } : a))
    );
    this.addTransaction({
      description,
      category: 'income',
      amount,
      currency: this.accounts().find((a) => a.id === accountId)?.currency ?? 'BRL',
      date: new Date().toISOString(),
      status: 'completed',
      method: 'ted',
      accountId,
      counterparty: 'Depósito',
    });
  }

  withdraw(accountId: string, amount: number, description = 'Saque'): boolean {
    const acc = this.accounts().find((a) => a.id === accountId);
    if (!acc || amount <= 0 || amount > acc.balance) return false;
    this.accounts.update((arr) =>
      arr.map((a) => (a.id === accountId ? { ...a, balance: a.balance - amount } : a))
    );
    this.addTransaction({
      description,
      category: 'transfer',
      amount: -amount,
      currency: acc.currency,
      date: new Date().toISOString(),
      status: 'completed',
      method: 'ted',
      accountId,
      counterparty: 'Saque',
    });
    return true;
  }

  // ---- cards ----
  toggleCardLock(cardId: string) {
    this.cards.update((arr) =>
      arr.map((c) =>
        c.id === cardId ? { ...c, status: c.status === 'active' ? 'locked' : 'active' } : c
      )
    );
  }

  createVirtualCard(accountId: string): Card {
    const last4 = String(Math.floor(1000 + Math.random() * 9000));
    const card: Card = {
      id: nextId('card'),
      kind: 'virtual',
      brand: 'mastercard',
      holder: 'CLIENTE BANCO',
      last4,
      expiry: '12/30',
      limit: 3000,
      invoice: 0,
      status: 'active',
      gradient: 'from-indigo-600 via-purple-600 to-fuchsia-600',
      accountId,
    };
    this.cards.update((arr) => [...arr, card]);
    return card;
  }

  // ---- beneficiaries ----
  addBeneficiary(b: Omit<Beneficiary, 'id'>): Beneficiary {
    const beneficiary: Beneficiary = { ...b, id: nextId('ben') };
    this.beneficiaries.update((arr) => [beneficiary, ...arr]);
    return beneficiary;
  }

  // ---- transactions ----
  addTransaction(t: Omit<Transaction, 'id'>): Transaction {
    const transaction: Transaction = { ...t, id: nextId('tx') };
    this.transactions.update((arr) => [transaction, ...arr]);
    return transaction;
  }

  // ---- transfer wizard ----
  setDraft(patch: Partial<TransferDraft>) {
    this.draft.update((d) => ({ ...d, ...patch }));
  }

  resetDraft() {
    this.draft.set(emptyDraft(this.draft().fromAccountId));
    this.lastReceiptId.set(null);
  }

  confirmTransfer(): Transaction | null {
    const d = this.draft();
    if (!d.type || d.amount <= 0) return null;
    const acc = this.accounts().find((a) => a.id === d.fromAccountId);
    if (!acc) return null;

    const beneficiary = this.beneficiaries().find((b) => b.id === d.beneficiaryId);
    const counterparty = beneficiary?.name || d.manualKey || 'Destinatário';
    const category: TxCategory = d.type === 'crypto' ? 'crypto' : 'transfer';

    // debit the source account
    this.accounts.update((arr) =>
      arr.map((a) => (a.id === d.fromAccountId ? { ...a, balance: a.balance - d.amount } : a))
    );

    const transaction = this.addTransaction({
      description: d.description || `${d.type.toUpperCase()} para ${counterparty}`,
      category,
      amount: -d.amount,
      currency: acc.currency,
      date: new Date().toISOString(),
      status: 'completed',
      method: METHOD_BY_TYPE[d.type],
      accountId: d.fromAccountId,
      counterparty,
    });

    this.lastReceiptId.set(transaction.id);
    return transaction;
  }

  reset() {
    this.accounts.set(ACCOUNTS);
    this.cards.set(CARDS);
    this.transactions.set(TRANSACTIONS);
    this.beneficiaries.set(BENEFICIARIES);
    this.draft.set(emptyDraft('acc-checking'));
    this.lastReceiptId.set(null);
  }
}
