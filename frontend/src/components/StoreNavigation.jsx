import { menuCategories } from '../lib/menu-categories';
import { STORE_HOURS } from '../lib/store-hours';
import CurvedMenu from './ui/curved-menu';

const categoryItems = menuCategories.map(({ title, anchor, icon }) => ({ label: title, to: `/#${anchor}`, icon }));

export default function StoreNavigation({ campaign }) {
  const items = [
    { label: 'Início', href: '#topo' },
    { label: 'Cardápio', href: '#menu' },
    ...(campaign ? [{ label: 'Ofertas Black Friday', to: '/#ofertas' }] : []),
    { label: 'Retirada', href: '#retirada' },
  ];

  return (
    <CurvedMenu items={items} categoryItems={categoryItems} footer={
      <>
        <p>Av. Presidente Vargas 24, Bagé</p>
        <p>Pedidos das {STORE_HOURS.label}</p>
      </>
    } />
  );
}
