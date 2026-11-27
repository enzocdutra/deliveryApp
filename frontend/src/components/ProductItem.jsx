import { useState } from 'react';
import { ImageOff, ShoppingCart } from 'lucide-react';
import { ProductPrice, PromotionBadge } from './ProductPrice';
import { displayPricing } from '../lib/pricing';

function ProductImage({ src, alt, className }) {
  const [failedSrc, setFailedSrc] = useState(null);
  if (!src || src === failedSrc) {
    return (
      <span className="grid h-full w-full place-items-center bg-stone-200 text-stone-500" aria-hidden="true">
        <ImageOff size={28} />
      </span>
    );
  }
  return <img src={src} alt={alt} width="400" height="300" loading="lazy" decoding="async"
    className={className} onError={() => setFailedSrc(src)} />;
}

export default function ProductItem({ product, onSelect, storeOpen = true, campaign }) {
  const pricing = displayPricing(product, campaign);
  return (
    <article className="store-product flex h-full flex-col overflow-hidden rounded-xl border border-stone-200 bg-white">
      <div className="relative aspect-[4/3] overflow-hidden bg-stone-200">
        <ProductImage
          src={product.imagem}
          alt=""
          className="store-product-image h-full w-full object-cover"
        />
        {pricing.promotionId && <div className="absolute left-3 top-3"><PromotionBadge pricing={pricing} /></div>}
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex-1">
          <h3 className="break-words text-lg font-extrabold leading-tight text-stone-950">{product.nome}</h3>
          {product.descricao && <p className="mt-2 line-clamp-3 text-sm leading-6 text-stone-600">{product.descricao}</p>}
        </div>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
          <ProductPrice pricing={pricing} className="store-product-price text-stone-950" />
          <button type="button" onClick={() => onSelect(product)}
            aria-label={`${storeOpen ? 'Escolher' : 'Ver'} ${product.nome}`}
            className="store-action inline-flex min-h-11 items-center gap-2 rounded-lg bg-red-700 px-3 text-sm font-bold text-white hover:bg-red-800">
            <ShoppingCart size={16} aria-hidden="true" />
            {storeOpen ? 'Escolher' : 'Detalhes'}
          </button>
        </div>
      </div>
    </article>
  );
}
