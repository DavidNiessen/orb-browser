// Orb: what the window shows, in the order of the confirmed design concept.

import {html, nothing, repeat} from '//resources/lit/v3_0/lit.rollup.js';

import type {OrbAppElement, Row, Settings} from './orb_app.js';
import {LIGHTS, SPACES} from './orb_app.js';

const svg = (d: string, size = 16) => html`<svg width="${size}" height="${size}"
    viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.6"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="${d}"></path></svg>`;

const CLOSE = svg('M5 5l8 8M13 5l-8 8');
const PLUS = svg('M9 4v10M4 9h10');
const BACK = svg('M11 4.5L6.5 9l4.5 4.5');
const FORWARD = svg('M7 4.5L11.5 9 7 13.5');
const SHIELD = svg(
    'M9 2.5l5.5 2v4.2c0 3.3-2.3 5.7-5.5 6.8-3.2-1.1-5.5-3.5-5.5-6.8V4.5z');
const FRAME = 'M5.5 3h7a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z';
const SPLIT = svg(FRAME + 'M9 3v12', 18);
const HIDE = svg(FRAME + 'M6.8 3v12M12.2 7.2L10.4 9l1.8 1.8', 18);
const SHOW = svg(FRAME + 'M6.8 3v12M10.4 7.2L12.2 9l-1.8 1.8', 18);
const SLIDERS = svg(
    'M2.5 5.5h6M12.5 5.5h3M2.5 12.5h3M9.5 12.5h6' +
        'M12.5 5.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0' +
        'M9.5 12.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    18);

function tabs(app: OrbAppElement) {
  return repeat(app.inSpace, tab => tab.id, tab => html`
<div class="tw ${app.held === tab.id ? 'held' : ''}" data-id="${tab.id}"
    ?data-on="${app.active === tab.id}" style="height: ${app.settings.row}px"
    @pointerdown="${(e: PointerEvent) => app.press(e, tab.id)}">
  <button class="tab" aria-current="${app.active === tab.id}"
      @click="${() => app.go(tab.id)}">
    ${tab.favicon.dataUrl ?
      html`<img class="icon" src="${tab.favicon.dataUrl}" alt="">` :
      html`<i class="icon none"></i>`}
    <span>${tab.title}</span>
  </button>
  <button class="x" aria-label="Close ${tab.title}"
      @click="${() => app.close(tab.id)}">${CLOSE}</button>
</div>`);
}

function sidebar(app: OrbAppElement) {
  return html`
<aside class="side" aria-label="Sidebar" @pointerleave="${() => app.peek(false)}">
  <div class="win">
    <button class="tip start" data-tip="Back  Alt ←" aria-label="Back"
        data-way="back" ?disabled="${!app.canBack}" @click="${() => app.back()}"
        @contextmenu="${(e: Event) => app.openHistory(e, true)}">
      ${BACK}</button>
    <button class="tip start" data-tip="Forward  Alt →"
        aria-label="Forward" data-way="forward" ?disabled="${!app.canForward}"
        @click="${() => app.forward()}"
        @contextmenu="${(e: Event) => app.openHistory(e, false)}">
      ${FORWARD}</button>
    <button class="push" aria-label="Minimize" @click="${() => app.minimize()}">
      ${svg('M5 9h8', 14)}</button>
    <button aria-label="Maximize" @click="${() => app.maximize()}">
      ${svg('M5 5h8v8H5z', 14)}</button>
    <button aria-label="Close window" @click="${() => app.closeWindow()}">
      ${svg('M5 5l8 8M13 5l-8 8', 14)}</button>
  </div>
  <div class="bar">
    <button class="orb tip start" data-tip="Command bar  Ctrl K"
        aria-label="Open the command bar"
        @click="${() => app.openCommand('new')}"
        @contextmenu="${(e: Event) => app.openMenu(e)}"></button>
    <div class="addr">
      <button class="ic shield tip start" data-tip="Site controls"
          aria-label="Site controls" @click="${() => app.siteControls()}">
        ${SHIELD}</button>
      <button aria-label="Address: ${app.address}"
          @click="${() => app.openCommand('here')}">${app.address}</button>
    </div>
    <button class="ic tip end" data-tip="Split view" aria-label="Split view"
        aria-pressed="${!!app.second}" @click="${() => app.toggleSplit()}">
      ${SPLIT}</button>
  </div>
  <nav class="list" aria-label="Tabs">
    <div class="pill"></div>
    <div class="label">
      <span>Today</span>
      <button class="ic tip end" data-tip="New tab" aria-label="New tab"
          @click="${() => app.openCommand('new')}">${PLUS}</button>
    </div>
    ${tabs(app)}
  </nav>
  <div class="foot">
    ${SPACES.map((space, i) => html`
    <button class="space tip start up" data-tip="${space.name}  Alt ${i + 1}"
        aria-label="${space.name}" aria-pressed="${app.space === i}"
        @click="${() => app.enter(i)}">
      <i style="background: ${app.settings.lights[i]};
          border-radius: ${space.shape}"></i>
      ${app.space === i ? html`<span>${space.name}</span>` : nothing}
    </button>`)}
    <button class="ic tip end up push"
        data-tip="${app.hidden_ ? 'Keep it open' : 'Hide'}  Ctrl S"
        aria-label="${app.hidden_ ? 'Show the sidebar' : 'Hide the sidebar'}"
        @click="${() => app.toggleSidebar()}">
      ${app.hidden_ ? SHOW : HIDE}</button>
    <button class="ic tip end up" data-tip="Customize  Alt C"
        aria-label="Customize" aria-expanded="${app.panel}"
        @click="${() => app.togglePanel()}">${SLIDERS}</button>
  </div>
  <div class="size" role="separator" tabindex="0" aria-orientation="vertical"
      aria-label="Sidebar width" aria-valuemin="210" aria-valuemax="380"
      aria-valuenow="${app.settings.side}"
      @pointerdown="${(e: PointerEvent) => app.resizeSidebar(e)}"
      @keydown="${(e: KeyboardEvent) => app.resizeSidebarByKey(e)}"></div>
</aside>`;
}

function dot(row: Row) {
  return row.icon ?
      html`<img class="icon" src="${row.icon}" alt="">` :
      html`<i class="dot" style="background: ${row.color || 'var(--line)'}">
          </i>`;
}

function commandBar(app: OrbAppElement) {
  return html`
<div class="veil" @click="${() => app.closeCommand()}"></div>
<section class="cmd" role="dialog" aria-modal="true" aria-label="Command bar">
  <div class="find">
    <i class="ball"></i>
    <input role="combobox" autocomplete="off" spellcheck="false"
        aria-expanded="true" aria-autocomplete="list" aria-controls="results"
        aria-activedescendant="r${app.choice}"
        aria-label="Search, open or do anything"
        placeholder="Search, open or do anything" .value="${app.query}"
        @input="${(e: Event) => {
          app.query = (e.target as HTMLInputElement).value;
          app.choice = 0;
        }}"
        @keydown="${(e: KeyboardEvent) => app.onCommandKey(e)}">
  </div>
  <div role="listbox" id="results" aria-label="Results">
    ${app.results.map((row, i) => html`
    <div class="row" role="option" id="r${i}"
        aria-selected="${app.choice === i}"
        @pointermove="${() => app.choice = i}" @click="${() => app.run(row)}">
      ${dot(row)}<span>${row.name}</span><small>${row.kind}</small>
      ${row.key ? html`<kbd>${row.key}</kbd>` : nothing}
    </div>`)}
  </div>
  <div class="hint">
    <span><kbd>↑</kbd> <kbd>↓</kbd> choose</span>
    <span><kbd>Enter</kbd> open</span>
    <span><kbd>Esc</kbd> close</span>
    <span class="push">Nothing is sent until you press Enter</span>
  </div>
</section>`;
}

function choice(
    app: OrbAppElement, label: string,
    options: Array<[string, boolean, Partial<Settings>]>) {
  return html`
<div class="field"><span>${label}</span>
  <div class="seg" role="group" aria-label="${label}">
    ${options.map(([name, on, values]) => html`
    <button aria-pressed="${on}" @click="${() => app.change(values)}">
      ${name}</button>`)}
  </div>
</div>`;
}

function slider(
    app: OrbAppElement, label: string, key: 'tint'|'round'|'row', min: number,
    max: number) {
  const value = app.settings[key];
  return html`
<label class="field"><span>${label}<b>${value}</b></span>
  <input type="range" min="${min}" max="${max}" .value="${String(value)}"
      aria-label="${label}"
      @input="${(e: Event) => app.change({
        [key]: Number((e.target as HTMLInputElement).value),
      })}">
</label>`;
}

function panel(app: OrbAppElement) {
  const right = app.settings.right;
  const mode = app.settings.mode;
  const light = app.settings.lights[app.space];
  return html`
<section class="panel" role="dialog" aria-label="Customize">
  <div class="head"><h2>Customize</h2>
    <button class="ic" aria-label="Close" @click="${() => app.togglePanel()}">
      ${CLOSE}</button></div>
  <div class="field">
    <span>Light<b>${LIGHTS.find(l => l[1] === light)?.[0]}</b></span>
    <div class="sw" role="group" aria-label="Light">
      ${LIGHTS.map(([name, color]) => html`
      <button style="background: ${color}" aria-label="${name}"
          aria-pressed="${color === light}"
          @click="${() => app.setLight(color)}"></button>`)}
    </div>
  </div>
  ${choice(app, 'Tabs', [
    ['Left', !right, {right: false}],
    ['Right', right, {right: true}],
  ])}
  ${choice(app, 'Appearance', [
    ['Auto', mode === 'auto', {mode: 'auto'}],
    ['Light', mode === 'light', {mode: 'light'}],
    ['Dark', mode === 'dark', {mode: 'dark'}],
  ])}
  ${app.more ? html`
    ${slider(app, 'Strength of the light', 'tint', 0, 60)}
    ${slider(app, 'Page corners', 'round', 0, 28)}
    ${slider(app, 'Tab height', 'row', 28, 46)}` : nothing}
  <div class="two">
    <button class="more" aria-expanded="${app.more}"
        @click="${() => app.more = !app.more}">
      ${app.more ? 'Less' : 'More'}</button>
    <button class="more" @click="${() => app.reset()}">Reset</button>
  </div>
</section>`;
}

export function getHtml(this: OrbAppElement) {
  return html`
<div class="ow">
  <div class="shade"></div>
  <main class="stage">
    <div class="pages">
      <div class="gap" role="separator" tabindex="0" aria-label="Split position"
          aria-orientation="vertical"
          @pointerdown="${this.resizeSplit}"
          @keydown="${this.resizeSplitByKey}"></div>
      <div class="none-open">
        <h1>Nothing open</h1>
        <p>That is a good place to start. Type where you want to go.</p>
        <button class="more" @click="${this.openForNewTab}">
          Open something</button>
      </div>
    </div>
  </main>
  <div class="edge" @pointerenter="${this.peekIn}"></div>
  ${sidebar(this)}
  ${this.panel ? panel(this) : nothing}
  ${this.command ? commandBar(this) : nothing}
</div>`;
}
