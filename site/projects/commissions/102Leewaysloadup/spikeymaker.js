// spikeymaker.js — draws the spiky starbursts as square SVGs and wires up the sliders.
(function () {
  var SIZE = 320, C = SIZE / 2, R = 150;
  var NS = 'http://www.w3.org/2000/svg';

  // Small seeded random so each spiky keeps the same uneven look for a given spike count.
  function seeded(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pt(r, a) {
    return (C + r * Math.cos(a)).toFixed(1) + ',' + (C + r * Math.sin(a)).toFixed(1);
  }

  // The spiky outline: alternating outer tips and inner valleys.
  function burstPoints(n, rand) {
    var pts = [];
    for (var i = 0; i < 2 * n; i++) {
      var a = -Math.PI / 2 + (i * Math.PI) / n;
      var r = i % 2 === 0 ? R - rand() * 8 : R * 0.72 + (rand() * 12 - 6);
      pts.push(pt(r, a));
    }
    return pts.join(' ');
  }

  // One swirling arm between two spiral curves, closed by an outer arc.
  function spiralArm(p0, p1, twist) {
    var big = R * 1.3, steps = 60, d = [], i, t;
    for (i = 0; i <= steps; i++) { t = i / steps; d.push(pt(big * t, p0 + twist * t)); }
    for (i = 0; i <= 20; i++) { d.push(pt(big, p0 + twist + ((p1 - p0) * i) / 20)); }
    for (i = steps; i >= 0; i--) { t = i / steps; d.push(pt(big * t, p1 + twist * t)); }
    return 'M' + d.join(' L') + 'Z';
  }

  // A straight pie slice from the center.
  function wedge(a0, a1) {
    var big = R * 1.5, d = [C + ',' + C];
    for (var i = 0; i <= 10; i++) d.push(pt(big, a0 + ((a1 - a0) * i) / 10));
    return 'M' + d.join(' L') + 'Z';
  }

  function makeSpiky(opts, id) {
    var rand = seeded(id * 7919 + opts.spikes * 131);
    var colors = opts.colors, k = colors.length, rot = -Math.PI / 2;
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + SIZE + ' ' + SIZE);
    svg.setAttribute('aria-hidden', 'true');

    var clipId = 'spiky-clip-' + id;
    var defs = document.createElementNS(NS, 'defs');
    var clip = document.createElementNS(NS, 'clipPath');
    clip.setAttribute('id', clipId);
    var poly = document.createElementNS(NS, 'polygon');
    poly.setAttribute('points', burstPoints(opts.spikes, rand));
    clip.appendChild(poly); defs.appendChild(clip); svg.appendChild(defs);

    var g = document.createElementNS(NS, 'g');
    g.setAttribute('clip-path', 'url(#' + clipId + ')');
    for (var j = 0; j < k; j++) {
      var a0 = rot + (2 * Math.PI * j) / k, a1 = rot + (2 * Math.PI * (j + 1)) / k;
      var path = document.createElementNS(NS, 'path');
      path.setAttribute('d', opts.kind === 'spiral' ? spiralArm(a0, a1, opts.twist) : wedge(a0, a1));
      path.setAttribute('fill', colors[j]);
      path.setAttribute('stroke', colors[j]);      // hides hairline seams between colors
      path.setAttribute('stroke-width', '0.8');
      g.appendChild(path);
    }
    svg.appendChild(g);
    return svg;
  }

  var cells = document.querySelectorAll('.cell[data-kind]');
  var speed = document.getElementById('speed');
  var spikes = document.getElementById('spikes');
  var speedOut = document.getElementById('speedOut');
  var spikesOut = document.getElementById('spikesOut');

  function drawAll() {
    var n = parseInt(spikes.value, 10);
    spikesOut.textContent = n;
    cells.forEach(function (cell, i) {
      var holder = cell.querySelector('.spiky');
      var label = (cell.querySelector('img') || {}).alt || holder.getAttribute('aria-label') || 'starburst';
      holder.setAttribute('role', 'img');
      holder.setAttribute('aria-label', label);
      holder.replaceChildren(makeSpiky({
        kind: cell.dataset.kind,
        colors: cell.dataset.colors.split(','),
        twist: parseFloat(cell.dataset.twist) || 0,
        spikes: n
      }, i));
    });
  }

  // Speed changes the playback rate of the CSS keyframe animation,
  // so the spikies speed up or slow down smoothly without jumping.
  function setSpeed() {
    var s = parseFloat(speed.value);
    speedOut.textContent = '×' + s.toFixed(1);
    document.querySelectorAll('.spiky').forEach(function (el) {
      if (!el.getAnimations) return;
      el.getAnimations().forEach(function (anim) { anim.playbackRate = s; });
    });
  }

  spikes.addEventListener('input', drawAll);
  speed.addEventListener('input', setSpeed);
  drawAll();
  setSpeed();
})();
