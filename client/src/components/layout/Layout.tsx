/**
 * Copyright (c) 2024 ZakApp Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation, either version 3 of the
 * License, or (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program. If not, see <https://www.gnu.org/licenses/>.
 */

import React, { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import { usePrivacy } from '../../contexts/PrivacyContext';
import { Link, useLocation } from 'react-router-dom';
import { MobileNav } from './MobileNav';
import { BottomNav } from './BottomNav';
import { SyncIndicator } from '../SyncIndicator';
import { ThemeToggle } from './ThemeToggle';
import { Logo } from '../common/Logo';
import { Footer } from './Footer';
import { isNavActive } from '../../utils/navActive';
import {
  LayoutDashboard,
  Wallet,
  Moon,
  Calculator,
  Banknote,
  BarChart3,
  BookOpen,
  Settings,
  Wrench,
  KeyRound,
  type LucideIcon
} from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
}

interface NavItem {
  name: string;
  href: string;
  icon: React.ReactNode;
}

interface NavDef {
  labelKey: string;
  href: string;
  icon: LucideIcon;
}

/**
 * Sidebar navigation grouped by the job: the record first, then tools, then
 * learn and you. Labels resolve through common.nav.* so Arabic is translated.
 */
const MAIN_NAV: NavDef[] = [
  { labelKey: 'nav.home', href: '/dashboard', icon: LayoutDashboard },
  { labelKey: 'nav.wealth', href: '/assets', icon: Wallet },
  { labelKey: 'nav.zakat', href: '/nisab-records', icon: Moon },
  { labelKey: 'nav.payments', href: '/payments', icon: Banknote }
];

const TOOLS_NAV: NavDef[] = [
  { labelKey: 'nav.calculator', href: '/calculator', icon: Calculator },
  { labelKey: 'nav.analytics', href: '/analytics', icon: BarChart3 }
];

const LEARN_NAV: NavDef[] = [
  { labelKey: 'nav.knowledgeHub', href: '/learn', icon: BookOpen }
];

const YOU_NAV: NavDef[] = [
  { labelKey: 'nav.settings', href: '/settings', icon: Settings }
];

/** Operator-only entries, added to YOU_NAV when the user is an admin. */
const ADMIN_NAV: NavDef[] = [
  { labelKey: 'nav.diagnostics', href: '/diagnostics', icon: Wrench },
  { labelKey: 'nav.admin', href: '/admin', icon: KeyRound }
];

/** Mobile tab bar: the four screens that matter on a phone, plus More. */
const MOBILE_TABS: NavDef[] = MAIN_NAV;

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { t: tCommon } = useTranslation('common');
  const { user, logout } = useAuth();
  const { privacyMode, togglePrivacyMode } = usePrivacy();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const getUserInitials = (u: any): string => {
    if (!u) return '?';
    const name = u.firstName || u.username || u.email?.split('@')[0] || 'User';
    const words = name.split(' ');
    if (words.length >= 2) {
      return (words[0][0] + words[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  const handleLogout = async () => {
    await logout();
  };

  const isActive = (href: string) => isNavActive(location.pathname, href);

  // Close the user menu when clicking outside.
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      setIsOpen(false);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setIsOpen(!isOpen);
    }
  };

  const youNav = user?.isAdmin ? [...YOU_NAV, ...ADMIN_NAV] : YOU_NAV;

  const toNavItems = (items: NavDef[]): NavItem[] =>
    items.map(({ labelKey, href, icon: Icon }) => ({
      name: tCommon(labelKey),
      href,
      icon: <Icon className="h-5 w-5" />
    }));

  const navSections = [
    { label: tCommon('nav.record'), items: toNavItems(MAIN_NAV) },
    { label: tCommon('nav.tools'), items: toNavItems(TOOLS_NAV) },
    { label: tCommon('nav.learn'), items: toNavItems(LEARN_NAV) },
    { label: tCommon('nav.you'), items: toNavItems(youNav) }
  ];

  const renderNavList = (items: NavDef[]) =>
    items.map(({ labelKey, href, icon: Icon }) => {
      const active = isActive(href);
      const label = tCommon(labelKey);
      return (
        <Link
          key={href}
          to={href}
          aria-current={active ? 'page' : undefined}
          className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
            active
              ? 'bg-secondary text-secondary-foreground'
              : 'text-muted-foreground hover:bg-accent hover:text-foreground'
          }`}
        >
          <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
          <span className="truncate">{label}</span>
        </Link>
      );
    });

  return (
    <div className="min-h-screen bg-background">
      {/* No <SkipLink> here - App.tsx renders one at the app root, and two of
          them gave keyboard users a duplicated "Skip to main content". */}

      {/* ── Top bar ───────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-border bg-card">
        <div className="flex h-14 items-center gap-2 px-3 sm:gap-3 sm:px-6">
          <Link to="/dashboard" className="flex min-h-11 items-center gap-2 sm:gap-2.5" aria-label={tCommon('a11y.brandHome')}>
            <Logo className="h-8 w-8" />
            <span className="font-heading text-lg font-semibold text-secondary">ZakApp</span>
            <span
              className="hidden font-arabic text-xl leading-none text-foreground/80 translate-y-[1px] sm:inline"
              aria-hidden="true"
            >
              زكاة
            </span>
          </Link>

          <div className="flex-1" />

          <ThemeToggle />

          <button
            type="button"
            onClick={togglePrivacyMode}
            className={`flex h-11 w-11 items-center justify-center rounded-md transition-colors ${
              privacyMode ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-accent'
            }`}
            aria-label={privacyMode ? tCommon('a11y.showAmounts') : tCommon('a11y.hideAmounts')}
            title={privacyMode ? tCommon('a11y.showAmounts') : tCommon('a11y.hideAmountsForPrivacy')}
          >
            {privacyMode ? (
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            ) : (
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
              </svg>
            )}
          </button>

          {/* Sync status is chrome, not content. At 390px the header row
              (logo 147 + spacer + two 36px icons + this chip 40 + a 48px menu
              slot + avatar 40) came to 435px and pushed the whole page 45px
              wide, so the chip is desktop-only. SyncErrors are still reported
              on the diagnostics page and in the sync manager. */}
          <div className="hidden sm:block">
            <SyncIndicator />
          </div>

          {/* Mobile menu trigger (sidebar is hidden below lg) */}
          <div className="md:hidden">
            <MobileNav items={toNavItems(MAIN_NAV)} sections={navSections} isOpen={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen} />
          </div>

          {/* User menu */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsOpen(!isOpen)}
              onKeyDown={handleKeyDown}
              className="flex min-h-11 items-center gap-2 rounded-full px-1 text-sm transition-colors hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              id="user-menu-button"
              aria-expanded={isOpen}
              aria-haspopup="true"
              aria-label={`User menu for ${user?.firstName || user?.username || user?.email}`}
            >
              <span
                className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-secondary-foreground"
                aria-hidden="true"
              >
                {getUserInitials(user)}
              </span>
              <svg
                className={`hidden h-4 w-4 text-muted-foreground transition-transform sm:block ${isOpen ? 'rotate-180' : ''}`}
                fill="currentColor"
                viewBox="0 0 20 20"
                aria-hidden="true"
              >
                <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>

            {isOpen && (
              <div
                className="absolute end-0 z-50 mt-2 w-52 rounded-lg border border-border bg-popover py-1 shadow-elev-3 focus:outline-none"
                role="menu"
                aria-orientation="vertical"
                aria-labelledby="user-menu-button"
              >
                <div className="border-b border-border px-4 py-2">
                  <p className="truncate text-sm font-medium text-foreground">
                    {user?.firstName || user?.username || user?.email?.split('@')[0]}
                  </p>
                  {user?.email && (
                    <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                  )}
                </div>

                <Link
                  to="/settings"
                  className="block px-4 py-2 text-sm text-foreground hover:bg-accent focus:bg-accent"
                  role="menuitem"
                  onClick={() => setIsOpen(false)}
                >
                  {tCommon('nav.settings')}
                </Link>

                {user?.isAdmin && (
                  <Link
                    to="/admin"
                    className="block px-4 py-2 text-sm text-foreground hover:bg-accent focus:bg-accent"
                    role="menuitem"
                    onClick={() => setIsOpen(false)}
                  >
                    {tCommon('nav.adminDashboard')}
                  </Link>
                )}

                <div className="my-1 border-t border-border" />

                <button
                  onClick={() => {
                    setIsOpen(false);
                    handleLogout();
                  }}
                  className="block w-full px-4 py-2 text-start text-sm text-foreground hover:bg-accent focus:bg-accent"
                  role="menuitem"
                >
                  {tCommon('nav.logout')}
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ── Shell: sidebar + page ─────────────────────────────────────────── */}
      <div className="mx-auto flex w-full max-w-[1400px]">
        <nav
          className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-56 shrink-0 overflow-y-auto border-e border-border bg-card px-3 py-4 md:block xl:w-60"
          aria-label={tCommon('a11y.mainNavigation')}
        >
          <div className="space-y-1">{renderNavList(MAIN_NAV)}</div>

          <p className="px-3 pb-1 pt-5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {tCommon('nav.tools')}
          </p>
          <div className="space-y-1">{renderNavList(TOOLS_NAV)}</div>

          <p className="px-3 pb-1 pt-5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {tCommon('nav.learn')}
          </p>
          <div className="space-y-1">{renderNavList(LEARN_NAV)}</div>

          <p className="px-3 pb-1 pt-5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {tCommon('nav.you')}
          </p>
          <div className="space-y-1">{renderNavList(youNav)}</div>
        </nav>

        <main
          id="main-content"
          className="flex min-w-0 flex-1 flex-col px-4 pb-24 pt-5 sm:px-6 md:pb-8"
          role="main"
        >
          <div className="flex-1">{children}</div>
          <Footer />
        </main>
      </div>

      <BottomNav items={toNavItems(MOBILE_TABS)} onMoreClick={() => setIsMobileMenuOpen(true)} menuOpen={isMobileMenuOpen} />
    </div>
  );
};
