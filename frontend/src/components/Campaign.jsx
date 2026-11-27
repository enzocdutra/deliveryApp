import { useState } from 'react';
import { Link } from 'react-router-dom';
import { campaignBannerUrl } from '../services/Services';
import { percent } from '../lib/pricing';

export function CampaignStrip({ campaign, waiting }) {
  if (!campaign && !waiting) return null;
  return (
    <div className="min-h-10 grid place-items-center bg-red-950 px-4 py-2 text-center text-sm leading-snug text-white">
      {campaign && (
        <p><strong>{campaign.name.toLocaleUpperCase('pt-BR')} • {percent(campaign.discountBps)} OFF</strong> em todo o site, exceto bebidas.</p>
      )}
    </div>
  );
}

export function CampaignBanner({ campaign, onFailure }) {
  const [useMobile, setUseMobile] = useState(true);
  const { bannerDesktop, bannerMobile } = campaign;
  const fallbackSize = bannerDesktop ? 'desktop' : 'mobile';
  const image = bannerDesktop || bannerMobile;
  return (
    <Link to="/#ofertas" className="block rounded-xl text-center text-white">
      <picture className="block overflow-hidden rounded-xl bg-stone-950">
        {bannerDesktop && bannerMobile && useMobile && (
          <source
            media="(max-width: 640px)"
            srcSet={campaignBannerUrl('mobile', campaign.version)}
            width={bannerMobile.width}
            height={bannerMobile.height}
          />
        )}
        <img
          src={campaignBannerUrl(fallbackSize, campaign.version)}
          alt={campaign.bannerAlt}
          width={image.width}
          height={image.height}
          fetchPriority="high"
          className="mx-auto block h-auto w-full max-h-[75svh] object-contain"
          onError={() => bannerDesktop && bannerMobile && useMobile ? setUseMobile(false) : onFailure()}
        />
      </picture>
      <span className={campaign.bannerCtaMode === 'image' ? 'sr-only'
        : 'mt-4 inline-flex min-h-11 items-center rounded-md bg-white px-5 font-bold text-stone-950'}>Ver ofertas</span>
    </Link>
  );
}

