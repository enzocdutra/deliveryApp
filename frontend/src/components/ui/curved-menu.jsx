import { useId, useRef, useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import './curved-menu.css';

export default function CurvedMenu({ items, categoryItems = [], footer }) {
  const dialog = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const titleId = `${id}-title`;
  const categoriesId = `${id}-categories`;

  function open(event) {
    const panel = dialog.current;
    if (panel.open) return;
    panel.toggleAttribute('data-instant', event.detail === 0);
    panel.showModal();
    setExpanded(true);
  }

  function close(instant) {
    const panel = dialog.current;
    if (!panel.open) return;
    panel.toggleAttribute('data-instant', instant);
    panel.close();
    setExpanded(false);
  }

  const followLink = () => close(true);

  return (
    <>
      <button className="curved-menu-trigger" type="button" onClick={open} aria-label="Abrir menu"
        aria-haspopup="dialog" aria-controls={id} aria-expanded={expanded}>
        <Menu size={22} aria-hidden="true" />
        <span>Menu</span>
      </button>
      <dialog ref={dialog} id={id} aria-labelledby={titleId} className="store-dialog curved-menu"
        onCancel={event => { event.preventDefault(); close(true); }}
        onClick={event => { if (event.target === event.currentTarget) close(false); }}>
        <svg className="curved-menu-edge" viewBox="0 0 101 100" preserveAspectRatio="none" aria-hidden="true">
          <path d="M100 0 Q-100 50 100 100 H101 V0 Z" />
        </svg>
        <div className="curved-menu-surface">
          <div className="curved-menu-header">
            <h2 id={titleId}>Menu</h2>
            <button className="curved-menu-close" type="button" onClick={event => close(event.detail === 0)} aria-label="Fechar menu">
              <X size={24} aria-hidden="true" />
            </button>
          </div>
          <div className="curved-menu-content">
            <nav aria-label="Seções da loja">
              <ul className="curved-menu-links">
                {items.map(({ label, href, to }) => {
                  const content = <>{label}<ArrowUpRight size={22} aria-hidden="true" /></>;
                  return (
                    <li key={href || to}>
                      {to
                        ? <Link to={to} onClick={followLink}>{content}</Link>
                        : <a href={href} onClick={followLink}>{content}</a>}
                    </li>
                  );
                })}
              </ul>
              {categoryItems.length > 0 && (
                <section className="curved-menu-categories" aria-labelledby={categoriesId}>
                  <h3 id={categoriesId}>Categorias do cardápio</h3>
                  <ul>
                    {categoryItems.map(({ label, to, icon }) => (
                      <li key={to}>
                        <Link to={to} onClick={followLink}>
                          {icon && <span aria-hidden="true">{icon}</span>}
                          <span>{label}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </nav>
            {footer && <div className="curved-menu-footer">{footer}</div>}
          </div>
        </div>
      </dialog>
    </>
  );
}
