import { useState } from 'react';
import { ArrowDown, ArrowDownRight, Clock, MapPin, Search, ShoppingBag } from 'lucide-react';
import { Link } from 'react-router-dom';
import logo from '../assets/logo-cardapio.webp';
import storefront from '../assets/fachada-cardapio.webp';
import { CampaignBanner } from '../components/Campaign';
import StoreNavigation from '../components/StoreNavigation';
import { STORE_HOURS } from '../lib/store-hours';
import './storefront.css';

export function StorefrontHeader({ campaign, storeOpen, onCartClick, cartCount }) {
  const [failedVersion, setFailedVersion] = useState(null);
  const hasArt = (campaign?.bannerDesktop || campaign?.bannerMobile) && failedVersion !== campaign.version;

  return (
    <header className="lb-header">
      <div className="lb-hero-scene" style={{ '--lb-facade': `url("${storefront}")` }}>
        <div className="lb-frame lb-topbar">
          <a href="#topo" className="lb-brand">
            <img src={logo} alt="" width="52" height="52" />
            <span>La Burguer</span>
          </a>
          <nav className="lb-header-actions" aria-label="Navegação da loja">
            <a href="#buscar" aria-label="Buscar no cardápio" className="lb-top-action" onClick={() => document.getElementById('buscar')?.focus({ preventScroll: true })}>
              <Search size={19} aria-hidden="true" /><span>Buscar</span>
            </a>
            <button type="button" className="lb-top-action" onClick={onCartClick}
              aria-label={`Abrir carrinho, ${cartCount} ${cartCount === 1 ? 'item' : 'itens'}`}>
              <ShoppingBag size={19} aria-hidden="true" /><span>Carrinho</span>
              {cartCount > 0 && <span className="lb-cart-count" aria-hidden="true">{cartCount}</span>}
            </button>
            <StoreNavigation campaign={campaign} />
          </nav>
        </div>

        <div className="lb-frame lb-hero">
          <div className="lb-hero-copy">
            <h1>Hambúrguer artesanal em Bagé.</h1>
            <p>Escolha seu hambúrguer e os acompanhamentos no cardápio. Finalize pelo WhatsApp.</p>
            {campaign ? (
              <Link to="/#ofertas" className="lb-main-action" data-hero-action>
                Ver ofertas <ArrowDown size={18} aria-hidden="true" />
              </Link>
            ) : (
              <a href="#menu" className="lb-main-action" data-hero-action>
                Ver cardápio <ArrowDown size={18} aria-hidden="true" />
              </a>
            )}
          </div>
        </div>

        <div className="lb-frame lb-service">
          <p><Clock size={16} aria-hidden="true" /> <span>{storeOpen ? 'Aberto agora' : 'Fechado agora'} <span className="lb-service-extra">· Pedidos das {STORE_HOURS.label}</span></span></p>
          <a href="#retirada"><MapPin size={16} aria-hidden="true" /> Av. Presidente Vargas 24, Bagé</a>
        </div>
      </div>
      {hasArt && (
        <div className="lb-frame lb-campaign-hero">
          <CampaignBanner key={campaign.version} campaign={campaign} onFailure={() => setFailedVersion(campaign.version)} />
        </div>
      )}
    </header>
  );
}

export function StoreVisit() {
  return (
    <section id="retirada" tabIndex={-1} className="lb-visit" aria-labelledby="visit-title">
      <div className="lb-frame lb-visit-inner">
        <div>
          <h2 id="visit-title">Retire na La Burguer</h2>
          <p>Av. Presidente Vargas 24, Bagé</p>
          <p>Pedidos das {STORE_HOURS.label} pelo WhatsApp.</p>
        </div>
        <a href="#menu" data-store-reveal>Voltar ao cardápio <ArrowDownRight size={17} aria-hidden="true" /></a>
      </div>
    </section>
  );
}

export function MenuFilters({ query, category, offersOnly, campaign, categories, count, onUpdate }) {
  return (
    <div className="lb-filters">
      <label>
        <span>Buscar no cardápio</span>
        <span className="lb-search">
          <Search size={18} aria-hidden="true" />
          <input id="buscar" type="search" name="q" value={query} onChange={event => onUpdate('q', event.target.value)}
            placeholder="Nome ou ingrediente…" autoComplete="off" />
        </span>
      </label>
      <label>
        <span>Categoria</span>
        <select name="categoria" value={category} onChange={event => onUpdate('categoria', event.target.value)}>
          <option value="">Todas as categorias</option>
          {categories.map(group => <option key={group.key} value={group.key}>{group.title}</option>)}
        </select>
      </label>
      {campaign && <label className="lb-offer-filter">
        <input type="checkbox" checked={offersOnly} onChange={event => onUpdate('ofertas', event.target.checked ? '1' : '')} />
        <span>Só ofertas Black Friday</span>
      </label>}
      <p role="status" className="lb-result-count">{count} {count === 1 ? 'item' : 'itens'}</p>
    </div>
  );
}

