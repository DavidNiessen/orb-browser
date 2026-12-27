// What each extension has to do. ext-test.js runs one of these after installing it.
const c = module.exports;
c.ublockLite = async ({ newTab, L, log }) => {
  const p = await newTab(L + '/ads.html', 4000);
  log(await p.eval('run()'));
};
c.dark = async ({ newTab, L, log }) => {
  const p = await newTab(L + '/page.html', 4000);
  log(
    'background',
    await p.eval(
      'getComputedStyle(document.body).backgroundColor+" / "+getComputedStyle(document.documentElement).backgroundColor',
    ),
    'text',
    await p.eval('getComputedStyle(document.body).color'),
    'was rgb(255, 255, 255) and rgb(17, 17, 17)',
  );
  await p.shot('dark.png');
};
c.vimium = async ({ newTab, L, log, sleep }) => {
  const p = await newTab(L + '/page.html', 3000);
  const y = () => p.eval('scrollY');
  const a = await y();
  for (let i = 0; i < 6; i++) {
    await p.key('j');
    await sleep(200);
  }
  await sleep(800);
  log('scrolled with j:', a, '->', await y());
  await p.key('g');
  await p.key('g');
  await sleep(1200);
  log('gg ->', await y());
  await p.key('f');
  await sleep(1200);
  await p.shot('vimium.png');
  const n = await p.eval('document.documentElement.lastElementChild.outerHTML.slice(0,200)');
  log('after f:', n);
};
c.tamper = async ({ newTab, open, L, id, log, sleep, dir }) => {
  const s = await newTab('chrome://extensions/?id=' + id, 3000);
  log(
    'allow user scripts:',
    await s.eval(
      `new Promise(r=>chrome.developerPrivate.updateExtensionConfiguration({extensionId:'${id}',userScriptsAccess:true},()=>r(chrome.runtime.lastError?.message||'on')))`,
    ),
  );
  await sleep(3000);
  const i = await newTab(L + '/test.user.js', 6000);
  let ask;
  try {
    ask = await open(
      (t) => t.type === 'page' && t.url.startsWith('chrome-extension://' + id) && /ask|install/.test(t.url),
    );
  } catch (e) {
    ask = i;
  }
  log('question:', (await ask.eval('location.href')).slice(0, 90));
  await ask.shot('ask.png');
  log(
    'install:',
    await ask.eval(
      `(b=>{b?.click();return b?.value||b?.innerText||'no button'})([...document.querySelectorAll('input[type=button],button')].find(b=>/^install$/i.test((b.value||b.innerText).trim())))`,
    ),
  );
  await sleep(3000);
  const p = await newTab(L + '/page.html', 4000);
  log('title:', await p.eval('document.title'));
};
c.singlefile = async ({ newTab, trigger, L, log, sleep, fs, dir }) => {
  const p = await newTab(L + '/page.html', 3000);
  await trigger(L + '/page.html');
  await sleep(6000);
  for (const f of fs.readdirSync(dir + '/downloads')) {
    const t = fs.readFileSync(dir + '/downloads/' + f, 'utf8');
    log(
      'saved:',
      f,
      t.length,
      'characters, last paragraph in it:',
      t.includes('Paragraph 80 of the article'),
      '| marked by SingleFile:',
      t.includes('saved with SingleFile') || t.includes('SingleFile'),
    );
  }
};
c.fullpage = async ({ newTab, trigger, list, open, L, log, sleep, id, fs, dir }) => {
  const p = await newTab(L + '/page.html', 3000);
  log('page height', await p.eval('document.documentElement.scrollHeight'));
  await trigger(L + '/page.html');
  await sleep(9000);
  log(
    (await list())
      .filter((t) => t.url.includes(id))
      .map((t) => t.type + ' ' + t.url)
      .join('\n     '),
  );
  const r = await open((t) => t.type === 'page' && /capture|result/.test(t.url) && t.url.includes(id));
  await sleep(1500);
  log(
    'picture:',
    await r.eval(
      `JSON.stringify([...document.querySelectorAll('img,canvas')].map(i=>[i.tagName,i.naturalWidth||i.width,i.naturalHeight||i.height]).filter(x=>x[1]>300))`,
    ),
  );
  await r.shot('full.png');
};
// ORB_VIDEO is the identifier of a YouTube video with a reported sponsor part.
c.sponsorblock = async ({ newTab, log, sleep }) => {
  const vid = process.env.ORB_VIDEO;
  const seg = await (
    await fetch('https://sponsor.ajay.app/api/skipSegments?category=sponsor&videoID=' + vid)
  ).json();
  const [a, b] = seg[0].segment;
  log('known sponsor part:', a, 'to', b);
  const p = await newTab('https://www.youtube.com/watch?v=' + vid + '&hl=en', 7000);
  await p.send('Page.bringToFront');
  log(
    'consent:',
    await p.eval(
      `(b=>{b?.click();return !!b})([...document.querySelectorAll('button')].find(b=>/^reject all$/i.test(b.innerText.trim())))`,
    ),
  );
  await sleep(7000);
  await p.go('https://www.youtube.com/watch?v=' + vid + '&hl=en', 9000);
  log('title:', await p.eval('document.title'));
  const v = 'document.querySelector("video")';
  const t = () =>
    p.eval(
      `JSON.stringify([${v}?.currentTime,${v}?.duration,${v}?.paused,!!document.querySelector('.ad-showing')])`,
    );
  for (let i = 0; i < 12 && JSON.parse(await t())[3]; i++) {
    await p.eval(`document.querySelector('.ytp-skip-ad-button,.ytp-ad-skip-button-modern')?.click()`);
    await sleep(5000);
  }
  log('playing:', await t());
  await p.eval(`${v}.play();${v}.currentTime=${Math.max(0, a - 4)};1`);
  for (let i = 0; i < 6; i++) {
    await sleep(1500);
    log('time', await t());
  }
  await p.shot('sponsor.png');
};
// Install it in a first run without a test. The second one needs ORB_EXTRA=--auto-open-devtools-for-tabs.
c.react = async ({ newTab, list, attach, L, log, sleep, id, fs, dir }) => {
  const p = await newTab(L + '/react.html', 7000);
  const ds = (await list()).filter((t) => t.url.startsWith('devtools://'));
  for (const t of ds) {
    const a = await attach(t.webSocketDebuggerUrl);
    const r = await a.eval(
      `(async()=>{const U=await import(new URL('./ui/legacy/legacy.js',location.href.replace(/\\/[^/]*$/,'/')).href);const V=U.InspectorView.InspectorView.instance();const ids=[...V.tabbedPane.tabs].map(t=>[t.id,t.title]);const c=ids.find(x=>/Components/.test(x[1]));if(c)await V.showPanel(c[0]);return JSON.stringify(ids)})()`,
    );
    log('panels:', r);
    a.close();
  }
  await sleep(5000);
  const targets = (await list()).filter((t) => t.url.includes(id));
  log(targets.map((t) => t.type + ' ' + t.url.slice(0, 90)).join(' ; '));
  for (const t of targets.filter((t) => /panel/.test(t.url))) {
    const a = await attach(t.webSocketDebuggerUrl);
    log('panel text:', (await a.eval('document.body.innerText')).replace(/\s+/g, ' ').slice(0, 200));
    a.close();
  }
  for (const t of (await list()).filter((t) => t.url.startsWith('devtools://'))) {
    const a = await attach(t.webSocketDebuggerUrl);
    const r = await a.send('Page.captureScreenshot');
    if (r.result)
      fs.writeFileSync(`${dir}/devtools-${t.id.slice(0, 4)}.png`, Buffer.from(r.result.data, 'base64'));
    a.close();
  }
};
c.languagetool = async ({ newTab, list, attach, L, log, sleep, id }) => {
  let sw = (await list()).find((t) => t.type === 'service_worker' && t.url.includes(id));
  log('worker running before the page:', !!sw);
  const p = await newTab(L + '/write.html', 3000);
  sw = (await list()).find((t) => t.type === 'service_worker' && t.url.includes(id));
  const s = await attach(sw.webSocketDebuggerUrl);
  await s.send('Runtime.enable');
  await s.send('Log.enable');
  await s.send('Network.enable');
  await p.send('Page.bringToFront');
  await p.click(300, 120);
  await p.send('Input.insertText', {
    text: 'This are a sentense with two mistakes. She go to school yesterday. ',
  });
  await p.key('a');
  await sleep(20000);
  await p.shot('languagetool.png');
  await p.click(711, 215);
  await sleep(3000);
  await p.shot('languagetool-open.png');
  for (const m of s.ev
    .filter((m) =>
      /exceptionThrown|entryAdded|consoleAPI|requestWillBeSent$|loadingFailed|responseReceived$/.test(
        m.method,
      ),
    )
    .slice(0, 25))
    log(
      m.method.split('.')[1],
      (m.params.request?.url || m.params.response?.url + ' ' + m.params.response?.status || '').slice(0, 120),
      m.params.request || m.params.response ? '' : JSON.stringify(m.params).slice(0, 260),
    );
};
c.stylus = async ({ newTab, open, list, L, id, log, sleep }) => {
  const i = await newTab(L + '/test.user.css', 6000);
  let a;
  try {
    a = await open((t) => t.type === 'page' && t.url.includes(id) && /install/.test(t.url));
  } catch {
    log((await list()).map((t) => t.type + ' ' + t.url).join('\n     '));
    a = i;
  }
  await sleep(2000);
  log(
    'install:',
    await a.eval(
      `(b=>{b?.click();return b?.innerText||'no button'})([...document.querySelectorAll('button')].find(b=>/install/i.test(b.className+b.innerText)&&b.offsetWidth))`,
    ),
  );
  await sleep(3000);
  await a.shot('stylus.png');
  const p = await newTab(L + '/page.html', 3000);
  log('background', await p.eval('getComputedStyle(document.body).backgroundColor'), 'wanted rgb(1, 2, 3)');
};
c.clipper = async ({ newTab, list, open, attach, trigger, windows, L, id, dir, fs, log, sleep }) => {
  const v = fs.readdirSync(`${dir}/profile/Default/Extensions/${id}`)[0];
  const m = JSON.parse(fs.readFileSync(`${dir}/profile/Default/Extensions/${id}/${v}/manifest.json`, 'utf8'));
  log(
    'side panel in manifest:',
    JSON.stringify(m.side_panel),
    'popup:',
    m.action?.default_popup,
    'commands:',
    Object.keys(m.commands || {}).join(),
  );
  const p = await newTab(L + '/page.html', 3000);
  await trigger(L + '/page.html');
  await sleep(3000);
  const show = async (t) => {
    const a = await attach(t.webSocketDebuggerUrl);
    log(
      t.type,
      t.url.slice(0, 80),
      '|',
      (
        await a.eval(
          `[document.title,...[...document.querySelectorAll('input,textarea')].map(e=>(e.id||e.className)+'='+e.value.slice(0,120))].join(' | ')`,
        )
      ).slice(0, 700),
    );
    a.close();
  };
  for (const t of (await list()).filter((t) => t.url.includes(id) && t.type !== 'service_worker'))
    await show(t);
};
c.clipperPanel = async ({ newTab, list, open, attach, trigger, L, id, dir, fs, log, sleep }) => {
  await newTab(L + '/page.html', 3000);
  await trigger(L + '/page.html');
  const a = await open((t) => t.url.includes(id + '/popup.html'));
  log(
    'open side panel:',
    await a.eval(
      `(async()=>{const w=await chrome.windows.getCurrent();await chrome.sidePanel.open({windowId:w.id});return 'ok'})().catch(e=>String(e))`,
    ),
  );
  await sleep(5000);
  for (const t of (await list()).filter((t) => t.url.includes(id) && t.type !== 'service_worker')) {
    const s = await attach(t.webSocketDebuggerUrl);
    log(
      t.type,
      t.url.slice(0, 80),
      '|',
      (
        await s.eval(
          `innerWidth+'x'+innerHeight+' '+document.visibilityState+' '+[...document.querySelectorAll('input,textarea')].map(e=>e.value.slice(0,70)).join(' | ')`,
        )
      ).slice(0, 300),
    );
    s.close();
  }
};
c.harper2 = async (h) => {
  const { newTab, list, attach, L, id, log, sleep } = h;
  const p = await newTab(L + '/write.html', 5000);
  await p.send('Page.bringToFront');
  await p.click(300, 120);
  await p.send('Input.insertText', {
    text: 'This is an test. She go to school yesterday. I like to to write.',
  });
  await p.key('a');
  await sleep(15000);
  await p.shot('harper.png');
  const sw = (await list()).find((t) => t.type === 'service_worker' && t.url.includes(id));
  if (sw) {
    const s = await attach(sw.webSocketDebuggerUrl);
    log(
      'settings:',
      (await s.eval('chrome.storage.local.get(null).then(x=>JSON.stringify(x))')).slice(0, 500),
    );
  }
  log(
    'marks:',
    await p.eval(
      `JSON.stringify([...document.querySelectorAll('harper-render-box')].map(b=>[b.shadowRoot?.querySelectorAll('*').length,b.shadowRoot?.innerHTML.slice(0,300)]))`,
    ),
  );
};
c.bitwarden = async ({ newTab, list, attach, trigger, L, id, log, sleep }) => {
  await newTab(L + '/page.html', 3000);
  await trigger(L + '/page.html');
  await sleep(5000);
  for (const t of (await list()).filter((t) => t.url.includes(id) && t.type !== 'service_worker')) {
    const a = await attach(t.webSocketDebuggerUrl);
    log(
      t.url.slice(0, 90),
      '|',
      (await a.eval('document.body.innerText')).replace(/\s+/g, ' ').slice(0, 250),
    );
    a.close();
  }
};
c.harper = async (h) => {
  const { list, attach, id, sleep, log } = h;
  const s = await attach(
    (await list()).find((t) => t.type === 'service_worker' && t.url.includes(id)).webSocketDebuggerUrl,
  );
  log(
    'switched on for this site:',
    await s.eval('chrome.storage.local.set({"domainStatus 127.0.0.1":true}).then(()=>"yes")'),
  );
  await sleep(500);
  await c.harper2(h);
};
