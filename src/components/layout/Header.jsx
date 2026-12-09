// ============================================================================
//  Header.jsx: the top navigation bar shown on every page
// ============================================================================
//
//  PURPOSE: your name/logo on the left, the navigation links and the dark-mode
//  toggle on the right.
//
//  HOW TO ADD A NAV LINK: copy one line in the `links` array below and change
//  its href + label. Each href must match a <Route> in src/App.jsx.
//
//  <Link> is React Router's version of <a>: it changes the page without
//  reloading the whole site.
// ============================================================================

import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import HeaderMorph from './animation/HeaderMorph';
import ThemeToggle from '../../features/preferences/ThemeToggle';
import MotionToggle from '../../features/preferences/MotionToggle';

// EDIT HERE: the navigation menu. Add/remove items by editing this list.
const links = [
  { href: '/', label: 'Home' },
  { href: '/about', label: 'About' },
  { href: '/projects', label: 'Projects' },
  { href: '/problems', label: 'Problems' },
  { href: '/research', label: 'Research' },
  { href: '/contact', label: 'Contact' },
];

function NavigationLinks({ current, className, onNavigate }) {
  return (
    <ul className={className}>
      {links.map(({ href, label }) => {
        const active = href === '/' ? current === '/' : current === href || current.startsWith(`${href}/`);
        return (
          <li key={href}>
            <Link
              to={href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-11 items-center rounded-lg px-3 py-2 text-summary font-medium transition ${
                active ? 'text-link' : 'text-slate-600 hover:text-slate-950 dark:text-slate-300 dark:hover:text-accent-400'
              }`}
            >
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function Header() {
  const headerRef = useRef(null);
  const menuButtonRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const current = useLocation().pathname;
  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    const updateHeight = () => document.documentElement.style.setProperty('--header-height', `${headerRef.current.getBoundingClientRect().height}px`);
    updateHeight();
    const observer = new ResizeObserver(updateHeight);
    observer.observe(headerRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <header ref={headerRef} className="sticky top-0 z-40 border-b border-slate-200 bg-white supports-backdrop-filter:bg-white/82 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950 dark:supports-backdrop-filter:bg-slate-950/82">
      <nav
        aria-label="Main navigation"
        onBlur={(event) => {
          if (menuOpen && !event.currentTarget.contains(event.relatedTarget)) closeMenu();
        }}
        onKeyDown={(event) => {
          if (menuOpen && event.key === 'Escape') {
            closeMenu();
            menuButtonRef.current?.focus();
          }
        }}
      >
        <div className="flex w-full items-center justify-between gap-1 px-3 py-3 min-[380px]:gap-2 min-[380px]:px-4 sm:px-6 lg:px-10">
          {/* Name / wordmark links back home. EDIT HERE to change the wordmark. */}
          <Link to="/" onClick={closeMenu} className="flex min-h-11 items-center gap-1.5 font-serif text-base font-semibold tracking-tight text-slate-900 min-[380px]:text-lg lg:text-card dark:text-white">
            Pema Tsering
            {/* The small morphing wireframe (box -> DNA helix -> graph) that
                rotates continuously and follows the nearby mouse. See src/components/layout/animation/HeaderMorph.jsx. */}
            <span className="hidden min-[360px]:contents">
              <HeaderMorph />
            </span>
          </Link>

          <div className="flex items-center gap-1">
            <NavigationLinks current={current} className="hidden items-center gap-1 lg:flex" />
            <MotionToggle />
            <ThemeToggle />
            <button
              ref={menuButtonRef}
              type="button"
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              onClick={() => setMenuOpen((open) => !open)}
              className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-medium text-slate-700 hover:bg-slate-100 lg:hidden dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Menu
              <svg aria-hidden="true" className={`size-4 ${menuOpen ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>
          </div>
        </div>

        <div id="mobile-navigation" hidden={!menuOpen} className="max-h-[50dvh] overflow-y-auto border-t border-slate-200 lg:hidden dark:border-slate-800">
          <NavigationLinks current={current} className="grid grid-cols-2 gap-1 p-3 sm:px-6" onNavigate={closeMenu} />
        </div>
      </nav>
    </header>
  );
}

export default Header;
