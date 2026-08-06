import { NextResponse } from "next/server";
import { commitOrder, OrderItem } from "@/lib/stock-store";
import { SIZES } from "@/lib/products";
import { TEASER_MODE, isDropped } from "@/lib/drop";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// POST /api/order  { items: [{ slug, size, quantity }] }
// Valide puis SOUSTRAIT le stock. Renvoie le stock à jour, ou une erreur.
export async function POST(req: Request) {
  // Tant que le drop n'est pas ouvert, aucune commande n'est acceptée.
  if (TEASER_MODE && !isDropped()) {
    return NextResponse.json(
      { ok: false, error: "La boutique ouvre le 15 août." },
      { status: 403 }
    );
  }

  let body: { items?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Requête invalide." }, { status: 400 });
  }

  const raw = Array.isArray(body.items) ? body.items : [];
  const items: OrderItem[] = [];
  for (const r of raw) {
    const o = r as Partial<OrderItem>;
    if (
      typeof o.slug === "string" &&
      typeof o.size === "string" &&
      SIZES.includes(o.size as OrderItem["size"]) &&
      typeof o.quantity === "number" &&
      o.quantity > 0
    ) {
      items.push({ slug: o.slug, size: o.size as OrderItem["size"], quantity: Math.floor(o.quantity) });
    }
  }

  if (items.length === 0) {
    return NextResponse.json({ ok: false, error: "Panier vide." }, { status: 400 });
  }

  const result = await commitOrder(items);
  return NextResponse.json(result, { status: result.ok ? 200 : 409 });
}
