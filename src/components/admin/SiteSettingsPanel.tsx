'use client';

import { useState } from 'react';
import { MenuEditor } from './MenuEditor';
import { ThemeEditor } from './ThemeEditor';
import { HomeEditor } from './HomeEditor';

/** The "সেটিংস" screen: menus, and the look of the site. */
export function SiteSettingsPanel({ start = 'menu' }: { start?: 'menu' | 'theme' | 'home' }) {
  const [tab, setTab] = useState<'menu' | 'theme' | 'home'>(start);
  return (
    <div data-section="admin.settings">
      <div className="p-admin__tabs c-sitesettings__tabs" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'menu'} className={tab === 'menu' ? 'is-on' : ''} onClick={() => setTab('menu')}>মেনু</button>
        <button type="button" role="tab" aria-selected={tab === 'home'} className={tab === 'home' ? 'is-on' : ''} onClick={() => setTab('home')}>হোমপেজ</button>
        <button type="button" role="tab" aria-selected={tab === 'theme'} className={tab === 'theme' ? 'is-on' : ''} onClick={() => setTab('theme')}>রং ও ফন্ট</button>
      </div>
      {tab === 'menu' ? <MenuEditor /> : tab === 'home' ? <HomeEditor /> : <ThemeEditor />}
    </div>
  );
}
