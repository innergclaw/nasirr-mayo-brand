import { escapeHTML, money, percent, tone, filterAssets, chartPath, assetTags, assetsForView } from './display.mjs';
import { chartMarkup, bindCharts } from './interactive-charts.mjs';
import { weeklyMoversMarkup } from './weekly-mover.mjs?v=weekly-top-three-1';
import { createWatchlistChart, displayLabel } from './watchlist-chart.mjs?v=one-chart-1';

const VIEW = ['all','stocks','crypto'].includes(document.body?.dataset.marketView) ? document.body.dataset.marketView : 'all';
const DATA_URL = document.body?.dataset.dataUrl || 'https://innergclaw.github.io/innerg-watchlist/data/watchlist.json';
let snapshot = null;
let loading = false;
const search = document.querySelector('#search');
const sort = document.querySelector('#sort');
const refresh = document.querySelector('#refresh');
const chartRoot = document.querySelector('#watchlist-chart');
const esc = escapeHTML;
const lineChart = createWatchlistChart(chartRoot,{view:VIEW});
let chartSelection = {category:'all',symbols:[]};

function assetRow(asset) {
  const charted = chartSelection.symbols.includes(asset.symbol);
  return `<article class="asset-row" id="asset-${esc(asset.symbol)}"><div class="asset-row-id"><h4>${esc(asset.symbol)}</h4><p>${esc(asset.name)}</p><div class="asset-tags" aria-label="Asset classification">${assetTags(asset)}</div></div><strong class="price">${money(asset.price, asset.currency)}</strong><dl class="returns">${[['1 day','day'],['1 week','week'],['30 days','month']].map(([label,key])=>`<div><dt>${label}</dt><dd class="${tone(asset.returns?.[key])}">${percent(asset.returns?.[key])}</dd></div>`).join('')}</dl><button type="button" class="row-chart" data-chart-symbol="${esc(asset.symbol)}" aria-pressed="${charted}" aria-label="Show ${esc(asset.symbol)} on the chart">${charted?'On chart':'Chart'}</button><details class="ranges" data-symbol="${esc(asset.symbol)}"><summary>Daily &amp; 52-week ranges</summary><dl>${[['Day low','dayLow'],['Day high','dayHigh'],['52-week low','yearLow'],['52-week high','yearHigh']].map(([label,key])=>`<div><dt>${label}</dt><dd>${money(asset[key],asset.currency)}</dd></div>`).join('')}</dl><p>${Number(asset.historySessions) || 0} daily data points available.</p></details></article>`;
}

const EMPTY_VIEW_COPY = {
  crypto: 'No crypto assets are on the watchlist right now. Open All Markets or Stocks to see everything being tracked.',
  stocks: 'No stocks are on the watchlist right now. Open All Markets to see everything being tracked.',
  all: 'No assets are on the watchlist right now. Check back soon.'
};
const emptyViewMarkup = () => `<p class="empty-state" role="status">${esc(EMPTY_VIEW_COPY[VIEW]||EMPTY_VIEW_COPY.all)}</p>`;

function renderAssets() {
  if (!snapshot) return;
  const openRanges = new Set([...document.querySelectorAll('.ranges[open]')].map(el=>el.dataset.symbol));
  const scopedAssets = assetsForView(snapshot.assets,VIEW);
  if (!scopedAssets.length) {
    document.querySelector('#results-status').textContent = '0 assets on this view';
    document.querySelector('#sector-list').innerHTML = emptyViewMarkup();
    return;
  }
  const category = chartSelection.category || 'all';
  const assets = filterAssets(scopedAssets, search.value, category, sort.value);
  document.querySelector('#results-status').textContent = `${assets.length} of ${scopedAssets.length} assets shown`;
  document.querySelector('#sector-list').innerHTML = assets.length ? snapshot.sectors.map(sector=>{
    const rows = assets.filter(asset=>asset.sector===sector.id);
    if (!rows.length) return '';
    return `<section class="sector-group" aria-labelledby="group-${esc(sector.id)}"><h3 id="group-${esc(sector.id)}">${esc(displayLabel(sector.name))} <span>${rows.length} ${rows.length===1?'asset':'assets'}</span></h3><div class="asset-list">${rows.map(assetRow).join('')}</div></section>`;
  }).join('') : '<p class="empty-state">No matching assets. Try another ticker or choose All.</p>';
  document.querySelectorAll('.ranges').forEach(el=>{ el.open = openRanges.has(el.dataset.symbol); });
}

function focusHashAsset() {
  const match = /^#asset-([-A-Z0-9.]+)$/.exec(location.hash||'');
  if (match && lineChart.select(match[1])) chartRoot.scrollIntoView?.({block:'start'});
}

function renderSnapshot(data) {
  const changed = snapshot?.generatedAt !== data.generatedAt;
  snapshot = data;
  const generated = new Date(data.generatedAt);
  const old = Date.now() - generated.getTime() > 48 * 60 * 60 * 1000;
  document.querySelector('#market-state').textContent = old ? 'prices may be out of date' : 'latest price update';
  document.querySelector('#snapshot-time').textContent = generated.toLocaleString('en-US',{dateStyle:'medium',timeStyle:'short',timeZone:'America/New_York'})+' ET';
  if(!changed) return;
  if(typeof document.dispatchEvent==='function'&&typeof CustomEvent==='function')document.dispatchEvent(new CustomEvent('market-snapshot',{detail:data}));
  const scopedAssets = assetsForView(data.assets,VIEW);
  const scopedSectors = data.sectors.filter(sector=>scopedAssets.some(asset=>asset.sector===sector.id));
  document.querySelector('#asset-count').textContent = `${scopedAssets.length} assets / ${scopedSectors.length} ${scopedSectors.length===1?'sector':'sectors'} / Free access`;
  if (!scopedAssets.length) {
    document.querySelector('#asset-count').textContent = 'No assets on this view yet';
    document.querySelector('#leader-grid').innerHTML = emptyViewMarkup();
    chartRoot.innerHTML = emptyViewMarkup();
    chartSelection = {category:'all',symbols:[]};
    renderAssets();
    return;
  }
  document.querySelector('#leader-grid').innerHTML = weeklyMoversMarkup(scopedAssets,{view:VIEW,publicLeaders:data.leadersByView?.[VIEW]});
  bindCharts(scopedAssets, document.querySelector('#leader-grid'));
  const first = !chartSelection.symbols.length;
  lineChart.update(data);
  chartSelection = {...lineChart.state};
  renderAssets();
  if (first) focusHashAsset();
}

async function loadData() {
  if(loading) return;
  loading = true;
  refresh.disabled = true;
  refresh.textContent = 'Checking...';
  try {
    const response = await fetch(`${DATA_URL}?v=${Date.now()}`,{cache:'no-store'});
    if(!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if(!Array.isArray(data.assets) || !data.assets.length || !Array.isArray(data.sectors) || !Number.isFinite(Date.parse(data.generatedAt))) throw new Error('Invalid snapshot');
    if (VIEW === 'stocks') { data.assets = data.assets.filter(a=>a.assetType!=='Crypto'); data.sectors = data.sectors.filter(s=>data.assets.some(a=>a.sector===s.id)); delete data.leadersByView; }
    renderSnapshot(data);
  } catch {
    document.querySelector('#market-state').textContent = snapshot ? 'could not refresh, showing previous prices' : 'prices unavailable';
    if(!snapshot){document.querySelector('#snapshot-time').textContent='Please retry';document.querySelector('#leader-grid').textContent='Could not load market data.';document.querySelector('#results-status').textContent='Use Refresh data to try again.';}
  } finally { loading=false;refresh.disabled=false;refresh.textContent='Refresh data'; }
}

search.addEventListener('input', renderAssets);
sort.addEventListener('change', renderAssets);
refresh.addEventListener('click', loadData);
chartRoot.addEventListener('chart-selection', event=>{ chartSelection = {...event.detail}; renderAssets(); });
document.querySelector('#sector-list').addEventListener('click', event=>{
  const button = event.target.closest?.('[data-chart-symbol]');
  if(!button) return;
  if(lineChart.select(button.dataset.chartSymbol)) chartRoot.scrollIntoView?.({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
});
window.addEventListener?.('hashchange', focusHashAsset);
document.addEventListener?.('research-change',()=>{if(snapshot){const data=snapshot;snapshot=null;renderSnapshot(data);}});
loadData();
setInterval(()=>{if(!document.hidden && !document.activeElement?.closest('.line-plot,.interactive-chart')) loadData();}, 60_000);
