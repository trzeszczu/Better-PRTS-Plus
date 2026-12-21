const fs = require('fs');
const path = require('path');
const vm = require('vm');

module.exports = function registerGlobalEnTests({
  assert,
  test,
  parseImportedOperators,
  createTestElement,
  hostObject
}) {
  const repoRoot = path.resolve(__dirname, '..');
  const fullUserscriptFiles = require('./userscript-sources.json').filter(file => ![
    'src/meta/userscript-header.js', 'src/styles/styles.js', 'src/styles/skland.js',
    'src/styles/site-redesign.js', 'src/main.js'
  ].includes(file));

  function createDomNode(tagName = 'div', text = '') {
    let rawText = String(text || '');
    const attributes = new Map();
    const listeners = new Map();
    const node = {
      nodeType: tagName === 'text' ? 3 : 1,
      tagName: tagName === 'text' ? '#TEXT' : tagName.toUpperCase(),
      id: '',
      className: '',
      children: [],
      dataset: {},
      style: { setProperty(key, value) { this[key] = value; } },
      hidden: false,
      disabled: false,
      value: '',
      src: '',
      alt: '',
      title: '',
      parentElement: null,
      get parentNode() { return this.parentElement; },
      get isConnected() { return Boolean(this.parentElement); },
      get firstChild() { return this.children[0] || null; },
      get lastChild() { return this.children[this.children.length - 1] || null; },
      get nextElementSibling() {
        if (!this.parentElement) return null;
        const idx = this.parentElement.children.indexOf(this);
        return idx >= 0 ? this.parentElement.children[idx + 1] || null : null;
      },
      get previousElementSibling() {
        if (!this.parentElement) return null;
        const idx = this.parentElement.children.indexOf(this);
        return idx > 0 ? this.parentElement.children[idx - 1] || null : null;
      },
      get textContent() { return rawText + this.children.map(child => child.textContent).join(''); },
      set textContent(value) { this.replaceChildren(); rawText = String(value ?? ''); },
      get innerText() { return this.textContent; },
      set innerText(value) { this.textContent = value; },
      appendChild(child) {
        if (child.parentElement) child.remove();
        child.parentElement = this;
        this.children.push(child);
        return child;
      },
      insertBefore(child, reference) {
        if (child.parentElement) child.remove();
        child.parentElement = this;
        const idx = reference ? this.children.indexOf(reference) : -1;
        if (idx >= 0) this.children.splice(idx, 0, child);
        else this.children.push(child);
        return child;
      },
      replaceChildren(...children) {
        this.children.slice().forEach(child => child.remove());
        rawText = '';
        children.forEach(child => this.appendChild(child));
      },
      remove() {
        if (this.parentElement) {
          const idx = this.parentElement.children.indexOf(this);
          if (idx >= 0) this.parentElement.children.splice(idx, 1);
        }
        this.parentElement = null;
      },
      setAttribute(key, value) { attributes.set(key, String(value)); },
      getAttribute(key) { return attributes.has(key) ? attributes.get(key) : null; },
      hasAttribute(key) { return attributes.has(key); },
      removeAttribute(key) { attributes.delete(key); },
      addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type).add(fn);
      },
      removeEventListener(type, fn) { listeners.get(type)?.delete(fn); },
      focus() {},
      getBoundingClientRect() { return { left: 0, top: 0, right: 100, bottom: 30, width: 100, height: 30 }; },
      matches(selector) {
        return String(selector).split(',').some(raw => {
          const s = raw.trim();
          if (!s) return false;
          if (s.startsWith('#')) return this.id === s.slice(1);
          const tagMatch = s.match(/^([a-zA-Z0-9_-]+)/);
          if (tagMatch && this.tagName !== tagMatch[1].toUpperCase()) return false;
          const classes = [...s.matchAll(/\.([a-zA-Z0-9_-]+)/g)].map(m => m[1]);
          if (classes.some(cls => !this.classList.contains(cls))) return false;
          const attrs = [...s.matchAll(/\[([^=\]]+)(?:="([^"]*)")?\]/g)];
          for (const [, attr, val] of attrs) {
            if (!attributes.has(attr) && !(attr.startsWith('data-') && this.dataset[attr.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] !== undefined)) {
              return false;
            }
            if (val !== undefined && attributes.get(attr) !== val) return false;
          }
          return true;
        });
      },
      closest(selector) {
        for (let cur = this; cur; cur = cur.parentElement) {
          if (cur.matches?.(selector)) return cur;
        }
        return null;
      },
      querySelectorAll(selector) {
        const result = [];
        const walk = list => {
          for (const child of list) {
            if (child.nodeType === 1 && child.matches(selector)) result.push(child);
            if (child.children?.length) walk(child.children);
          }
        };
        walk(this.children);
        return result;
      },
      querySelector(selector) {
        return this.querySelectorAll(selector)[0] || null;
      }
    };
    node.classList = {
      contains: name => node.className.split(/\s+/).includes(name),
      add: (...names) => {
        const set = new Set(node.className.split(/\s+/).filter(Boolean));
        names.forEach(n => set.add(n));
        node.className = [...set].join(' ');
      },
      remove: (...names) => {
        const set = new Set(node.className.split(/\s+/).filter(Boolean));
        names.forEach(n => set.delete(n));
        node.className = [...set].join(' ');
      },
      toggle: (name, force = !node.classList.contains(name)) => {
        if (force) node.classList.add(name);
        else node.classList.remove(name);
        return force;
      },
      replace: (oldName, newName) => {
        node.classList.remove(oldName);
        node.classList.add(newName);
      }
    };
    return node;
  }

  function createFullEnSandbox({ siteLang = '"en"', docLang = 'en', savedConfig = null } = {}) {
    const storage = new Map();
    if (savedConfig !== null) storage.set('prts_plus_settings', JSON.stringify(savedConfig));
    const localStore = new Map();
    if (siteLang !== null) localStore.set('zoot-plus-lang', siteLang);
    const toasts = [];
    const requests = [];
    const body = createDomNode('body');
    const documentElement = { lang: docLang };
    const doc = {
      body,
      documentElement,
      activeElement: null,
      hidden: false,
      createElement: tag => createDomNode(tag),
      createElementNS: (_ns, tag) => createDomNode(tag),
      createTextNode: text => createDomNode('text', text),
      getElementById(id) {
        const queue = [...body.children];
        while (queue.length) {
          const node = queue.shift();
          if (node.id === id) return node;
          if (Array.isArray(node.children)) queue.push(...node.children);
        }
        return null;
      },
      querySelector(selector) {
        return doc.querySelectorAll(selector)[0] || null;
      },
      querySelectorAll(selector) {
        return body.querySelectorAll(selector);
      },
      addEventListener() {},
      removeEventListener() {}
    };
    const sandbox = {
      console: { log() {}, warn() {}, error() {} },
      setTimeout,
      clearTimeout,
      requestAnimationFrame: () => 1,
      cancelAnimationFrame() {},
      URLSearchParams,
      TextEncoder,
      TextDecoder,
      Uint8Array,
      ArrayBuffer,
      DataView,
      Node: { ELEMENT_NODE: 1, TEXT_NODE: 3 },
      HTMLElement: Object,
      ResizeObserver: class { observe() {} disconnect() {} },
      localStorage: {
        getItem: key => (localStore.has(key) ? localStore.get(key) : null),
        setItem: (key, val) => localStore.set(key, String(val))
      },
      document: doc,
      window: {
        location: { hostname: 'prts.plus', pathname: '/', search: '' },
        innerWidth: 1280,
        innerHeight: 720,
        BetterPRTSPlusDebug: {},
        setTimeout,
        clearTimeout,
        addEventListener() {}
      },
      location: { reload() {} },
      GM_info: { script: { version: '4.5.0' } },
      GM_getValue: (key, fallback) => (storage.has(key) ? storage.get(key) : fallback),
      GM_setValue: (key, value) => storage.set(key, value),
      GM_xmlhttpRequest: opts => { requests.push(opts); return { abort() {} }; },
      GM_openInTab() {}
    };
    sandbox.globalThis = sandbox;
    const combined = fullUserscriptFiles.map(file => fs.readFileSync(path.join(repoRoot, file), 'utf8')).join('\n') + `
      globalThis.__api = {
        CONFIG,
        OP_ID_MAP,
        OP_ID_TO_NAME,
        OP_EN_NAME_BY_ID,
        detectSiteLanguage,
        getActiveLanguage,
        isEnglishLocale,
        t,
        getOperatorDisplayName,
        parseImportedOperators,
        parseOperatorTagText,
        replaceCardOperatorAvatars,
        enhancePopover,
        syncOperatorMatchingSettings,
        checkOperationAvailability,
        renderCardMatch,
        injectFilterControls,
        openOperatorImportDialog,
        createFloatingBall,
        checkScriptUpdates,
        setShowToastHook: fn => { showPrtsToast = fn; }
      };
    `;
    vm.runInNewContext(combined, sandbox, { filename: 'better-prts-plus-global-en.js' });
    sandbox.__api.setShowToastHook((...args) => { toasts.push(args); return () => {}; });
    return { sandbox, api: sandbox.__api, storage, localStore, doc, body, toasts, requests, createDomNode };
  }

  test('Global MAA JSON import matches by char_* ID first, ignores own:false, merges Amiya alters and preserves training', () => {
    const maaGlobalExport = [
      { id: 'char_003_kalts', name: "Kal'tsit", own: true, elite: 2, level: 90, potential: 3, rarity: 6 },
      { id: 'char_1044_hsgma2', name: 'Hoshiguma the Breacher', own: true, elite: 2, level: 60, potential: 1, rarity: 6 },
      { id: 'char_1035_wisdel', name: "Wiš'adel", own: false, elite: 0, level: 1, potential: 1, rarity: 6 },
      { id: 'char_002_amiya', name: 'Amiya', own: true, elite: 2, level: 50, potential: 6, rarity: 5 },
      { id: 'char_1001_amiya2', name: 'Amiya (Guard)', own: true, elite: 2, level: 70, potential: 6, rarity: 5 },
      { id: 'char_1037_amiya3', name: 'Amiya (Medic)', own: true, elite: 1, level: 1, potential: 6, rarity: 5 },
      { id: 'char_1028_texas2', own: true, elite: 2, level: 90, potential: 2 },
      { name: "Wis'adel", own: true, elite: 2, level: 80, potential: 1 },
      { id: 'char_9999_future', name: 'Future Alter', own: true, elite: 2, level: 90 }
    ];

    const parsed = parseImportedOperators(JSON.stringify(maaGlobalExport), 'maa-global-box.json');
    assert.deepStrictEqual(
      [...parsed.names],
      ['凯尔希', '斩业星熊', '阿米娅', '缄默德克萨斯', '维什戴尔', 'Future Alter']
    );
    assert.deepStrictEqual(hostObject(parsed.training['凯尔希']), { elite: 2, level: 90, potential: 3 });
    assert.deepStrictEqual(hostObject(parsed.training['斩业星熊']), { elite: 2, level: 60, potential: 1 });
    assert.deepStrictEqual(hostObject(parsed.training['阿米娅']), { elite: 2, level: 70, potential: 6 });
    assert.deepStrictEqual(hostObject(parsed.training['缄默德克萨斯']), { elite: 2, level: 90, potential: 2 });
    assert.deepStrictEqual(hostObject(parsed.training['维什戴尔']), { elite: 2, level: 80, potential: 1 });

    // Plain-text EN import with diacritic folding
    const textParsed = parseImportedOperators("# My EN roster\nKal'tsit\nMlynar\nEyjafjalla the Hvit Aska\n", 'roster.txt');
    assert.deepStrictEqual([...textParsed.names], ['凯尔希', '玛恩纳', '纯烬艾雅法拉']);
  });

  test('i18n auto-detects prts.plus English locale, supports manual override, and defaults CN activity shortcuts off in EN', () => {
    const enEnv = createFullEnSandbox({ siteLang: '"en"', docLang: 'en' });
    assert.strictEqual(enEnv.api.getActiveLanguage(), 'en');
    assert.strictEqual(enEnv.api.isEnglishLocale(), true);
    assert.strictEqual(enEnv.api.t('filter.perfect'), 'Full Squad');
    assert.strictEqual(enEnv.api.getOperatorDisplayName('凯尔希'), "Kal'tsit");
    assert.strictEqual(enEnv.api.getOperatorDisplayName('斩业星熊'), 'Hoshiguma the Breacher');
    assert.strictEqual(enEnv.api.CONFIG.activityShortcuts, false, 'CN activity shortcuts should default off on fresh EN install');

    // Manual override to ZH
    enEnv.api.CONFIG.language = 'ZH';
    assert.strictEqual(enEnv.api.getActiveLanguage(), 'zh');
    assert.strictEqual(enEnv.api.t('filter.perfect'), '完美阵容');
    assert.strictEqual(enEnv.api.getOperatorDisplayName('凯尔希'), '凯尔希');

    // Fresh ZH install keeps activityShortcuts on
    const zhEnv = createFullEnSandbox({ siteLang: '"cn"', docLang: 'zh-CN' });
    assert.strictEqual(zhEnv.api.getActiveLanguage(), 'zh');
    assert.strictEqual(zhEnv.api.CONFIG.activityShortcuts, true);

    // Manual override to EN
    zhEnv.api.CONFIG.language = 'EN';
    assert.strictEqual(zhEnv.api.isEnglishLocale(), true);
    assert.strictEqual(zhEnv.api.t('filter.training'), 'Check Training');
  });

  test('English prts.plus DOM enhancements render multi-word EN avatars, popovers, and hide Operator Match Settings', () => {
    const env = createFullEnSandbox({ siteLang: '"en"', docLang: 'en' });

    // Card with English "Operators/Groups" heading & multi-word alter name
    const cardInner = createDomNode('div');
    const heading = createDomNode('div', 'Operators/Groups');
    const tagsContainer = createDomNode('div');
    const tag = createDomNode('span', 'Eyjafjalla the Hvít Aska 3');
    tag.className = 'bp4-tag';
    tagsContainer.appendChild(tag);
    cardInner.appendChild(heading);
    cardInner.appendChild(tagsContainer);

    env.api.replaceCardOperatorAvatars(cardInner);
    const img = cardInner.querySelector('.prts-op-img');
    assert(img, 'Expected avatar image to render for English multi-word operator tag');
    assert.strictEqual(img.src, '/assets/operator-avatars/webp96/char_1016_agoat2.webp');
    assert.strictEqual(img.alt, '纯烬艾雅法拉');
    assert.strictEqual(cardInner.querySelector('.prts-op-skill')?.textContent, '3');

    // Popover with English multi-word names
    const portal = createDomNode('div');
    portal.className = 'bp4-portal';
    const content = createDomNode('div', '-> Eyjafjalla the Hvít Aska 3, Saria 2');
    content.className = 'bp4-popover2-content';
    content.innerText = '-> Eyjafjalla the Hvít Aska 3, Saria 2';
    portal.appendChild(content);

    env.api.enhancePopover(portal);
    assert.strictEqual(content.dataset.optimized, 'true');
    const popImgs = content.querySelectorAll('.prts-popover-img');
    assert.strictEqual(popImgs.length, 2);
    assert.strictEqual(popImgs[0].src, '/assets/operator-avatars/webp96/char_1016_agoat2.webp');
    assert.strictEqual(popImgs[1].src, '/assets/operator-avatars/webp96/char_202_demkni.webp');

    // Native "Operator Match Settings" button hidden
    const btnGroup = createDomNode('div');
    btnGroup.className = 'flex flex-wrap items-center gap-1';
    const nativeBtn = createDomNode('button', 'Operator Match Settings');
    nativeBtn.className = 'bp4-button';
    btnGroup.appendChild(nativeBtn);
    env.body.appendChild(btnGroup);
    env.api.syncOperatorMatchingSettings(true);
    assert.strictEqual(nativeBtn.style.display, 'none');
  });

  test('Global EN mode hides Skland controls, renders EN card badges, and disables upstream update prompts', async () => {
    const env = createFullEnSandbox({ siteLang: '"en"', docLang: 'en' });

    // Filter bar with empty roster still hides Skland in EN mode
    const searchRow = createDomNode('div');
    const searchGroup = createDomNode('div');
    searchGroup.className = 'bp4-input-group';
    searchRow.appendChild(searchGroup);
    env.body.appendChild(searchRow);
    env.api.injectFilterControls();
    assert.strictEqual(env.doc.getElementById('btn-import')?.textContent, 'Import Roster');
    assert.strictEqual(env.doc.getElementById('btn-perfect')?.textContent, 'Full Squad');
    assert.strictEqual(env.doc.getElementById('btn-skland-import')?.hidden, true);

    // Import dialog hides Skland button in EN mode
    env.api.openOperatorImportDialog();
    const dialog = env.doc.getElementById('prts-import-dialog');
    assert(dialog);
    const sklandDialogBtn = dialog.querySelectorAll('button').find(btn => btn.textContent === 'Skland Import');
    assert(sklandDialogBtn && sklandDialogBtn.hidden === true);

    // Settings panel hides Skland import & Quick Refresh in EN mode
    env.api.createFloatingBall();
    assert.strictEqual(env.doc.getElementById('prts-settings-skland-sync-button')?.hidden, true);

    // Card badge shows EN operator names
    const card = createDomNode('li');
    const cardInner = createDomNode('div');
    cardInner.className = 'bp4-card';
    card.appendChild(cardInner);
    env.api.CONFIG.filterMode = 'PERFECT';
    const match = env.api.checkOperationAvailability(
      { opers: [{ name: '凯尔希' }, { name: '斩业星熊' }] },
      new Set(['阿米娅']),
      'PERFECT'
    );
    env.api.renderCardMatch(card, cardInner, { noDataCards: 0 }, match);
    assert.strictEqual(cardInner.querySelector('.prts-status-label')?.textContent, "Missing 2: Kal'tsit, Hoshiguma the Breacher");

    // Upstream auto-updater disabled in fork
    assert.strictEqual(await env.api.checkScriptUpdates(false), false);
    assert.strictEqual(env.requests.length, 0);
    assert.strictEqual(await env.api.checkScriptUpdates(true), false);
    assert.strictEqual(env.requests.length, 0);
    assert(env.toasts.some(args => args[0] === 'Updates managed by userscript manager'));
  });
};
