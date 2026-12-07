// ==UserScript==
// @name         GeoFS SkyRadar Connector
// @namespace    https://geofs-skyradar.lovable.app/
// @version      1.0.0
// @description  Loads your personal SkyRadar GeoFS add-on whenever GeoFS opens.
// @match        https://www.geo-fs.com/*
// @match        https://geo-fs.com/*
// @match        http://www.geo-fs.com/*
// @match        http://geo-fs.com/*
// @run-at       document-idle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        unsafeWindow
// ==/UserScript==

(function () {
  'use strict';

  const STORAGE_KEY = 'skyRadarPersonalAddon';
  const ADDON_PAGE = 'https://geofs-skyradar.lovable.app/addon';
  const REQUIRED_MARKER = 'window.__skyRadar';
  const API_MARKER = 'geofs-skyradar.lovable.app/api/public/report';

  // Do not install the panel more than once if GeoFS changes its page dynamically.
  if (document.getElementById('skyradar-tm-connector')) return;

  const savedCode = GM_getValue(STORAGE_KEY, '');
  const panel = document.createElement('section');
  panel.id = 'skyradar-tm-connector';
  panel.style.cssText = [
    'position:fixed', 'z-index:2147483647', 'right:12px', 'bottom:12px',
    'width:min(360px,calc(100vw - 24px))', 'box-sizing:border-box',
    'padding:14px', 'border:1px solid #38bdf8', 'border-radius:10px',
    'background:#0d1626', 'color:#e5f2ff',
    'font:13px/1.45 system-ui,sans-serif', 'box-shadow:0 6px 24px #0009'
  ].join(';');

  const title = document.createElement('strong');
  title.textContent = 'SkyRadar Tampermonkey Connector';
  title.style.cssText = 'display:block;color:#38bdf8;margin-bottom:8px';

  const status = document.createElement('div');
  status.setAttribute('role', 'status');
  status.style.cssText = 'margin-bottom:10px;color:#cbd5e1';

  const buttonStyle = 'border:0;border-radius:5px;padding:8px 10px;cursor:pointer;font-weight:600;background:#38bdf8;color:#0d1626';
  const secondaryStyle = 'border:1px solid #38506b;border-radius:5px;padding:8px 10px;cursor:pointer;background:#13213a;color:#e5f2ff';

  function makeButton(text, style, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = text;
    button.style.cssText = style;
    button.addEventListener('click', onClick);
    return button;
  }

  function runSavedCode() {
    const code = GM_getValue(STORAGE_KEY, '');
    if (!code) {
      status.textContent = 'Connect your personal add-on once to set this up.';
      return;
    }
    if (unsafeWindow.__skyRadar) {
      status.textContent = 'Your SkyRadar panel is already running.';
      return;
    }
    try {
      // Execute only the personal add-on copied from this project's signed-in /addon page.
      unsafeWindow.eval(code);
      status.textContent = 'SkyRadar panel connected. Press START in its panel when you are ready to report your flight.';
    } catch (error) {
      console.error('[SkyRadar] Could not start your personal add-on:', error);
      status.textContent = 'Could not start the add-on. Open setup and save your personal code again.';
    }
  }

  const openSetup = makeButton('Open SkyRadar setup', buttonStyle, function () {
    window.open(ADDON_PAGE, '_blank', 'noopener,noreferrer');
  });

  const connect = makeButton(savedCode ? 'Reconnect now' : 'Set up personal connection', buttonStyle, function () {
    const form = document.createElement('div');
    form.style.cssText = 'margin-top:10px';
    const help = document.createElement('p');
    help.textContent = 'Sign in on the setup page, copy your personal GeoFS add-on code, then paste it below. Your code contains a private account token; keep it private. It is stored in Tampermonkey on this browser and is only sent to SkyRadar when the add-on reports your flight.';
    help.style.cssText = 'margin:0 0 8px;color:#cbd5e1';
    const textarea = document.createElement('textarea');
    textarea.rows = 6;
    textarea.autocomplete = 'off';
    textarea.spellcheck = false;
    textarea.placeholder = 'Paste your personal add-on code here';
    textarea.style.cssText = 'width:100%;box-sizing:border-box;resize:vertical;padding:8px;border:1px solid #38506b;border-radius:5px;background:#08111f;color:#e5f2ff;font:11px/1.4 monospace';
    const actions = document.createElement('div');
    actions.style.cssText = 'display:flex;gap:8px;margin-top:8px';
    const save = makeButton('Save & connect', buttonStyle, function () {
      const code = textarea.value.trim();
      if (!code.includes(REQUIRED_MARKER) || !code.includes(API_MARKER)) {
        status.textContent = 'That does not look like a SkyRadar add-on. Copy the full code from your signed-in /addon page.';
        return;
      }
      GM_setValue(STORAGE_KEY, code);
      form.remove();
      runSavedCode();
    });
    const cancel = makeButton('Cancel', secondaryStyle, function () { form.remove(); });
    actions.append(save, cancel);
    form.append(help, textarea, actions);
    panel.appendChild(form);
    textarea.focus();
  });

  const forget = makeButton('Forget saved code', secondaryStyle, function () {
    GM_deleteValue(STORAGE_KEY);
    status.textContent = 'Saved personal code removed from Tampermonkey.';
    connect.textContent = 'Set up personal connection';
  });

  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px';
  actions.append(openSetup, connect, forget);
  panel.append(title, status, actions);

  function mount() {
    if (document.body && !document.getElementById(panel.id)) {
      document.body.appendChild(panel);
      if (savedCode) runSavedCode();
    } else if (!document.body) {
      window.setTimeout(mount, 100);
    }
  }
  mount();
})();
