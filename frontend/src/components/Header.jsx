import React, { useState } from 'react';
import { Clock, MapPin, Search, ShoppingBag, Utensils } from 'lucide-react';
import { Link } from 'react-router-dom';
import Logo from '../assets/Logo.png';
import CoverImage from '../assets/Capa.jpg';
import { STORE_HOURS } from '../lib/store-hours';
import { CampaignBanner } from './Campaign';
import StoreNavigation from './StoreNavigation';

const heroActionClass = 'mt-8 inline-flex min-h-12 items-center gap-2 rounded-full bg-red-700 px-6 py-3 text-base font-black text-white shadow-xl shadow-red-950/40 transition hover:bg-red-800 active:scale-95';

const Header = ({ storeOpen = false, statusMessage = '', campaign, onCartClick, cartCount }) => {
  const [failedVersion, setFailedVersion] = useState(null);
  const withBanner = Boolean((campaign?.bannerDesktop || campaign?.bannerMobile) && failedVersion !== campaign.version);
  const handleMenuClick = () => {
    document.getElementById('menu')?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  };

  return (
    <header className="bg-stone-950">
      <div
        className="store-hero relative min-h-[520px] w-full overflow-hidden bg-cover bg-center bg-no-repeat sm:min-h-[580px]"
        style={{ backgroundImage: `url(${CoverImage})` }}
      >
        <div className="store-hero-shade absolute inset-0 bg-gradient-to-b from-black/80 via-black/55 to-stone-950" />

        <div className="store-hero-inner relative z-10 mx-auto flex min-h-[520px] w-full max-w-6xl flex-col justify-between px-4 py-5 sm:min-h-[580px] sm:px-6 lg:px-8">
          <div className="store-brand flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img
                src={Logo}
                alt="LaBurguer"
                className="size-12 rounded-full border-2 border-red-500 object-cover shadow-xl sm:size-16"
              />
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-red-300">Cardápio online</p>
                <h1 className="text-lg font-black text-white sm:text-3xl">La Burguer</h1>
              </div>
            </div>

            <nav className="ml-auto flex items-center gap-1 sm:gap-3" aria-label="Navegação da loja">
              <div className={`hidden items-center gap-2 rounded-full px-4 py-2 text-sm font-bold shadow-lg sm:flex ${
                storeOpen ? 'bg-emerald-500 text-white' : 'bg-red-600 text-white'
              }`}>
                <span className="h-2.5 w-2.5 rounded-full bg-white" />
                {storeOpen ? 'Aberto agora' : 'Fechado'}
              </div>
              <a href="#buscar" aria-label="Buscar no cardápio" className="grid size-11 place-items-center rounded-lg text-white hover:text-red-300"
                onClick={() => document.getElementById('buscar')?.focus({ preventScroll: true })}>
                <Search size={19} aria-hidden="true" />
              </a>
              <button type="button" onClick={onCartClick} className="relative grid size-11 cursor-pointer place-items-center rounded-lg text-white hover:text-red-300"
                aria-label={`Abrir carrinho, ${cartCount} ${cartCount === 1 ? 'item' : 'itens'}`}>
                <ShoppingBag size={19} aria-hidden="true" />
                {cartCount > 0 && <span className="absolute top-0 right-0 rounded-full bg-red-700 px-1 text-xs font-bold text-white" aria-hidden="true">{cartCount}</span>}
              </button>
              <StoreNavigation campaign={campaign} />
            </nav>
          </div>

          <div className="store-hero-copy max-w-3xl pb-10 pt-20 text-left sm:pt-28">
            <div className={`mb-5 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold shadow-lg sm:hidden ${
              storeOpen ? 'bg-emerald-500 text-white' : 'bg-red-600 text-white'
            }`}>
              <span className="h-2.5 w-2.5 rounded-full bg-white" />
              {storeOpen ? 'Aberto agora' : 'Fechado no momento'}
            </div>

            <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-red-800 px-4 py-2 text-sm font-black uppercase tracking-wide text-white shadow-xl">
              <Utensils size={16} />
              Artesanal, rápido e feito no capricho
            </div>

            <h2 className="max-w-2xl text-4xl font-black leading-tight text-white sm:text-6xl lg:text-7xl">
              Seu hambúrguer favorito, direto no seu pedido.
            </h2>

            <p className="mt-5 max-w-xl text-base leading-7 text-stone-100 sm:text-lg">
              Peça pelo cardápio online e finalize pelo WhatsApp. Pedidos disponíveis das {STORE_HOURS.label}.
            </p>

            <div className="mt-7 grid gap-3 text-sm text-white sm:grid-cols-2">
              <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
                <Clock size={18} className="shrink-0 text-red-300" />
                <span>{statusMessage || `Pedidos das ${STORE_HOURS.label}`}</span>
              </div>
              <div id="retirada" tabIndex={-1} className="flex scroll-mt-4 items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur">
                <MapPin size={18} className="shrink-0 text-red-300" />
                <span>Av. Presidente Vargas 24, Bagé</span>
              </div>
            </div>

            {campaign ? (
              <Link to="/#ofertas" className={heroActionClass}>
                <ShoppingBag size={20} aria-hidden="true" /> Ver ofertas
              </Link>
            ) : (
              <button type="button" onClick={handleMenuClick} className={heroActionClass}>
                <ShoppingBag size={20} aria-hidden="true" /> Ver cardápio
              </button>
            )}
          </div>
        </div>
      </div>
      {withBanner && (
        <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 lg:px-8">
          <CampaignBanner key={campaign.version} campaign={campaign} onFailure={() => setFailedVersion(campaign.version)} />
        </div>
      )}
    </header>
  );
};

export default Header;
