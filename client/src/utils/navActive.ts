/**
 * Copyright (c) 2024 ZakApp Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation, either version 3 of the
 * License, or (at your option) any later version.
 */

/**
 * One active-state rule for every navigation surface (sidebar, drawer, tabs).
 * Wealth covers both assets and liabilities; the hawl route keeps its legacy
 * alias. Diverging copies of this logic previously left the drawer with no
 * active item on /liabilities.
 */
export function isNavActive(pathname: string, href: string): boolean {
  if (href === '/nisab-records') {
    return (
      pathname === '/nisab-records' ||
      pathname.startsWith('/nisab-records/') ||
      pathname.startsWith('/nisab-year-records')
    );
  }
  if (href === '/assets') {
    return (
      pathname === '/assets' ||
      pathname.startsWith('/assets/') ||
      pathname === '/liabilities'
    );
  }
  return pathname === href || (href !== '/' && pathname.startsWith(href + '/'));
}
