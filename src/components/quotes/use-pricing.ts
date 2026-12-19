"use client";
import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import type { PricingMode } from "@/lib/quote-calc";

export interface PriceItem { id: string; type_key: string; label: string; pricing_mode: PricingMode; base_price: number; cushion_price: number; notes: string | null; sort_order: number; is_active: boolean }
export interface QuoteSettings { travel_included_km: number; travel_price_per_km: number; minimum_visit: number; quote_validity_days: number; business_name: string | null; business_phone: string | null; business_document: string | null; footer_text: string | null }
export interface UpholsteryType { key: string; label: string; sort_order: number }

/** Carrega (e inicializa na primeira vez) a tabela de preços e as regras do usuário. */
export function usePricing() {
  const [items, setItems] = useState<PriceItem[]>([]);
  const [settings, setSettings] = useState<QuoteSettings | null>(null);
  const [types, setTypes] = useState<UpholsteryType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    const init = await supabase.rpc("init_user_pricing");
    if (init.error) { setError(friendlyError(init.error)); setLoading(false); return; }
    const [p, s, t] = await Promise.all([
      supabase.from("user_pricing").select("*").order("sort_order"),
      supabase.from("user_quote_settings").select("*").maybeSingle(),
      supabase.from("upholstery_types").select("*").eq("is_active", true).order("sort_order"),
    ]);
    const err = p.error || s.error || t.error;
    if (err) setError(friendlyError(err));
    setItems(((p.data as PriceItem[]) ?? []).map((i) => ({ ...i, base_price: Number(i.base_price), cushion_price: Number(i.cushion_price) })));
    setSettings(s.data ? { ...(s.data as QuoteSettings), travel_included_km: Number(s.data.travel_included_km), travel_price_per_km: Number(s.data.travel_price_per_km), minimum_visit: Number(s.data.minimum_visit) } : null);
    setTypes((t.data as UpholsteryType[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  return { items, setItems, settings, setSettings, types, loading, error, reload: load };
}
