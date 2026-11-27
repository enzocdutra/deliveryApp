import { money, percent } from '../lib/pricing';

export function PromotionBadge({ pricing }) {
  if (!pricing.promotionId) return null;
  const amount = percent(pricing.discountBps);
  return (
    <span className="inline-flex min-h-6 items-center rounded-md bg-red-700 px-2 py-0.5 text-xs font-bold text-white">
      <span aria-hidden="true">−{amount}</span>
      <span className="sr-only">{amount} de desconto Black Friday</span>
    </span>
  );
}

export function ProductPrice({ pricing, className = '', showBadge = false }) {
  if (pricing.finalCents === null) return <p>Preço indisponível</p>;
  return (
    <div className={className}>
      {pricing.promotionId && (
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <span>De <del>{money(pricing.originalCents)}</del></span>
          {showBadge && <PromotionBadge pricing={pricing} />}
        </p>
      )}
      <p className="text-2xl font-black tabular-nums">
        {pricing.promotionId && <span className="sr-only">Por </span>}
        {money(pricing.finalCents)}
      </p>
    </div>
  );
}

