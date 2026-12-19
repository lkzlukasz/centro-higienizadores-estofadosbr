export interface ProductCategory { id: string; name: string; slug: string; sort_order: number }
export interface Product {
  id: string; category_id: string | null; name: string; description: string | null; image_url: string | null;
  price: number | null; price_note: string | null; store_name: string | null; external_url: string;
  is_affiliate: boolean; is_featured: boolean; is_active: boolean; sort_order: number; click_count: number;
}

/** Aceita apenas links http(s) para lojas externas. */
export function isValidExternalUrl(url: string) {
  try { const u = new URL(url); return u.protocol === "https:" || u.protocol === "http:"; } catch { return false; }
}
