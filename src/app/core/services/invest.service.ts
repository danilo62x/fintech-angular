import { Injectable, effect, signal } from '@angular/core';
import { HOLDINGS, MARKET } from '@app/data/mock';
import type { Holding, MarketAsset } from '@app/data/types';

const STORAGE_KEY = 'fin-invest';

function loadHoldings(): Holding[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { state?: { holdings?: Holding[] }; holdings?: Holding[] };
      return parsed.state?.holdings ?? parsed.holdings ?? HOLDINGS;
    }
  } catch {}
  return HOLDINGS;
}

let seq = 0;

@Injectable({ providedIn: 'root' })
export class InvestService {
  readonly holdings = signal<Holding[]>(loadHoldings());
  readonly market = signal<MarketAsset[]>(MARKET);

  constructor() {
    effect(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ holdings: this.holdings() }));
      } catch {}
    });
  }

  /** Buy `amountBrl` worth of a market asset (creates/updates a holding). */
  buy(marketId: string, amountBrl: number): boolean {
    const asset = this.market().find((m) => m.id === marketId);
    if (!asset || amountBrl <= 0) return false;
    const qty = amountBrl / asset.price;
    const existing = this.holdings().find((h) => h.symbol === asset.symbol);
    if (existing) {
      const totalCost = existing.quantity * existing.avgPrice + amountBrl;
      const totalQty = existing.quantity + qty;
      this.holdings.update((arr) =>
        arr.map((h) =>
          h.id === existing.id
            ? { ...h, quantity: totalQty, avgPrice: totalCost / totalQty, price: asset.price }
            : h
        )
      );
    } else {
      this.holdings.update((arr) => [
        ...arr,
        {
          id: `h-${asset.symbol.toLowerCase()}-${++seq}`,
          symbol: asset.symbol,
          name: asset.name,
          assetClass: 'crypto',
          quantity: qty,
          avgPrice: asset.price,
          price: asset.price,
          change24h: asset.change24h,
        },
      ]);
    }
    return true;
  }

  /** Sell `quantity` units of a holding. */
  sell(holdingId: string, quantity: number): boolean {
    const h = this.holdings().find((x) => x.id === holdingId);
    if (!h || quantity <= 0 || quantity > h.quantity) return false;
    const remaining = h.quantity - quantity;
    if (remaining <= 0.0000001) {
      this.holdings.update((arr) => arr.filter((x) => x.id !== holdingId));
    } else {
      this.holdings.update((arr) =>
        arr.map((x) => (x.id === holdingId ? { ...x, quantity: remaining } : x))
      );
    }
    return true;
  }

  reset() {
    this.holdings.set(HOLDINGS);
    this.market.set(MARKET);
  }
}
