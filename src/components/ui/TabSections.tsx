import React from 'react';

interface Tab {
  id: string;
  label: string;
  component: React.ComponentType;
}

// ─────────────────────────────────────────────
//  TabSections – every tab of a window, one after the other. Memoised, so
//  selecting a tab while scrolling never re-renders the content.
// ─────────────────────────────────────────────

const TabSections: React.FC<{ tabs: readonly Tab[] }> = React.memo(({ tabs }) => (
  <>
    {tabs.map(({ id, label, component: Content }) => (
      <section key={id} className="settings-scroll__tab" data-tab={id} aria-label={label}>
        <Content />
      </section>
    ))}
  </>
));
TabSections.displayName = 'TabSections';

export default TabSections;
