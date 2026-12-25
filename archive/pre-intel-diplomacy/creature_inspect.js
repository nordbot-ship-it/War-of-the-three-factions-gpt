/* Creature inspect tester. Needs assets/creatures/creature_zones.js loaded first.
   CreatureInspect.mount(element, {assetPath, onSelect(creatureId, partId)}) */
(function () {
  'use strict';
  const STATES = [
    ['Full', '#ffffff'], ['Light', '#f2d338'], ['Heavy', '#ee8a2b'],
    ['Severe', '#c9252d'], ['Missing', '#08080a']
  ];
  const label = id => id.replace(/^l_/, 'left_').replace(/^r_/, 'right_')
    .replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

  function decode(z) {
    const mask = new Uint8Array(z.w * z.h);
    let at = 0;
    for (const run of z.mask.split(' ')) {
      const [v, n] = run.split(':').map(Number);
      mask.fill(v, at, at + n);
      at += n;
    }
    return mask;
  }

  function mount(root, opts = {}) {
    const data = window.CREATURE_ZONES;
    if (!data) throw new Error('creature_zones.js is not loaded');
    const path = opts.assetPath || 'assets/creatures/';
    const conditions = {};
    let id, zone, mask, img, selected = 0, hover = 0;

    root.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:8px;max-width:560px;margin:0 auto">
        <label>Creature <select data-pick></select></label>
        <canvas data-canvas style="width:100%;max-height:70vh;object-fit:contain;background:#2b2b2b;cursor:pointer;touch-action:manipulation"></canvas>
        <div data-info aria-live="polite"></div>
        <label>Condition <select data-state></select></label>
      </div>`;
    const pick = root.querySelector('[data-pick]');
    const canvas = root.querySelector('[data-canvas]');
    const info = root.querySelector('[data-info]');
    const state = root.querySelector('[data-state]');
    const ctx = canvas.getContext('2d');
    Object.keys(data).sort().forEach(k => pick.add(new Option(label(k), k)));
    STATES.forEach((s, i) => state.add(new Option(s[0], i)));

    function draw() {
      if (!img || !img.complete || !img.naturalWidth) return;
      ctx.clearRect(0, 0, zone.w, zone.h);
      ctx.drawImage(img, 0, 0);
      const layer = document.createElement('canvas');
      layer.width = zone.w; layer.height = zone.h;
      const lctx = layer.getContext('2d');
      const px = lctx.createImageData(zone.w, zone.h);
      const colors = zone.parts.map((p, i) => {
        const s = conditions[id][p] || 0;
        const alpha = s === 4 ? 240 : s ? 170 : 0;
        const n = parseInt(STATES[s][1].slice(1), 16);
        const c = [n >> 16, (n >> 8) & 255, n & 255, alpha];
        if (i + 1 === selected) return s ? [...c.slice(0, 3), 230] : [90, 170, 255, 150];
        if (i + 1 === hover && !s) return [90, 170, 255, 70];
        return c;
      });
      for (let i = 0; i < mask.length; i++) {
        if (mask[i]) px.data.set(colors[mask[i] - 1], i * 4);
      }
      lctx.putImageData(px, 0, 0);
      // multiply keeps the line art visible under the tint
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(layer, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
    }

    function describe() {
      const part = selected ? zone.parts[selected - 1] : null;
      info.textContent = part
        ? `${label(id)}: ${label(part)} (${STATES[conditions[id][part] || 0][0]})`
        : `${label(id)}: tap a body part`;
      state.disabled = !part;
      state.value = part ? conditions[id][part] || 0 : 0;
    }

    function load(next) {
      id = next; zone = data[id]; mask = decode(zone); selected = hover = 0;
      conditions[id] = conditions[id] || {};
      canvas.width = zone.w; canvas.height = zone.h;
      ctx.clearRect(0, 0, zone.w, zone.h);
      img = new Image();
      img.onload = draw;
      img.onerror = () => { info.textContent = 'Image not found: ' + path + id + '.png'; };
      img.src = path + id + '.png';
      describe();
    }

    // accounts for letterboxing from object-fit: contain
    function partAt(e) {
      const r = canvas.getBoundingClientRect();
      const k = Math.min(r.width / zone.w, r.height / zone.h);
      const x = Math.floor((e.clientX - r.left - (r.width - zone.w * k) / 2) / k);
      const y = Math.floor((e.clientY - r.top - (r.height - zone.h * k) / 2) / k);
      return x < 0 || y < 0 || x >= zone.w || y >= zone.h ? 0 : mask[y * zone.w + x];
    }

    canvas.addEventListener('pointermove', e => {
      const p = partAt(e);
      if (p !== hover) { hover = p; draw(); }
    });
    canvas.addEventListener('pointerleave', () => { hover = 0; draw(); });
    canvas.addEventListener('click', e => {
      selected = partAt(e);
      describe(); draw();
      if (selected && opts.onSelect) opts.onSelect(id, zone.parts[selected - 1]);
    });
    pick.addEventListener('change', () => load(pick.value));
    state.addEventListener('change', () => {
      conditions[id][zone.parts[selected - 1]] = Number(state.value);
      describe(); draw();
    });
    load(pick.value);
    return { load: k => { pick.value = k; load(k); } };
  }

  window.CreatureInspect = { mount };
})();
