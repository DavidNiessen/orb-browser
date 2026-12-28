// Orb: the window. It draws the sidebar, the command bar and the page area
// around the tabs that the browser provides.

import '/strings.m.js';
import '../webview.js';

import {TabWebviewElement} from '../webview.js';
import {TrackedElementManager} from 'chrome://resources/js/tracked_element/tracked_element_manager.js';
import type {PropertyValues} from 'chrome://resources/lit/v3_0/lit.rollup.js';
import {CrLitElement} from 'chrome://resources/lit/v3_0/lit.rollup.js';
import {TabStripService} from '/tab_strip_api/tab_strip_api.mojom-webui.js';
import type {Container, Tab} from '/tab_strip_api/tab_strip_api_data_model.mojom-webui.js';
import type {OnCollectionCreatedEvent, OnDataChangedEvent, OnNodeMovedEvent, OnNodesClosedEvent, OnTabsCreatedEvent} from '/tab_strip_api/tab_strip_api_events.mojom-webui.js';
import {TabStripObservation} from '/tab_strip_api/tab_strip_observation.js';
import type {TabStripObserver} from '/tab_strip_api/tab_strip_observer.js';

import {browserProxyFactory} from '../browser.mojom-webui.js';
import {TabNetworkState} from '../tabs.mojom-webui.js';

import {duration, GLIDE, glideFrom, settle, shiftOf, slide} from './motion.js';
import {getCss} from './orb_app.css.js';
import {getHtml} from './view.js';

export interface Row {
  name: string;
  kind: string;
  icon?: string;
  color?: string;
  key?: string;
  run: () => void;
}

export interface Settings {
  // The light of each space.
  lights: string[];
  right: boolean;
  mode: 'auto'|'light'|'dark';
  tint: number;
  round: number;
  row: number;
  side: number;
}

export const LIGHTS: Array<[string, string]> = [
  ['Persimmon', '#e4572e'],
  ['Marigold', '#e9a400'],
  ['Moss', '#3f8f5b'],
  ['Cobalt', '#3d62e0'],
  ['Plum', '#a2467f'],
];

export const SPACES = [
  {name: 'Studio', shape: '50%'},
  {name: 'Home', shape: '4px'},
  {name: 'Research', shape: '50% 50% 50% 0'},
];

const BASE: Settings = {
  lights: ['#e4572e', '#3f8f5b', '#3d62e0'],
  right: false,
  mode: 'auto',
  tint: 20,
  round: 14,
  row: 36,
  side: 256,
};

const SIDE_MIN = 210;
const SIDE_MAX = 380;
// Space around and between the sidebar and the page.
const GAP = 10;
const SLIDE_MS = 240;
// Pages with nothing on them. The command bar opens in front of these.
const EMPTY = /^(about:blank|chrome:\/\/(newtab|new-tab-page)\/?)$/;

export class OrbAppElement extends CrLitElement implements TabStripObserver {
  static get is() {
    return 'orb-app';
  }

  static override get styles() {
    return getCss();
  }

  override render() {
    return getHtml.bind(this)();
  }

  static override get properties() {
    return {
      tabs: {state: true, type: Array},
      active: {state: true, type: String},
      second: {state: true, type: String},
      space: {state: true, type: Number},
      hidden_: {state: true, type: Boolean},
      panel: {state: true, type: Boolean},
      more: {state: true, type: Boolean},
      command: {state: true, type: String},
      query: {state: true, type: String},
      choice: {state: true, type: Number},
      held: {state: true, type: String},
      canBack: {state: true, type: Boolean},
      canForward: {state: true, type: Boolean},
      settings: {state: true, type: Object},
    };
  }

  accessor tabs: Tab[] = [];
  // The tab that receives input. Empty if the space has no tabs.
  accessor active: string = '';
  // The other tab of a split view.
  accessor second: string = '';
  accessor space: number = 0;
  accessor hidden_: boolean = false;
  accessor panel: boolean = false;
  accessor more: boolean = false;
  // What the command bar opens its choice in, or empty if it is closed.
  accessor command: ''|'here'|'new' = '';
  accessor query: string = '';
  accessor choice: number = 0;
  // The tab that is being dragged.
  accessor held: string = '';
  // Whether the current tab has pages before and after this one.
  accessor canBack: boolean = false;
  accessor canForward: boolean = false;
  accessor settings: Settings = load();

  // The first of the two tabs in a split view, from left to right.
  private left_: string = '';
  private part_: number = .5;
  private webviews_: Map<string, TabWebviewElement> = new Map();
  private spaceOf_: Map<string, number> = new Map();
  private lastIn_: string[] = ['', '', ''];
  // While the browser carries out our own change of tab, its older news about
  // the active tab would take us back.
  private switching_: number = 0;
  private places_: Map<string, DOMRect>|null = null;
  private card_: boolean = false;
  // Whether the command bar holds what was typed while the window opened.
  private typed_: boolean = false;
  private tabsLoaded_: Promise<void> = Promise.resolve();
  private dark_ = matchMedia('(prefers-color-scheme: dark)');
  private service_ = TabStripService.getRemote();
  private observation_ = new TabStripObservation(this);
  private browser_ = browserProxyFactory.getInstance();

  override connectedCallback() {
    super.connectedCallback();
    document.addEventListener('keydown', e => {
      // Ctrl and Alt together are AltGr, which writes characters.
      const ctrl = e.ctrlKey || e.metaKey;
      if (!(ctrl && e.altKey) && this.shortcut_(e.key, ctrl, e.altKey)) {
        e.preventDefault();
      }
    });
    this.dark_.addEventListener('change', () => this.applyLook_());
    const router = this.browser_.callbackRouter;
    router.setFocusToLocationBar.addListener((byUser: boolean) => {
      if (!this.command) {
        this.openCommand('here');
      } else if (byUser) {
        this.get_<HTMLInputElement>('.cmd input').select();
      }
      // The browser also asks by itself while pages load. That must not touch
      // what is being typed.
    });
    router.onShortcut.addListener((code: number, ctrl: boolean) => {
      const key = {38: 'ArrowUp', 40: 'ArrowDown'}[code];
      this.shortcut_(key || String.fromCharCode(code), ctrl, !ctrl);
    });
    router.onFullscreenModeChanged.addListener((on: boolean) => {
      this.root_.classList.toggle('full', on);
    });
  }

  override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed);
    const all = changed as PropertyValues;
    if (all.has('tabs') && this.hasUpdated && !all.has('space')) {
      const old = (all.get('tabs') as Tab[]).map(t => t.id).join();
      if (old !== this.tabs.map(t => t.id).join()) {
        this.places_ = new Map(
            [...this.rows_()].map(([id, el]) => [id, el.getBoundingClientRect()]));
      }
    }
  }

  override firstUpdated() {
    this.applyLook_();
    this.setBeside_(this.docked_);
    // The browser places its own bubbles and menus next to these.
    const tracker = TrackedElementManager.getInstance();
    for (const [selector, id] of [
             ['.addr', 'kLocationBarElementId'],
             ['.orb', 'kToolbarAppMenuButtonElementId'],
             ['.shield', 'kLocationIconElementId'],
             ['.pages', 'kContentsContainerViewElementId'],
             ['[data-way=back]', 'kToolbarBackButtonElementId'],
             ['[data-way=forward]', 'kToolbarForwardButtonElementId'],
    ] as const) {
      tracker.startTracking(this.get_(selector), id);
    }
    // A hint has done its work once its button is pressed.
    this.root_.addEventListener('pointerdown', e => {
      (e.target as Element).closest('.tip')?.classList.add('told');
    });
    this.root_.addEventListener('pointerout', e => {
      const tip = (e.target as Element).closest('.tip');
      if (tip && !tip.contains(e.relatedTarget as Node | null)) {
        tip.classList.remove('told');
      }
    });
    this.get_('.pages').addEventListener('focusin', e => {
      if (e.target instanceof TabWebviewElement &&
          e.target.tabId !== this.active) {
        this.go(e.target.tabId);
      }
    });
    this.tabsLoaded_ = this.loadTabs_();
    this.takeTyping_();
  }

  override updated(changed: PropertyValues<this>) {
    super.updated(changed);
    const all = changed as PropertyValues;
    if (this.places_) {
      const rows = this.rows_();
      rows.delete(this.held);
      glideFrom(this.places_, rows, 200);
      this.places_ = null;
    }
    this.placePill_(all.has('space') || !all.get('active'));
    if (all.has('active') || all.has('tabs')) {
      this.askHistory_();
    }
    if (all.has('settings') || all.has('space')) {
      this.applyLook_();
    }
    if (all.has('command') && this.command) {
      const input = this.get_<HTMLInputElement>('.cmd input');
      input.focus();
      if (!this.typed_ && !all.get('command')) {
        input.select();
      }
    }
    if (all.has('choice') && this.command) {
      this.get_('.row[aria-selected=true]', true)
          ?.scrollIntoView({block: 'nearest'});
    }
    const loading = this.current?.networkState;
    this.root_.classList.toggle(
        'loading',
        loading === TabNetworkState.kWaiting ||
            loading === TabNetworkState.kLoading);
  }

  // What the template asks for.

  get current(): Tab|undefined {
    return this.tabs.find(t => t.id === this.active);
  }

  get inSpace(): Tab[] {
    return this.tabs.filter(t => this.spaceOf_.get(t.id) === this.space);
  }

  get address(): string {
    const url = this.current?.url || '';
    if (!/^https?:/.test(url)) {
      return 'Search or open';
    }
    return new URL(url).host.replace(/^www\./, '');
  }

  // Commands in the order of the confirmed concept.
  get results(): Row[] {
    const text = this.query.trim();
    const words = text.toLowerCase().split(/\s+/).filter(w => w);
    const {right} = this.settings;
    const rows: Row[] = [
      ...this.tabs.filter(t => t.id !== this.active).map(t => ({
        name: t.title,
        kind: 'Switch to tab',
        icon: t.favicon.dataUrl,
        run: () => this.go(t.id),
      })),
      {
        name: this.second ? 'Close split view' : 'Open split view',
        kind: 'Action',
        key: 'Alt S',
        run: () => this.toggleSplit(),
      },
      {
        name: this.hidden_ ? 'Show the sidebar' : 'Hide the sidebar',
        kind: 'Action',
        key: 'Ctrl S',
        run: () => this.toggleSidebar(),
      },
      {
        name: 'Customize Orb',
        kind: 'Action',
        key: 'Alt C',
        run: () => this.togglePanel(),
      },
      ...(this.active ? [{
        name: 'Close this tab',
        kind: 'Action',
        key: 'Alt W',
        run: () => this.close(this.active),
      }] :
                        []),
      {
        name: right ? 'Move the sidebar to the left' :
                      'Move the sidebar to the right',
        kind: 'Action',
        run: () => this.change({right: !right}),
      },
      ...SPACES
          .map((s, i) => ({
                 name: 'Go to ' + s.name,
                 kind: 'Space',
                 color: this.settings.lights[i],
                 run: () => this.enter(i),
               }))
          .filter((_, i) => i !== this.space),
      ...LIGHTS.map(([name, color]) => ({
                      name: 'Light: ' + name,
                      kind: 'Action',
                      color,
                      run: () => this.setLight(color),
                    })),
    ];
    if (!text) {
      return rows.slice(0, 7);
    }
    const hits =
        rows.filter(
                r => words.every(
                    w => (r.name + ' ' + r.kind).toLowerCase().includes(w)))
            .slice(0, 5);
    const url = toUrl(text);
    const open = {
      name: url.search ? `Search for “${text}”` : text,
      kind: url.search ? 'DuckDuckGo' : 'Open',
      run: () => this.open_(url.url),
    };
    // An address comes first. Otherwise something that is already here does.
    return url.search && hits.length ? [...hits, open] : [open, ...hits];
  }

  // Tabs.

  go(id: string) {
    const space = this.spaceOf_.get(id);
    if (space === undefined || !this.webviews_.has(id)) {
      return;
    }
    if (space !== this.space) {
      this.lastIn_[space] = id;
      this.enter(space);
      return;
    }
    if (id !== this.active) {
      if (this.second && id === this.second) {
        this.second = this.active;
      } else if (this.second && this.left_ === this.active) {
        this.left_ = id;
      }
      this.active = id;
      this.lastIn_[space] = id;
      this.switching_++;
      this.service_.activateTab(id).catch(() => {}).then(
          () => this.switching_--);
    }
    this.showPages_();
  }

  close(id: string) {
    if (!this.webviews_.has(id)) {
      return;
    }
    const list = this.inSpace;
    const i = list.findIndex(t => t.id === id);
    if (id === this.active && !this.second && list.length > 1) {
      // The next tab is there at once, before the browser has closed this one.
      this.go((list[i + 1] || list[i - 1])!.id);
    } else if (id === this.active && list.length === 1) {
      this.active = '';
      this.showPages_();
    }
    this.service_.closeNodes([id]);
  }

  async newTab(url: string|null = null) {
    const tab = await this.service_.createTabAt(null, url);
    this.add_(tab);
    this.go(tab.id);
  }

  step(by: number) {
    const list = this.inSpace;
    const i = list.findIndex(t => t.id === this.active);
    const next = list[(i + by + list.length) % list.length];
    if (next) {
      this.go(next.id);
    }
  }

  back() {
    this.webviews_.get(this.active)?.goBack();
  }

  forward() {
    this.webviews_.get(this.active)?.goForward();
  }

  // The pages before or after this one, as a menu.
  openHistory(e: Event, back: boolean) {
    e.preventDefault();
    this.browser_.handler.showBackForwardMenu(back);
  }

  private async askHistory_() {
    const id = this.active;
    const page = this.webviews_.get(id);
    const [back, forward] = page ?
        await Promise.all([page.canGoBack(), page.canGoForward()]) :
        [false, false];
    // Another tab may have been chosen in the meantime.
    if (id === this.active) {
      this.canBack = back;
      this.canForward = forward;
    }
  }

  siteControls() {
    this.webviews_.get(this.active)?.openPageInfoMenu();
  }

  private open_(url: string) {
    const page = this.webviews_.get(this.active);
    if (this.command === 'here' && page) {
      page.navigate(url);
    } else {
      this.newTab(url);
    }
  }

  private async loadTabs_() {
    const snapshot = await this.service_.getTabs();
    const found: Tab[] = [];
    const walk = (c: Container) => {
      if (c.data.tab) {
        found.push(c.data.tab);
      }
      c.children?.forEach(walk);
    };
    walk(snapshot.tabStrip);
    found.forEach(t => this.add_(t));
    this.observation_.bind(snapshot.stream.handle);
    this.active = (found.find(t => t.isActive) || found[0])?.id || '';
    this.lastIn_[0] = this.active;
    this.showPages_();
    if (this.typed_ && this.command) {
      this.command = this.placeForTyping_();
    } else if (!this.command && EMPTY.test(this.current?.url || '')) {
      this.openCommand('here');
    }
  }

  // The browser keeps what is typed while the window opens. It goes into the
  // command bar. Chromium drops keys until a page has drawn its first picture,
  // so the bar gets them itself only after that.
  private async takeTyping_() {
    let painted = false;
    new PerformanceObserver((_, observer) => {
      painted = true;
      observer.disconnect();
    }).observe({type: 'paint', buffered: true});
    for (;;) {
      const ready = painted;
      const {text} = await this.browser_.handler.takeTypedText(ready);
      if (!text) {
        if (ready) {
          this.typed_ = false;
          return;
        }
        await new Promise(requestAnimationFrame);
        continue;
      }
      // The browser may have opened the bar already, with the page's address in
      // it. What is typed replaces that address.
      if (!this.command || !this.typed_) {
        this.typed_ = true;
        this.openCommand(this.placeForTyping_());
        this.query = '';
      }
      const end = text.indexOf('\n');
      this.query += end < 0 ? text : text.slice(0, end);
      await this.updateComplete;
      if (end >= 0) {
        await this.tabsLoaded_;
        const row = this.results[this.choice];
        if (row) {
          this.run(row);
        }
      }
    }
  }

  // A page that came back from the last time must not be replaced.
  private placeForTyping_(): 'here'|'new' {
    const url = this.current?.url;
    return !url || EMPTY.test(url) ? 'here' : 'new';
  }

  private add_(tab: Tab, index: number = this.tabs.length) {
    if (this.webviews_.has(tab.id)) {
      return;
    }
    const page = new TabWebviewElement(tab.id, false);
    page.mayFocus = () => !this.command;
    this.webviews_.set(tab.id, page);
    this.spaceOf_.set(tab.id, this.space);
    this.get_('.pages').appendChild(page);
    this.tabs = this.tabs.toSpliced(index, 0, tab);
  }

  // Shows the right pages. Only the page's visibility and place change, so a
  // page that is already loaded is there in the next frame. A page is attached
  // when it is shown for the first time, otherwise all saved tabs would load at
  // once.
  private showPages_() {
    if (this.second && !this.webviews_.has(this.second)) {
      this.second = '';
    }
    const split = !!this.second;
    if (split && this.left_ !== this.active && this.left_ !== this.second) {
      this.left_ = this.active;
    }
    this.root_.classList.toggle('split', split);
    this.root_.classList.toggle('empty', !this.active);
    for (const [id, page] of this.webviews_) {
      const shown = id === this.active || (split && id === this.second);
      if (shown) {
        page.attachTabContents();
      }
      page.classList.toggle('shown', shown);
      page.classList.toggle('first', split && shown && id === this.left_);
      page.classList.toggle('second', split && shown && id !== this.left_);
      if ((id === this.active) !== page.classList.contains('active')) {
        page.setActive(id === this.active);
      }
    }
  }

  // News from the browser.

  onTabsCreated(event: OnTabsCreatedEvent) {
    for (const {tab, position} of event.tabs) {
      this.add_(tab, position.index);
      if (tab.isActive) {
        this.go(tab.id);
      }
    }
  }

  onNodesClosed(event: OnNodesClosedEvent) {
    for (const id of event.nodeIds) {
      const page = this.webviews_.get(id);
      if (!page) {
        continue;
      }
      if (id === this.second) {
        this.second = '';
      } else if (id === this.active) {
        const list = this.inSpace;
        const i = list.findIndex(t => t.id === id);
        this.active = this.second || (list[i + 1] || list[i - 1])?.id || '';
        this.second = '';
      }
      this.webviews_.delete(id);
      this.spaceOf_.delete(id);
      this.lastIn_ = this.lastIn_.map(x => x === id ? '' : x);
      this.tabs = this.tabs.filter(t => t.id !== id);
      page.remove();
    }
    this.showPages_();
  }

  onDataChanged(event: OnDataChangedEvent) {
    const tab = event.tab?.data;
    if (!tab) {
      return;
    }
    this.tabs = this.tabs.map(t => t.id === tab.id ? tab : t);
    // After the last tab of a space is closed, the browser picks one from
    // another space. The window stays in the empty space.
    const stay = !this.active && this.spaceOf_.get(tab.id) !== this.space;
    if (tab.isActive && !this.switching_ && !stay && tab.id !== this.active) {
      this.go(tab.id);
    }
  }

  onNodeMoved(event: OnNodeMovedEvent) {
    const tab = this.tabs.find(t => t.id === event.id);
    if (tab && this.tabs.indexOf(tab) !== event.to.index) {
      this.tabs = this.tabs.filter(t => t !== tab)
                      .toSpliced(event.to.index, 0, tab);
    }
  }

  onCollectionCreated(_event: OnCollectionCreatedEvent) {}

  // Spaces.

  enter(space: number) {
    if (space === this.space) {
      return;
    }
    const from = (space > this.space ? 1 : -1) * 34;
    this.space = space;
    this.second = '';
    const list = this.inSpace;
    const next = list.find(t => t.id === this.lastIn_[space]) || list[0];
    this.active = '';
    if (next) {
      this.go(next.id);
    } else {
      this.showPages_();
    }
    this.get_('.list').animate(
        [
          {opacity: 0, transform: `translateX(${from}px)`},
          {opacity: 1, transform: 'none'},
        ],
        {duration: duration(260), easing: GLIDE});
  }

  // The sidebar.

  // How far the page area starts from the window's edge next to the sidebar.
  private get docked_(): number {
    return this.settings.side + 2 * GAP;
  }

  private setBeside_(value: number) {
    this.root_.style.setProperty('--beside', value + 'px');
  }

  private get beside_(): number {
    return parseFloat(this.root_.style.getPropertyValue('--beside'));
  }

  // Lets the sidebar leave or come back. The page is laid out once: at the
  // start with its final, wide size when the sidebar leaves, and at the end
  // when it comes back. In between, the graphics process only moves pictures.
  async toggleSidebar() {
    const side = this.get_('.side');
    const pages = this.get_('.pages');
    const shade = this.get_('.shade');
    const stage = this.get_('.stage');
    const {classList} = this.root_;
    const sign = this.settings.right ? -1 : 1;
    const page = this.beside_ - GAP + sign * shiftOf(pages);
    let at = shiftOf(side);
    if (this.card_) {
      at += sign * 8;
    } else if (classList.contains('away')) {
      at = -sign * this.docked_;
    }
    this.card_ = false;
    this.hidden_ = !this.hidden_;
    classList.remove('away', 'card');
    classList.add('moving');
    stage.classList.add('moving');
    this.setBeside_(GAP);
    const target = this.hidden_ ? 0 : this.docked_ - GAP;
    const moves = [{
      el: side,
      from: at,
      to: this.hidden_ ? -sign * this.docked_ : 0,
    }];
    if (!this.settings.right) {
      // On the left, the sidebar pushes the page. On the right it covers it,
      // because the page starts at the left and must not jump.
      moves.push({el: pages, from: page, to: target});
      moves.push({el: shade, from: page, to: target});
    }
    if (!await slide(moves, SLIDE_MS)) {
      return;
    }
    classList.toggle('away', this.hidden_);
    if (!this.hidden_) {
      this.setBeside_(this.docked_);
    }
    classList.remove('moving');
    stage.classList.remove('moving');
    settle(side, pages, shade);
  }

  // With a hidden sidebar, the window's edge brings it back as a card.
  async peek(show: boolean) {
    if (!this.hidden_ || show === this.card_ ||
        this.root_.classList.contains('moving') || this.held ||
        (!show && this.panel)) {
      return;
    }
    const side = this.get_('.side');
    const sign = this.settings.right ? -1 : 1;
    const off = -sign * (this.docked_ + 40);
    const from = this.root_.classList.contains('card') ? shiftOf(side) : off;
    this.card_ = show;
    this.root_.classList.remove('away');
    this.root_.classList.add('card');
    if (await slide([{el: side, from, to: show ? 0 : off}], 220) && !show) {
      this.root_.classList.replace('card', 'away');
      settle(side);
    }
  }

  peekIn() {
    this.peek(true);
  }

  // While the width changes, the page keeps one wide size and is only moved.
  // The width is set on the sidebar alone: as a variable of the whole window,
  // it would have every element styled anew with each step.
  resizeSidebar(e: PointerEvent) {
    const grip = e.currentTarget as HTMLElement;
    const sign = this.settings.right ? -1 : 1;
    const start = e.clientX;
    const {side} = this.settings;
    const box = this.get_('.side');
    const pages = this.get_('.pages');
    const shade = this.get_('.shade');
    const stage = this.get_('.stage');
    grip.setPointerCapture(e.pointerId);
    this.setBeside_(SIDE_MIN + 2 * GAP);
    stage.classList.add('moving');
    this.root_.classList.add('dragging');
    let width = side;
    const place = () => {
      box.style.width = width + 'px';
      if (!this.settings.right) {
        pages.style.transform = shade.style.transform =
            `translateX(${width - SIDE_MIN}px)`;
      }
    };
    place();
    const move = (m: PointerEvent) => {
      width = Math.round(Math.min(
          SIDE_MAX, Math.max(SIDE_MIN, side + sign * (m.clientX - start))));
      place();
    };
    grip.addEventListener('pointermove', move);
    grip.addEventListener('lostpointercapture', () => {
      grip.removeEventListener('pointermove', move);
      this.root_.classList.remove('dragging');
      this.root_.style.setProperty('--side', width + 'px');
      box.style.width = '';
      this.change({side: width});
      pages.style.transform = shade.style.transform = '';
      stage.classList.remove('moving');
      this.setBeside_(this.docked_);
    }, {once: true});
  }

  resizeSidebarByKey(e: KeyboardEvent) {
    const by = {ArrowLeft: -10, ArrowRight: 10}[e.key];
    if (by) {
      const side = this.settings.side + (this.settings.right ? -by : by);
      this.change({side: Math.min(SIDE_MAX, Math.max(SIDE_MIN, side))});
      this.setBeside_(this.docked_);
      e.preventDefault();
    }
  }

  // Split view.

  async toggleSplit() {
    if (this.second) {
      // The page in use stays and gets its full size below the leaving one.
      const page = this.webviews_.get(this.second)!;
      const way = this.second === this.left_ ? -1 : 1;
      const {left, width} = getComputedStyle(page);
      this.second = '';
      this.showPages_();
      page.style.left = left;
      page.style.width = width;
      page.classList.add('leaving');
      this.get_('.stage').classList.add('moving');
      const done = await slide([{el: page, from: shiftOf(page), to: way * (page.offsetWidth + 40)}], 220);
      page.classList.remove('leaving');
      page.style.left = page.style.width = '';
      if (done) {
        this.get_('.stage').classList.remove('moving');
        settle(page);
      }
      return;
    }
    const list = this.inSpace;
    const i = list.findIndex(t => t.id === this.active);
    let other = (list[i + 1] || list[i - 1])?.id;
    if (!other) {
      const tab = await this.service_.createTabAt(null, null);
      this.add_(tab);
      other = tab.id;
    }
    const page = this.webviews_.get(other)!;
    this.left_ = this.active;
    this.second = other;
    this.showPages_();
    this.get_('.stage').classList.add('moving');
    if (await slide([{el: page, from: page.offsetWidth + 12, to: 0}], 220)) {
      this.get_('.stage').classList.remove('moving');
      settle(page);
    }
  }

  resizeSplit(e: PointerEvent) {
    const grip = e.currentTarget as HTMLElement;
    const box = this.get_('.pages').getBoundingClientRect();
    grip.setPointerCapture(e.pointerId);
    this.root_.classList.add('dragging');
    const move = (m: PointerEvent) =>
        this.setPart_((m.clientX - box.left) / box.width);
    grip.addEventListener('pointermove', move);
    grip.addEventListener('lostpointercapture', () => {
      grip.removeEventListener('pointermove', move);
      this.root_.classList.remove('dragging');
    }, {once: true});
  }

  resizeSplitByKey(e: KeyboardEvent) {
    const by = {ArrowLeft: -.05, ArrowRight: .05}[e.key];
    if (by) {
      this.setPart_(this.part_ + by);
      e.preventDefault();
    }
  }

  private setPart_(part: number) {
    this.part_ = Math.min(.75, Math.max(.25, part));
    this.root_.style.setProperty('--part', String(this.part_));
  }

  // Dragging a tab. It follows the pointer, and its neighbours make room.
  press(e: PointerEvent, id: string) {
    if (e.button === 1) {
      e.preventDefault();
      this.close(id);
      return;
    }
    if (e.button !== 0 || (e.target as HTMLElement).closest('.x')) {
      return;
    }
    // On press instead of on release, so that the page is there earlier.
    this.go(id);
    const row = e.currentTarget as HTMLElement;
    const list = this.get_('.list');
    const start = e.clientY;
    const grab = e.clientY - row.getBoundingClientRect().top;
    let y = start;
    // Where the row would be without following the pointer.
    const home = () => row.offsetTop - list.scrollTop +
        list.getBoundingClientRect().top + list.clientTop;
    const follow = () => {
      row.style.transform = `translateY(${y - grab - home()}px)`;
    };
    const move = async (m: PointerEvent) => {
      y = m.clientY;
      if (!this.held) {
        if (Math.abs(y - start) < 4) {
          return;
        }
        this.held = id;
        row.setPointerCapture(m.pointerId);
      }
      follow();
      const step = this.settings.row + 2;
      const mine = this.inSpace;
      const i = mine.findIndex(t => t.id === id);
      const to = Math.min(
          mine.length - 1,
          Math.max(0, i + Math.round((y - grab - home()) / step)));
      if (to !== i) {
        const target = this.tabs.indexOf(mine[to]!);
        const tab = mine[i]!;
        this.tabs =
            this.tabs.filter(t => t !== tab).toSpliced(target, 0, tab);
        await this.updateComplete;
        follow();
      }
    };
    const end = () => {
      row.removeEventListener('pointermove', move);
      row.removeEventListener('pointerup', end);
      row.removeEventListener('pointercancel', end);
      if (!this.held) {
        return;
      }
      const from = row.style.transform;
      row.style.transform = '';
      row.animate(
          [{transform: from}, {transform: 'none'}],
          {duration: duration(200), easing: GLIDE});
      this.held = '';
      this.service_.moveNode(id, {
        path: {components: []},
        index: this.tabs.findIndex(t => t.id === id),
      });
    };
    row.addEventListener('pointermove', move);
    row.addEventListener('pointerup', end);
    row.addEventListener('pointercancel', end);
  }

  // What opens on top.

  openCommand(where: 'here'|'new') {
    this.panel = false;
    const url = this.current?.url || '';
    this.query = where === 'here' && /^https?:/.test(url) ? url : '';
    this.choice = 0;
    this.command = where;
  }

  openForNewTab() {
    this.openCommand('new');
  }

  async closeCommand() {
    if (!this.command) {
      return;
    }
    await this.leave_('.cmd', '.veil');
    this.command = '';
    this.webviews_.get(this.active)?.setActive(true);
  }

  run(row: Row) {
    row.run();
    this.closeCommand();
  }

  onCommandKey(e: KeyboardEvent) {
    const rows = this.results;
    const by = {ArrowDown: 1, ArrowUp: -1}[e.key];
    if (by) {
      this.choice = (this.choice + by + rows.length) % rows.length;
      e.preventDefault();
    } else if (e.key === 'Enter') {
      const row = rows[this.choice];
      if (row) {
        this.run(row);
      }
      e.preventDefault();
    }
  }

  async togglePanel() {
    if (this.panel) {
      await this.leave_('.panel');
      this.panel = false;
    } else {
      this.panel = true;
    }
  }

  private async leave_(...selectors: string[]) {
    const gone = selectors.map(s => this.get_(s, true)).filter(e => !!e);
    gone.forEach(e => e.classList.add('out'));
    await Promise.all(
        gone.flatMap(e => e.getAnimations()).map(a => a.finished))
        .catch(() => {});
  }

  // Look and settings.

  change(values: Partial<Settings>) {
    this.settings = {...this.settings, ...values};
    localStorage.setItem('orb', JSON.stringify(this.settings));
  }

  setLight(color: string) {
    this.change({lights: this.settings.lights.with(this.space, color)});
  }

  reset() {
    this.change({...BASE, right: this.settings.right});
    if (!this.hidden_) {
      this.setBeside_(this.docked_);
    }
  }

  private applyLook_() {
    const {lights, mode, right, tint, round, row, side} = this.settings;
    const {style, classList} = this.root_;
    style.setProperty('--orb', lights[this.space]!);
    style.setProperty('--tint', tint + '%');
    style.setProperty('--round', round + 'px');
    style.setProperty('--row', row + 'px');
    style.setProperty('--side', side + 'px');
    style.setProperty('--part', String(this.part_));
    classList.toggle('right', right);
    classList.toggle(
        'dark', mode === 'dark' || (mode === 'auto' && this.dark_.matches));
  }

  // The highlight glides from tab to tab.
  private placePill_(jump: boolean) {
    const pill = this.get_('.pill');
    const row = this.rows_().get(this.active);
    pill.style.opacity = row && this.held !== this.active ? '1' : '0';
    if (row) {
      pill.style.transition = jump ? 'none' : '';
      pill.style.transform = `translateY(${row.offsetTop}px)`;
    }
  }

  // Window.

  minimize() {
    this.browser_.handler.minimize();
  }

  maximize() {
    if (outerWidth >= screen.availWidth && outerHeight >= screen.availHeight) {
      this.browser_.handler.restore();
    } else {
      this.browser_.handler.maximize();
    }
  }

  closeWindow() {
    this.browser_.handler.close();
  }

  openMenu(e: Event) {
    e.preventDefault();
    this.browser_.handler.openAppMenu();
  }

  private shortcut_(name: string, ctrl: boolean, alt: boolean): boolean {
    const key = name.toLowerCase();
    const step = {arrowdown: 1, arrowup: -1}[key];
    if (key === 'escape' && (this.command || this.panel)) {
      this.command ? this.closeCommand() : this.togglePanel();
    } else if (ctrl && key === 'k') {
      this.command ? this.closeCommand() : this.openCommand('new');
    } else if (ctrl && key === 't') {
      this.openCommand('new');
    } else if (ctrl && key === 's') {
      this.toggleSidebar();
    } else if (alt && step) {
      this.step(step);
    } else if (alt && key === 's') {
      this.toggleSplit();
    } else if ((ctrl || alt) && key === 'w') {
      this.close(this.active);
    } else if (alt && key === 'c') {
      this.togglePanel();
    } else if (alt && /^[1-3]$/.test(key)) {
      this.enter(Number(key) - 1);
    } else {
      return false;
    }
    return true;
  }

  private get root_(): HTMLElement {
    return this.get_('.ow');
  }

  private rows_(): Map<string, HTMLElement> {
    return new Map([...this.shadowRoot.querySelectorAll<HTMLElement>('.tw')].map(
        el => [el.dataset['id']!, el]));
  }

  private get_<T extends HTMLElement = HTMLElement>(selector: string): T;
  private get_<T extends HTMLElement = HTMLElement>(
      selector: string, optional: true): T|null;
  private get_(selector: string): HTMLElement|null {
    return this.shadowRoot.querySelector<HTMLElement>(selector);
  }
}

function load(): Settings {
  try {
    return {...BASE, ...JSON.parse(localStorage.getItem('orb') || '{}')};
  } catch {
    return BASE;
  }
}

// What someone typed is an address, or something to search for.
function toUrl(text: string): {url: string, search: boolean} {
  if (/^(https?|file|chrome):\/\//i.test(text)) {
    return {url: text, search: false};
  }
  if (/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(text)) {
    return {url: 'http://' + text, search: false};
  }
  if (/^[^\s/]+\.[a-z\d-]{2,}(:\d+)?(\/\S*)?$/i.test(text)) {
    return {url: 'https://' + text, search: false};
  }
  return {
    url: 'https://duckduckgo.com/?q=' + encodeURIComponent(text),
    search: true,
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'orb-app': OrbAppElement;
  }
}

customElements.define(OrbAppElement.is, OrbAppElement);
