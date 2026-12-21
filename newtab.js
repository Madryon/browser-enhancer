(() => {
  'use strict';

  const SRC = window.MYTAB_SOURCES;
  const $ = id => document.getElementById(id);
  const el = (tag, cls = '', text = '') => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== '') n.textContent = text;
    return n;
  };

  /* Storage adapter: uses chrome.storage.local in Chrome/Brave, localStorage in standalone preview */
  const hasChromeStore = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
  const store = {
    get: defaults => new Promise(resolve => {
      if (hasChromeStore) {
        chrome.storage.local.get(defaults, res => resolve({ ...defaults, ...(res || {}) }));
      } else {
        const out = { ...defaults };
        for (const k of Object.keys(defaults)) {
          try {
            const raw = localStorage.getItem('mytab_' + k);
            if (raw !== null) out[k] = JSON.parse(raw);
          } catch {}
        }
        resolve(out);
      }
    }),
    set: obj => {
      if (hasChromeStore) {
        chrome.storage.local.set(obj);
      } else {
        for (const [k, v] of Object.entries(obj)) {
          try { localStorage.setItem('mytab_' + k, JSON.stringify(v)); } catch {}
        }
      }
    }
  };

  const defaults = {
    name: 'Ankit',
    browserMode: 'auto',
    engine: 'Brave',
    notes: '',
    todo: '',
    tasks: null,
    end: 0,
    focusMins: 25,
    focusSessions: 0,
    focusDate: '',
    city: 'Delhi',
    links: SRC.defaultLinks,
    newsCat: 'google',
    newsCompact: false,
    hubMode: 'sports',
    sportFilter: 'All',
    defaultHub: 'sports',
    refreshMins: 10,
    savedItems: [],
    customFeeds: [],
    feedCache: {},
    weatherCache: null,
    scoreCache: null,
    wallpaper: {
      mode: 'batman',
      src: '',
      pos: '62% 18%',
      blur: 11,
      veil: 20,
      preset: 'rose',
      bg1: '#f8e2ed',
      bg2: '#fff6fa',
      gradient: true,
      accent: '#c0266d'
    }
  };

  const BG_PRESETS = [
    { id: 'rose',      label: 'Rose Pink',  bg1: '#f8e2ed', bg2: '#fff6fa', accent: '#c0266d' },
    { id: 'white',     label: 'Pure White', bg1: '#f2f5fa', bg2: '#ffffff', accent: '#0f62fe' },
    { id: 'ice',       label: 'Ice Blue',   bg1: '#d8ebff', bg2: '#f2f8ff', accent: '#0284c7' },
    { id: 'lavender',  label: 'Lavender',   bg1: '#e9e1ff', bg2: '#f7f4ff', accent: '#7c3aed' },
    { id: 'mint',      label: 'Mint Sage',  bg1: '#dcf3ea', bg2: '#f3fcf8', accent: '#059669' },
    { id: 'peach',     label: 'Warm Peach', bg1: '#ffe9dc', bg2: '#fff7f2', accent: '#ea580c' },
    { id: 'champagne', label: 'Champagne',  bg1: '#f4ead8', bg2: '#fcf8f0', accent: '#b45309' },
    { id: 'midnight',  label: 'Midnight',   bg1: '#0d1322', bg2: '#1b2640', accent: '#60a5fa' }
  ];

  function hexToRgb(hex) {
    const clean = String(hex || '').replace('#', '').trim();
    if (!/^[0-9a-f]{6}$/i.test(clean)) return [248, 226, 237];
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16)
    ];
  }

  function rgbStr(rgb) {
    return `${rgb[0]}, ${rgb[1]}, ${rgb[2]}`;
  }

  function mixRgb(a, b, t) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t)
    ];
  }

  function luminance(rgb) {
    const toLin = v => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLin(rgb[0]) + 0.7152 * toLin(rgb[1]) + 0.0722 * toLin(rgb[2]);
  }

  let toastTimer = null;
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2400);
  }

  function safeUrl(raw) {
    if (!raw || typeof raw !== 'string') return '';
    const trimmed = raw.trim();
    if (!trimmed) return '';
    try {
      const u = new URL(trimmed);
      if (u.protocol === 'http:' || u.protocol === 'https:') {
        return u.href;
      }
    } catch {}
    return '';
  }

  function upgradeHttps(raw) {
    const ok = safeUrl(raw);
    return ok ? ok.replace(/^http:\/\//i, 'https://') : '';
  }

  function stripHtml(html) {
    if (!html) return '';
    try {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
    } catch {
      return String(html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    }
  }

  function extractInlineImg(html) {
    if (!html) return '';
    const m = html.match(/<img[^>]+src=["']([^"']+)["']/i);
    return m ? upgradeHttps(m[1]) : '';
  }

  function childByLocalName(node, name) {
    const children = node.children || [];
    for (let i = 0; i < children.length; i++) {
      if ((children[i].localName || '').toLowerCase() === name) return children[i];
    }
    return null;
  }

  function firstText(node, names) {
    for (const n of names) {
      const found = childByLocalName(node, n);
      if (found && found.textContent && found.textContent.trim()) {
        return found.textContent.trim();
      }
    }
    return '';
  }

  function extractFeedImage(item, rawSummary) {
    const children = item.querySelectorAll('*');
    for (let i = 0; i < children.length; i++) {
      const c = children[i];
      const ln = (c.localName || '').toLowerCase();
      if (ln === 'thumbnail' || ln === 'content') {
        const medium = (c.getAttribute('medium') || '').toLowerCase();
        const type = (c.getAttribute('type') || '').toLowerCase();
        const url = c.getAttribute('url');
        if (url && (ln === 'thumbnail' || medium === 'image' || !medium || type.startsWith('image/'))) {
          const good = upgradeHttps(url);
          if (good) return good;
        }
      }
      if (ln === 'enclosure') {
        const type = (c.getAttribute('type') || '').toLowerCase();
        const url = c.getAttribute('url');
        if (url && (!type || type.startsWith('image/'))) {
          const good = upgradeHttps(url);
          if (good) return good;
        }
      }
      if (ln === 'coverimages' && c.textContent) {
        const good = upgradeHttps(c.textContent.trim());
        if (good) return good;
      }
    }
    return extractInlineImg(rawSummary);
  }

  function parseXmlFeed(xmlText, feedMeta) {
    const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
    if (doc.querySelector('parsererror')) return [];
    const items = [...doc.querySelectorAll('item, entry')];
    const parsed = [];
    for (const node of items.slice(0, 22)) {
      const rawTitle = firstText(node, ['title']);
      let title = stripHtml(rawTitle);
      if (!title) continue;

      let sourceSub = feedMeta.name;
      const isGN = Boolean(feedMeta.isGoogleNews) || feedMeta.name.startsWith('Google News');
      if (isGN) {
        const srcEl = childByLocalName(node, 'source');
        const idx = title.lastIndexOf(' - ');
        if (srcEl && srcEl.textContent.trim()) {
          sourceSub = srcEl.textContent.trim();
          if (idx > 20) title = title.slice(0, idx).trim();
        } else if (idx > 20) {
          sourceSub = title.slice(idx + 3).trim();
          title = title.slice(0, idx).trim();
        }
      }

      let link = '';
      const linkNodes = [...node.children].filter(c => (c.localName || '').toLowerCase() === 'link');
      for (const ln of linkNodes) {
        const rel = ln.getAttribute('rel') || 'alternate';
        const href = ln.getAttribute('href');
        if (href && rel === 'alternate') { link = href; break; }
        if (href && !link) link = href;
        if (ln.textContent && ln.textContent.trim()) { link = ln.textContent.trim(); break; }
      }
      link = safeUrl(link);
      if (!link) continue;

      const rawDesc = firstText(node, ['description', 'summary', 'encoded', 'content']);
      const allBodies = ['description', 'summary', 'encoded', 'content']
        .map(n => childByLocalName(node, n)?.textContent || '').join(' ');
      let desc = '';
      if (isGN) {
        desc = sourceSub && sourceSub !== feedMeta.name
          ? `${sourceSub} · via Google News`
          : 'Google News top coverage';
      } else {
        desc = stripHtml(rawDesc);
        if (desc === title || desc.length < 18) desc = '';
        if (desc.startsWith('Comments') && feedMeta.name === 'Hacker News') desc = 'Discussion on Hacker News';
        if (desc.length > 220) desc = desc.slice(0, 217).trimEnd() + '…';
      }

      const dateStr = firstText(node, ['pubdate', 'published', 'updated', 'date']);
      let ts = dateStr ? Date.parse(dateStr) : NaN;
      const nowMs = Date.now();
      if (!Number.isFinite(ts)) ts = 0;
      else if (ts > nowMs + 60000) ts = nowMs - 3600000;
      const cat = firstText(node, ['category']);
      const img = extractFeedImage(node, allBodies);

      parsed.push({
        id: link,
        title,
        desc,
        url: link,
        img,
        source: sourceSub,
        feedName: feedMeta.name,
        short: feedMeta.short || feedMeta.name.slice(0, 3).toUpperCase(),
        color: feedMeta.color || '#0f62fe',
        tag: feedMeta.tag || stripHtml(cat).slice(0, 18),
        ts: Number.isFinite(ts) ? ts : 0
      });
    }
    return parsed;
  }

  function parseLiveScores(xmlText) {
    const doc = new DOMParser().parseFromString(xmlText, 'application/xml');
    if (doc.querySelector('parsererror')) return [];
    const items = [...doc.querySelectorAll('item')];
    const matches = [];
    for (const node of items.slice(0, 16)) {
      const raw = stripHtml(firstText(node, ['title']));
      const link = upgradeHttps(firstText(node, ['link']));
      if (!raw || !link) continue;
      const isLive = raw.includes('*');
      const parts = raw.split(/\s+v\s+/i);
      const parseSide = str => {
        const s = (str || '').trim();
        const m = s.match(/^(.+?)\s+(\d[\d/&*\s\-()]*)$/);
        if (m) return { team: m[1].trim(), score: m[2].replace(/\s+/g, ' ').trim() };
        return { team: s, score: '' };
      };
      matches.push({
        raw,
        link,
        isLive,
        a: parseSide(parts[0]),
        b: parts[1] ? parseSide(parts[1]) : null
      });
    }
    matches.sort((x, y) => Number(y.isLive) - Number(x.isLive));
    return matches;
  }

  async function fetchWithTimeout(url, ms = 8500) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms);
    try {
      const res = await fetch(url, { signal: ctrl.signal, cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } finally {
      clearTimeout(timer);
    }
  }

  function relTime(ts) {
    if (!ts) return 'live';
    const diff = Math.max(0, Date.now() - ts);
    const m = Math.floor(diff / 60000);
    if (m < 1) return 'just now';
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h`;
    const d = Math.floor(h / 24);
    return `${d}d`;
  }

  function weatherEmoji(desc) {
    const d = (desc || '').toLowerCase();
    if (/thunder|storm/.test(d)) return '⛈';
    if (/snow|sleet|blizzard/.test(d)) return '❄';
    if (/rain|shower|drizzle/.test(d)) return '🌧';
    if (/fog|mist|haze|smoke/.test(d)) return '🌫';
    if (/cloud|overcast/.test(d)) return '☁';
    if (/partly/.test(d)) return '⛅';
    if (/clear|sunny/.test(d)) return '☀';
    return '🌤';
  }

  function parseHhMmToMins(str) {
    const m = (str || '').match(/(\d{1,2}):(\d{2})(?:\s*(AM|PM))?/i);
    if (!m) return null;
    let h = parseInt(m[1], 10);
    const min = parseInt(m[2], 10);
    const mer = (m[3] || '').toUpperCase();
    if (mer === 'PM' && h < 12) h += 12;
    if (mer === 'AM' && h === 12) h = 0;
    return h * 60 + min;
  }

  function fmtSunTime(str) {
    const mins = parseHhMmToMins(str);
    if (mins === null) return '--:--';
    return `${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`;
  }

  function moonGlyph(phase) {
    const p = (phase || '').toLowerCase();
    if (/new/.test(p)) return '🌑 New';
    if (/full/.test(p)) return '🌕 Full';
    if (/first/.test(p)) return '🌓 First Q';
    if (/last|third/.test(p)) return '🌗 Last Q';
    if (/waxing gibbous/.test(p)) return '🌔 Wax Gib';
    if (/waning gibbous/.test(p)) return '🌖 Wan Gib';
    if (/waxing/.test(p)) return '🌒 Wax Cres';
    if (/waning/.test(p)) return '🌘 Wan Cres';
    return phase ? phase.slice(0, 10) : '—';
  }

  function hueFrom(str) {
    return [...(str || 'x')].reduce((a, c) => a + c.charCodeAt(0) * 11, 0) % 360;
  }

  /* ── Main Controller ────────────────────────────────────────────────── */
  store.get(defaults).then(s => {
    const save = (k, v) => { s[k] = v; store.set({ [k]: v }); };

    // Backward-compatibility migration for legacy s.todo string
    if (!Array.isArray(s.tasks)) {
      const migrated = (s.todo || '').split('\n').filter(t => t.trim()).map(text => ({ text, done: false }));
      save('tasks', migrated);
    }
    if (!Array.isArray(s.savedItems)) save('savedItems', []);
    if (!Array.isArray(s.customFeeds)) save('customFeeds', []);
    if (!s.feedCache || typeof s.feedCache !== 'object') s.feedCache = {};
    if (!SRC.searchEngines[s.engine]) s.engine = 'Brave';
    if (!SRC.newsCategories[s.newsCat]) s.newsCat = 'google';
    if (!SRC.hubModes[s.hubMode]) s.hubMode = 'sports';
    if (!s.wallpaper || typeof s.wallpaper !== 'object') {
      s.wallpaper = { ...defaults.wallpaper };
    } else {
      s.wallpaper = { ...defaults.wallpaper, ...s.wallpaper };
    }

    /* 0. Live Wallpaper & Background Color Studio */
    const applyWallpaper = () => {
      const wp = s.wallpaper;
      const root = document.documentElement.style;
      const bg1 = /^#[0-9a-f]{6}$/i.test(wp.bg1 || '') ? wp.bg1 : '#f8e2ed';
      const bg2 = /^#[0-9a-f]{6}$/i.test(wp.bg2 || '') ? wp.bg2 : '#fff6fa';
      const accent = /^#[0-9a-f]{6}$/i.test(wp.accent || '') ? wp.accent : '#c0266d';
      const useGrad = wp.gradient !== false;

      const c1 = hexToRgb(bg1);
      const c2 = useGrad ? hexToRgb(bg2) : c1;
      const ac = hexToRgb(accent);
      const avgLum = luminance(mixRgb(c1, c2, 0.5));
      const isDark = avgLum < 0.38;

      if (wp.mode === 'none') {
        root.setProperty('--wp-image', 'none');
      } else if (wp.mode === 'custom' && wp.src && (wp.src.startsWith('data:image/') || safeUrl(wp.src))) {
        const cleanSrc = wp.src.replace(/"/g, '%22').replace(/\)/g, '%29');
        root.setProperty('--wp-image', `url("${cleanSrc}")`);
      } else {
        root.setProperty('--wp-image', 'url("assets/batman-bg.jpg")');
      }

      root.setProperty('--bg-base', bg1);
      root.setProperty('--bg-2', bg2);
      root.setProperty('--bg-grad', useGrad
        ? `linear-gradient(135deg, ${bg2} 0%, ${bg1} 58%, rgb(${rgbStr(mixRgb(c1, c2, 0.35))}) 100%)`
        : bg1);
      root.setProperty('--veil-rgb', rgbStr(c1));
      root.setProperty('--veil-rgb-2', rgbStr(c2));
      root.setProperty('--accent', accent);
      root.setProperty('--accent-2', `rgb(${rgbStr(mixRgb(ac, isDark ? [255, 255, 255] : [255, 255, 255], 0.28))})`);
      root.setProperty('--accent-rgb', rgbStr(ac));
      root.setProperty('--caustic-1', `rgba(${rgbStr(mixRgb(c1, ac, 0.22))}, ${isDark ? 0.34 : 0.44})`);
      root.setProperty('--caustic-2', `rgba(${rgbStr(mixRgb(c2, ac, 0.14))}, ${isDark ? 0.28 : 0.46})`);
      root.setProperty('--caustic-3', `rgba(${rgbStr(mixRgb(c1, [255, 255, 255], isDark ? 0.10 : 0.45))}, ${isDark ? 0.22 : 0.44})`);
      root.setProperty('--wp-pos', wp.pos || '62% 18%');
      root.setProperty('--glass-blur', `${Number.isFinite(Number(wp.blur)) ? wp.blur : 11}px`);
      root.setProperty('--wp-veil', (Math.max(0, Math.min(65, Number(wp.veil ?? 20))) / 100).toFixed(2));

      if (isDark) {
        const inkTint = mixRgb(c1, [0, 0, 0], 0.35);
        root.setProperty('--wp-veil', (Math.max(0.42, Math.min(0.75, Number(wp.veil ?? 20) / 100))).toFixed(2));
        root.setProperty('--ink', '#f1f5f9');
        root.setProperty('--ink-2', '#cbd5e1');
        root.setProperty('--ink-3', '#9db0c9');
        root.setProperty('--ink-faint', '#7489a6');
        root.setProperty('--text-halo', 'rgba(0, 0, 0, 0.42)');
        root.setProperty('--ink-rgb', '255, 255, 255');
        root.setProperty('--shadow-rgb', '0, 0, 0');
        root.setProperty('--glass-bg', `linear-gradient(146deg, rgba(${rgbStr(inkTint)}, 0.72) 0%, rgba(${rgbStr(c1)}, 0.56) 55%, rgba(${rgbStr(c2)}, 0.62) 100%)`);
        root.setProperty('--glass-popover', `linear-gradient(152deg, rgba(${rgbStr(c1)}, 0.96) 0%, rgba(${rgbStr(c2)}, 0.95) 100%)`);
        root.setProperty('--surface-soft', 'rgba(255, 255, 255, 0.09)');
        root.setProperty('--surface-pill', `rgba(${rgbStr(c2)}, 0.90)`);
        root.setProperty('--surface-tab', 'rgba(255, 255, 255, 0.07)');
        root.setProperty('--tab-active', 'rgba(255, 255, 255, 0.18)');
        root.setProperty('--inset-bg', 'rgba(255, 255, 255, 0.08)');
        root.setProperty('--border-inner', 'rgba(255, 255, 255, 0.22)');
        root.setProperty('--border-outer', 'rgba(0, 0, 0, 0.48)');
        root.setProperty('--divider', 'rgba(255, 255, 255, 0.11)');
        root.setProperty('--rim-tint', `rgba(${rgbStr(ac)}, 0.24)`);
        root.setProperty('--live', '#fb7185');
        root.setProperty('--chip-bg', `linear-gradient(145deg, rgba(${rgbStr(c2)}, 0.72), rgba(${rgbStr(c1)}, 0.62))`);
        root.setProperty('--chip-hover', `linear-gradient(145deg, rgba(${rgbStr(c2)}, 0.90), rgba(${rgbStr(c1)}, 0.80))`);
        root.setProperty('--card-bg', `linear-gradient(145deg, rgba(${rgbStr(inkTint)}, 0.68), rgba(${rgbStr(c1)}, 0.56))`);
        root.setProperty('--card-hover', `linear-gradient(145deg, rgba(${rgbStr(c2)}, 0.82), rgba(${rgbStr(c1)}, 0.70))`);
        root.setProperty('--sheen-color', 'rgba(255, 255, 255, 0.14)');
        root.setProperty('--scrollbar', 'rgba(255, 255, 255, 0.24)');
        root.setProperty('--dial-face', `rgba(${rgbStr(c1)}, 0.68)`);
        root.setProperty('--modal-dim', 'rgba(3, 6, 14, 0.62)');
        root.setProperty('--skeleton-a', 'rgba(255, 255, 255, 0.05)');
        root.setProperty('--skeleton-b', 'rgba(255, 255, 255, 0.13)');
        root.setProperty('--select-bg', bg1);
        root.setProperty('--hero-grad', `linear-gradient(135deg, ${bg2}, ${bg1})`);
      } else {
        const inkTint = mixRgb(ac, [18, 22, 34], 0.62);
        const shTint = mixRgb(ac, [15, 23, 42], 0.72);
        root.setProperty('--ink', '#14111a');
        root.setProperty('--ink-2', '#332e3c');
        root.setProperty('--ink-3', '#555060');
        root.setProperty('--ink-faint', '#7a7486');
        root.setProperty('--text-halo', 'rgba(255, 255, 255, 0.62)');
        root.setProperty('--ink-rgb', rgbStr(inkTint));
        root.setProperty('--shadow-rgb', rgbStr(shTint));
        root.setProperty('--glass-bg', `linear-gradient(146deg, rgba(255, 255, 255, 0.64) 0%, rgba(${rgbStr(c1)}, 0.42) 52%, rgba(${rgbStr(c2)}, 0.52) 100%)`);
        root.setProperty('--glass-popover', `linear-gradient(152deg, rgba(255, 255, 255, 0.96) 0%, rgba(${rgbStr(c1)}, 0.93) 100%)`);
        root.setProperty('--surface-soft', 'rgba(255, 255, 255, 0.52)');
        root.setProperty('--surface-pill', 'rgba(255, 255, 255, 0.86)');
        root.setProperty('--surface-tab', 'rgba(255, 255, 255, 0.42)');
        root.setProperty('--tab-active', `linear-gradient(145deg, rgba(255, 255, 255, 0.92), rgba(${rgbStr(c1)}, 0.70))`);
        root.setProperty('--chip-bg', `linear-gradient(145deg, rgba(255, 255, 255, 0.74), rgba(${rgbStr(c1)}, 0.52))`);
        root.setProperty('--chip-hover', `linear-gradient(145deg, rgba(255, 255, 255, 0.92), rgba(${rgbStr(c1)}, 0.72))`);
        root.setProperty('--card-bg', `linear-gradient(145deg, rgba(255, 255, 255, 0.72), rgba(${rgbStr(c1)}, 0.52))`);
        root.setProperty('--card-hover', `linear-gradient(145deg, rgba(255, 255, 255, 0.90), rgba(${rgbStr(c1)}, 0.72))`);
        root.setProperty('--inset-bg', `rgba(${rgbStr(inkTint)}, 0.075)`);
        root.setProperty('--border-inner', 'rgba(255, 255, 255, 0.88)');
        root.setProperty('--border-outer', `rgba(${rgbStr(inkTint)}, 0.12)`);
        root.setProperty('--divider', `rgba(${rgbStr(inkTint)}, 0.10)`);
        root.setProperty('--rim-tint', `rgba(${rgbStr(ac)}, 0.18)`);
        root.setProperty('--live', '#e11d48');
        root.setProperty('--sheen-color', 'rgba(255, 255, 255, 0.66)');
        root.setProperty('--scrollbar', `rgba(${rgbStr(inkTint)}, 0.24)`);
        root.setProperty('--dial-face', 'rgba(255, 255, 255, 0.58)');
        root.setProperty('--modal-dim', `rgba(${rgbStr(c1)}, 0.42)`);
        root.setProperty('--skeleton-a', `rgba(${rgbStr(c1)}, 0.34)`);
        root.setProperty('--skeleton-b', 'rgba(255, 255, 255, 0.78)');
        root.setProperty('--select-bg', '#ffffff');
        root.setProperty('--hero-grad', `linear-gradient(135deg, rgb(${rgbStr(inkTint)}), #121826)`);
      }

      if ($('wp-pos')) $('wp-pos').value = wp.pos || '62% 18%';
      if ($('wp-blur')) $('wp-blur').value = String(wp.blur ?? 11);
      if ($('wp-blur-val')) $('wp-blur-val').textContent = `${wp.blur ?? 11}px`;
      if ($('wp-veil')) $('wp-veil').value = String(wp.veil ?? 20);
      if ($('wp-veil-val')) $('wp-veil-val').textContent = `${wp.veil ?? 20}%`;
      if ($('wp-bg1')) $('wp-bg1').value = bg1;
      if ($('wp-bg2')) $('wp-bg2').value = bg2;
      if ($('wp-accent')) $('wp-accent').value = accent;
      if ($('wp-bg1-hex')) $('wp-bg1-hex').textContent = bg1.toUpperCase();
      if ($('wp-bg2-hex')) $('wp-bg2-hex').textContent = bg2.toUpperCase();
      if ($('wp-accent-hex')) $('wp-accent-hex').textContent = accent.toUpperCase();
      if ($('wp-gradient-toggle')) {
        $('wp-gradient-toggle').classList.toggle('active', useGrad);
        $('wp-gradient-toggle').textContent = useGrad ? 'Gradient' : 'Solid';
      }
      if ($('wp-bg2-well')) $('wp-bg2-well').classList.toggle('disabled', !useGrad);
      if ($('wp-swatches')) {
        $('wp-swatches').querySelectorAll('.swatch-btn').forEach(btn => {
          btn.classList.toggle('active', btn.dataset.presetId === wp.preset);
        });
      }
    };
    const saveWallpaper = patch => {
      save('wallpaper', { ...s.wallpaper, ...patch });
      applyWallpaper();
    };
    applyWallpaper();

    /* 1. Browser Auto-Detection (Chrome / Brave) */
    const updateBrowserBadge = async () => {
      if (s.browserMode !== 'auto') {
        $('browser-pill').textContent = s.browserMode;
        return;
      }
      let detected = 'Chrome';
      try {
        if (navigator.brave && typeof navigator.brave.isBrave === 'function' && await navigator.brave.isBrave()) {
          detected = 'Brave';
        }
      } catch {}
      $('browser-pill').textContent = detected;
    };
    updateBrowserBadge();
    $('browser-pill').onclick = () => {
      const order = ['auto', 'Chrome', 'Brave'];
      const next = order[(order.indexOf(s.browserMode) + 1) % order.length];
      save('browserMode', next);
      updateBrowserBadge();
      toast(`Browser badge: ${next === 'auto' ? 'Auto-detect' : next}`);
    };

    /* 3. Greeting Name */
    $('greet-btn').onclick = () => {
      const next = prompt('Display name', s.name);
      if (next !== null && next.trim()) {
        save('name', next.trim());
        tickClock();
      }
    };

    /* 4. Multi-Engine Search Capsule */
    const renderEngine = () => {
      const eng = SRC.searchEngines[s.engine];
      const dot = $('eng-btn').querySelector('.eng-dot');
      dot.textContent = eng.badge;
      dot.style.background = eng.c;
      $('eng-btn').querySelector('.eng-label').textContent = s.engine;
    };
    const engMenu = $('eng-menu');
    Object.entries(SRC.searchEngines).forEach(([key, eng]) => {
      const b = el('button');
      b.type = 'button';
      const d = el('span', 'eng-dot', eng.badge);
      d.style.background = eng.c;
      b.append(d, el('span', '', eng.label));
      if (eng.copy) b.append(el('span', 'copy-hint', 'copy'));
      b.onclick = () => {
        save('engine', key);
        renderEngine();
        engMenu.hidden = true;
        $('eng-btn').setAttribute('aria-expanded', 'false');
        $('search-input').focus();
      };
      engMenu.append(b);
    });
    renderEngine();

    $('eng-btn').onclick = () => {
      const open = engMenu.hidden;
      engMenu.hidden = !open;
      $('eng-btn').setAttribute('aria-expanded', String(open));
    };
    document.addEventListener('click', e => {
      if (!$('eng-wrap').contains(e.target)) {
        engMenu.hidden = true;
        $('eng-btn').setAttribute('aria-expanded', 'false');
      }
      if (!e.target.closest('.weather-wrap')) {
        $('weather-pop').hidden = true;
        $('weather-btn').setAttribute('aria-expanded', 'false');
      }
    });
    $('search-form').onsubmit = async e => {
      e.preventDefault();
      const q = $('search-input').value.trim();
      if (!q) return;
      const eng = SRC.searchEngines[s.engine];
      if (eng.copy) {
        try { await navigator.clipboard.writeText(q); toast(`Copied prompt — opening ${s.engine}`); } catch {}
        window.location.href = eng.url;
      } else {
        window.location.href = eng.url + encodeURIComponent(q);
      }
    };

    /* 5. Analog Clock Ticks + Precision Timing & Daylight */
    const ticksG = $('dial-ticks');
    for (let i = 0; i < 60; i++) {
      const angle = (i * 6 * Math.PI) / 180;
      const major = i % 5 === 0;
      const r1 = major ? 42 : 45.5;
      const r2 = 48.5;
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', (60 + Math.sin(angle) * r1).toFixed(2));
      line.setAttribute('y1', (60 - Math.cos(angle) * r1).toFixed(2));
      line.setAttribute('x2', (60 + Math.sin(angle) * r2).toFixed(2));
      line.setAttribute('y2', (60 - Math.cos(angle) * r2).toFixed(2));
      line.setAttribute('class', major ? 'tick-major' : 'tick-minor');
      ticksG.append(line);
    }

    const worldNodes = SRC.worldClocks.map(wc => {
      const chip = el('div', 'wc-chip');
      const code = el('span', '', wc.code);
      const val = el('strong', '', '--:--');
      chip.append(code, val);
      chip.title = `${wc.label} (${wc.tz})`;
      $('world-clocks').append(chip);
      return { wc, val };
    });

    function updateDaylightBar(riseStr, setStr) {
      const rM = parseHhMmToMins(riseStr);
      const sM = parseHhMmToMins(setStr);
      $('dl-rise').textContent = riseStr ? `Rise ${fmtSunTime(riseStr)}` : 'Sunrise --:--';
      $('dl-set').textContent = setStr ? `Set ${fmtSunTime(setStr)}` : 'Sunset --:--';
      if (rM === null || sM === null || sM <= rM) return;
      const now = new Date();
      const nM = now.getHours() * 60 + now.getMinutes();
      const pct = Math.max(0, Math.min(100, ((nM - rM) / (sM - rM)) * 100));
      $('dl-fill').style.width = `${pct.toFixed(1)}%`;
      $('dl-sun').style.left = `${pct.toFixed(1)}%`;
    }

    const todayKey = () => new Date().toISOString().slice(0, 10);

    let liveScoreItems = Array.isArray(s.scoreCache?.items) ? s.scoreCache.items : [];
    let tickerIdx = 0;

    function tickClock() {
      const now = new Date();
      const h = now.getHours();
      const m = now.getMinutes();
      const sec = now.getSeconds();

      $('greet-btn').textContent = `Good ${h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'}, ${s.name}`;

      const tFull = now.toLocaleTimeString('en-GB', { hour12: false });
      $('ribbon-time').textContent = tFull;
      $('rail-clock').textContent = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      const dLong = now.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
      $('ribbon-date').textContent = dLong;
      $('rail-date').textContent = now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' });

      // Analog hands
      const sDeg = sec * 6;
      const mDeg = m * 6 + sec * 0.1;
      const hDeg = (h % 12) * 30 + m * 0.5;
      $('hand-s').setAttribute('transform', `rotate(${sDeg} 60 60)`);
      $('hand-m').setAttribute('transform', `rotate(${mDeg} 60 60)`);
      $('hand-h').setAttribute('transform', `rotate(${hDeg} 60 60)`);

      // Day / Week / Year progress
      const dayPct = ((h * 3600 + m * 60 + sec) / 86400) * 100;
      const dow = (now.getDay() + 6) % 7; // Mon=0
      const weekPct = ((dow + dayPct / 100) / 7) * 100;
      const startY = new Date(now.getFullYear(), 0, 1);
      const endY = new Date(now.getFullYear() + 1, 0, 1);
      const yearPct = ((now - startY) / (endY - startY)) * 100;

      $('meter-day').style.width = `${dayPct.toFixed(1)}%`;
      $('val-day').textContent = `${Math.round(dayPct)}%`;
      $('day-pct-badge').textContent = `${Math.round(dayPct)}% day`;
      $('meter-week').style.width = `${weekPct.toFixed(1)}%`;
      $('val-week').textContent = `${Math.round(weekPct)}%`;
      $('meter-year').style.width = `${yearPct.toFixed(1)}%`;
      $('val-year').textContent = `${Math.round(yearPct)}%`;
      $('kpi-year').textContent = `${yearPct.toFixed(1)}%`;

      // World clocks
      for (const { wc, val } of worldNodes) {
        try {
          val.textContent = now.toLocaleTimeString('en-GB', {
            timeZone: wc.tz, hour: '2-digit', minute: '2-digit', hour12: false
          });
        } catch {}
      }

      if (s.weatherCache) updateDaylightBar(s.weatherCache.rise, s.weatherCache.set);

      // Focus Studio timer tick
      updateFocusUI();
    }

    /* 6. Focus Studio (Pomodoro + Stopwatch) */
    let focusMode = 'pomo';
    let swRunning = false;
    let swStart = 0;
    let swAccum = 0;
    let pomoAlerted = false;
    const RING_CIRC = 2 * Math.PI * 37;

    if (s.focusDate !== todayKey()) {
      s.focusDate = todayKey();
      s.focusSessions = 0;
      store.set({ focusDate: s.focusDate, focusSessions: 0 });
    }

    function updateFocusUI() {
      const arc = $('focus-arc');
      const totalSec = (s.focusMins || 25) * 60;
      $('focus-sessions').textContent = `${s.focusSessions} session${s.focusSessions === 1 ? '' : 's'} today`;
      if (focusMode === 'pomo') {
        if (s.end && s.end <= Date.now()) {
          save('end', 0);
          if (!pomoAlerted) {
            pomoAlerted = true;
            save('focusSessions', (s.focusSessions || 0) + 1);
            toast('Focus session complete!');
          }
        }
        const left = s.end ? Math.max(0, Math.round((s.end - Date.now()) / 1000)) : totalSec;
        const mm = String(Math.floor(left / 60)).padStart(2, '0');
        const ss = String(left % 60).padStart(2, '0');
        $('focus-time').textContent = `${mm}:${ss}`;
        const frac = s.end ? (totalSec - left) / totalSec : 0;
        arc.style.strokeDashoffset = (RING_CIRC * (1 - Math.max(0, Math.min(1, frac)))).toFixed(2);
        $('focus-toggle').textContent = s.end ? 'Pause' : 'Start';
      } else {
        const elapsedMs = swAccum + (swRunning ? Date.now() - swStart : 0);
        const sec = Math.floor(elapsedMs / 1000);
        const mm = String(Math.floor(sec / 60)).padStart(2, '0');
        const ss = String(sec % 60).padStart(2, '0');
        $('focus-time').textContent = `${mm}:${ss}`;
        arc.style.strokeDashoffset = (RING_CIRC * (1 - (sec % 60) / 60)).toFixed(2);
        $('focus-toggle').textContent = swRunning ? 'Pause' : 'Start';
      }
    }

    document.querySelectorAll('[data-fmode]').forEach(btn => {
      btn.onclick = () => {
        focusMode = btn.dataset.fmode;
        document.querySelectorAll('[data-fmode]').forEach(b => b.classList.toggle('active', b === btn));
        $('preset-row').hidden = focusMode !== 'pomo';
        updateFocusUI();
      };
    });
    document.querySelectorAll('.preset').forEach(btn => {
      btn.classList.toggle('active', Number(btn.dataset.mins) === s.focusMins);
      btn.onclick = () => {
        save('focusMins', Number(btn.dataset.mins));
        save('end', 0);
        document.querySelectorAll('.preset').forEach(b => b.classList.toggle('active', b === btn));
        updateFocusUI();
      };
    });
    $('focus-toggle').onclick = () => {
      if (focusMode === 'pomo') {
        pomoAlerted = false;
        if (s.end) save('end', 0);
        else save('end', Date.now() + (s.focusMins || 25) * 60000);
      } else {
        if (swRunning) { swAccum += Date.now() - swStart; swRunning = false; }
        else { swStart = Date.now(); swRunning = true; }
      }
      updateFocusUI();
    };
    $('focus-reset').onclick = () => {
      if (focusMode === 'pomo') save('end', 0);
      else { swRunning = false; swAccum = 0; }
      updateFocusUI();
    };

    /* 7. Tasks & Quick Notes */
    function renderTasks() {
      const list = $('task-list');
      const total = s.tasks.length;
      const doneCount = s.tasks.filter(t => t.done).length;
      $('kpi-tasks').textContent = `${doneCount}/${total}`;
      $('task-bar').style.width = total ? `${(doneCount / total) * 100}%` : '0%';

      if (!total) {
        const empty = el('li', 'ribbon-sub', 'All clear — add a task below.');
        empty.style.padding = '8px 4px';
        list.replaceChildren(empty);
        return;
      }

      list.replaceChildren(...s.tasks.map((t, idx) => {
        const li = el('li', 'task-item' + (t.done ? ' done' : ''));
        const chk = el('button', 'task-check', '✓');
        chk.type = 'button';
        chk.setAttribute('aria-label', t.done ? 'Mark incomplete' : 'Mark complete');
        const txt = el('span', 'task-text', t.text);
        const del = el('button', 'task-del', '✕');
        del.type = 'button';
        del.setAttribute('aria-label', 'Delete task');

        const toggle = () => { t.done = !t.done; save('tasks', s.tasks); renderTasks(); };
        chk.onclick = toggle;
        txt.onclick = toggle;
        del.onclick = () => { save('tasks', s.tasks.filter((_, j) => j !== idx)); renderTasks(); };

        li.append(chk, txt, del);
        return li;
      }));
    }
    $('task-form').onsubmit = e => {
      e.preventDefault();
      const text = $('task-input').value.trim();
      if (!text) return;
      save('tasks', [...s.tasks, { text, done: false }]);
      $('task-input').value = '';
      renderTasks();
    };
    $('clear-done').onclick = () => {
      const left = s.tasks.filter(t => !t.done);
      save('tasks', left);
      renderTasks();
    };

    const notesArea = $('notes-area');
    notesArea.value = s.notes || '';
    const updateNotesCount = () => { $('notes-count').textContent = `${notesArea.value.length} chars`; };
    updateNotesCount();
    notesArea.oninput = () => { save('notes', notesArea.value); updateNotesCount(); };
    $('notes-copy').onclick = async () => {
      try { await navigator.clipboard.writeText(notesArea.value); toast('Notes copied to clipboard'); }
      catch { toast('Copy blocked by browser'); }
    };

    /* 8. Direct Weather from wttr.in (zero API key) */
    function renderWeather(w) {
      if (!w || typeof w.cond !== 'string' || w.cond.startsWith('<') || w.cond.length > 60) return;
      $('weather-icon').textContent = weatherEmoji(w.cond);
      $('weather-temp').textContent = w.temp;
      $('weather-city').textContent = w.city;
      $('wp-city').textContent = w.city;
      $('wp-cond').textContent = w.cond;
      $('wp-temp').textContent = w.temp;
      $('wp-feels').textContent = w.feels;
      $('wp-hum').textContent = w.hum;
      $('wp-wind').textContent = w.wind;
      $('wp-moon').textContent = w.moon;
      $('wp-rise').textContent = fmtSunTime(w.rise);
      $('wp-set').textContent = fmtSunTime(w.set);
      $('wp-link').href = `https://wttr.in/${encodeURIComponent(w.city)}`;
      const fcBox = $('wp-forecast');
      if (Array.isArray(w.forecast) && w.forecast.length) {
        const labels = ['Today', 'Tomorrow', 'Day +2'];
        fcBox.replaceChildren(...w.forecast.slice(0, 3).map((d, i) => {
          const box = el('div', 'wp-day');
          box.append(el('span', '', labels[i] || d.date), el('strong', '', `${d.min}° / ${d.max}°`));
          return box;
        }));
      } else {
        fcBox.replaceChildren();
      }
      updateDaylightBar(w.rise, w.set);
    }

    async function loadWeather(force = false) {
      const cache = s.weatherCache;
      const cacheOk = cache && cache.cond && !cache.cond.startsWith('<') && cache.cond.length <= 60;
      if (cacheOk && cache.city.toLowerCase() === s.city.toLowerCase()) {
        renderWeather(cache);
        if (!force && Date.now() - cache.fetchedAt < 10 * 60000) return;
      }
      try {
        const url = `https://wttr.in/${encodeURIComponent(s.city)}?format=j1`;
        const txt = (await fetchWithTimeout(url, 8000)).trim();
        if (!txt.startsWith('{')) throw new Error('non-json wttr response');
        const data = JSON.parse(txt);
        const cur = data.current_condition?.[0];
        if (!cur) throw new Error('missing current_condition');
        const astro = data.weather?.[0]?.astronomy?.[0] || {};
        const forecast = (data.weather || []).slice(0, 3).map(d => ({
          date: d.date,
          min: d.mintempC,
          max: d.maxtempC
        }));
        const w = {
          city: s.city,
          cond: (cur.weatherDesc?.[0]?.value || 'Clear').trim(),
          temp: `${cur.temp_C}°C`,
          feels: `${cur.FeelsLikeC}°C`,
          hum: `${cur.humidity}%`,
          wind: `${cur.windspeedKmph} km/h`,
          moon: moonGlyph(astro.moon_phase),
          rise: (astro.sunrise || '').trim(),
          set: (astro.sunset || '').trim(),
          forecast,
          fetchedAt: Date.now()
        };
        save('weatherCache', w);
        renderWeather(w);
      } catch {
        if (!cacheOk) {
          $('weather-city').textContent = s.city;
          $('wp-cond').textContent = 'Offline — click wttr.in link';
        }
      }
    }
    $('weather-btn').onclick = () => {
      const open = $('weather-pop').hidden;
      $('weather-pop').hidden = !open;
      $('weather-btn').setAttribute('aria-expanded', String(open));
    };
    $('wp-change-city').onclick = () => {
      const next = prompt('City for wttr.in weather', s.city)?.trim();
      if (next) { save('city', next); loadWeather(true); }
    };

    /* 9. Direct Website Feeds Engine (News Desk + Sports/Discover Hub + Live Scores) */
    const feedStats = { ok: 0, total: 0, items: 0 };
    const updateGlobalKPIs = () => {
      $('kpi-feeds').textContent = `${feedStats.ok}/${feedStats.total}`;
      $('kpi-items').textContent = String(feedStats.items);
      $('saved-count-pill').textContent = `${s.savedItems.length} saved`;
    };

    function getNewsFeeds(catKey) {
      const base = [...(SRC.newsCategories[catKey]?.feeds || [])];
      if (catKey === 'google') {
        for (const cf of s.customFeeds) {
          if (cf.target === 'news') base.push(cf);
        }
      }
      return base;
    }

    function getHubFeeds(modeKey) {
      const base = [...(SRC.hubModes[modeKey]?.feeds || [])];
      if (modeKey !== 'saved') {
        for (const cf of s.customFeeds) {
          if (cf.target === 'hub') base.push(cf);
        }
      }
      return base;
    }

    async function fetchFeedCached(feedMeta, ttlMins, force) {
      const cached = s.feedCache[feedMeta.url];
      const maxAge = Math.max(2, ttlMins || 10) * 60000;
      if (!force && cached && Date.now() - cached.ts < maxAge && Array.isArray(cached.items)) {
        return { ok: true, cached: true, items: cached.items, feed: feedMeta };
      }
      try {
        const xml = await fetchWithTimeout(feedMeta.url, 8500);
        const items = parseXmlFeed(xml, feedMeta);
        if (!items.length) throw new Error('empty feed');
        s.feedCache[feedMeta.url] = { ts: Date.now(), items };
        return { ok: true, cached: false, items, feed: feedMeta };
      } catch {
        if (cached && Array.isArray(cached.items) && cached.items.length) {
          return { ok: true, stale: true, items: cached.items, feed: feedMeta };
        }
        return { ok: false, items: [], feed: feedMeta };
      }
    }

    function dedupeInterleave(items) {
      const seen = new Set();
      const buckets = new Map();
      for (const it of items) {
        const key = (it.title || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 48);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        const srcKey = it.feedName || it.source;
        if (!buckets.has(srcKey)) buckets.set(srcKey, []);
        buckets.get(srcKey).push(it);
      }
      const lists = [...buckets.values()].map(arr => arr.sort((a, b) => (b.ts || 0) - (a.ts || 0)));
      const out = [];
      let idx = 0;
      let added = true;
      while (added) {
        added = false;
        for (const arr of lists) {
          if (idx < arr.length) {
            out.push(arr[idx]);
            added = true;
          }
        }
        idx++;
      }
      return out;
    }

    function isSaved(url) {
      return s.savedItems.some(it => it.url === url);
    }

    function toggleSave(item) {
      if (isSaved(item.url)) {
        save('savedItems', s.savedItems.filter(it => it.url !== item.url));
        toast('Removed from Reading Shelf');
      } else {
        save('savedItems', [{ ...item, savedAt: Date.now() }, ...s.savedItems].slice(0, 80));
        toast('Saved to Reading Shelf');
      }
      updateGlobalKPIs();
      if (s.hubMode === 'saved') renderHubFromState();
    }

    function renderAnalytics(barId, metaId, items, okCount, totalCount) {
      const bar = $(barId);
      const meta = $(metaId);
      if (!items.length) {
        bar.replaceChildren();
        meta.textContent = totalCount ? `${okCount}/${totalCount} websites online · no items yet` : 'Bookmarked locally';
        return;
      }
      const counts = new Map();
      const colors = new Map();
      const labels = new Map();
      let recentCount = 0;
      const now = Date.now();
      for (const it of items) {
        const k = it.feedName || it.source;
        counts.set(k, (counts.get(k) || 0) + 1);
        colors.set(k, it.color || '#0f62fe');
        labels.set(k, it.short || k.slice(0, 4));
        if (it.ts && now - it.ts < 4 * 3600000) recentCount++;
      }
      const segs = [...counts.entries()].sort((a, b) => b[1] - a[1]);
      bar.replaceChildren(...segs.map(([name, n]) => {
        const seg = el('div', 'dist-seg');
        seg.style.flexGrow = String(n);
        seg.style.background = colors.get(name);
        seg.title = `${name}: ${n} stories`;
        return seg;
      }));

      const legend = el('div', 'dist-legend');
      for (const [name, n] of segs.slice(0, 4)) {
        const item = el('span', 'legend-item');
        const dot = el('span', 'legend-dot');
        dot.style.background = colors.get(name);
        item.title = `${name}: ${n}`;
        item.append(dot, `${labels.get(name)} ${n}`);
        legend.append(item);
      }
      const right = el('span', '', `${items.length} stories · ${Math.round((recentCount / items.length) * 100)}% <4h`);
      meta.replaceChildren(legend, right);
    }

    function buildThumb(item) {
      const box = el('div', 'story-thumb');
      box.style.background = `linear-gradient(135deg, ${item.color || '#0f62fe'}, hsl(${hueFrom(item.source)} 55% 42%))`;
      if (item.img) {
        const img = new Image();
        img.src = item.img;
        img.alt = '';
        img.loading = 'lazy';
        img.referrerPolicy = 'no-referrer';
        img.onerror = () => { img.remove(); box.textContent = item.short || item.source.slice(0, 2); };
        box.append(img);
      } else {
        box.textContent = item.short || item.source.slice(0, 2);
      }
      return box;
    }

    function buildStoryCard(item) {
      const row = el('article', 'story-card');
      const thumbLink = el('a');
      thumbLink.href = item.url;
      thumbLink.target = '_blank';
      thumbLink.rel = 'noopener';
      thumbLink.append(buildThumb(item));

      const main = el('a', 'story-main');
      main.href = item.url;
      main.target = '_blank';
      main.rel = 'noopener';

      const meta = el('div', 'story-meta');
      const badge = el('span', 'src-badge', item.short || 'WEB');
      badge.style.background = item.color || '#0f62fe';
      meta.append(badge, el('span', '', item.source), el('span', '', '· ' + relTime(item.ts)));
      if (item.tag && item.tag !== 'All') {
        meta.append(el('span', '', '· ' + item.tag));
      }

      const title = el('div', 'story-title', item.title);
      main.append(meta, title);
      if (item.desc) main.append(el('div', 'story-desc', item.desc));

      const saveBtn = el('button', 'save-btn' + (isSaved(item.url) ? ' saved' : ''), isSaved(item.url) ? '★' : '☆');
      saveBtn.type = 'button';
      saveBtn.title = isSaved(item.url) ? 'Remove bookmark' : 'Save to Reading Shelf';
      saveBtn.onclick = () => {
        toggleSave(item);
        const nowSaved = isSaved(item.url);
        saveBtn.textContent = nowSaved ? '★' : '☆';
        saveBtn.classList.toggle('saved', nowSaved);
      };

      row.append(thumbLink, main, saveBtn);
      return row;
    }

    function buildHeroCard(item) {
      const wrap = el('article', 'hero-card');
      if (item.img) {
        const img = new Image();
        img.src = item.img;
        img.alt = '';
        img.className = 'hero-img';
        img.referrerPolicy = 'no-referrer';
        img.onerror = () => img.remove();
        wrap.append(img);
      }
      wrap.append(el('div', 'hero-scrim'));

      const saveBtn = el('button', 'hero-save' + (isSaved(item.url) ? ' saved' : ''), isSaved(item.url) ? '★' : '☆');
      saveBtn.type = 'button';
      saveBtn.title = 'Save lead story';
      saveBtn.onclick = e => {
        e.preventDefault();
        toggleSave(item);
        const nowSaved = isSaved(item.url);
        saveBtn.textContent = nowSaved ? '★' : '☆';
        saveBtn.classList.toggle('saved', nowSaved);
      };

      const body = el('a', 'hero-body');
      body.href = item.url;
      body.target = '_blank';
      body.rel = 'noopener';

      const meta = el('div', 'hero-meta');
      const badge = el('span', 'src-badge', item.source);
      badge.style.background = item.color || '#0f62fe';
      meta.append(badge, el('span', '', relTime(item.ts) + ' ago'));
      body.append(meta, el('div', 'hero-title', item.title));
      if (item.desc) body.append(el('div', 'hero-desc', item.desc));

      wrap.append(saveBtn, body);
      return wrap;
    }

    function renderSourceFooter(containerId, feeds) {
      const box = $(containerId);
      box.replaceChildren(...feeds.map(f => {
        const a = el('a', '', f.name);
        a.href = safeUrl(f.site || f.url);
        a.target = '_blank';
        a.rel = 'noopener';
        return a;
      }));
    }

    function renderEmpty(containerId, title, sub, retryFn, extraLink, permBtn) {
      const box = el('div', 'empty-state');
      box.append(el('strong', '', title), el('span', '', sub));
      const actions = el('div', 'empty-actions');
      if (permBtn) {
        const pb = el('button', 'primary-btn', permBtn.label);
        pb.type = 'button';
        pb.onclick = permBtn.onClick;
        actions.append(pb);
      }
      if (retryFn) {
        const btn = el(permBtn ? 'button' : 'button', permBtn ? 'mini-btn' : 'primary-btn', 'Retry sources');
        btn.type = 'button';
        btn.onclick = retryFn;
        actions.append(btn);
      }
      if (extraLink) {
        const a = el('a', 'mini-btn accent-link', extraLink.label);
        a.href = extraLink.url;
        a.target = '_blank';
        a.rel = 'noopener';
        actions.append(a);
      }
      if (actions.children.length) box.append(actions);
      $(containerId).replaceChildren(box);
    }

    async function requestFeedPermissions(feeds) {
      if (typeof chrome === 'undefined' || !chrome.permissions?.request) {
        toast('Load folder in chrome://extensions or brave://extensions');
        return false;
      }
      const origins = [...new Set(feeds.map(f => {
        try { return new URL(f.url).origin + '/*'; } catch { return ''; }
      }).filter(Boolean))];
      // Include manifest host permissions so all curated streams unlock in one click
      const allOrigins = [...new Set([
        ...origins,
        'https://news.google.com/*',
        'https://feeds.bbci.co.uk/*',
        'https://www.thehindu.com/*',
        'https://static.cricinfo.com/*',
        'https://www.cricinfo.com/*',
        'https://www.formula1.com/*'
      ])];
      try {
        const ok = await chrome.permissions.request({ origins: allOrigins });
        if (ok) {
          toast('Live website permissions enabled!');
          refreshAll(true);
        } else {
          toast('Permission declined — remove & re-add extension in brave://extensions');
        }
        return ok;
      } catch {
        toast('Open brave://extensions → Remove → Load unpacked');
        return false;
      }
    }

    let newsItems = [];
    let newsMeta = { ok: 0, total: 0 };
    let hubItems = [];
    let hubMeta = { ok: 0, total: 0 };

    function renderNewsFromState() {
      const q = $('news-filter').value.trim().toLowerCase();
      const filtered = q
        ? newsItems.filter(it => (it.title + ' ' + it.desc + ' ' + it.source).toLowerCase().includes(q))
        : newsItems;

      $('news-panel').classList.toggle('compact', Boolean(s.newsCompact));
      $('news-density').textContent = s.newsCompact ? 'Magazine' : 'Compact';

      renderAnalytics('news-dist-bar', 'news-dist-meta', filtered, newsMeta.ok, newsMeta.total);

      if (!filtered.length) {
        const isFile = location.protocol === 'file:';
        const isExt = location.protocol === 'chrome-extension:';
        const gUrl = q
          ? `https://news.google.com/search?q=${encodeURIComponent(q)}&hl=en-IN&gl=IN&ceid=IN:en`
          : 'https://news.google.com/?hl=en-IN&gl=IN&ceid=IN:en';
        const permAction = (!q && isExt)
          ? { label: 'Enable Live Sites', onClick: () => requestFeedPermissions(getNewsFeeds(s.newsCat)) }
          : null;
        renderEmpty(
          'news-stream',
          q ? 'No matching headlines loaded' : isFile ? 'Load MyTab as a browser extension' : 'Live news access paused in browser',
          q ? 'Press Enter to search directly on Google News.' : isFile
            ? 'Browsers block live RSS inside file:// previews. Load this folder in chrome://extensions or brave://extensions (Developer mode → Load unpacked).'
            : 'If Brave/Chrome kept older permissions on reload, click Enable Live Sites below — or Remove & re-Load unpacked.',
          q ? null : () => loadNews(true),
          { label: q ? 'Search Google News ↗' : 'Open Google News ↗', url: gUrl },
          permAction
        );
        return;
      }

      const nodes = [];
      const heroIdx = filtered.findIndex(it => Boolean(it.img));
      const useHero = heroIdx >= 0 ? filtered[heroIdx] : filtered[0];
      nodes.push(buildHeroCard(useHero));
      for (const it of filtered) {
        if (it === useHero) continue;
        nodes.push(buildStoryCard(it));
      }
      $('news-stream').replaceChildren(...nodes);
    }

    function renderScoreboard() {
      const wrap = $('scoreboard-wrap');
      const show = s.hubMode === 'sports' && liveScoreItems.length > 0;
      wrap.hidden = !show;
      if (!show) return;
      $('scoreboard-grid').replaceChildren(...liveScoreItems.slice(0, 4).map(m => {
        const a = el('a', 'score-tile');
        a.href = m.link;
        a.target = '_blank';
        a.rel = 'noopener';
        const line1 = el('div', 'score-line');
        line1.append(el('span', 'score-team', m.a.team), el('span', 'score-val', m.a.score || (m.isLive ? 'LIVE' : '')));
        a.append(line1);
        if (m.b) {
          const line2 = el('div', 'score-line');
          line2.append(el('span', 'score-team', m.b.team), el('span', 'score-val', m.b.score));
          a.append(line2);
        }
        return a;
      }));
    }

    function renderHubFromState() {
      const mode = SRC.hubModes[s.hubMode];
      $('hub-heading').textContent = mode.title;
      const subRow = $('hub-subfilters');
      if (mode.subFilters && mode.subFilters.length) {
        subRow.hidden = false;
        subRow.replaceChildren(...mode.subFilters.map(tag => {
          const b = el('button', 'sub-pill' + (s.sportFilter === tag ? ' active' : ''), tag);
          b.type = 'button';
          b.onclick = () => { save('sportFilter', tag); renderHubFromState(); };
          return b;
        }));
      } else {
        subRow.hidden = true;
      }

      renderScoreboard();

      if (s.hubMode === 'saved') {
        renderAnalytics('hub-dist-bar', 'hub-dist-meta', s.savedItems, 0, 0);
        renderSourceFooter('hub-sources', []);
        $('hub-sync').textContent = `${s.savedItems.length} saved`;
        if (!s.savedItems.length) {
          renderEmpty('hub-stream', 'Your Reading Shelf is empty', 'Tap ☆ on any story in News Desk or Sports Arena to keep it here.');
        } else {
          $('hub-stream').replaceChildren(...s.savedItems.map(buildStoryCard));
        }
        return;
      }

      const q = $('hub-filter').value.trim().toLowerCase();
      let filtered = hubItems;
      if (s.hubMode === 'sports' && s.sportFilter !== 'All') {
        filtered = filtered.filter(it => (it.tag || '').toLowerCase() === s.sportFilter.toLowerCase());
      }
      if (q) {
        filtered = filtered.filter(it => (it.title + ' ' + it.desc + ' ' + it.source).toLowerCase().includes(q));
      }

      renderAnalytics('hub-dist-bar', 'hub-dist-meta', filtered, hubMeta.ok, hubMeta.total);

      if (!filtered.length) {
        renderEmpty('hub-stream', q ? 'No matching stories' : 'Stream temporarily quiet',
          q ? 'Try another filter or switch tabs.' : 'Could not fetch from websites right now.',
          q ? null : () => loadHub(true));
        return;
      }

      const nodes = [];
      if (s.hubMode !== 'sports' || !liveScoreItems.length) {
        const hero = filtered.find(it => Boolean(it.img));
        if (hero) {
          nodes.push(buildHeroCard(hero));
          for (const it of filtered) if (it !== hero) nodes.push(buildStoryCard(it));
        } else {
          for (const it of filtered) nodes.push(buildStoryCard(it));
        }
      } else {
        for (const it of filtered) nodes.push(buildStoryCard(it));
      }
      $('hub-stream').replaceChildren(...nodes);
    }

    async function loadNews(force = false) {
      const cat = SRC.newsCategories[s.newsCat];
      $('news-heading').textContent = cat.title;
      if ($('open-gnews')) $('open-gnews').href = cat.site || 'https://news.google.com/?hl=en-IN&gl=IN&ceid=IN:en';
      const feeds = getNewsFeeds(s.newsCat);
      renderSourceFooter('news-sources', feeds);
      $('news-status-dot').className = 'status-dot loading';

      const results = await Promise.all(feeds.map(f => fetchFeedCached(f, f.isGoogleNews ? Math.max(15, s.refreshMins) : s.refreshMins, force)));
      const ok = results.filter(r => r.ok).length;
      newsMeta = { ok, total: feeds.length };
      newsItems = dedupeInterleave(results.flatMap(r => r.items));
      $('news-status-dot').className = ok === 0 ? 'status-dot err' : 'status-dot';
      $('news-sync').textContent = `${ok}/${feeds.length} · ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
      store.set({ feedCache: s.feedCache });
      recomputeStats();
      renderNewsFromState();
    }

    async function loadHub(force = false) {
      if (s.hubMode === 'saved') { renderHubFromState(); return; }
      const feeds = getHubFeeds(s.hubMode);
      renderSourceFooter('hub-sources', feeds);
      $('hub-status-dot').className = 'status-dot loading';

      const results = await Promise.all(feeds.map(f => fetchFeedCached(f, s.refreshMins, force)));
      const ok = results.filter(r => r.ok).length;
      hubMeta = { ok, total: feeds.length };
      hubItems = dedupeInterleave(results.flatMap(r => r.items));
      $('hub-status-dot').className = ok === 0 ? 'status-dot err' : 'status-dot';
      $('hub-sync').textContent = `${ok}/${feeds.length} · ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
      store.set({ feedCache: s.feedCache });
      recomputeStats();
      renderHubFromState();
    }

    async function loadScores(force = false) {
      const cache = s.scoreCache;
      if (!force && cache && Date.now() - cache.ts < 3 * 60000 && Array.isArray(cache.items)) {
        liveScoreItems = cache.items;
        updateTicker();
        renderScoreboard();
        return;
      }
      try {
        const xml = await fetchWithTimeout(SRC.liveScores.url, 8000);
        const items = parseLiveScores(xml);
        if (items.length) {
          liveScoreItems = items;
          save('scoreCache', { ts: Date.now(), items });
          updateTicker();
          renderScoreboard();
        }
      } catch {
        if (!liveScoreItems.length) {
          $('score-ticker-text').textContent = 'Cricinfo live scores — click to open site';
        }
      }
    }

    function updateTicker() {
      if (!liveScoreItems.length) return;
      const m = liveScoreItems[tickerIdx % liveScoreItems.length];
      $('score-ticker-text').textContent = m.raw;
      $('score-ticker').href = m.link;
    }
    setInterval(() => {
      if (liveScoreItems.length > 1) { tickerIdx++; updateTicker(); }
    }, 5500);

    function recomputeStats() {
      feedStats.ok = newsMeta.ok + hubMeta.ok;
      feedStats.total = newsMeta.total + hubMeta.total;
      feedStats.items = newsItems.length + hubItems.length;
      updateGlobalKPIs();
    }

    // Build Tabs
    $('news-tabs').replaceChildren(...Object.entries(SRC.newsCategories).map(([k, cat]) => {
      const b = el('button', 'tab-btn' + (s.newsCat === k ? ' active' : ''), cat.label);
      b.type = 'button';
      b.role = 'tab';
      b.onclick = () => {
        save('newsCat', k);
        $('news-tabs').querySelectorAll('.tab-btn').forEach(x => x.classList.toggle('active', x === b));
        loadNews(false);
      };
      return b;
    }));

    $('hub-tabs').replaceChildren(...Object.entries(SRC.hubModes).map(([k, mode]) => {
      const b = el('button', 'tab-btn' + (s.hubMode === k ? ' active' : ''), mode.label);
      b.type = 'button';
      b.role = 'tab';
      b.onclick = () => {
        save('hubMode', k);
        $('hub-tabs').querySelectorAll('.tab-btn').forEach(x => x.classList.toggle('active', x === b));
        loadHub(false);
      };
      return b;
    }));

    $('news-filter').oninput = renderNewsFromState;
    $('news-filter').addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        const q = $('news-filter').value.trim();
        if (q) window.open(`https://news.google.com/search?q=${encodeURIComponent(q)}&hl=en-IN&gl=IN&ceid=IN:en`, '_blank', 'noopener');
      }
    });
    $('hub-filter').oninput = renderHubFromState;
    $('news-density').onclick = () => { save('newsCompact', !s.newsCompact); renderNewsFromState(); };

    async function refreshAll(force = true) {
      $('refresh-icon').classList.add('spinning');
      await Promise.allSettled([loadNews(force), loadHub(force), loadScores(force), loadWeather(force)]);
      $('refresh-icon').classList.remove('spinning');
      if (force) toast('All website streams synced');
    }
    $('refresh-btn').onclick = () => refreshAll(true);

    /* 10. Floating Bottom Quick-Launch Dock */
    function renderDock() {
      const overrides = SRC.dockOverrides || {};
      const nodes = s.links.map((url, idx) => {
        let host = url, origin = '', name = url;
        try {
          const uObj = new URL(url);
          host = uObj.hostname.replace(/^www\./, '');
          origin = uObj.origin;
          name = host.split('.')[0];
        } catch {}
        const ov = overrides[host];
        if (ov && ov.name) name = ov.name;
        else if (name) name = name[0].toUpperCase() + name.slice(1);
        const a = el('a', 'dock-tile');
        a.href = safeUrl(url) || '#';
        const ico = el('span', 'dock-ico');
        ico.style.background = `hsl(${hueFrom(name)} 58% 46%)`;

        const favUrl = (ov && ov.icon) ? ov.icon : (origin ? origin + '/favicon.ico' : '');
        if (favUrl) {
          const img = new Image();
          img.src = favUrl;
          img.alt = '';
          img.referrerPolicy = 'no-referrer';
          img.onload = () => {
            if (img.naturalWidth > 0) ico.style.background = 'rgba(255,255,255,0.92)';
            else { img.remove(); ico.textContent = name[0].toUpperCase(); }
          };
          img.onerror = () => { img.remove(); ico.textContent = name[0].toUpperCase(); };
          ico.append(img);
        } else {
          ico.textContent = name[0].toUpperCase();
        }

        const x = el('button', 'dock-x', '✕');
        x.type = 'button';
        x.title = 'Remove shortcut';
        x.onclick = e => {
          e.preventDefault();
          e.stopPropagation();
          save('links', s.links.filter((_, j) => j !== idx));
          renderDock();
        };
        a.append(ico, el('span', 'dock-label', name), x);
        return a;
      });

      const addBtn = el('button', 'dock-tile dock-add');
      addBtn.type = 'button';
      addBtn.append(el('span', '', '+'), el('span', 'dock-label', 'Add Site'));
      addBtn.onclick = () => { $('link-backdrop').hidden = false; $('link-url').focus(); };
      nodes.push(addBtn);
      $('dock').replaceChildren(...nodes);
    }

    $('link-close').onclick = () => { $('link-backdrop').hidden = true; };
    $('link-backdrop').onclick = e => { if (e.target === $('link-backdrop')) $('link-backdrop').hidden = true; };
    $('link-form').onsubmit = e => {
      e.preventDefault();
      let u = $('link-url').value.trim();
      if (!u) return;
      if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
      const valid = safeUrl(u);
      if (!valid) { toast('Please enter a valid website URL'); return; }
      save('links', [...s.links, valid]);
      $('link-url').value = '';
      $('link-backdrop').hidden = true;
      renderDock();
    };

    /* 11. Zero-API AI Website Composer */
    $('ai-targets').replaceChildren(...SRC.aiLaunchers.map(t => {
      const b = el('button', 'ai-target-btn', t.name + (t.copy ? ' (copy)' : ' →'));
      b.type = 'button';
      b.style.background = t.c;
      b.onclick = async () => {
        const promptText = $('ai-prompt').value.trim();
        if (!promptText) { window.open(t.url, '_blank', 'noopener'); return; }
        if (t.copy) {
          try { await navigator.clipboard.writeText(promptText); toast(`Copied! Paste inside ${t.name}`); } catch {}
          window.open(t.url, '_blank', 'noopener');
        } else {
          window.open(t.url + encodeURIComponent(promptText), '_blank', 'noopener');
        }
      };
      return b;
    }));
    $('ai-btn').onclick = () => {
      $('ai-drawer').hidden = !$('ai-drawer').hidden;
      if (!$('ai-drawer').hidden) $('ai-prompt').focus();
    };
    $('ai-close').onclick = () => { $('ai-drawer').hidden = true; };

    /* 12. Settings Modal & Custom RSS Website Feeds */
    $('set-engine').replaceChildren(...Object.keys(SRC.searchEngines).map(k => {
      const o = el('option', '', SRC.searchEngines[k].label);
      o.value = k;
      return o;
    }));
    $('set-hub').replaceChildren(...Object.entries(SRC.hubModes).filter(([k]) => k !== 'saved').map(([k, m]) => {
      const o = el('option', '', m.label);
      o.value = k;
      return o;
    }));

    function renderCustomFeeds() {
      const list = $('cf-list');
      if (!s.customFeeds.length) {
        list.replaceChildren(el('li', 'ribbon-sub', 'No custom feeds added yet.'));
        return;
      }
      list.replaceChildren(...s.customFeeds.map((cf, i) => {
        const li = el('li');
        li.append(el('span', '', `${cf.name} → ${cf.target === 'news' ? 'News Desk' : 'Hub'}`));
        const del = el('button', 'text-link', 'Remove');
        del.type = 'button';
        del.onclick = () => {
          save('customFeeds', s.customFeeds.filter((_, j) => j !== i));
          renderCustomFeeds();
        };
        li.append(del);
        return li;
      }));
    }

    $('settings-btn').onclick = () => {
      $('set-name').value = s.name;
      $('set-city').value = s.city;
      $('set-engine').value = s.engine;
      $('set-browser').value = s.browserMode;
      $('set-refresh').value = String(s.refreshMins);
      $('set-hub').value = s.defaultHub || 'sports';
      renderCustomFeeds();
      $('settings-backdrop').hidden = false;
    };
    $('settings-close').onclick = () => { $('settings-backdrop').hidden = true; };
    $('settings-backdrop').onclick = e => { if (e.target === $('settings-backdrop')) $('settings-backdrop').hidden = true; };

    /* 12b. Wallpaper Studio Handlers */
    const openWallpaperModal = () => {
      $('settings-backdrop').hidden = true;
      $('wp-url-input').value = s.wallpaper.mode === 'custom' && s.wallpaper.src.startsWith('http') ? s.wallpaper.src : '';
      applyWallpaper();
      $('wallpaper-backdrop').hidden = false;
    };
    $('wallpaper-btn').onclick = openWallpaperModal;
    $('open-wallpaper-from-settings').onclick = openWallpaperModal;
    $('wp-close').onclick = () => { $('wallpaper-backdrop').hidden = true; };
    $('wp-done').onclick = () => { $('wallpaper-backdrop').hidden = true; toast('Wallpaper saved locally'); };
    $('wallpaper-backdrop').onclick = e => { if (e.target === $('wallpaper-backdrop')) $('wallpaper-backdrop').hidden = true; };

    $('wp-swatches').replaceChildren(...BG_PRESETS.map(p => {
      const btn = el('button', 'swatch-btn' + (s.wallpaper.preset === p.id ? ' active' : ''));
      btn.type = 'button';
      btn.dataset.presetId = p.id;
      btn.title = `${p.label} (${p.bg1})`;
      btn.setAttribute('aria-label', `Background preset: ${p.label}`);
      btn.style.background = `linear-gradient(135deg, ${p.bg2} 0%, ${p.bg1} 68%, ${p.accent} 100%)`;
      btn.onclick = () => {
        saveWallpaper({ preset: p.id, bg1: p.bg1, bg2: p.bg2, accent: p.accent, gradient: true });
        toast(`Background: ${p.label}`);
      };
      return btn;
    }));

    $('wp-gradient-toggle').onclick = () => saveWallpaper({ gradient: s.wallpaper.gradient === false });
    $('wp-bg1').oninput = () => saveWallpaper({ preset: 'custom', bg1: $('wp-bg1').value });
    $('wp-bg2').oninput = () => saveWallpaper({ preset: 'custom', bg2: $('wp-bg2').value });
    $('wp-accent').oninput = () => saveWallpaper({ preset: 'custom', accent: $('wp-accent').value });

    $('wp-preset-batman').onclick = () => {
      saveWallpaper({
        mode: 'batman', src: '', pos: '62% 18%', blur: 11, veil: 20,
        preset: 'rose', bg1: '#f8e2ed', bg2: '#fff6fa', accent: '#c0266d', gradient: true
      });
      $('wp-url-input').value = '';
      toast('Default Batman & Rose Pink restored');
    };
    $('wp-preset-none').onclick = () => {
      saveWallpaper({ mode: 'none', src: '' });
      $('wp-url-input').value = '';
      toast('Switched to color-only Liquid Glass');
    };
    $('wp-pos').onchange = () => saveWallpaper({ pos: $('wp-pos').value });
    $('wp-blur').oninput = () => saveWallpaper({ blur: Number($('wp-blur').value) });
    $('wp-veil').oninput = () => saveWallpaper({ veil: Number($('wp-veil').value) });

    $('wp-url-form').onsubmit = e => {
      e.preventDefault();
      const valid = safeUrl($('wp-url-input').value.trim());
      if (!valid) { toast('Enter a valid HTTPS image URL'); return; }
      saveWallpaper({ mode: 'custom', src: valid, pos: 'center center' });
      toast('Wallpaper URL applied');
    };

    $('wp-file-input').onchange = e => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) { toast('Please pick an image file'); return; }
      const reader = new FileReader();
      reader.onload = () => {
        const raw = reader.result;
        // Downscale large images (>1920px wide) to keep new-tab opening instant
        if (file.type === 'image/gif' || file.size < 450 * 1024) {
          saveWallpaper({ mode: 'custom', src: String(raw), pos: 'center center' });
          toast('Custom wallpaper applied!');
          return;
        }
        const img = new Image();
        img.onload = () => {
          const maxW = 1920;
          const scale = img.width > maxW ? maxW / img.width : 1;
          const cw = Math.round(img.width * scale);
          const ch = Math.round(img.height * scale);
          const canvas = document.createElement('canvas');
          canvas.width = cw;
          canvas.height = ch;
          canvas.getContext('2d').drawImage(img, 0, 0, cw, ch);
          const compressed = canvas.toDataURL('image/jpeg', 0.86);
          saveWallpaper({ mode: 'custom', src: compressed, pos: 'center center' });
          toast('Custom wallpaper applied!');
        };
        img.onerror = () => {
          saveWallpaper({ mode: 'custom', src: String(raw), pos: 'center center' });
          toast('Custom wallpaper applied!');
        };
        img.src = String(raw);
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    };

    $('custom-feed-form').onsubmit = async e => {
      e.preventDefault();
      const name = $('cf-name').value.trim();
      const url = safeUrl($('cf-url').value.trim());
      const target = $('cf-target').value;
      if (!name || !url) { toast('Enter a valid HTTPS RSS URL'); return; }
      if (typeof chrome !== 'undefined' && chrome.permissions?.request) {
        try {
          const origin = new URL(url).origin + '/*';
          await chrome.permissions.request({ origins: [origin] });
        } catch {}
      }
      save('customFeeds', [...s.customFeeds, {
        name, short: name.slice(0, 4).toUpperCase(), url, site: new URL(url).origin,
        color: `hsl(${hueFrom(name)} 60% 42%)`, target
      }]);
      $('cf-name').value = '';
      $('cf-url').value = '';
      renderCustomFeeds();
      toast(`Added ${name}`);
    };

    $('save-settings-btn').onclick = () => {
      save('name', $('set-name').value.trim() || 'Ankit');
      save('city', $('set-city').value.trim() || 'Delhi');
      save('engine', $('set-engine').value);
      save('browserMode', $('set-browser').value);
      save('refreshMins', Number($('set-refresh').value));
      save('defaultHub', $('set-hub').value);
      renderEngine();
      updateBrowserBadge();
      tickClock();
      $('settings-backdrop').hidden = true;
      refreshAll(true);
    };
    $('clear-cache-btn').onclick = () => {
      save('feedCache', {});
      save('scoreCache', null);
      save('weatherCache', null);
      toast('Feed cache cleared — refreshing');
      refreshAll(true);
    };
    $('export-btn').onclick = () => {
      const payload = JSON.stringify({
        name: s.name, city: s.city, engine: s.engine,
        links: s.links, tasks: s.tasks, notes: s.notes, savedItems: s.savedItems, customFeeds: s.customFeeds,
        wallpaper: {
          ...s.wallpaper,
          src: (s.wallpaper?.src || '').startsWith('data:') ? '' : (s.wallpaper?.src || '')
        }
      }, null, 2);
      const blob = new Blob([payload], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `mytab-backup-${todayKey()}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    };

    /* 13. Keyboard Shortcuts */
    document.addEventListener('keydown', e => {
      const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '');
      if (e.key === '/' && !typing) {
        e.preventDefault();
        $('search-input').focus();
      } else if (e.key === 'Escape') {
        $('settings-backdrop').hidden = true;
        $('wallpaper-backdrop').hidden = true;
        $('link-backdrop').hidden = true;
        $('ai-drawer').hidden = true;
        $('weather-pop').hidden = true;
        engMenu.hidden = true;
      } else if ((e.key === 'r' || e.key === 'R') && !typing && !e.ctrlKey && !e.metaKey) {
        refreshAll(true);
      }
    });

    /* 14. Pointer-Tracking Liquid Specular Sheen */
    let rafPending = false;
    let lastEvt = null;
    document.addEventListener('pointermove', e => {
      lastEvt = e;
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(() => {
        rafPending = false;
        const card = lastEvt?.target?.closest?.('.glass');
        if (!card) return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${(lastEvt.clientX - rect.left).toFixed(0)}px`);
        card.style.setProperty('--my', `${(lastEvt.clientY - rect.top).toFixed(0)}px`);
      });
    }, { passive: true });

    /* 15. Boot Sequence */
    renderDock();
    renderTasks();
    tickClock();
    setInterval(tickClock, 1000);
    refreshAll(false);

    if (s.refreshMins > 0) {
      setInterval(() => refreshAll(false), s.refreshMins * 60000);
    }
  });
})();
