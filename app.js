// ============================================================
// CaduControl — app.js
// Sistema de Control de Caducidad y Rebajas — Retail
// ============================================================

// ── STATE ──────────────────────────────────────────────────
let state = {
  productos: [],
  currentSection: 'dashboard',
  currentTab: { rebajas: 'pendiente', perdidas: 'all' },
  filters: { productos: { q: '', estado: '', categoria: '' } },
  editingId: null
};

// ── INIT ───────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  loadData();
  checkDailyAlerts();
  navigateTo('dashboard');
  updateLastTime();
  setInterval(updateLastTime, 60000);

  // Decision radio toggle
  document.querySelectorAll('input[name="decision"]').forEach(r => {
    r.addEventListener('change', () => {
      const val = document.querySelector('input[name="decision"]:checked')?.value;
      document.getElementById('motivo-rechazo-group').style.display = val === 'rechazada' ? 'block' : 'none';
      if (val !== 'rechazada') document.getElementById('decision-motivo-rechazo').removeAttribute('required');
      else document.getElementById('decision-motivo-rechazo').setAttribute('required','');
    });
  });
});

// ── PERSISTENCE ────────────────────────────────────────────
function loadData() {
  const saved = localStorage.getItem('caducontrol_data');
  if (saved) {
    state.productos = JSON.parse(saved);
  } else {
    state.productos = JSON.parse(JSON.stringify(SAMPLE_PRODUCTS));
    saveData();
  }
  autoMarkExpired();
}

function saveData() {
  localStorage.setItem('caducontrol_data', JSON.stringify(state.productos));
}

function resetData() {
  if (!confirm('¿Resetear todos los datos al ejemplo inicial?')) return;
  localStorage.removeItem('caducontrol_data');
  loadData();
  renderCurrentSection();
  updateBadges();
  toast('Datos reseteados', 'Volviste a los datos de ejemplo.', 'ok');
}

// ── DATE HELPERS ───────────────────────────────────────────
function daysRemaining(fechaStr) {
  const today = new Date(); today.setHours(0,0,0,0);
  const venc  = new Date(fechaStr); venc.setHours(0,0,0,0);
  return Math.ceil((venc - today) / 86400000);
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const [y,m,d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

function formatCurrency(n) {
  return '$' + parseFloat(n).toFixed(2);
}

function urgency(days) {
  if (days <= 0)  return 'caducado';
  if (days <= 5)  return 'critico';
  if (days <= 10) return 'advertencia';
  if (days <= 15) return 'seguimiento';
  return 'normal';
}

function urgencyLabel(u) {
  return { caducado:'Caducado', critico:'Crítico', advertencia:'Advertencia', seguimiento:'En Seguimiento', normal:'Normal' }[u] || u;
}

function urgencyTagClass(days) {
  const u = urgency(days);
  return { caducado:'dt-venc', critico:'dt-crit', advertencia:'dt-warn', seguimiento:'dt-seg', normal:'dt-ok' }[u];
}

function daysLabel(days) {
  if (days < 0) return `Venció hace ${Math.abs(days)}d`;
  if (days === 0) return 'Vence HOY';
  return `${days} día${days!==1?'s':''} restante${days!==1?'s':''}`;
}

function autoMarkExpired() {
  let changed = false;
  state.productos.forEach(p => {
    if (daysRemaining(p.fechaVencimiento) <= 0 && p.estado !== 'caducado' && p.estado !== 'retirado') {
      p.estado = 'caducado'; changed = true;
    }
  });
  if (changed) saveData();
}

// ── STATUS LABELS ──────────────────────────────────────────
const STATUS_LABELS = {
  activo: 'Activo',
  rebaja_solicitada: 'Rebaja Solicitada',
  rebaja_aprobada: 'Rebaja Aprobada',
  rebaja_rechazada: 'Rebaja Rechazada',
  impulsacion: 'Impulsación',
  caducado: 'Caducado',
  retirado: 'Retirado'
};

function badgeHTML(estado) {
  return `<span class="badge b-${estado}">${STATUS_LABELS[estado]||estado}</span>`;
}

// ── NAVIGATE ───────────────────────────────────────────────
function navigateTo(sec) {
  // hide all sections
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  state.currentSection = sec;
  document.getElementById('section-' + sec).classList.add('active');
  document.getElementById('nav-' + sec).classList.add('active');

  const titles = {
    dashboard: ['Dashboard', 'Resumen general del sistema'],
    productos:  ['Productos', 'Registro y seguimiento de productos'],
    alertas:    ['Centro de Alertas', 'Productos que requieren atención inmediata'],
    rebajas:    ['Gestión de Rebajas', 'Solicitudes y decisiones del Dpto. de Pérdidas'],
    perdidas:   ['Reporte de Pérdidas', 'Productos caducados sin resolución']
  };
  document.getElementById('page-title').textContent    = titles[sec][0];
  document.getElementById('page-subtitle').textContent = titles[sec][1];

  renderCurrentSection();
  updateBadges();

  // close sidebar on mobile
  if (window.innerWidth <= 900) {
    document.getElementById('sidebar').classList.remove('open');
  }
}

function renderCurrentSection() {
  const s = state.currentSection;
  if      (s === 'dashboard') renderDashboard();
  else if (s === 'productos') renderProductos();
  else if (s === 'alertas')   renderAlertas();
  else if (s === 'rebajas')   renderRebajas();
  else if (s === 'perdidas')  renderPerdidas();
}

// ── BADGES ─────────────────────────────────────────────────
function updateBadges() {
  const criticos = state.productos.filter(p => {
    const d = daysRemaining(p.fechaVencimiento);
    return d > 0 && d <= 5 && !['rebaja_aprobada','impulsacion','retirado','caducado'].includes(p.estado);
  });
  const pendRebajas = state.productos.filter(p => p.rebajas.some(r => r.decision === 'pendiente'));
  const perdidas    = state.productos.filter(p => p.estado === 'caducado');

  setEl('badge-alertas',  criticos.length   > 0 ? criticos.length   : '');
  setEl('badge-rebajas',  pendRebajas.length > 0 ? pendRebajas.length : '');
  setEl('badge-perdidas', perdidas.length    > 0 ? perdidas.length   : '');
  setEl('badge-productos', state.productos.length);
  setEl('header-alert-count', criticos.length);

  const alertPill = document.getElementById('header-alert-pill');
}

// ── DASHBOARD ──────────────────────────────────────────────
function renderDashboard() {
  const prods = state.productos;
  const criticos    = prods.filter(p => { const d=daysRemaining(p.fechaVencimiento); return d>0&&d<=5&&!['rebaja_aprobada','impulsacion','retirado','caducado'].includes(p.estado); });
  const sinTratar   = prods.filter(p => { const d=daysRemaining(p.fechaVencimiento); return d>0&&d<=15&&p.estado==='activo'; });
  const rechazados  = prods.filter(p => p.estado==='rebaja_rechazada');
  const caducados   = prods.filter(p => p.estado==='caducado');
  const perdida$    = caducados.reduce((s,p) => s + p.precioOriginal * p.cantidad, 0);

  // Status chart data
  const statusCounts = {};
  prods.forEach(p => { statusCounts[p.estado] = (statusCounts[p.estado]||0)+1; });
  const maxCount = Math.max(...Object.values(statusCounts), 1);

  const statusColors = {
    activo:'var(--info)', rebaja_solicitada:'var(--warning)', rebaja_aprobada:'var(--success)',
    rebaja_rechazada:'var(--danger)', impulsacion:'var(--purple)', caducado:'var(--muted)', retirado:'var(--muted)'
  };

  // Recent alerts
  const urgentes = prods
    .filter(p => !['caducado','retirado'].includes(p.estado) && daysRemaining(p.fechaVencimiento) <= 10)
    .sort((a,b) => daysRemaining(a.fechaVencimiento) - daysRemaining(b.fechaVencimiento))
    .slice(0,5);

  document.getElementById('section-dashboard').innerHTML = `
    <div class="kpi-grid">
      <div class="kpi-card c-green">
        <span class="kpi-icon">📦</span>
        <div class="kpi-val">${prods.length}</div>
        <div class="kpi-lbl">Total Productos Registrados</div>
      </div>
      <div class="kpi-card c-red">
        <span class="kpi-icon">🚨</span>
        <div class="kpi-val">${criticos.length}</div>
        <div class="kpi-lbl">Críticos (≤5 días sin resolución)</div>
      </div>
      <div class="kpi-card c-amber">
        <span class="kpi-icon">⏳</span>
        <div class="kpi-val">${sinTratar.length + rechazados.length}</div>
        <div class="kpi-lbl">Sin tratar / Rechazados</div>
      </div>
      <div class="kpi-card c-blue">
        <span class="kpi-icon">📉</span>
        <div class="kpi-val">${formatCurrency(perdida$)}</div>
        <div class="kpi-lbl">Pérdida Registrada</div>
      </div>
    </div>

    <div class="dash-grid">
      <div class="card">
        <div class="card-title">🔴 Alertas Urgentes</div>
        ${urgentes.length === 0
          ? `<div class="empty-state"><div class="emo">✅</div><h3>Sin alertas urgentes</h3><p>Todos los productos están bajo control.</p></div>`
          : urgentes.map(p => {
              const d = daysRemaining(p.fechaVencimiento);
              const u = urgency(d);
              return `<div class="alert-card ${u}" style="cursor:pointer" onclick="navigateTo('alertas')">
                <span class="days-tag ${urgencyTagClass(d)}">${daysLabel(d)}</span>
                <div class="ac-info">
                  <div class="ac-name">${p.nombre}</div>
                  <div class="ac-meta">
                    <span>📦 ${p.cantidad} uds</span>
                    <span>🏷️ ${p.categoria}</span>
                    ${badgeHTML(p.estado)}
                  </div>
                </div>
              </div>`;
            }).join('')
        }
        ${urgentes.length > 0 ? `<button class="btn btn-ghost btn-sm" style="margin-top:10px;width:100%" onclick="navigateTo('alertas')">Ver todas las alertas →</button>` : ''}
      </div>
      <div class="card">
        <div class="card-title">📊 Distribución por Estado</div>
        <div class="stat-bars">
          ${Object.entries(statusCounts).map(([estado, count]) => `
            <div class="sb-row">
              <div class="sb-lbl">${STATUS_LABELS[estado]||estado}</div>
              <div class="sb-track"><div class="sb-fill" style="width:${Math.round(count/maxCount*100)}%;background:${statusColors[estado]||'var(--info)'}"></div></div>
              <div class="sb-count" style="color:${statusColors[estado]||'var(--info)'}">${count}</div>
            </div>`).join('')}
        </div>
      </div>
      <div class="card span2">
        <div class="card-title">⚠️ Productos con Rebaja Rechazada — Requieren Acción Diaria</div>
        ${rechazados.length === 0
          ? `<p style="color:var(--text-muted);font-size:13px">Sin productos con rebaja rechazada actualmente.</p>`
          : `<div class="tbl-wrap" style="border:none;margin-top:0">
              <table class="data-tbl">
                <thead><tr>
                  <th>Producto</th><th>Vence</th><th>Días</th><th>Precio</th><th>Cant.</th><th>Pérdida Pot.</th><th>Acciones</th>
                </tr></thead>
                <tbody>${rechazados.map(p => {
                  const d = daysRemaining(p.fechaVencimiento);
                  const lastr = p.rebajas[p.rebajas.length-1];
                  return `<tr>
                    <td><strong>${p.nombre}</strong><small>${p.codigo}</small></td>
                    <td>${formatDate(p.fechaVencimiento)}</td>
                    <td><span class="days-tag ${urgencyTagClass(d)}">${daysLabel(d)}</span></td>
                    <td>${formatCurrency(p.precioOriginal)}</td>
                    <td>${p.cantidad}</td>
                    <td style="color:var(--danger);font-weight:700">${formatCurrency(p.precioOriginal*p.cantidad)}</td>
                    <td><div class="td-actions">
                      <button class="btn btn-warning btn-sm" onclick="openRebaja('${p.id}')">Nueva Solicitud</button>
                      <button class="btn btn-ghost btn-sm" onclick="openDetalle('${p.id}')">Ver</button>
                    </div></td>
                  </tr>`;
                }).join('')}</tbody>
              </table>
            </div>`
        }
      </div>
    </div>
  `;
}

// ── PRODUCTOS ──────────────────────────────────────────────
function renderProductos() {
  const { q, estado, categoria } = state.filters.productos;
  let prods = [...state.productos];

  if (q)        prods = prods.filter(p => p.nombre.toLowerCase().includes(q.toLowerCase()) || p.codigo.includes(q));
  if (estado)   prods = prods.filter(p => p.estado === estado);
  if (categoria) prods = prods.filter(p => p.categoria === categoria);

  prods.sort((a,b) => daysRemaining(a.fechaVencimiento) - daysRemaining(b.fechaVencimiento));

  const cats = [...new Set(state.productos.map(p => p.categoria))];

  document.getElementById('section-productos').innerHTML = `
    <div class="sec-head">
      <div class="sec-head-left">
        <h2>Productos Registrados</h2>
        <p>${prods.length} de ${state.productos.length} productos mostrados</p>
      </div>
      <div style="display:flex;gap:8px">
        <button class="btn btn-ghost btn-sm" onclick="resetData()">↺ Reset Demo</button>
        <button class="btn btn-primary" onclick="openModal('registro')">+ Registrar Producto</button>
      </div>
    </div>
    <div class="toolbar">
      <div class="search-wrap">
        <span>🔍</span>
        <input type="text" placeholder="Buscar por nombre o código..." value="${q}"
          oninput="state.filters.productos.q=this.value;renderProductos()">
      </div>
      <select class="filter-sel" onchange="state.filters.productos.estado=this.value;renderProductos()">
        <option value="">Todos los estados</option>
        ${Object.entries(STATUS_LABELS).map(([k,v]) => `<option value="${k}" ${estado===k?'selected':''}>${v}</option>`).join('')}
      </select>
      <select class="filter-sel" onchange="state.filters.productos.categoria=this.value;renderProductos()">
        <option value="">Todas las categorías</option>
        ${cats.map(c => `<option value="${c}" ${categoria===c?'selected':''}>${c}</option>`).join('')}
      </select>
    </div>
    <div class="tbl-wrap">
      <table class="data-tbl">
        <thead><tr>
          <th>Producto</th><th>Categoría</th><th>Vence</th><th>Días</th>
          <th>Estado</th><th>Precio</th><th>Cant.</th><th>Registrado por</th><th>Acciones</th>
        </tr></thead>
        <tbody>
          ${prods.length === 0 ? `<tr><td colspan="9" style="text-align:center;padding:40px;color:var(--text-muted)">Sin productos que coincidan.</td></tr>`
            : prods.map(p => {
              const d = daysRemaining(p.fechaVencimiento);
              const canRequest = !['retirado','caducado','rebaja_aprobada','impulsacion'].includes(p.estado);
              return `<tr>
                <td><strong>${p.nombre}</strong><small>${p.codigo}</small></td>
                <td>${p.categoria}</td>
                <td>${formatDate(p.fechaVencimiento)}</td>
                <td><span class="days-tag ${urgencyTagClass(d)}">${daysLabel(d)}</span></td>
                <td>${badgeHTML(p.estado)}</td>
                <td>${formatCurrency(p.precioOriginal)}</td>
                <td>${p.cantidad}</td>
                <td style="font-size:12px">${p.registradoPor}</td>
                <td><div class="td-actions">
                  <button class="btn btn-ghost btn-sm" onclick="openDetalle('${p.id}')">👁 Ver</button>
                  ${canRequest ? `<button class="btn btn-warning btn-sm" onclick="openRebaja('${p.id}')">🏷️ Rebaja</button>` : ''}
                  ${p.estado==='rebaja_solicitada' ? `<button class="btn btn-success btn-sm" onclick="openDecision('${p.id}')">⚖️ Decidir</button>` : ''}
                  ${!['retirado','caducado'].includes(p.estado) ? `<button class="btn btn-ghost btn-sm" onclick="retirarProducto('${p.id}')">📤 Retirar</button>` : ''}
                </div></td>
              </tr>`;
            }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

// ── ALERTAS ────────────────────────────────────────────────
function renderAlertas() {
  const criticos    = state.productos.filter(p => { const d=daysRemaining(p.fechaVencimiento); return d>0&&d<=5&&!['rebaja_aprobada','impulsacion','retirado','caducado'].includes(p.estado); }).sort((a,b)=>daysRemaining(a.fechaVencimiento)-daysRemaining(b.fechaVencimiento));
  const advertencia = state.productos.filter(p => { const d=daysRemaining(p.fechaVencimiento); return d>5&&d<=10&&!['rebaja_aprobada','impulsacion','retirado','caducado'].includes(p.estado); }).sort((a,b)=>daysRemaining(a.fechaVencimiento)-daysRemaining(b.fechaVencimiento));
  const seguimiento = state.productos.filter(p => { const d=daysRemaining(p.fechaVencimiento); return d>10&&d<=15&&!['rebaja_aprobada','impulsacion','retirado','caducado'].includes(p.estado); }).sort((a,b)=>daysRemaining(a.fechaVencimiento)-daysRemaining(b.fechaVencimiento));

  const renderGroup = (title, items, cls) => {
    if (items.length === 0) return '';
    return `
      <div style="margin-bottom:28px">
        <div style="font-size:13px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.8px;margin-bottom:12px">${title} (${items.length})</div>
        ${items.map(p => {
          const d = daysRemaining(p.fechaVencimiento);
          return `<div class="alert-card ${cls}">
            <span class="days-tag ${urgencyTagClass(d)}">${daysLabel(d)}</span>
            <div class="ac-info">
              <div class="ac-name">${p.nombre}</div>
              <div class="ac-meta">
                <span>🏷️ ${p.categoria} — ${p.departamento}</span>
                <span>📦 ${p.cantidad} uds · ${formatCurrency(p.precioOriginal)}</span>
                <span>👤 ${p.registradoPor}</span>
                ${badgeHTML(p.estado)}
              </div>
            </div>
            <div class="ac-actions">
              ${!['rebaja_aprobada','impulsacion','rebaja_solicitada'].includes(p.estado) ? `<button class="btn btn-warning btn-sm" onclick="openRebaja('${p.id}')">🏷️ Solicitar Rebaja</button>` : ''}
              ${p.estado==='rebaja_solicitada' ? `<button class="btn btn-success btn-sm" onclick="openDecision('${p.id}')">⚖️ Decidir</button>` : ''}
              <button class="btn btn-ghost btn-sm" onclick="openDetalle('${p.id}')">Ver Detalle</button>
            </div>
          </div>`;
        }).join('')}
      </div>`;
  };

  const total = criticos.length + advertencia.length + seguimiento.length;

  document.getElementById('section-alertas').innerHTML = `
    <div class="sec-head">
      <div class="sec-head-left">
        <h2>Centro de Alertas</h2>
        <p>${total} producto${total!==1?'s':''} requieren atención · Alertas automáticas desde 15 días antes</p>
      </div>
      <button class="btn btn-primary" onclick="openModal('registro')">+ Registrar Producto</button>
    </div>

    ${total === 0
      ? `<div class="empty-state"><div class="emo">🎉</div><h3>¡Sin alertas activas!</h3><p>Todos los productos están bajo control o ya fueron tratados.</p></div>`
      : `
        ${renderGroup('🚨 CRÍTICO — 5 días o menos', criticos, 'critico')}
        ${renderGroup('⚠️ ADVERTENCIA — 6 a 10 días', advertencia, 'advertencia')}
        ${renderGroup('👁 EN SEGUIMIENTO — 11 a 15 días', seguimiento, 'seguimiento')}
      `
    }
  `;
}

// ── REBAJAS ────────────────────────────────────────────────
function renderRebajas() {
  const tab = state.currentTab.rebajas;

  const pendientes  = state.productos.filter(p => p.rebajas.some(r => r.decision==='pendiente'));
  const aprobadas   = state.productos.filter(p => p.rebajas.some(r => r.decision==='aprobada'));
  const rechazadas  = state.productos.filter(p => p.rebajas.some(r => r.decision==='rechazada'));

  let items;
  if (tab==='pendiente') items = pendientes;
  else if (tab==='aprobada') items = aprobadas;
  else items = rechazadas;

  document.getElementById('section-rebajas').innerHTML = `
    <div class="sec-head">
      <div class="sec-head-left">
        <h2>Gestión de Rebajas</h2>
        <p>Flujo de solicitudes al Departamento de Pérdidas</p>
      </div>
    </div>
    <div class="tabs">
      <button class="tab-btn ${tab==='pendiente'?'active':''}" onclick="state.currentTab.rebajas='pendiente';renderRebajas()">⏳ Pendientes <span style="background:var(--warning-bg);color:var(--warning);padding:2px 7px;border-radius:10px;font-size:11px;margin-left:4px">${pendientes.length}</span></button>
      <button class="tab-btn ${tab==='aprobada'?'active':''}" onclick="state.currentTab.rebajas='aprobada';renderRebajas()">✅ Aprobadas <span style="background:var(--success-bg);color:var(--success);padding:2px 7px;border-radius:10px;font-size:11px;margin-left:4px">${aprobadas.length}</span></button>
      <button class="tab-btn ${tab==='rechazada'?'active':''}" onclick="state.currentTab.rebajas='rechazada';renderRebajas()">❌ Rechazadas <span style="background:var(--danger-bg);color:var(--danger);padding:2px 7px;border-radius:10px;font-size:11px;margin-left:4px">${rechazadas.length}</span></button>
    </div>
    ${items.length === 0
      ? `<div class="empty-state"><div class="emo">📭</div><h3>Sin registros en esta categoría</h3><p>No hay solicitudes ${tab} actualmente.</p></div>`
      : items.map(p => {
          const r = p.rebajas.filter(r2 => r2.decision === (tab==='pendiente'?'pendiente':(tab==='aprobada'?'aprobada':'rechazada'))).slice(-1)[0];
          if (!r) return '';
          const d = daysRemaining(p.fechaVencimiento);
          return `<div class="rebaja-card">
            <div class="rc-head">
              <div>
                <div class="rc-name">${p.nombre}</div>
                <div class="rc-meta">${p.codigo} · ${p.categoria} · ${p.departamento}</div>
              </div>
              <div style="display:flex;gap:8px;align-items:center;flex-shrink:0">
                <span class="days-tag ${urgencyTagClass(d)}">${daysLabel(d)}</span>
                ${badgeHTML(p.estado)}
              </div>
            </div>
            <div class="rc-detail">
              <div class="rc-detail-item"><label>Precio Original</label><span>${formatCurrency(p.precioOriginal)}</span></div>
              <div class="rc-detail-item"><label>Descuento</label><span>${r.porcentaje}%</span></div>
              <div class="rc-detail-item"><label>Precio Rebajado</label><span style="color:var(--success)">${formatCurrency(r.precioRebajado)}</span></div>
              <div class="rc-detail-item"><label>Solicitado por</label><span>${r.solicitadoPor}</span></div>
              <div class="rc-detail-item"><label>Fecha Solicitud</label><span>${formatDate(r.fechaSolicitud)}</span></div>
              <div class="rc-detail-item"><label>Cantidad</label><span>${p.cantidad} uds</span></div>
            </div>
            <div class="rc-motivo">"${r.motivo}"</div>
            ${tab==='rechazada' ? `<div style="margin-top:10px;padding:10px 12px;background:var(--danger-bg);border-radius:var(--r-sm);font-size:12px;color:var(--danger)"><strong>Motivo rechazo:</strong> ${r.motivoRechazo} — <em>${r.aprobadoPor}</em></div>` : ''}
            ${tab==='aprobada'  ? `<div style="margin-top:10px;padding:10px 12px;background:var(--success-bg);border-radius:var(--r-sm);font-size:12px;color:var(--success)">✅ Aprobado por <strong>${r.aprobadoPor}</strong> el ${formatDate(r.fechaDecision)}</div>` : ''}
            ${tab==='pendiente' ? `<div style="margin-top:12px;display:flex;gap:8px">
              <button class="btn btn-success btn-sm" onclick="openDecision('${p.id}')">⚖️ Tomar Decisión</button>
              <button class="btn btn-ghost btn-sm" onclick="openDetalle('${p.id}')">Ver Detalle</button>
            </div>` : ''}
          </div>`;
        }).join('')
    }
  `;
}

// ── PÉRDIDAS ───────────────────────────────────────────────
function renderPerdidas() {
  const caducados = state.productos.filter(p => p.estado === 'caducado');
  const total$ = caducados.reduce((s,p) => s + p.precioOriginal * p.cantidad, 0);

  document.getElementById('section-perdidas').innerHTML = `
    <div class="sec-head">
      <div class="sec-head-left">
        <h2>Reporte de Pérdidas</h2>
        <p>Productos caducados sin resolución a tiempo</p>
      </div>
      <button class="btn btn-ghost" onclick="exportCSV()">⬇ Exportar CSV</button>
    </div>

    ${caducados.length > 0 ? `
    <div class="loss-summary">
      <div class="ls-left">
        <h3>📉 Pérdida Total Registrada</h3>
        <p>${caducados.length} producto${caducados.length!==1?'s':''} caducado${caducados.length!==1?'s':''} sin resolución</p>
      </div>
      <div class="ls-amount">${formatCurrency(total$)}</div>
    </div>` : ''}

    ${caducados.length === 0
      ? `<div class="empty-state"><div class="emo">🏆</div><h3>¡Sin pérdidas registradas!</h3><p>Excelente gestión. Ningún producto ha caducado sin resolución.</p></div>`
      : caducados.map(p => {
          const lastr = p.rebajas.length > 0 ? p.rebajas[p.rebajas.length-1] : null;
          const perdida$ = p.precioOriginal * p.cantidad;
          return `<div class="loss-card">
            <div class="lc-icon">💀</div>
            <div class="lc-info">
              <div class="lc-name">${p.nombre}</div>
              <div class="lc-meta">
                <span>🏷️ ${p.categoria}</span>
                <span>📦 ${p.cantidad} uds</span>
                <span>📅 Venció: ${formatDate(p.fechaVencimiento)}</span>
                <span>👤 ${p.registradoPor}</span>
                ${lastr ? `<span style="color:var(--danger)">❌ Rebaja rechazada por ${lastr.aprobadoPor}</span>` : `<span style="color:var(--text-muted)">Sin solicitud de rebaja</span>`}
              </div>
            </div>
            <div class="lc-amount">
              <span>${formatCurrency(perdida$)}</span>
              <small>${formatCurrency(p.precioOriginal)} × ${p.cantidad} uds</small>
            </div>
          </div>`;
        }).join('')
    }
  `;
}

// ── MODAL MANAGEMENT ───────────────────────────────────────
function openModal(name) {
  document.getElementById('overlay').classList.add('open');
  document.querySelectorAll('.modal').forEach(m => m.classList.remove('open'));
  document.getElementById('modal-' + name).classList.add('open');
}

function closeModal() {
  document.getElementById('overlay').classList.remove('open');
  document.querySelectorAll('.modal').forEach(m => m.classList.remove('open'));
}

// ── OPEN DÉTALLE ───────────────────────────────────────────
function openDetalle(id) {
  const p = state.productos.find(x => x.id === id);
  if (!p) return;
  const d = daysRemaining(p.fechaVencimiento);

  document.getElementById('modal-detalle-body').innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:18px">
      <div class="prod-info" style="grid-column:1/-1">
        <h3>${p.nombre}</h3>
        <div class="prod-info-meta">
          <span>🔢 ${p.codigo}</span>
          <span>📁 ${p.categoria}</span>
          <span>🏪 ${p.departamento}</span>
          ${badgeHTML(p.estado)}
        </div>
      </div>
      ${[
        ['📅 Fecha Vencimiento', formatDate(p.fechaVencimiento)],
        ['⏱ Días Restantes', daysLabel(d)],
        ['💰 Precio Original', formatCurrency(p.precioOriginal)],
        ['📦 Cantidad', p.cantidad + ' unidades'],
        ['👤 Registrado por', p.registradoPor],
        ['📆 Fecha Registro', formatDate(p.fechaRegistro)],
      ].map(([lbl,val]) => `<div style="background:rgba(255,255,255,0.03);border:1px solid var(--border);border-radius:var(--r-md);padding:12px">
        <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px">${lbl}</div>
        <div style="font-size:15px;font-weight:700;color:var(--text-primary);margin-top:4px">${val}</div>
      </div>`).join('')}
      ${p.observaciones ? `<div style="grid-column:1/-1;background:rgba(255,255,255,0.03);border:1px solid var(--border);border-radius:var(--r-md);padding:12px">
        <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px">📝 Observaciones</div>
        <div style="font-size:13px;color:var(--text-secondary);margin-top:4px">${p.observaciones}</div>
      </div>` : ''}
    </div>

    <div style="font-size:13px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.8px;margin-bottom:12px">Historial de Rebajas (${p.rebajas.length})</div>
    ${p.rebajas.length === 0
      ? `<p style="color:var(--text-muted);font-size:13px">Sin solicitudes de rebaja registradas.</p>`
      : p.rebajas.map((r,i) => `
        <div style="background:rgba(255,255,255,0.03);border:1px solid var(--border);border-radius:var(--r-md);padding:14px;margin-bottom:10px">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
            <strong style="color:var(--text-primary)">Solicitud #${i+1} — ${r.porcentaje}% descuento</strong>
            <span class="badge ${r.decision==='aprobada'?'b-rebaja_aprobada':r.decision==='rechazada'?'b-rebaja_rechazada':'b-rebaja_solicitada'}">${r.decision==='pendiente'?'Pendiente':r.decision==='aprobada'?'Aprobada':'Rechazada'}</span>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;font-size:12px;color:var(--text-muted)">
            <span>P. Original: <strong style="color:var(--text-primary)">${formatCurrency(p.precioOriginal)}</strong></span>
            <span>P. Rebajado: <strong style="color:var(--success)">${formatCurrency(r.precioRebajado)}</strong></span>
            <span>Por: <strong style="color:var(--text-primary)">${r.solicitadoPor}</strong></span>
          </div>
          <div style="margin-top:8px;font-size:12px;color:var(--text-secondary);font-style:italic">"${r.motivo}"</div>
          ${r.decision==='rechazada' ? `<div style="margin-top:8px;font-size:12px;color:var(--danger)">❌ ${r.motivoRechazo} — ${r.aprobadoPor}</div>` : ''}
          ${r.decision==='aprobada'  ? `<div style="margin-top:8px;font-size:12px;color:var(--success)">✅ Aprobado por ${r.aprobadoPor} el ${formatDate(r.fechaDecision)}</div>` : ''}
        </div>`).join('')
    }

    <div style="display:flex;gap:8px;margin-top:16px">
      ${!['retirado','caducado','rebaja_aprobada','impulsacion'].includes(p.estado) ? `<button class="btn btn-warning" onclick="closeModal();openRebaja('${p.id}')">🏷️ Nueva Solicitud</button>` : ''}
      ${p.estado==='rebaja_solicitada' ? `<button class="btn btn-success" onclick="closeModal();openDecision('${p.id}')">⚖️ Tomar Decisión</button>` : ''}
      <button class="btn btn-ghost" onclick="closeModal()">Cerrar</button>
    </div>
  `;
  openModal('detalle');
}

// ── OPEN REBAJA ────────────────────────────────────────────
function openRebaja(id) {
  const p = state.productos.find(x => x.id === id);
  if (!p) return;
  const d = daysRemaining(p.fechaVencimiento);
  document.getElementById('rebaja-prod-id').value = id;
  document.getElementById('rebaja-prod-info').innerHTML = `
    <h3>${p.nombre}</h3>
    <div class="prod-info-meta">
      <span>${p.codigo}</span>
      <span class="days-tag ${urgencyTagClass(d)}">${daysLabel(d)}</span>
      <span>Precio: ${formatCurrency(p.precioOriginal)}</span>
      <span>${p.cantidad} unidades</span>
    </div>`;
  document.getElementById('form-rebaja').reset();
  document.getElementById('rebaja-prod-id').value = id;
  document.getElementById('rebaja-precio-preview').textContent = 'Precio rebajado: —';
  openModal('rebaja');
}

function calcularPrecio() {
  const id = document.getElementById('rebaja-prod-id').value;
  const p  = state.productos.find(x => x.id === id);
  const pct = parseFloat(document.getElementById('rebaja-pct').value);
  if (!p || isNaN(pct)) { document.getElementById('rebaja-precio-preview').textContent = 'Precio rebajado: —'; return; }
  const rebajado = p.precioOriginal * (1 - pct/100);
  document.getElementById('rebaja-precio-preview').textContent = `Precio rebajado: ${formatCurrency(rebajado)} (ahorro ${formatCurrency(p.precioOriginal-rebajado)})`;
}

function solicitarRebaja(e) {
  e.preventDefault();
  const id  = document.getElementById('rebaja-prod-id').value;
  const pct = parseFloat(document.getElementById('rebaja-pct').value);
  const por = document.getElementById('rebaja-por').value.trim();
  const mot = document.getElementById('rebaja-motivo').value.trim();

  const p = state.productos.find(x => x.id === id);
  if (!p) return;

  // update prev pendientes to expired if needed
  p.rebajas.forEach(r => { if (r.decision==='pendiente') { r.decision='rechazada'; r.motivoRechazo='Reemplazada por nueva solicitud.'; } });

  p.rebajas.push({
    id: 'R' + Date.now(),
    porcentaje: pct,
    precioRebajado: +(p.precioOriginal * (1-pct/100)).toFixed(2),
    motivo: mot,
    solicitadoPor: por,
    fechaSolicitud: new Date().toISOString().split('T')[0],
    decision: 'pendiente',
    aprobadoPor: '', fechaDecision: '', motivoRechazo: ''
  });
  p.estado = 'rebaja_solicitada';

  saveData();
  closeModal();
  renderCurrentSection();
  updateBadges();
  toast('Solicitud Enviada', `Rebaja de ${pct}% solicitada para ${p.nombre}.`, 'warn');
}

// ── OPEN DECISION ──────────────────────────────────────────
function openDecision(id) {
  const p = state.productos.find(x => x.id === id);
  if (!p) return;
  const d = daysRemaining(p.fechaVencimiento);
  const lastr = p.rebajas.find(r => r.decision==='pendiente');
  if (!lastr) { toast('Sin solicitud pendiente', 'No hay rebaja pendiente para este producto.', 'err'); return; }

  document.getElementById('decision-prod-id').value = id;
  document.getElementById('decision-prod-info').innerHTML = `
    <h3>${p.nombre}</h3>
    <div class="prod-info-meta">
      <span>${p.codigo}</span>
      <span class="days-tag ${urgencyTagClass(d)}">${daysLabel(d)}</span>
      <span>Rebaja propuesta: ${lastr.porcentaje}% → ${formatCurrency(lastr.precioRebajado)}</span>
      <span>Solicitado por: ${lastr.solicitadoPor}</span>
    </div>
    <div style="margin-top:8px;font-size:12px;color:var(--text-secondary);font-style:italic">"${lastr.motivo}"</div>`;

  document.getElementById('form-decision').reset();
  document.getElementById('decision-prod-id').value = id;
  document.getElementById('motivo-rechazo-group').style.display = 'none';
  openModal('decision');
}

function procesarDecision(e) {
  e.preventDefault();
  const id  = document.getElementById('decision-prod-id').value;
  const por = document.getElementById('decision-por').value.trim();
  const dec = document.querySelector('input[name="decision"]:checked')?.value;
  const mot = document.getElementById('decision-motivo-rechazo').value.trim();

  if (!dec) { alert('Selecciona una decisión.'); return; }

  const p   = state.productos.find(x => x.id === id);
  const r   = p.rebajas.find(r2 => r2.decision==='pendiente');
  if (!r) return;

  r.decision     = dec;
  r.aprobadoPor  = por;
  r.fechaDecision = new Date().toISOString().split('T')[0];
  r.motivoRechazo = mot;
  p.estado = dec === 'aprobada' ? 'rebaja_aprobada' : 'rebaja_rechazada';

  saveData();
  closeModal();
  renderCurrentSection();
  updateBadges();

  if (dec==='aprobada') toast('Rebaja Aprobada ✅', `${p.nombre} recibirá ${r.porcentaje}% de descuento.`, 'ok');
  else toast('Rebaja Rechazada ❌', `${p.nombre} continuará en alertas diarias.`, 'err');
}

// ── REGISTER PRODUCT ───────────────────────────────────────
function registrarProducto(e) {
  e.preventDefault();

  const id          = 'P' + Date.now();
  const nombre      = document.getElementById('reg-nombre').value.trim();
  const codigo      = document.getElementById('reg-codigo').value.trim();
  const categoria   = document.getElementById('reg-categoria').value;
  const departamento= document.getElementById('reg-departamento').value;
  const fechaVenc   = document.getElementById('reg-vencimiento').value;
  const cantidad    = parseInt(document.getElementById('reg-cantidad').value);
  const precio      = parseFloat(document.getElementById('reg-precio').value);
  const por         = document.getElementById('reg-por').value.trim();
  const obs         = document.getElementById('reg-obs').value.trim();

  const d = daysRemaining(fechaVenc);
  if (d > 15) {
    toast('Tiempo OK', 'El producto tiene más de 15 días. No requiere alerta inmediata.', 'ok');
  }

  const nuevo = {
    id, nombre, codigo, categoria, departamento,
    fechaVencimiento: fechaVenc, cantidad, precioOriginal: precio,
    estado: d <= 0 ? 'caducado' : 'activo',
    registradoPor: por,
    fechaRegistro: new Date().toISOString().split('T')[0],
    observaciones: obs, rebajas: []
  };

  state.productos.unshift(nuevo);
  saveData();
  closeModal();
  document.getElementById('form-registro').reset();
  renderCurrentSection();
  updateBadges();
  toast('Producto Registrado ✅', `${nombre} añadido al sistema.`, 'ok');
}

// ── RETIRAR ────────────────────────────────────────────────
function retirarProducto(id) {
  const p = state.productos.find(x => x.id === id);
  if (!p) return;
  if (!confirm(`¿Confirmar retiro de "${p.nombre}" del sistema?`)) return;
  p.estado = 'retirado';
  saveData();
  renderCurrentSection();
  updateBadges();
  toast('Producto Retirado', `${p.nombre} marcado como retirado.`, 'ok');
}

// ── DAILY ALERTS ───────────────────────────────────────────
function checkDailyAlerts() {
  const criticos = state.productos.filter(p => {
    const d = daysRemaining(p.fechaVencimiento);
    return d > 0 && d <= 5 && !['rebaja_aprobada','impulsacion','retirado','caducado'].includes(p.estado);
  });

  if (criticos.length > 0) {
    const banner = document.getElementById('alert-banner');
    banner.classList.add('show');
    document.getElementById('alert-banner-text').textContent =
      `🚨 ALERTA DIARIA: ${criticos.length} producto${criticos.length!==1?'s':''} con ≤5 días para vencer sin resolución. ¡Acción inmediata requerida!`;
    // Offset layout
    document.body.style.paddingTop = '44px';

    // Auto toast per critical product
    setTimeout(() => {
      criticos.slice(0,3).forEach((p,i) => {
        setTimeout(() => {
          toast(`🚨 ${p.nombre}`, `${daysLabel(daysRemaining(p.fechaVencimiento))} · ${badgeHTMLraw(p.estado)}`, 'err');
        }, i * 600);
      });
    }, 800);
  }
}

function closeBanner() {
  document.getElementById('alert-banner').classList.remove('show');
  document.body.style.paddingTop = '0';
}

function badgeHTMLraw(estado) {
  return STATUS_LABELS[estado] || estado;
}

// ── EXPORT CSV ─────────────────────────────────────────────
function exportCSV() {
  const caducados = state.productos.filter(p => p.estado === 'caducado');
  if (caducados.length === 0) { toast('Sin datos', 'No hay pérdidas para exportar.', 'warn'); return; }

  const headers = ['Código','Nombre','Categoría','Departamento','Fecha Vencimiento','Cantidad','Precio Original','Pérdida Total','Registrado Por','Motivo'];
  const rows = caducados.map(p => {
    const lastr = p.rebajas.length > 0 ? p.rebajas[p.rebajas.length-1] : null;
    return [
      p.codigo, `"${p.nombre}"`, p.categoria, p.departamento,
      p.fechaVencimiento, p.cantidad, p.precioOriginal.toFixed(2),
      (p.precioOriginal*p.cantidad).toFixed(2), p.registradoPor,
      lastr ? `"${lastr.motivoRechazo}"` : '"Sin solicitud de rebaja"'
    ];
  });

  const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = `perdidas_${new Date().toISOString().split('T')[0]}.csv`;
  a.click(); URL.revokeObjectURL(url);
  toast('CSV Exportado', 'Archivo de pérdidas descargado correctamente.', 'ok');
}

// ── TOAST ──────────────────────────────────────────────────
function toast(title, msg, type='ok') {
  const icons = { ok:'✅', warn:'⚠️', err:'🚨' };
  const cls   = { ok:'ok', warn:'warn', err:'err' };
  const el = document.createElement('div');
  el.className = `toast ${cls[type]||''}`;
  el.innerHTML = `<div class="toast-ico">${icons[type]||'ℹ️'}</div>
    <div class="toast-body"><div class="toast-ttl">${title}</div><div class="toast-msg">${msg}</div></div>`;
  document.getElementById('toast-container').appendChild(el);
  setTimeout(() => el.remove(), 4500);
}

// ── SIDEBAR TOGGLE ─────────────────────────────────────────
function toggleSidebar() {
  document.getElementById('sidebar').classList.toggle('open');
}

// ── UTIL ───────────────────────────────────────────────────
function setEl(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}

function updateLastTime() {
  const now = new Date();
  const h = now.getHours().toString().padStart(2,'0');
  const m = now.getMinutes().toString().padStart(2,'0');
  setEl('last-update', `${h}:${m}`);
}
