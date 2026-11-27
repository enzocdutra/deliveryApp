import { useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { getCardapio } from '../services/Services';
import { displayPricing } from '../lib/pricing';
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
  preco: 140,
  imagem: rodizioImage,
  categoria: 'Combos',
};

const categories = [
  ['Combos', 'Combos'], ['Normais', 'Hambúrgueres'], ['Camarao', 'Camarão'],
  ['Duplos', 'Duplos'], ['Agridoce', 'Agridoces'], ['AgridoceGeleia', 'Agridoces com geleia'],
  ['Alaminuta', 'À la minuta'], ['Doces', 'Doces'], ['Petiscos', 'Petiscos'], ['Bebidas', 'Bebidas'],
];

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

export default function Menu({ onAddToCart, storeOpen, statusMessage, campaign, extraOptions, redesigned }) {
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

  useEffect(() => {
    if (campaignVersion === undefined || hash !== '#ofertas') return;
    const heading = document.getElementById('offers-title');
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: 'start' });
  }, [campaignVersion, hash, key]);

  const products = (catalog || []).filter(product => isProductAvailable(product));
  if (!catalog?.some(product => isRodizio(product.nome)) && isProductAvailable(rodizioProduct)) {
    products.unshift({ ...rodizioProduct, pricing: campaign?.fallbackRodizioPricing });
  }
  const known = new Set(categories.map(([category]) => category));
  const other = [...new Set(products.map(product => menuCategory(product.categoria)))].filter(category => !known.has(category));
  const groups = [...categories, ...other.map(category => [category, category || 'Outros itens'])]
    .map(([key, title], index) => ({
      key, title, anchor: `categoria-${index + 1}`,
      products: products.filter(product => menuCategory(product.categoria) === key),
    }))
    .filter(group => group.products.length > 0);
  const offers = products.filter(product => displayPricing(product, campaign).promotionId);
  const selected = products.find(product => product.id === selectedId);
  const onSelect = (product) => setSelectedId(product.id);
  const query = redesigned ? params.get('q') || '' : '';
  const normalizedQuery = searchKey(query.trim());
  const category = redesigned && groups.some(group => group.key === params.get('categoria')) ? params.get('categoria') : '';
  const offersOnly = Boolean(redesigned && campaign && params.get('ofertas') === '1');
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

        {redesigned && <MenuFilters query={query} category={category} offersOnly={offersOnly}
          campaign={campaign} categories={groups} count={count} onUpdate={onUpdate} />}

        <nav aria-label="Categorias do cardápio" className="store-category-nav mb-8 flex flex-wrap gap-2">
          {visible.map(group => (
            <a key={group.anchor} href={`#${group.anchor}`}
              className="inline-flex min-h-11 items-center rounded-lg border border-stone-300 bg-white px-3 text-sm font-bold hover:border-stone-700">
              {group.title}
            </a>
          ))}
        </nav>

        {campaign && !filtering && (
          <section id="ofertas" className="store-offers mb-10 scroll-mt-6" aria-labelledby="offers-title">
            <h2 id="offers-title" tabIndex={-1} className="mb-4 scroll-mt-6 text-2xl font-extrabold">Ofertas Black Friday</h2>
            {offers.length ? (
              <ProductGrid products={offers.slice(0, 4)} onSelect={onSelect} storeOpen={storeOpen} campaign={campaign} />
            ) : <p>{catalog === null ? 'Carregando ofertas…' : 'Consulte as ofertas disponíveis no cardápio.'}</p>}
            {redesigned && offers.length > 4 && <button type="button" onClick={() => onUpdate('ofertas', '1')}
              className="mt-3 min-h-11 font-bold underline underline-offset-4">Ver todas as ofertas</button>}
          </section>
        )}

        <div className="space-y-10 sm:space-y-14">
          {visible.map(group => (
            <section key={group.anchor} id={group.anchor} className="store-category scroll-mt-6" aria-labelledby={`${group.anchor}-title`}>
              <h2 id={`${group.anchor}-title`} className="mb-4 text-2xl font-extrabold sm:text-3xl">{group.title}</h2>
              <ProductGrid products={group.products} onSelect={onSelect} storeOpen={storeOpen} campaign={campaign} />
            </section>
          ))}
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
