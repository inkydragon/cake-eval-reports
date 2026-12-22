'use strict';
function card(m, latest) {
  const article = el('article', null, latest ? 'panel latest' : 'panel history');
  const identity = el('div', null, 'identity');
  const title = el('div');
  const link = el('a', m.name + ' ↗');
  if (!/^[0-9TZ-]+-[A-Za-z0-9_-]+$/.test(m.id) || ![1, 3].includes(m.format)) throw Error('Invalid report');
  link.href = 'reports/' + m.id + '/index.html';
  title.append(link);
  if (m.complete === false) title.append(el('span', '已中止 · 部分结果', 'tag failed'));
  identity.append(title, el('time', m.started_ms == null ? '' : utc(m.started_ms)));
  const metrics = el('div', null, 'metrics');
  const rate = m.real && m.real_passed != null ? (m.real_passed * 100 / m.real).toFixed(1) + '%' : '';
  const duration = m.elapsed_ms == null ? '' : (m.elapsed_ms / 1000).toFixed(1) + ' s';
  for (const [heading, value, cls] of [
    ['已记录目标', m.total], ['真实模块通过率', rate, 'passed'],
    ['异常目标', m.issues], ['评测耗时', duration],
  ]) {
    const item = el('div');
    item.append(el('small', heading), el('b', value, cls));
    metrics.append(item);
  }
  const bar = el('div', null, 'bar');
  distribution(bar, m.counts || {});
  const legend = el('div', null, 'legend');
  for (const key of categories) {
    if (m.counts?.[key]) legend.append(el('span', label(key) + ' ' + m.counts[key], key));
  }
  const spec = el('div', null, 'spec');
  const lines = (m.toolchain || '').split('\n');
  const compiler = lines.find(line => line.startsWith('moonc ')) || lines[0];
  const limits = [
    m.limits?.timeout_ms != null && m.limits.timeout_ms / 1000 + ' s',
    m.limits?.disk_bytes != null && m.limits.disk_bytes / 1048576 + ' MiB',
  ].filter(Boolean).join(' / ');
  const info = [compiler, m.backend, m.cake_eval_version && 'CakeEval ' + m.cake_eval_version];
  const budget = [limits && '单目标 ' + limits, m.synthetic && '合成样例 ' + m.synthetic];
  spec.append(el('code', info.filter(Boolean).join(' · ')), el('span', budget.filter(Boolean).join(' · ')));
  article.append(identity, metrics, bar, legend, spec);
  return article;
}

load($('#reports'), async () => {
  const index = await read('reports.json');
  if (index.generator !== 'CakeEval' || index.format !== 3 || !Array.isArray(index.reports)) {
    throw Error('Invalid index');
  }
  const cards = document.createDocumentFragment();
  if (!index.reports.length) cards.append(el('p', '暂无评测报告', 'panel'));
  index.reports.forEach((report, i) => {
    if (i === 1) cards.append(el('h2', '历史报告 · ' + (index.reports.length - 1)));
    cards.append(card(report, i === 0));
  });
  $('#reports').replaceChildren(cards);
});
