"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useCart, lineKey } from "@/lib/cart-context";
import { SHIPPING, INSTAGRAM_HANDLE } from "@/lib/products";
import { TEASER_MODE, isDropped } from "@/lib/drop";

type ShippingMethod = "relay" | "pickup";

export default function CommandePage() {
  const { lines, subtotal, itemCount, clear } = useCart();
  const [method, setMethod] = useState<ShippingMethod>("relay");
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [orderTotal, setOrderTotal] = useState(0);
  const [form, setForm] = useState({
    name: "",
    email: "",
    address: "",
    city: "",
    zip: "",
    relayPoint: "",
    instagram: "",
  });

  const shippingCost = useMemo(() => {
    if (method === "pickup") return 0;
    return itemCount > 1 ? SHIPPING.relay.priceForMore : SHIPPING.relay.priceForOne;
  }, [method, itemCount]);

  const total = subtotal + shippingCost;

  // Avant le 15 août : pas de commande possible.
  const locked = TEASER_MODE && !isDropped();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    setOrderError(null);
    try {
      const res = await fetch("/api/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: lines.map((l) => ({
            slug: l.productSlug,
            size: l.size,
            quantity: l.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setOrderError(
          data?.error ??
            "Une taille vient de partir. Mets à jour ton panier puis réessaie."
        );
        setPending(false);
        return;
      }
      // stock décrémenté côté serveur : on vide le panier et on confirme
      setOrderTotal(total);
      clear();
      setSubmitted(true);
    } catch {
      setOrderError("Connexion impossible. Réessaie dans un instant.");
      setPending(false);
    }
  }

  if (itemCount === 0 && !submitted) {
    return (
      <div className="mx-auto max-w-xl px-5 py-32 text-center">
        <h1 className="font-display text-4xl text-[var(--color-bone)] mb-4">Panier vide</h1>
        <p className="font-mono text-sm text-[var(--color-bone-dim)] mb-9">
          Ajoute un t-shirt avant de passer commande.
        </p>
        <Link
          href="/#produits"
          className="inline-block bg-[var(--color-blood)] text-[var(--color-bone)] px-8 py-4 font-mono text-xs uppercase tracking-[0.2em] hover:bg-[var(--color-bone)] hover:text-[var(--color-void)] transition-colors"
        >
          Voir les t-shirts
        </Link>
      </div>
    );
  }

  if (locked) {
    return (
      <div className="mx-auto max-w-lg px-5 sm:px-8 py-28 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-[var(--color-blood)] mb-4">
          Drop 01 — 15 août
        </p>
        <h1 className="font-display text-4xl sm:text-5xl text-[var(--color-bone)] mb-5">
          Pas encore
        </h1>
        <p className="text-[var(--color-bone-dim)] text-sm leading-relaxed mb-9">
          La boutique ouvre le 15 août. Garde ton panier de côté&nbsp;: tu
          pourras valider ta commande dès l&apos;ouverture.
        </p>
        <Link
          href="/"
          className="inline-block bg-[var(--color-blood)] text-[var(--color-bone)] px-8 py-4 font-mono text-xs uppercase tracking-[0.2em] hover:bg-[var(--color-bone)] hover:text-[var(--color-void)] transition-colors"
        >
          Voir le compte à rebours
        </Link>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-xl px-5 py-32 text-center">
        <div className="w-14 h-14 rounded-full bg-[var(--color-blood)]/15 flex items-center justify-center mx-auto mb-7">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--color-blood)" strokeWidth="2.5">
            <path d="M20 6L9 17l-5-5" />
          </svg>
        </div>
        <h1 className="font-display text-4xl text-[var(--color-bone)] mb-5">
          Commande enregistrée
        </h1>
        <p className="font-mono text-sm text-[var(--color-bone-dim)] leading-relaxed mb-3">
          Merci{form.name ? ` ${form.name}` : ""} — total{" "}
          <span className="text-[var(--color-bone)]">{orderTotal.toFixed(2)} €</span>
        </p>
        {method === "pickup" ? (
          <p className="font-mono text-sm text-[var(--color-bone-dim)] leading-relaxed mb-9">
            Pour le retrait à Saint-Denis-d&apos;Oléron, écris-nous sur
            Instagram <span className="text-[var(--color-bone)]">{INSTAGRAM_HANDLE}</span>{" "}
            pour fixer le rendez-vous.
          </p>
        ) : (
          <p className="font-mono text-sm text-[var(--color-bone-dim)] leading-relaxed mb-9">
            On revient vers toi très vite pour le paiement et l&apos;envoi
            de ton colis en point relais.
          </p>
        )}
        <Link
          href="/"
          className="inline-block border border-[var(--color-bone)]/20 px-8 py-4 font-mono text-xs uppercase tracking-[0.2em] text-[var(--color-bone)] hover:border-[var(--color-blood)] hover:text-[var(--color-blood)] transition-colors"
        >
          Retour à la boutique
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8 py-12 sm:py-16">
      <h1 className="font-display text-4xl sm:text-5xl text-[var(--color-bone)] mb-12">
        Commande
      </h1>

      <div className="grid lg:grid-cols-[1.2fr_1fr] gap-14">
        <form onSubmit={handleSubmit} className="space-y-11">
          <fieldset>
            <legend className="font-mono text-[11px] uppercase tracking-wide text-[var(--color-bone-dim)] mb-4">
              Mode de réception
            </legend>
            <div className="space-y-3">
              <label
                className={`flex items-start gap-3 border p-4 cursor-pointer transition-colors ${
                  method === "relay"
                    ? "border-[var(--color-blood)] bg-[var(--color-blood)]/[0.06]"
                    : "border-[var(--color-bone)]/15"
                }`}
              >
                <input
                  type="radio"
                  name="method"
                  checked={method === "relay"}
                  onChange={() => setMethod("relay")}
                  className="mt-1 accent-[var(--color-blood)]"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[var(--color-bone)]">{SHIPPING.relay.label}</span>
                    <span className="font-mono text-sm text-[var(--color-bone)]">
                      {(itemCount > 1
                        ? SHIPPING.relay.priceForMore
                        : SHIPPING.relay.priceForOne
                      ).toFixed(2)}{" "}
                      €
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-[var(--color-bone-dim)] mt-1.5">
                    {SHIPPING.relay.description}
                  </p>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 border p-4 cursor-pointer transition-colors ${
                  method === "pickup"
                    ? "border-[var(--color-blood)] bg-[var(--color-blood)]/[0.06]"
                    : "border-[var(--color-bone)]/15"
                }`}
              >
                <input
                  type="radio"
                  name="method"
                  checked={method === "pickup"}
                  onChange={() => setMethod("pickup")}
                  className="mt-1 accent-[var(--color-blood)]"
                />
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-[var(--color-bone)]">{SHIPPING.pickup.label}</span>
                    <span className="font-mono text-sm text-[var(--color-bone)]">Gratuit</span>
                  </div>
                  <p className="font-mono text-[11px] text-[var(--color-bone-dim)] mt-1.5">
                    {SHIPPING.pickup.description}
                  </p>
                </div>
              </label>
            </div>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="font-mono text-[11px] uppercase tracking-wide text-[var(--color-bone-dim)] mb-1">
              Coordonnées
            </legend>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field
                label="Nom complet"
                required
                value={form.name}
                onChange={(v) => setForm((f) => ({ ...f, name: v }))}
              />
              <Field
                label="Email"
                type="email"
                required
                value={form.email}
                onChange={(v) => setForm((f) => ({ ...f, email: v }))}
              />
            </div>

            {method === "relay" ? (
              <>
                <Field
                  label="Adresse"
                  required
                  value={form.address}
                  onChange={(v) => setForm((f) => ({ ...f, address: v }))}
                />
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field
                    label="Ville"
                    required
                    value={form.city}
                    onChange={(v) => setForm((f) => ({ ...f, city: v }))}
                  />
                  <Field
                    label="Code postal"
                    required
                    value={form.zip}
                    onChange={(v) => setForm((f) => ({ ...f, zip: v }))}
                  />
                </div>
                <Field
                  label="Point relais souhaité"
                  value={form.relayPoint}
                  onChange={(v) => setForm((f) => ({ ...f, relayPoint: v }))}
                  placeholder="Optionnel"
                />
              </>
            ) : (
              <Field
                label="Pseudo Instagram"
                required
                value={form.instagram}
                onChange={(v) => setForm((f) => ({ ...f, instagram: v }))}
                placeholder="@tonpseudo"
              />
            )}
          </fieldset>

          <div className="border border-[var(--color-bone)]/10 bg-[var(--color-void-2)] p-4 font-mono text-[11px] text-[var(--color-bone-dim)] leading-relaxed">
            Le paiement par carte (Stripe) sera activé dès validation du
            compte marchand. En attendant, la commande est enregistrée et
            le paiement se fait par lien sécurisé envoyé en message.
          </div>

          {orderError && (
            <div className="border border-[var(--color-blood)]/40 bg-[var(--color-blood)]/[0.08] p-4 font-mono text-[11px] text-[var(--color-blood)] leading-relaxed">
              {orderError}
            </div>
          )}

          <button
            type="submit"
            disabled={pending}
            className="w-full bg-[var(--color-blood)] text-[var(--color-bone)] py-4 font-mono text-xs uppercase tracking-[0.2em] hover:bg-[var(--color-bone)] hover:text-[var(--color-void)] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {pending ? "Traitement…" : `Valider — ${total.toFixed(2)} €`}
          </button>
        </form>

        <div className="lg:pl-4">
          <div className="border border-[var(--color-bone)]/10 p-6 sticky top-24">
            <h2 className="font-display text-xl text-[var(--color-bone)] mb-6">Récap</h2>
            <div className="space-y-4 mb-6">
              {lines.map((l) => (
                <div key={lineKey(l)} className="flex gap-3">
                  <div className="relative w-14 h-16 shrink-0 overflow-hidden bg-[var(--color-void-2)]">
                    <Image src={l.image} alt={l.productName} fill sizes="56px" className="object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-[var(--color-bone)] leading-tight">{l.productName}</p>
                    <p className="font-mono text-[10px] text-[var(--color-bone-dim)] mt-1">
                      {l.variantName} · {l.size} · x{l.quantity}
                    </p>
                  </div>
                  <span className="font-mono text-sm text-[var(--color-bone)]">
                    {(l.price * l.quantity).toFixed(2)} €
                  </span>
                </div>
              ))}
            </div>
            <div className="border-t border-[var(--color-bone)]/10 pt-4 space-y-2 font-mono text-xs">
              <div className="flex justify-between text-[var(--color-bone-dim)]">
                <span>Sous-total</span>
                <span>{subtotal.toFixed(2)} €</span>
              </div>
              <div className="flex justify-between text-[var(--color-bone-dim)]">
                <span>Livraison</span>
                <span>{shippingCost === 0 ? "Gratuit" : `${shippingCost.toFixed(2)} €`}</span>
              </div>
              <div className="flex justify-between text-sm text-[var(--color-bone)] pt-3 border-t border-[var(--color-bone)]/10 mt-3">
                <span>Total</span>
                <span>{total.toFixed(2)} €</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required = false,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="font-mono text-[10px] uppercase tracking-wide text-[var(--color-bone-dim)] mb-2 block">
        {label} {required && <span className="text-[var(--color-blood)]">*</span>}
      </span>
      <input
        type={type}
        required={required}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full border border-[var(--color-bone)]/20 px-3.5 py-2.5 text-sm bg-[var(--color-void-2)] text-[var(--color-bone)] placeholder:text-[var(--color-bone-dim)]/50 focus:border-[var(--color-blood)] outline-none transition-colors"
      />
    </label>
  );
}
