// Tests the original uBlock Origin, loaded from a folder with
// ORB_EXTRA=--load-extension=<folder>: its filters, a test page and two real websites.
const connect = require('./cdp.js');
const page = 'http://127.0.0.1:8123/ads.html';

async function visit(tab, url, ms) {
  tab.events.length = 0;
  await tab.send('Page.navigate', { url });
  await tab.sleep(ms);
}
const of = (tab, method) => tab.events.filter((m) => m.method === 'Network.' + method).map((m) => m.params);
const blocked = (tab) => of(tab, 'loadingFailed').filter((p) => /BLOCKED_BY_CLIENT/.test(p.errorText)).length;
const replaced = (tab) =>
  of(tab, 'requestWillBeSent').filter(
    (p) => p.redirectResponse && /^(data|chrome-extension):/.test(p.request.url),
  ).length;

(async () => {
  const tab = await connect(9334);
  // Extensions from a folder run only in developer mode, which a new profile does not have.
  await visit(tab, 'chrome://extensions/', 2000);
  await tab.eval('chrome.developerPrivate.updateProfileConfiguration({ inDeveloperMode: true })');
  // Looking into the extension while it starts would load its parts in the wrong order.
  await tab.sleep(10000);
  const background = await connect(9334, 'background.html', 'background_page');
  await background.eval(
    "import('/js/background.js').then((m) => (window.orb = m.default), (e) => (window.orb = String(e))); 1",
  );
  const state = `JSON.stringify({
    version: chrome.runtime.getManifest().version,
    manifest: chrome.runtime.getManifest().manifest_version,
    ready: orb.readyToFilter,
    filters: Object.values(orb.availableFilterLists).reduce((n, l) => n + (l.off ? 0 : l.entryUsedCount || 0), 0),
  })`;
  // On the first start it loads its filter lists.
  let result = '';
  for (let i = 0; i < 30 && !result.includes('"ready":true'); i++) {
    await tab.sleep(2000);
    result = String(await background.eval(state));
  }
  console.log('uBlock Origin', result);

  await tab.send('Network.enable');
  await visit(tab, page, 4000);
  await tab.eval('run()');
  console.log('test page: blocked', blocked(tab), 'replaced', replaced(tab));

  // It hides nothing on pages of this computer, so the boxes go into a public page.
  await visit(tab, 'https://example.com/', 4000);
  await tab.eval(`document.body.innerHTML =
    '<div class="adsbygoogle" style="height:90px">ad</div><div id="ad-banner" class="ad-banner" style="height:90px">ad</div><div class="ad-slot sponsored-ads" style="height:90px">ad</div><div class="content" style="height:90px">content</div>'; 1`);
  await tab.sleep(3000);
  const boxes = `[...document.querySelectorAll('div')].map((e) => e.className + '=' + getComputedStyle(e).display).join(', ')`;
  console.log('boxes:', await tab.eval(boxes));

  for (const url of ['https://www.speedtest.net/', 'https://www.independent.co.uk/']) {
    await visit(tab, url, 15000);
    console.log(
      url,
      'requests',
      of(tab, 'requestWillBeSent').length,
      'blocked',
      blocked(tab),
      'replaced',
      replaced(tab),
    );
  }
  setTimeout(() => process.exit(), 300);
})().catch((e) => {
  console.log('ERR', e.message);
  setTimeout(() => process.exit(1), 300);
});
