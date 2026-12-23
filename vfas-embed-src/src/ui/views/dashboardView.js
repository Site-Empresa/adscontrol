import { Chart, registerables } from 'chart.js';
import { formatAlertSeverityLabel, isProductIssueAlert } from '../../services/alertService.js';
import { computeLotExpiryStatus, isReplenishmentOpenStatus } from '../../services/domain.js';
import {
  getAllLotsFlat,
  getAllMovementsFlat,
  getAllShiftsFlat,
  getAllWardProductsFlat,
  getState,
  setState
} from '../../state/store.js';
import { esc, formatDateTime, formatNum, isSameDay } from '../../utils/format.js';
import { isAppStandalone, promptInstallApp } from '../../utils/pwaInstall.js';

Chart.register(...registerables);

let wardStockChart = null;
let categoryChart = null;

function destroyCharts() {
  if (wardStockChart) {
    wardStockChart.destroy();
    wardStockChart = null;
  }
  if (categoryChart) {
    categoryChart.destroy();
    categoryChart = null;
  }
}

export function renderDashboardView(container) {
  destroyCharts();
  const s = getState();
  const now = new Date();
  const thresholds = s.settings?.expiryAlertDays || [30, 60, 90];

  const allWardProducts = getAllWardProductsFlat(s).filter((wp) => wp.active && !wp.archivedFromActiveList);
  const allLots = getAllLotsFlat(s).filter((l) => Number(l.totalQty || 0) > 0);
  const allMovements = getAllMovementsFlat(s);
  const allShifts = getAllShiftsFlat(s);

  const totalCatalog = s.catalogProducts.filter((p) => p.active).length;
  const totalUnits = allWardProducts.reduce((sum, wp) => sum + Number(wp.totalQty || 0), 0);
  const activeWards = s.wards.filter((w) => w.active).length;
  const lowStockCount = allWardProducts.filter(
    (wp) => Number(wp.totalQty || 0) > 0 && Number(wp.totalQty || 0) <= Number(wp.minStock || 0)
  ).length;
  const zeroStockCount = allWardProducts.filter((wp) => Number(wp.totalQty || 0) <= 0).length;

  let expiredCount = 0;
  let expiringSoonCount = 0;
  for (const lot of allLots) {
    const exp = computeLotExpiryStatus(lot, thresholds, now);
    if (exp.isExpired) expiredCount += 1;
    else if (exp.alertBucket !== null) expiringSoonCount += 1;
  }

  const todayMovements = allMovements.filter((m) => isSameDay(m.createdAt, now)).length;
  const pendingRequests = s.replenishments.filter((r) => isReplenishmentOpenStatus(r.status)).length;
  const openShifts = allShifts.filter((sh) => sh.status === 'open').length;

  const kpis = [
    { label: 'Produtos Cadastrados', val: formatNum(totalCatalog), sub: 'Catálogo central ativo', icon: 'package', tone: 'navy', route: 'catalog' },
    { label: 'Unidades em Estoque', val: formatNum(totalUnits), sub: 'Soma das 7 enfermarias', icon: 'boxes', tone: 'teal', route: 'stock_general' },
    { label: 'Enfermarias Ativas', val: `${activeWards} / ${s.wards.length || 7}`, sub: 'Setores monitorados', icon: 'building-2', tone: 'success', route: 'wards' },
    { label: 'Estoque Baixo', val: formatNum(lowStockCount), sub: 'Abaixo ou igual ao mínimo', icon: 'trending-down', tone: lowStockCount > 0 ? 'warning' : 'success', route: 'alerts' },
    { label: 'Sem Estoque', val: formatNum(zeroStockCount), sub: 'Itens zerados em lista ativa', icon: 'alert-octagon', tone: zeroStockCount > 0 ? 'danger' : 'success', route: 'alerts' },
    { label: 'Próximos do Vencimento', val: formatNum(expiringSoonCount), sub: `Lotes dentro de ${Math.max(...thresholds)}d`, icon: 'calendar-clock', tone: expiringSoonCount > 0 ? 'warning' : 'success', route: 'alerts' },
    { label: 'Produtos Vencidos', val: formatNum(expiredCount), sub: 'Uso bloqueado para consumo', icon: 'shield-x', tone: expiredCount > 0 ? 'danger' : 'success', route: 'alerts' },
    { label: 'Movimentações do Dia', val: formatNum(todayMovements), sub: 'Entradas, saídas e ajustes', icon: 'arrow-left-right', tone: 'teal', route: 'movements' },
    { label: 'Solicitações Pendentes', val: formatNum(pendingRequests), sub: 'Aguardando deliberação', icon: 'truck', tone: pendingRequests > 0 ? 'warning' : 'navy', route: 'replenishments' },
    { label: 'Plantões em Andamento', val: formatNum(openShifts), sub: 'Equipes em turno ativo', icon: 'clock-3', tone: 'teal', route: 'wards' }
  ];

  const recentAlerts = s.alerts.filter((a) => !a.acknowledged && isProductIssueAlert(a)).slice(0, 8);
  const recentMovs = allMovements.slice(0, 8);

  container.innerHTML = `
    <div class="stack-lg">
      <div class="page-header">
        <div class="page-header-text">
          <h2>Painel Executivo — ${esc(s.settings?.institutionName || 'VFAS CONTROL')}</h2>
          <p>Visão geral consolidada das 7 unidades em tempo real • Atualização automática via Cloud Firestore.</p>
        </div>
        <div class="page-actions">
          ${!isAppStandalone()
            ? `
            <button type="button" class="btn btn-teal" id="dash-install-app">
              <i data-lucide="download"></i>
              <span>Baixar App</span>
            </button>
          `
            : ''}
          <button type="button" class="btn btn-secondary" data-nav="ward_lists">
            <i data-lucide="clipboard-list"></i>
            <span>Listas por Enfermaria</span>
          </button>
          <button type="button" class="btn btn-primary" data-nav="reports">
            <i data-lucide="file-spreadsheet"></i>
            <span>Relatórios</span>
          </button>
        </div>
      </div>

      <section class="grid grid-kpi-5">
        ${kpis
      .map(
        (k) => `
          <div class="kpi-card clickable" data-nav="${k.route}" data-tone="${k.tone}">
            <div class="kpi-top">
              <span class="kpi-label">${esc(k.label)}</span>
              <span class="kpi-icon ${k.tone}"><i data-lucide="${k.icon}" style="width:15px;height:15px"></i></span>
            </div>
            <div class="kpi-value">${esc(k.val)}</div>
            <div class="kpi-foot">${esc(k.sub)}</div>
          </div>
        `
      )
      .join('')}
      </section>

      <section class="grid grid-asymmetric">
        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title"><i data-lucide="bar-chart-3" style="width:16px;height:16px"></i>Saldo Total e Itens Críticos por Enfermaria</div>
              <div class="card-subtitle">Comparativo em tempo real de estoque disponível versus alertas de reposição</div>
            </div>
          </div>
          <div class="card-body">
            <div class="chart-wrap"><canvas id="chart-ward-stock"></canvas></div>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <div class="card-title"><i data-lucide="pie-chart" style="width:16px;height:16px"></i>Distribuição por Categoria</div>
              <div class="card-subtitle">Unidades em estoque por grupo institucional</div>
            </div>
          </div>
          <div class="card-body">
            <div class="chart-wrap"><canvas id="chart-categories"></canvas></div>
          </div>
        </div>
      </section>

      <section class="grid grid-asymmetric">
        <div class="card">
          <div class="card-header">
            <div class="card-title"><i data-lucide="activity" style="width:16px;height:16px"></i>Movimentações Recentes (Tempo Real)</div>
            <button type="button" class="btn btn-ghost btn-sm" data-nav="movements">Ver todas</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Data/Hora</th>
                  <th>Enfermaria</th>
                  <th>Produto</th>
                  <th>Operação</th>
                  <th class="num">Qtd</th>
                  <th>Responsável</th>
                </tr>
              </thead>
              <tbody>
                ${recentMovs.length === 0
      ? '<tr><td colspan="6" class="text-muted" style="text-align:center;padding:24px">Nenhuma movimentação registrada ainda.</td></tr>'
      : recentMovs
        .map(
          (m) => `
                    <tr class="${m.isReversed ? 'table-row-muted' : ''}">
                      <td class="mono">${esc(formatDateTime(m.createdAt))}</td>
                      <td>${esc(m.wardName)}</td>
                      <td><strong>${esc(m.productName)}</strong></td>
                      <td><span class="badge badge-neutral">${esc(m.type.replace('_', ' '))}</span></td>
                      <td class="num"><strong>${formatNum(m.quantity)} ${esc(m.unit)}</strong></td>
                      <td>${esc(m.technicianName)}</td>
                    </tr>
                  `
        )
        .join('')
    }
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div class="card-title"><i data-lucide="bell-ring" style="width:16px;height:16px"></i>Alertas — Falta e Validade (${recentAlerts.length})</div>
            <button type="button" class="btn btn-ghost btn-sm" data-nav="alerts">Central</button>
          </div>
          <div>
            ${recentAlerts.length === 0
      ? '<div class="empty-state"><div class="empty-state-title">Sem alertas de falta ou validade</div><div class="empty-state-desc">Nenhum produto em falta ou fora da validade no momento.</div></div>'
      : recentAlerts
        .map((a) => {
          const sevClass = a.severity === 'critical' ? 'badge-danger' : 'badge-warning';
          const sevLabel = formatAlertSeverityLabel(a.severity);
          return `
                        <div class="alert-list-item">
                          <div style="min-width:0">
                            <div style="font-weight:600;font-size:13px">${esc(a.title)}</div>
                            <div class="text-muted" style="font-size:12px;margin-top:2px">${esc(a.message)}</div>
                          </div>
                          <span class="badge ${sevClass}">${esc(sevLabel)}</span>
                        </div>
                      `;
        })
        .join('')
    }
          </div>
        </div>
      </section>
    </div>
  `;

  container.querySelector('#dash-install-app')?.addEventListener('click', () => promptInstallApp());

  container.querySelectorAll('[data-nav]').forEach((el) => {
    el.addEventListener('click', () => setState({ route: el.dataset.nav }));
  });

  // Render Chart 1: Unidades por enfermaria
  const ctx1 = container.querySelector('#chart-ward-stock')?.getContext('2d');
  if (ctx1) {
    const wardLabels = s.wards.map((w) => w.code || w.name);
    const wardTotals = s.wards.map((w) =>
      (s.wardProductsByWard[w.id] || [])
        .filter((p) => p.active && !p.archivedFromActiveList)
        .reduce((sum, p) => sum + Number(p.totalQty || 0), 0)
    );
    const wardCrit = s.wards.map((w) =>
      (s.wardProductsByWard[w.id] || []).filter(
        (p) => p.active && !p.archivedFromActiveList && Number(p.totalQty || 0) <= Number(p.minStock || 0)
      ).length
    );

    wardStockChart = new Chart(ctx1, {
      type: 'bar',
      data: {
        labels: wardLabels,
        datasets: [
          {
            label: 'Unidades em Estoque',
            data: wardTotals,
            backgroundColor: '#183B56',
            borderRadius: 4
          },
          {
            label: 'Itens em Alerta (Baixo/Zero)',
            data: wardCrit,
            backgroundColor: '#D9A441',
            borderRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { family: 'Inter', size: 12 } } } },
        scales: { y: { beginAtZero: true, grid: { color: '#EEF2F6' } }, x: { grid: { display: false } } }
      }
    });
  }

  // Render Chart 2: Distribuição por Categoria
  const ctx2 = container.querySelector('#chart-categories')?.getContext('2d');
  if (ctx2) {
    const catTotals = new Map();
    for (const wp of allWardProducts) {
      const name = wp.categoryName || 'Outros';
      catTotals.set(name, (catTotals.get(name) || 0) + Number(wp.totalQty || 0));
    }
    const entries = Array.from(catTotals.entries());
    categoryChart = new Chart(ctx2, {
      type: 'doughnut',
      data: {
        labels: entries.length ? entries.map(([k]) => k) : ['Sem dados'],
        datasets: [
          {
            data: entries.length ? entries.map(([, v]) => v) : [1],
            backgroundColor: entries.length
              ? ['#101D2D', '#183B56', '#28647A', '#24856A', '#D9A441', '#64748B', '#475569', '#94A3B8']
              : ['#E2E8F0'],
            borderWidth: 1,
            borderColor: '#FFFFFF'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '64%',
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 11, font: { family: 'Inter', size: 11 } } } }
      }
    });
  }
}

