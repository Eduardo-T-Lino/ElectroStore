import { Link } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Icon } from './components';
import { useStoreNavigationLinks } from './NavigationLinks';

export function Navigation() {
  const links = useStoreNavigationLinks();
  const area = useRef<HTMLElement>(null);
  const [hovered, setHovered] = useState(false);
  const [keyboard, setKeyboard] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  // Escape pode recolher o menu mesmo com o ponteiro ou o foco ainda sobre um ícone.
  const open = !dismissed && (hovered || keyboard || pinned);

  function close() {
    setPinned(false);
    setDismissed(true);
  }

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !area.current?.contains(event.target)) close();
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') close();
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  return <nav ref={area} className="store-navigation" data-open={open} aria-label="Navegação da loja"
    onPointerEnter={(event) => {
      if (event.pointerType === 'mouse') { setDismissed(false); setHovered(true); }
    }}
    onPointerLeave={() => setHovered(false)}
    onFocus={(event) => {
      if (event.target.matches(':focus-visible')) { setDismissed(false); setKeyboard(true); }
    }}
    onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setKeyboard(false);
    }}>
    <div className="store-navigation-links" id="store-navigation-links">
      {links.map((link) => <Link key={link.active} href={link.href} asChild>
        <a aria-label={link.label} aria-current={link.selected ? 'page' : undefined} onClick={close}>
          <span className="store-navigation-icon" aria-hidden><Icon name={link.icon} size={20} tint="currentColor" /></span>
          <span className="store-navigation-label" aria-hidden>{link.label}</span>
        </a>
      </Link>)}
    </div>
    <button className="store-navigation-touch" type="button" aria-expanded={open} aria-controls="store-navigation-links"
      aria-label={open ? 'Recolher navegação' : 'Expandir navegação'} onClick={() => {
        if (open) close();
        else { setDismissed(false); setPinned(true); }
      }}>
      <span className="store-navigation-icon" aria-hidden><Icon name={open ? 'chevron-back' : 'chevron-forward'} tint="currentColor" size={18} /></span>
    </button>
  </nav>;
}
