"use client";

import { useId, useSyncExternalStore } from "react";
import { formatAmount } from "./property-api";
import type { OperationType, PropertyCurrency } from "./operation";

const preferenceKey = "habita:precio-moneda";

function preferredCurrency(): PropertyCurrency {
  try {
    return localStorage.getItem(preferenceKey) === "BOB" ? "BOB" : "USD";
  } catch {
    return "USD";
  }
}

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  window.addEventListener(preferenceKey, listener);
  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(preferenceKey, listener);
  };
}

let currentPreference: PropertyCurrency | undefined;

function useCurrencyPreference() {
  return useSyncExternalStore<PropertyCurrency>(subscribe, () => currentPreference ?? preferredCurrency(), () => "USD");
}

export function CurrencyPreference() {
  const id = useId();
  const currency = useCurrencyPreference();
  return (
    <div className="field currency-preference">
      <label htmlFor={id}>Moneda principal</label>
      <select id={id} value={currency} onChange={(event) => {
        const currency = event.target.value === "BOB" ? "BOB" : "USD";
        try {
          localStorage.setItem(preferenceKey, currency);
          currentPreference = undefined;
        } catch {
          currentPreference = currency;
        }
        window.dispatchEvent(new Event(preferenceKey));
      }}>
        <option value="USD">USD · Dólares</option>
        <option value="BOB">BOB · Bolivianos</option>
      </select>
    </div>
  );
}

export function PropertyPrices({ priceUsd, priceBob, operationType }: {
  priceUsd: string; priceBob: string; operationType: OperationType;
}) {
  const currency = useCurrencyPreference();
  const period = operationType === "RENT" ? " / mes" : "";
  const amounts = { USD: Number(priceUsd), BOB: Number(priceBob) };
  const secondary = currency === "USD" ? "BOB" : "USD";

  return (
    <div className="prices">
      <strong>{currency} {formatAmount.format(amounts[currency])}{period}</strong>
      <span>{secondary} {formatAmount.format(amounts[secondary])}{period}</span>
    </div>
  );
}
