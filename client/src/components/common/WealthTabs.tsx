/**
 * Copyright (c) 2024 ZakApp Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation, either version 3 of the
 * License, or (at your option) any later version.
 */

import React from 'react';
import { NavLink } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

/**
 * Assets and liabilities are two views of one destination ("Wealth").
 * Plain links with aria-current, styled as a segmented control.
 */
export const WealthTabs: React.FC = () => {
  const { t } = useTranslation('common');

  const tabClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex min-h-[44px] items-center rounded-md px-4 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
      isActive
        ? 'bg-card text-foreground shadow-elev-1'
        : 'text-muted-foreground hover:text-foreground'
    }`;

  return (
    <nav
      aria-label={t('nav.wealth')}
      className="inline-flex self-start rounded-lg border border-border bg-muted p-1"
    >
      <NavLink to="/assets" className={tabClass}>
        {t('nav.assets')}
      </NavLink>
      <NavLink to="/liabilities" className={tabClass}>
        {t('nav.liabilities')}
      </NavLink>
    </nav>
  );
};
