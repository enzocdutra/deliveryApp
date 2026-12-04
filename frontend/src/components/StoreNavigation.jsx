import { menuCategories } from '../lib/menu-categories';
import CurvedMenu from './ui/curved-menu';

const categoryItems = menuCategories.map(({ title, anchor, icon }) => ({ label: title, to: `/#${anchor}`, icon }));

export default function StoreNavigation({ campaign, hoursLabel }) {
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
        <p>Pedidos das {hoursLabel}</p>
      </>
    } />
  );
}
