import {
  INVENTORY_TABS,
  type InventoryAction,
  type InventoryItem,
  type InventorySnapshot,
  type InventoryTab,
} from '../../shared/inventory';
import { LIFE_SERVICES } from '../../shared/lifeSim';

const empty: Record<InventoryTab, string> = {
  All: 'Your inventory is empty.',
  Carried: 'Your bag is empty. Food sellers stock takeaway snacks.',
  Evidence: 'You haven’t collected any evidence yet.',
  Badges: 'Complete a boxing or MMA session at Iron Quay to earn a badge.',
};

// Original miniature illustrations. Only these fixed paths enter the SVG markup.
const artwork: Record<InventoryItem['icon'], string> = {
  snack: `<g transform="rotate(10 40 40)">
    <path fill="#b54724" d="M18 9h44l-3 13 2 36 3 13H16l3-13 2-36z"/>
    <path fill="#ec793e" d="M18 9h38l-2 13 2 36 3 13H16l3-13 2-36z"/>
    <path fill="#ffd27b" d="M18 9h44l-1 7H19zm-1 55h46l1 7H16zM20 27q18 10 39-3v22q-21 12-40 2z"/>
    <circle cx="39" cy="39" r="13" fill="#84391e"/>
    <path fill="#ffe3a1" d="M30 39q8-15 18-2l-4 9-8 3z"/>
    <path stroke="#ffc580" stroke-width="2" d="M24 56h19m3 0h5"/></g>`,
  copies: `<path fill="#8aabae" d="M7 16 51 6l12 56-44 9z"/>
    <path fill="#c7d8cc" d="m16 8 47 4-5 59-47-4z"/>
    <path fill="#f6ecd3" d="M24 16h36l10 11v46H24z"/><path fill="#c6b89d" d="M60 16v12h10z"/>
    <path stroke="#56777b" stroke-width="3" d="M32 33h28M32 41h28M32 49h17"/>
    <path fill="#dc8946" d="M32 56h24v8H32z"/>`,
  phone: `<g transform="rotate(-11 40 40)"><rect x="19" y="5" width="41" height="70" rx="8" fill="#9eafb0"/>
    <rect x="21" y="7" width="37" height="66" rx="6" fill="#18232c"/>
    <rect x="24" y="13" width="31" height="53" rx="3" fill="#38636c"/>
    <path stroke="#f2d092" stroke-width="2" d="M34 69h11"/><path fill="#bce3d9" d="M29 43h21v10H34l-5 5z"/></g>
    <path fill="#f6c975" d="M34 20h38v24H44l-10 7z"/><path stroke="#72431e" stroke-width="3" d="M41 28h24M41 35h16"/>`,
  record: `<path fill="#b67939" d="M6 18h25l6 6h36v43H6z"/>
    <path fill="#f1ead8" d="M17 10h36l10 10v35H17z"/><path fill="#c6b89d" d="M53 10v11h10z"/>
    <path stroke="#7b8d8e" stroke-width="3" d="M24 23h18m-18 7h30"/>
    <path fill="#eaae58" d="M4 35h72l-5 32H9z"/><path fill="#ffe0a0" d="M14 42h21v6H14z"/>`,
  account: `<path fill="#77a39f" d="M23 30h51v31H61v10L49 61H23z"/>
    <path fill="#f3deb4" d="M6 12h56v34H28L16 56V46H6z"/>
    <path fill="#8d5426" d="M18 23h12v12h-7l-4 5 2-5h-3zm19 0h12v12h-7l-4 5 2-5h-3z"/>`,
  badge: `<path fill="#c06136" d="M12 5h19l9 17 9-17h19L48 39H32z"/>
    <circle cx="40" cy="47" r="26" fill="#d1963b"/><circle cx="40" cy="46" r="22" fill="#ffe29a"/>
    <circle cx="40" cy="46" r="18" fill="#935d24"/>
    <path fill="#ffda80" d="m40 31 4 10 11 1-9 7 3 10-9-6-9 6 3-10-9-7 11-1z"/>`,
};

function node<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, text = '') {
  const element = document.createElement(tag);
  element.className = cls;
  element.textContent = text;
  return element;
}

function icon(item: InventoryItem): HTMLElement {
  const box = node('span', 'inv-icon');
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = `<svg viewBox="0 0 80 80">${artwork[item.icon]}</svg>`;
  return box;
}

/** A disposable Pause view. Owns only DOM and one read-only snapshot. */
export class InventoryView {
  private wallet = node('span', 'inv-wallet');
  private grid = node('div', 'inv-grid');
  private details = node('section', 'inv-details');
  private tabs: HTMLButtonElement[] = [];
  private cards: HTMLButtonElement[] = [];
  private activeTab = 0;
  private selected = 0;
  private action: HTMLButtonElement | null = null;
  private queued = false;

  constructor(
    private host: HTMLElement,
    private back: HTMLElement,
    private data: InventorySnapshot | null,
    private queue: (action: InventoryAction) => string | null,
  ) {
    host.tabIndex = -1;
    if (!data) {
      const message = node('div', 'inv-empty');
      message.append(
        node('h3', '', 'Free Roam'),
        node('p', '', 'Your carried items, case records and badges are available in Story mode.'),
      );
      host.append(message);
      return;
    }
    this.wallet.append(
      node('span', '', 'Wallet'),
      node('strong', '', '₦' + data.money.toLocaleString('en-NG')),
    );
    back.before(this.wallet);
    const filters = node('div', 'inv-tabs');
    filters.setAttribute('role', 'group');
    filters.setAttribute('aria-label', 'Inventory categories');
    for (const [index, category] of INVENTORY_TABS.entries()) {
      const tab = node('button', 'inv-tab', category);
      tab.type = 'button';
      tab.setAttribute('aria-label', category);
      tab.append(node('span', '', String(this.items(category).length)));
      tab.onclick = () => this.filter(index);
      this.tabs.push(tab);
      filters.append(tab);
    }
    this.grid.setAttribute('role', 'group');
    this.grid.setAttribute('aria-label', 'Inventory entries');
    this.details.setAttribute('aria-label', 'Item details');
    this.details.setAttribute('aria-live', 'polite');
    this.details.tabIndex = 0;
    host.append(filters, this.grid, this.details);
    this.filter(0);
  }

  private items(category: InventoryTab): InventoryItem[] {
    const items = this.data?.items ?? [];
    return category === 'All' ? items : items.filter((item) => item.category === category);
  }

  private filter(index: number): void {
    this.activeTab = index;
    this.tabs.forEach((button, i) => button.setAttribute('aria-pressed', String(index === i)));
    const category = INVENTORY_TABS[index];
    const items = this.items(category);
    this.cards = [];
    this.action = null;
    this.grid.replaceChildren();
    this.details.replaceChildren();
    this.details.hidden = !items.length;
    this.grid.classList.toggle('inv-empty', !items.length);
    if (!items.length) this.grid.append(node('p', '', empty[category]));
    for (const [i, item] of items.entries()) {
      const card = node('button', 'inv-card');
      card.type = 'button';
      card.dataset.item = item.id;
      card.append(icon(item), node('span', 'inv-name', item.name));
      if (item.quantity) card.append(node('span', 'inv-count', '×' + item.quantity));
      card.onfocus = () => this.select(i, item);
      card.onclick = (event) => {
        // Touch browsers may dispatch click without first focusing the button.
        if (i !== this.selected) this.select(i, item);
        if (event.detail === 0)
          (this.action && !this.action.disabled ? this.action : this.details).focus();
      };
      this.cards.push(card);
      this.grid.append(card);
    }
    this.grid.scrollTop = 0;
    if (items.length) this.select(0, items[0]);
  }

  private select(index: number, item: InventoryItem): void {
    this.selected = index;
    this.cards.forEach((card, i) => card.setAttribute('aria-pressed', String(index === i)));
    const title = node('div', 'inv-title');
    const copy = node('div', '');
    copy.append(node('span', 'inv-kind', item.kind), node('h3', '', item.name));
    title.append(icon(item), copy);
    const body = node('div', 'inv-copy');
    if (item.quantity)
      title.append(node('strong', 'inv-amount', `${item.quantity} / ${item.limit}`));
    body.append(title, node('p', '', item.description));
    for (const [label, value] of [
      ['Source', item.source],
      ['Reliability', item.reliability],
      ['Copies shared with', item.shared],
    ]) {
      if (value) body.append(node('span', 'inv-kind', label), node('p', '', value));
    }
    this.details.replaceChildren(body);
    this.details.scrollTop = 0;
    this.action = null;
    const service = item.action;
    if (!service) return;
    const reason = this.data?.unavailable;
    const message = node('p', 'inv-message', reason ?? '');
    message.setAttribute('role', 'status');
    const button = node(
      'button',
      'inv-action',
      service === 'eat_snack' ? 'Eat snack' : 'Recycle copies',
    );
    button.type = 'button';
    button.append(node('span', '', LIFE_SERVICES[service].time / 1000 + ' s'));
    button.disabled = Boolean(reason);
    button.onclick = () => {
      if (this.queued) return;
      this.queued = true;
      const problem = this.queue(service);
      if (problem) {
        this.queued = false;
        message.textContent = problem;
        message.scrollIntoView({ block: 'nearest' });
      }
    };
    this.action = button;
    body.append(message);
    this.details.append(button);
  }

  move(direction: -1 | 1, horizontal: boolean): void {
    if (!this.data) return this.back.focus();
    const focused = document.activeElement;
    const tab = this.tabs[this.activeTab];
    const selected = this.cards[this.selected];
    if (focused === this.back) return tab.focus();
    const focusedTab = this.tabs.findIndex((button) => button === focused);
    if (focusedTab >= 0) {
      if (horizontal) {
        const index = (focusedTab + direction + this.tabs.length) % this.tabs.length;
        this.filter(index);
        this.tabs[index].focus();
      } else if (direction < 0 || !selected) this.back.focus();
      else selected.focus();
    } else if (focused === this.action || focused === this.details) {
      if (horizontal) return (direction < 0 ? selected : this.back).focus();
      if (focused === this.action && direction < 0) return this.details.focus();
      const reader = this.action
        ? this.details.querySelector<HTMLElement>('.inv-copy')!
        : this.details;
      const top = reader.scrollTop;
      reader.scrollTop += direction * Math.max(40, reader.clientHeight * 0.65);
      if (top === reader.scrollTop) {
        if (direction > 0 && this.action && !this.action.disabled) this.action.focus();
        else (direction < 0 ? tab : this.back).focus();
      }
    } else if (selected) {
      const columns = getComputedStyle(this.grid).gridTemplateColumns.split(' ').length;
      const next = this.selected + direction * (horizontal ? 1 : columns);
      if (horizontal && direction < 0 && this.selected % columns === 0) return tab.focus();
      if (next < 0) return tab.focus();
      if (next >= this.cards.length || (horizontal && direction > 0 && next % columns === 0)) {
        this.details.focus();
      } else this.cards[next].focus();
    } else tab.focus();
  }

  destroy(): void {
    this.wallet.remove();
    this.host.tabIndex = 0;
  }
}
