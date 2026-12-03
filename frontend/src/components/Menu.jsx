import { useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { getCardapio } from '../services/Services';
import { displayPricing } from '../lib/pricing';
import { menuCategories } from '../lib/menu-categories';
import { getClosedStoreMessage } from '../lib/store-hours';
import { isRodizio, RODIZIO_NAME } from '../lib/rodizio';
import { isProductAvailable } from '../lib/product-availability';
import rodizioImage from '../assets/rodizio-na-caixa-lb.jpeg';
import ProductItem from './ProductItem';
import ItemModal from './ItemModal';
import { MenuFilters } from '../storefront/Storefront';

const rodizioProduct = {
  id: 'rodizio-na-caixa-lb',
  nome: RODIZIO_NAME,
  descricao: '12 mini hambúrgueres e porção de fritas. Disponível de segunda a sexta-feira. Escolha 6 sabores diferentes. Somente entrega ou retirada.',
  preco: 150,
  imagem: rodizioImage,
  categoria: 'Combos',
};

const categoryKeys = new Set(menuCategories.map(({ key }) => key));

function menuCategory(category) {
  if (category === 'Camarão') return 'Camarao';
  if (category === 'Agridoces com Geleia') return 'AgridoceGeleia';
  return category;
}

function ProductGrid({ products, onSelect, storeOpen, campaign }) {
  return (
    <div className="store-grid grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {products.map(product => (
        <ProductItem key={product.id} product={product} onSelect={onSelect} storeOpen={storeOpen} campaign={campaign} />
      ))}
    </div>
  );
}

const searchKey = (value = '') => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR');

export default function Menu({ onAddToCart, storeOpen, statusMessage, campaign, extraOptions }) {
  const [selectedId, setSelectedId] = useState(null);
  const [catalog, setCatalog] = useState(null);
  const [error, setError] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [params, setParams] = useSearchParams();
  const { hash, key } = useLocation();
  const campaignVersion = campaign?.version;

  useEffect(() => {
    const controller = new AbortController();
    getCardapio(controller.signal).then(products => {
      if (controller.signal.aborted) return;
      setCatalog(products);
      setError(false);
    }).catch(() => {
      if (!controller.signal.aborted) setError(true);
    });
    return () => controller.abort();
  }, [campaignVersion, refresh]);

  const products = (catalog || []).filter(product => isProductAvailable(product));
  if (!catalog?.some(product => isRodizio(product.nome)) && isProductAvailable(rodizioProduct)) {
    products.unshift({ ...rodizioProduct, pricing: campaign?.fallbackRodizioPricing });
  }
  const other = [...new Set(products.map(product => menuCategory(product.categoria)))].filter(category => !categoryKeys.has(category));
  const otherCategories = other.map((category, index) => ({
    key: category, title: category || 'Outros itens', anchor: `categoria-${menuCategories.length + index + 1}`,
  }));
  const groups = [...menuCategories, ...otherCategories]
    .map(group => ({
      ...group,
      products: products.filter(product => menuCategory(product.categoria) === group.key),
    }))
    .filter(group => group.products.length > 0);
  const offers = products.filter(product => displayPricing(product, campaign).promotionId);
  const selected = products.find(product => product.id === selectedId);
  const onSelect = (product) => setSelectedId(product.id);
  const query = params.get('q') || '';
  const normalizedQuery = searchKey(query.trim());
  const category = groups.some(group => group.key === params.get('categoria')) ? params.get('categoria') : '';
  const offersOnly = Boolean(campaign && params.get('ofertas') === '1');
  const filtering = normalizedQuery || category || offersOnly;
  const visible = !filtering ? groups : groups
    .filter(group => !category || group.key === category)
    .map(group => ({
      ...group,
      products: group.products.filter(product => (!offersOnly || offers.includes(product))
        && searchKey(`${product.nome} ${product.descricao || ''}`).includes(normalizedQuery)),
    }))
    .filter(group => group.products.length > 0);
  const count = visible.reduce((sum, group) => sum + group.products.length, 0);
  const anchor = hash.slice(1);
  const visibleDestination = visible.find(group => group.anchor === anchor);
  const emptyDestination = catalog && !filtering && !visibleDestination
    ? menuCategories.find(group => group.anchor === anchor) : null;
  const destinationId = campaign && !filtering && hash === '#ofertas' ? 'offers-title'
    : catalog && (visibleDestination || emptyDestination) ? `${anchor}-title` : null;

  useEffect(() => {
    if (!destinationId) return;
    const heading = document.getElementById(destinationId);
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: 'start' });
  }, [destinationId, key]);

  const onUpdate = (key, value) => setParams(previous => {
    const next = new URLSearchParams(previous);
    if (value) next.set(key, value);
    else next.delete(key);
    return next;
  }, { replace: key === 'q' });

  return (
    <main id="menu" tabIndex={-1} className="store-menu min-h-screen bg-stone-100 text-stone-950">
      <p className="store-menu-note border-y border-amber-300/40 bg-stone-950 px-4 py-3 text-center text-sm font-medium text-white">
        Alterações de condimentos são cobradas como adicionais.
      </p>
      <div className="store-menu-inner mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <header className="store-menu-heading mb-6">
          <h2 className="text-4xl font-black tracking-tight sm:text-5xl" tabIndex={-1}>Cardápio</h2>
          <p className="mt-2 max-w-2xl leading-relaxed text-stone-700">
            {storeOpen ? 'Monte seu pedido e finalize pelo WhatsApp.' : statusMessage || getClosedStoreMessage()}
          </p>
        </header>

        {catalog === null && !error && <p role="status" className="mb-5 text-stone-600">Carregando cardápio…</p>}
        {error && (
          <div className="mb-5 flex flex-wrap items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-red-900">
            <p role="status">Não foi possível atualizar o cardápio.</p>
            <button type="button" onClick={() => { setError(false); setRefresh(value => value + 1); }}
              className="min-h-11 rounded-lg border border-red-800 px-3 font-semibold">Tentar novamente</button>
          </div>
        )}

        <MenuFilters query={query} category={category} offersOnly={offersOnly}
          campaign={campaign} categories={groups} count={count} onUpdate={onUpdate} />

        {campaign && !filtering && (
          <section id="ofertas" className="store-offers mb-10 scroll-mt-6" aria-labelledby="offers-title">
            <h2 id="offers-title" tabIndex={-1} className="mb-4 scroll-mt-6 text-2xl font-extrabold">Ofertas Black Friday</h2>
            {offers.length ? (
              <ProductGrid products={offers.slice(0, 4)} onSelect={onSelect} storeOpen={storeOpen} campaign={campaign} />
            ) : <p>{catalog === null ? 'Carregando ofertas…' : 'Consulte as ofertas disponíveis no cardápio.'}</p>}
            {offers.length > 4 && <button type="button" onClick={() => onUpdate('ofertas', '1')}
              className="mt-3 min-h-11 font-bold underline underline-offset-4">Ver todas as ofertas</button>}
          </section>
        )}

        <div className="space-y-10 sm:space-y-14">
          {visible.map(group => (
            <section key={group.anchor} id={group.anchor} className="store-category scroll-mt-6" aria-labelledby={`${group.anchor}-title`}>
              <h2 id={`${group.anchor}-title`} tabIndex={-1} className="mb-4 flex items-baseline gap-2 scroll-mt-6 text-2xl font-extrabold sm:text-3xl">
                {group.icon && <span aria-hidden="true">{group.icon}</span>}
                {group.title}
              </h2>
              <ProductGrid products={group.products} onSelect={onSelect} storeOpen={storeOpen} campaign={campaign} />
            </section>
          ))}
          {emptyDestination && (
            <section id={emptyDestination.anchor} className="store-category scroll-mt-6" aria-labelledby={destinationId}>
              <h2 id={destinationId} tabIndex={-1} className="mb-4 flex items-baseline gap-2 scroll-mt-6 text-2xl font-extrabold sm:text-3xl">
                <span aria-hidden="true">{emptyDestination.icon}</span>
                {emptyDestination.title}
              </h2>
              <p>Não há itens disponíveis nesta categoria no momento.</p>
            </section>
          )}
        </div>
        {!groups.length && catalog && <p role="status">Nenhum item disponível no momento.</p>}
        {filtering && !count && catalog && <p role="status">Nenhum item corresponde à busca. Altere os filtros para continuar.</p>}

        {selected && (
          <ItemModal
            key={selected.id} productId={selected.id} itemTitle={selected.nome}
            pricing={displayPricing(selected, campaign)} itemImage={selected.imagem}
            itemDescription={selected.descricao} itemCategory={menuCategory(selected.categoria)} extraOptions={extraOptions}
            onClose={() => setSelectedId(null)} onConfirm={item => { if (onAddToCart(item)) setSelectedId(null); }}
            storeOpen={storeOpen}
          />
        )}
        <p className="mt-12 flex flex-wrap justify-center gap-x-5 text-center text-sm text-stone-600">
          <a className="font-bold underline" href="#topo">Voltar ao topo</a>
          <span>
          Desenvolvido por <a className="font-bold underline" href="https://meu-portifolio-enzo.vercel.app" target="_blank" rel="noopener noreferrer">Onez_053</a>
          </span>
        </p>
      </div>
    </main>
  );
}
