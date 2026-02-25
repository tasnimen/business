import { useState } from 'react';
import ScrollNavLink from './ScrollNavLink.jsx';

function WebsiteNavbar({ siteName, navbar, className = '' }) {
  const [open, setOpen] = useState(false);
  const normalizedSiteName = typeof siteName === 'string' ? siteName.trim() : '';
  const hasSiteName = normalizedSiteName.length > 0;
  const links = Array.isArray(navbar?.links) && navbar.links.length > 0
    ? navbar.links
    : [
      { id: 'nav-home', label: 'Home', link: '#home' },
      { id: 'nav-services', label: 'Services', link: '#services' },
      { id: 'nav-portfolio', label: 'Portfolio', link: '#portfolio' },
      { id: 'nav-about', label: 'About Us', link: '#why' },
      { id: 'nav-blog', label: 'Blog', link: '#portfolio' },
    ];
  const cta = navbar?.cta || { label: 'Contact Us', link: '#contact' };

  function closeMenu() {
    setOpen(false);
  }

  return (
    <header className={`site-navbar-wrap ${className}`.trim()}>
      <nav className="site-navbar">
        <ScrollNavLink to="#home" className={`site-brand ${hasSiteName ? '' : 'logo-only'}`.trim()} onClick={closeMenu}>
          {navbar?.logoImage ? (
            <img className="brand-logo" src={navbar.logoImage} alt={navbar.logoAlt || `${normalizedSiteName || 'Brand'} Logo`} />
          ) : (
            <span className="brand-badge">◆</span>
          )}
          {hasSiteName ? <span className="brand-name">{normalizedSiteName}</span> : null}
        </ScrollNavLink>

        <button
          type="button"
          className="nav-toggle"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={open}
        >
          ☰
        </button>

        <div className={`site-nav-links ${open ? 'open' : ''}`}>
          {links.map((item, index) => (
            <ScrollNavLink key={item.id || `${item.label}-${index}`} to={item.link || '#'} onClick={closeMenu}>
              {item.label}
            </ScrollNavLink>
          ))}
          <ScrollNavLink to={cta.link || '#contact'} className="nav-cta" onClick={closeMenu}>
            {cta.label || 'Contact Us'}
          </ScrollNavLink>
        </div>
      </nav>
    </header>
  );
}

export default WebsiteNavbar;
