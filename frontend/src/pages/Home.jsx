import { useState, useContext, useEffect, useRef } from 'react';
import Header from '../components/Header';
import Menu from '../components/Menu';
import CartModal from '../components/CartModal';
import Footer from '../components/Footer';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { CartContext } from '../Context/cart';
import { useStoreStatus } from '../hooks/useStoreStatus';
import { getClosedStoreMessage } from '../lib/store-hours';
import { useCampaign } from '../hooks/useCampaign';
import { CampaignStrip } from '../components/Campaign';
import { StorefrontHeader, StoreVisit } from '../storefront/Storefront';

const redesigned = import.meta.env.VITE_STOREFRONT_REDESIGN === 'true';

const Home = () => {
  const { cart, addItemToCart } = useContext(CartContext);
  const [isCartOpen, setCartOpen] = useState(false);
  const { storeOpen, statusMessage, hoursLabel } = useStoreStatus();

  const { campaign, extraOptions, ready } = useCampaign();
  const root = useRef(null);

  useEffect(() => {
    if (!redesigned || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let disposed = false;
    let clean;
    let idle;
    let timeout;
    const load = () => import('../storefront/motion').then(({ mountStoreMotion }) => {
      if (!disposed && root.current) clean = mountStoreMotion(root.current);
    }).catch(() => {});
    const afterLoad = () => {
      if (window.requestIdleCallback) idle = window.requestIdleCallback(load, { timeout: 1200 });
      else timeout = window.setTimeout(load, 0);
    };
    if (document.readyState === 'complete') afterLoad();
    else window.addEventListener('load', afterLoad, { once: true });
    return () => {
      disposed = true;
      window.removeEventListener('load', afterLoad);
      if (idle !== undefined) window.cancelIdleCallback(idle);
      clearTimeout(timeout);
      clean?.();
    };
  }, []);

  const addToCart = (itemData) => {
    if (!storeOpen) {
      toast.error(getClosedStoreMessage(), {
        position: "top-right",
        autoClose: 3000,
      });
      return false;
    }

    const added = addItemToCart(itemData);
    if (added) toast.success(`${itemData.name} no carrinho`, { autoClose: 1800, role: 'status' });
    return added;
  };

  const openCart = () => setCartOpen(true);
  const closeCart = () => setCartOpen(false);

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const totalCents = cart.reduce((total, item) => total + item.lineCents, 0);

  return (
    <div ref={root} id="topo" data-storefront className={`w-full min-h-screen ${redesigned ? 'storefront-redesign' : 'storefront-classic bg-stone-950'}`}>
      <a href="#menu" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3 focus:text-stone-950">
        Ir ao cardápio
      </a>
      <CampaignStrip campaign={campaign} waiting={!ready} />
      {redesigned
        ? <StorefrontHeader storeOpen={storeOpen} hoursLabel={hoursLabel} campaign={campaign} onCartClick={openCart} cartCount={cartCount} />
        : <Header storeOpen={storeOpen} statusMessage={statusMessage} hoursLabel={hoursLabel} campaign={campaign}
          onCartClick={openCart} cartCount={cartCount} />}
      <Menu onAddToCart={addToCart} storeOpen={storeOpen} statusMessage={statusMessage}
        campaign={campaign} extraOptions={extraOptions} />
      {redesigned && <StoreVisit hoursLabel={hoursLabel} />}
      <CartModal
        isOpen={isCartOpen}
        onClose={closeCart}
        storeOpen={storeOpen}
        hoursLabel={hoursLabel}
        campaignVersion={campaign?.version}
      />
      <ToastContainer />
      <div className='bg-stone-100'>
      <Footer onCartClick={openCart} cartCount={cartCount} totalCents={totalCents} isCartOpen={isCartOpen} storeOpen={storeOpen} hoursLabel={hoursLabel} />
      </div>
    </div>
  );
};

export default Home;
