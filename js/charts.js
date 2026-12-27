/* charts.js — графики в стиле фигур MATLAB (Plotly): одиночные и сетка как у Scope */
(function (root) {
  'use strict';
  function tok(name, fb) {
    try {
      const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      if (!v.startsWith('light-dark(')) return v || fb;
      // Переменная сохраняет запись light-dark(), а Plotly нужен выбранный браузером цвет.
      const sample = document.createElement('span');
      sample.hidden = true;
      sample.style.color = v;
      document.body.appendChild(sample);
      try { return getComputedStyle(sample).color; } finally { sample.remove(); }
    } catch (e) { return fb; }
  }
  function theme(forExport) {
    if (forExport) return { bg: '#ffffff', paper: '#ffffff', fg: '#1b232c', grid: '#d5dbe2', axis: '#3a4653', c: ['#0072BD', '#D95319', '#EDB120', '#7E2F8E', '#77AC30'], muted: '#5b6876', zone: 'rgba(192,57,43,0.10)', zoneLine: '#c0392b' };
    return {
      bg: tok('--plot-bg', '#fff'), paper: tok('--sheet', '#fff'), fg: tok('--fg', '#1b232c'), grid: tok('--grid', '#d9dee4'), axis: tok('--axis', '#3a4653'),
      c: [tok('--c1', '#0072BD'), tok('--c2', '#D95319'), tok('--c3', '#EDB120'), tok('--c4', '#7E2F8E'), tok('--c5', '#77AC30')],
      muted: tok('--muted', '#5b6876'), zone: tok('--zone', 'rgba(192,57,43,0.10)'), zoneLine: tok('--bad', '#c0392b')
    };
  }
  function axis(th, title, extra) {
    return Object.assign({
      title: { text: title, font: { size: 12, color: th.fg }, standoff: 6 }, showline: true, mirror: true, linecolor: th.axis, linewidth: 1,
      ticks: 'inside', exponentformat: 'power', tickcolor: th.axis, tickfont: { size: 11, color: th.fg }, gridcolor: th.grid, griddash: 'dot', zeroline: false, automargin: true
    }, extra || {});
  }
  function baseLayout(th, h) {
    return {
      height: h || 300, separators: ', ', margin: { l: 58, r: 14, t: 12, b: 46 }, paper_bgcolor: th.paper, plot_bgcolor: th.bg,
      font: { family: tok('--f-body', '"IBM Plex Sans", "Segoe UI", Roboto, Arial, sans-serif'), size: 12, color: th.fg },
      showlegend: false, hovermode: 'x unified', hoverlabel: { font: { family: tok('--f-mono', '"IBM Plex Mono", monospace'), size: 11 } },
      legend: { orientation: 'h', x: 0, y: 1.02, yanchor: 'bottom', bgcolor: 'rgba(0,0,0,0)', font: { size: 11 } }
    };
  }
  function prep(el) { if (el) { const w = el.querySelector('.plot-wait'); if (w) w.remove(); } }
  const config = { responsive: true, displaylogo: false, modeBarButtonsToRemove: ['select2d', 'lasso2d', 'autoScale2d', 'toggleSpikelines'], toImageButtonOptions: { format: 'png', scale: 2 } };

  /* временной график: series = [{x, y, name, dash}] */
  function time(el, series, xl, yl, opt) {
    opt = opt || {};
    const th = theme(opt.export);
    const data = series.map((s, k) => { const tr = { x: s.x, y: s.y, name: s.name || '', type: 'scatter', mode: s.mode || 'lines', line: { color: s.color || th.c[k % th.c.length], width: s.width || 1.6, dash: s.dash || 'solid', shape: s.shape || 'linear' }, hovertemplate: (s.name ? s.name + ': ' : '') + '%{y:.5g}<extra></extra>' }; if (s.marker) tr.marker = s.marker; return tr; });
    const lay = baseLayout(th, opt.h);
    lay.xaxis = axis(th, xl, opt.xaxis); lay.yaxis = axis(th, yl, opt.yaxis);
    if (series.length > 1 || opt.legend) lay.showlegend = true, lay.margin.t = 30;
    if (opt.shapes) lay.shapes = opt.shapes.map(s => Object.assign({ line: { color: th.muted, width: 1, dash: 'dash' } }, s));
    if (opt.annotations) lay.annotations = opt.annotations.map(a => Object.assign({ font: { size: 11, color: th.fg }, bgcolor: th.paper, bordercolor: th.grid, borderpad: 3, showarrow: false }, a));
    prep(el); return Plotly.react(el, data, lay, config);
  }
  /* сетка графиков как у осциллографа Simulink: panels = [{series: [{x, y, name, dash}], yl}], opt.cols */
  function grid(el, panels, opt) {
    opt = opt || {};
    const th = theme(opt.export);
    const cols = opt.cols || 2, rows = Math.ceil(panels.length / cols);
    const data = [];
    const lay = baseLayout(th, opt.h || Math.max(300, rows * 190 + 40));
    // В промежутке между панелями должны уместиться шкала и подпись следующей оси Y.
    const width = Math.max(1, el.clientWidth - lay.margin.l - lay.margin.r);
    const xgap = Math.min(0.45, 70 * cols / (width + 70));
    lay.grid = { rows, columns: cols, pattern: 'independent', xgap, ygap: rows > 2 ? 0.16 : 0.2 };
    lay.hovermode = 'x unified';
    let legend = false;
    panels.forEach((p, i) => {
      const k = i + 1, xa = k === 1 ? 'x' : 'x' + k, ya = k === 1 ? 'y' : 'y' + k;
      p.series.forEach((s, j) => {
        if (s.name && p.series.length > 1) legend = true;
        data.push({ x: s.x, y: s.y, name: s.name || p.yl, type: 'scatter', mode: 'lines', xaxis: xa, yaxis: ya, showlegend: !!s.name && i === (opt.legendPanel || 0), legendgroup: s.name || '', line: { color: s.color || th.c[j % th.c.length], width: s.width || 1.5, dash: s.dash || 'solid', shape: s.shape || 'linear' }, hovertemplate: (s.name ? s.name + ': ' : '') + '%{y:.5g}<extra></extra>' });
      });
      lay[k === 1 ? 'xaxis' : 'xaxis' + k] = axis(th, i >= panels.length - cols ? (p.xl || 't, с') : '', { anchor: ya });
      lay[k === 1 ? 'yaxis' : 'yaxis' + k] = axis(th, p.yl, Object.assign({ anchor: xa }, p.yrange ? { range: p.yrange } : {}));
    });
    if (legend) { lay.showlegend = true; lay.margin.t = 34; }
    prep(el); return Plotly.react(el, data, lay, config);
  }

  const api = { time, grid, theme, config };
  root.CHARTS = api;
})(typeof window !== 'undefined' ? window : globalThis);
