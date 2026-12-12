// Pestañas accesibles (patrón WAI-ARIA): flechas, Inicio y Fin cambian de pestaña.
// HTML esperado:
//   <div class="tabs" data-tabs>
//     <div class="tabs__list" role="tablist" aria-label="...">
//       <button class="tabs__tab" role="tab" id="t1" aria-controls="p1" aria-selected="true">Uno</button>
//     </div>
//     <div class="tabs__panel" role="tabpanel" id="p1" aria-labelledby="t1">...</div>
//   </div>

function selectTab(tabs, chosen, focus) {
  for (const tab of tabs) {
    const active = tab === chosen;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    const panel = document.getElementById(tab.getAttribute('aria-controls'));
    if (panel) panel.hidden = !active;
  }
  if (focus) chosen.focus();
}

// Pestaña a la que se llega con una tecla, o null si la tecla no mueve.
export function nextTabIndex(key, current, total) {
  if (key === 'ArrowRight') return (current + 1) % total;
  if (key === 'ArrowLeft') return (current - 1 + total) % total;
  if (key === 'Home') return 0;
  if (key === 'End') return total - 1;
  return null;
}

function wire(root) {
  const tabs = [...root.querySelectorAll('[role="tab"]')];
  if (tabs.length === 0) return;
  const selected = tabs.find((tab) => tab.getAttribute('aria-selected') === 'true') ?? tabs[0];
  selectTab(tabs, selected, false);
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tabs, tab, false));
    tab.addEventListener('keydown', (event) => {
      const target = nextTabIndex(event.key, index, tabs.length);
      if (target === null) return;
      event.preventDefault();
      selectTab(tabs, tabs[target], true);
    });
  });
}

// Activa todas las pestañas [data-tabs] dentro de root.
export function initTabs(root = document) {
  root.querySelectorAll('[data-tabs]').forEach(wire);
}
