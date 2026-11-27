import { useState } from 'react';
import { FaBars, FaBox, FaPlus, FaSignOutAlt, FaTags } from 'react-icons/fa';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';

const sections = [
  { to: '/admin/products', label: 'Todos os produtos', Icon: FaBox },
  { to: '/admin/products/create', label: 'Criar produto', Icon: FaPlus },
  { to: '/admin/promocoes', label: 'Promoções', Icon: FaTags },
];

export default function Admin() {
  const [expanded, setExpanded] = useState(true);
  const navigate = useNavigate();

  return (
    <div className="flex min-h-dvh w-full flex-col bg-stone-100 sm:flex-row">
      <aside className={`shrink-0 bg-[#441704] text-white ${expanded ? 'sm:w-56' : 'sm:w-16'}`}>
        <div className="flex items-center justify-between gap-2 border-b border-white/25 p-3 sm:p-4">
          <span className={expanded ? 'font-bold' : 'font-bold sm:sr-only'}>La Burguer</span>
          <button type="button" onClick={() => setExpanded(value => !value)} aria-expanded={expanded}
            aria-label={expanded ? 'Recolher navegação' : 'Expandir navegação'}
            className="hidden size-9 place-items-center rounded hover:bg-white/15 sm:grid">
            <FaBars aria-hidden="true" />
          </button>
        </div>
        <nav aria-label="Painel da loja" className="flex flex-wrap gap-1 p-2 sm:flex-col">
          {sections.map(section => (
            <NavLink key={section.to} to={section.to} end aria-label={section.label}
              className={({ isActive }) => `flex min-h-11 items-center gap-2 rounded px-2 text-sm font-bold hover:bg-white/15 ${isActive ? 'bg-white/20' : ''}`}>
              <section.Icon aria-hidden="true" />
              <span className={expanded ? 'hidden sm:inline' : 'hidden'}>{section.label}</span>
            </NavLink>
          ))}
          <button type="button" onClick={() => { localStorage.removeItem('token'); navigate('/login'); }} aria-label="Sair"
            className="ml-auto flex min-h-11 items-center gap-2 rounded px-2 text-sm font-bold hover:bg-white/15 sm:ml-0">
            <FaSignOutAlt aria-hidden="true" /><span className={expanded ? 'hidden sm:inline' : 'hidden'}>Sair</span>
          </button>
        </nav>
      </aside>
      <main className="min-w-0 flex-1">
        <header className="border-b border-stone-200 bg-white px-4 py-3 font-semibold text-stone-800 sm:px-6">Painel da loja</header>
        <section className="p-4 sm:p-6">
          <Outlet />
        </section>
      </main>
    </div>
  );
}
