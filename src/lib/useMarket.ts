import { useState, useEffect } from 'react';

export interface MarketInfo {
  userCity: string;
  userState: string;
  marketCity: string;       // largest/closest hub city within 70mi
  marketLabel: string;      // e.g. "Salt Lake City, UT"
  isServed: boolean;
  distanceMiles: number;
  isLoading: boolean;
}

const DEFAULT_MARKET: MarketInfo = {
  userCity: '',
  userState: '',
  marketCity: 'Your City',
  marketLabel: 'Your Market',
  isServed: false,
  distanceMiles: 0,
  isLoading: false
};

export function useMarket(sellerZip: string): MarketInfo {
  const [market, setMarket] = useState<MarketInfo>(DEFAULT_MARKET);

  useEffect(() => {
    const zip = sellerZip?.trim();
    if (!zip || zip.length < 5) {
      setMarket(DEFAULT_MARKET);
      return;
    }

    let cancelled = false;
    setMarket((prev) => ({ ...prev, isLoading: true }));

    fetch(`/api/market/detect?zip=${encodeURIComponent(zip)}`)
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (data?.userCity) {
          setMarket({
            userCity: data.userCity,
            userState: data.userState,
            marketCity: data.marketCity,
            marketLabel: data.marketLabel,
            isServed: data.isServed,
            distanceMiles: data.distanceMiles,
            isLoading: false
          });
        } else {
          setMarket(DEFAULT_MARKET);
        }
      })
      .catch(() => {
        if (!cancelled) setMarket(DEFAULT_MARKET);
      });

    return () => { cancelled = true; };
  }, [sellerZip]);

  return market;
}
