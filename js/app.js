import { TransportStore } from './data.js';

const elements = {
  brandIcon: document.getElementById('brandIcon'),
  navCollegeName: document.getElementById('navCollegeName'),
  footerCollegeName: document.getElementById('footerCollegeName'),
  officeHoursText: document.getElementById('officeHoursText'),
  alertStrip: document.getElementById('alertStrip'),
  alertStripText: document.getElementById('alertStripText'),
  statRoutes: document.getElementById('statRoutes'),
  statStops: document.getElementById('statStops'),
  statOnTime: document.getElementById('statOnTime'),
  statSeats: document.getElementById('statSeats'),
  searchInput: document.getElementById('searchInput'),
  statusFilter: document.getElementById('statusFilter'),
  shiftFilter: document.getElementById('shiftFilter'),
  resetFiltersBtn: document.getElementById('resetFiltersBtn'),
  resultsSummary: document.getElementById('resultsSummary'),
  routesGrid: document.getElementById('routesGrid'),
  noticesList: document.getElementById('noticesList'),
  contactsList: document.getElementById('contactsList'),
  routeModal: document.getElementById('routeModal'),
  modalRouteCode: document.getElementById('modalRouteCode'),
  modalTitle: document.getElementById('modalTitle'),
  modalBody: document.getElementById('modalBody'),
  closeModalBtn: document.getElementById('closeModalBtn'),
  mobileMenuBtn: document.getElementById('mobileMenuBtn'),
  navLinks: document.getElementById('navLinks')
};

function statusBadgeClass(status) {
  if (status === 'On Time') return 'badge-ontime';
  if (status === 'Delayed') return 'badge-delayed';
  return 'badge-cancelled';
}

function escapeHTML(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function renderBrandLogo(settings) {
  const src = settings.logoDataUrl || 'assets/logo-crest.png';
  elements.brandIcon.innerHTML = `<img src="${src}" alt="${escapeHTML(settings.collegeName)} Logo" class="brand-logo-img" />`;
}

function renderSettingsAndStats(routes, notices) {
  const settings = TransportStore.getSettings();
  renderBrandLogo(settings);
  elements.navCollegeName.textContent = settings.collegeName;
  elements.footerCollegeName.textContent = settings.collegeName;
  elements.officeHoursText.textContent = settings.officeHours;

  const totalStops = routes.reduce((acc, r) => acc + (r.stops?.length || 0), 0);
  const onTimeCount = routes.filter((r) => r.status === 'On Time').length;
  const onTimePct = routes.length ? Math.round((onTimeCount / routes.length) * 100) : 0;
  const totalSeats = routes.reduce((acc, r) => acc + Number(r.capacity || 0), 0);

  elements.statRoutes.textContent = routes.length;
  elements.statStops.textContent = totalStops;
  elements.statOnTime.textContent = `${onTimePct}%`;
  elements.statSeats.textContent = totalSeats;

  const urgent = notices.find((n) => n.priority === 'delay' || n.priority === 'high');
  if (urgent) {
    elements.alertStrip.hidden = false;
    elements.alertStripText.innerHTML = `<strong>${escapeHTML(urgent.title)}:</strong> ${escapeHTML(urgent.body)}`;
  } else {
    elements.alertStrip.hidden = true;
  }

  const contactCards = [
    {
      title: 'Transport Control Desk',
      subtitle: settings.officeHours,
      phone: settings.transportOfficePhone
    },
    {
      title: '24/7 Campus Emergency Helpline',
      subtitle: 'Breakdowns, medical or urgent transit help',
      phone: settings.emergencyHelpline
    },
    {
      title: 'Breakdown Standby (Spare Bus)',
      subtitle: 'Wheels India (8:00 AM) → College (9:00 AM)',
      phone: settings.transportOfficePhone
    }
  ];

  elements.contactsList.innerHTML = contactCards
    .map(
      (c) => `
      <div class="contact-card">
        <div>
          <strong>${escapeHTML(c.title)}</strong>
          <span>${escapeHTML(c.subtitle)}</span>
        </div>
        <a class="contact-phone" href="tel:${escapeHTML(c.phone)}">${escapeHTML(c.phone)}</a>
      </div>
    `
    )
    .join('');
}

function getFilteredRoutes(routes) {
  const q = elements.searchInput.value.trim().toLowerCase();
  const status = elements.statusFilter.value;
  const shift = elements.shiftFilter.value;

  return routes.filter((r) => {
    if (status !== 'all' && r.status !== status) return false;
    if (shift !== 'all' && r.shift !== shift) return false;
    if (!q) return true;

    const inMain =
      r.id.toLowerCase().includes(q) ||
      r.name.toLowerCase().includes(q) ||
      r.busNumber.toLowerCase().includes(q) ||
      (r.bayZone || '').toLowerCase().includes(q);

    const inStops = (r.stops || []).some(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.landmark || '').toLowerCase().includes(q)
    );

    return inMain || inStops;
  });
}

function renderRoutes(routes) {
  const filtered = getFilteredRoutes(routes);
  elements.resultsSummary.textContent = `Showing ${filtered.length} of ${routes.length} routes`;

  if (!filtered.length) {
    elements.routesGrid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <h3>No matching bus routes found</h3>
        <p style="margin-top: 6px;">Try clearing your search or changing the status/shift filters.</p>
      </div>
    `;
    return;
  }

  elements.routesGrid.innerHTML = filtered
    .map((r) => {
      const stops = r.stops || [];
      const previewStops = stops.slice(0, 6);
      const extraCount = stops.length - previewStops.length;
      const stopChips = previewStops
        .map((s) => `<span class="stop-chip">${escapeHTML(s.name)} (${escapeHTML(s.time)})</span>`)
        .join('');

      return `
      <article class="route-card">
        <div class="route-top">
          <div>
            <span class="route-code">Route ${escapeHTML(r.id)}</span>
            <h3 class="route-title">${escapeHTML(r.name)}</h3>
          </div>
          <span class="badge ${statusBadgeClass(r.status)}">${escapeHTML(r.status)}</span>
        </div>

        <div class="route-meta">
          <div><span>Starts</span><strong>${escapeHTML(r.departureTime)}</strong></div>
          <div><span>Reaches College</span><strong>${escapeHTML(r.arrivalTime || '8:10 AM')}</strong></div>
          <div><span>Parking Bay</span><strong>${escapeHTML(r.bayZone || 'Campus Bay')}</strong></div>
          <div><span>Bus No.</span><strong>${escapeHTML(r.busNumber)}</strong></div>
        </div>

        ${
          r.delayNote && r.status === 'Delayed'
            ? `<div style="font-size:0.82rem; color:#b45309; background:var(--amber-50); padding:8px 10px; border-radius:6px; border:1px solid #fde68a;">
                ⚠ ${escapeHTML(r.delayNote)}
               </div>`
            : ''
        }

        <div>
          <div style="font-size:0.75rem; font-weight:600; color:var(--text-light); margin-bottom:6px; text-transform:uppercase;">
            Stops (${stops.length})
          </div>
          <div class="stops-preview">
            ${stopChips}
            ${extraCount > 0 ? `<span class="stop-chip" style="background:var(--green-50); color:var(--green-800); font-weight:600;">+${extraCount} more</span>` : ''}
          </div>
        </div>

        <div class="route-actions">
          <span>${escapeHTML(r.shift)} • ${escapeHTML(r.capacity)} seats</span>
          <button type="button" class="btn btn-primary btn-sm view-stops-btn" data-route-id="${escapeHTML(r.id)}">
            Interactive Stops
          </button>
        </div>
      </article>
    `;
    })
    .join('');

  document.querySelectorAll('.view-stops-btn').forEach((btn) => {
    btn.addEventListener('click', () => openRouteModal(btn.dataset.routeId));
  });
}

let selectedStandRouteId = '';

function highlightBusStand(routeId) {
  selectedStandRouteId = routeId || '';
  const routes = TransportStore.getRoutes();
  const bays = TransportStore.getMapBays();
  const finderSelect = document.getElementById('standFinderSelect');
  if (finderSelect && finderSelect.value !== selectedStandRouteId) {
    finderSelect.value = selectedStandRouteId;
  }

  document.querySelectorAll('#svgBaysLayer .svg-bay').forEach((g) => {
    g.classList.toggle('highlighted', g.dataset.routeId === selectedStandRouteId && selectedStandRouteId !== '');
  });

  const callout = document.getElementById('standCallout');
  const calloutText = document.getElementById('standCalloutText');
  const calloutBtn = document.getElementById('standCalloutStopsBtn');

  const route = routes.find((r) => r.id === selectedStandRouteId);
  const bay = bays.find((b) => b.routeId === selectedStandRouteId);
  if (route && callout && calloutText && calloutBtn) {
    callout.hidden = false;
    const bayText = bay ? bay.zone : route.bayZone || 'Main Campus Parking';
    calloutText.innerHTML = `📍 <strong>Route ${escapeHTML(route.id)} (${escapeHTML(route.name)})</strong> stands at: <strong>${escapeHTML(bayText)}</strong>`;
    calloutBtn.onclick = () => openRouteModal(route.id);
  } else if (callout) {
    callout.hidden = true;
  }
}

function renderZoneSVG(z, isHighlighted = false) {
  const fill = z.kind === 'park' ? '#dcfce7' : z.kind === 'dark' ? '#064e3b' : '#f8fafc';
  const stroke = z.kind === 'park' ? '#16a34a' : z.kind === 'dark' ? '#022c22' : '#64748b';
  const dash = z.dashed ? 'stroke-dasharray="6 4"' : '';
  const rx = z.kind === 'park' ? 12 : 8;
  const cx = z.x + z.w / 2;
  const cy = z.y + z.h / 2;

  let labelSVG = '';
  if (z.label) {
    if (z.labelPos === 'top') {
      labelSVG = `<text x="${cx}" y="${z.y - 10}" fill="#065f46" font-family="Inter, sans-serif" font-size="11" font-weight="700" text-anchor="middle" style="pointer-events:none;">${escapeHTML(z.label)}</text>`;
    } else if (z.labelPos === 'bottom') {
      labelSVG = `<text x="${cx}" y="${z.y + z.h + 16}" fill="#065f46" font-family="Inter, sans-serif" font-size="11" font-weight="700" text-anchor="middle" style="pointer-events:none;">${escapeHTML(z.label)}</text>`;
    } else {
      const textFill = z.kind === 'dark' ? '#ffffff' : '#065f46';
      const fontSize = z.h < 40 ? 13 : z.kind === 'park' ? 17 : 15;
      const rotateAttr = z.h > z.w * 2 ? ` transform="rotate(-90 ${cx} ${cy})"` : '';
      labelSVG = `<text x="${cx}" y="${z.sublabel ? cy - 6 : cy + 4}" fill="${textFill}" font-family="Plus Jakarta Sans, sans-serif" font-size="${fontSize}" font-weight="800" text-anchor="middle"${rotateAttr} style="pointer-events:none;">${escapeHTML(z.label)}</text>`;
      if (z.sublabel) {
        const subFill = z.kind === 'dark' ? '#a7f3d0' : '#047857';
        labelSVG += `<text x="${cx}" y="${cy + 16}" fill="${subFill}" font-family="Inter, sans-serif" font-size="11" font-weight="600" text-anchor="middle" style="pointer-events:none;">${escapeHTML(z.sublabel)}</text>`;
      }
    }
  }

  return `
    <g class="svg-zone${isHighlighted ? ' highlighted' : ''}" data-zone-id="${escapeHTML(z.zoneId)}">
      <rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="2" ${dash} />
      ${labelSVG}
    </g>
  `;
}

function renderParkingZones() {
  const zLayer = document.getElementById('svgZonesLayer');
  if (!zLayer) return;
  zLayer.innerHTML = TransportStore.getMapZones().map((z) => renderZoneSVG(z, false)).join('');
}

function renderBuildingShapeSVG(b, isHighlighted = false) {
  const { x, y, w, h, shape = 'rect', title, subtitle } = b;
  const cx = x + w / 2;
  const cy = y + h / 2;
  let shapeMarkup = '';

  if (shape === 'u-court') {
    const padX = Math.round(w * 0.24);
    const padY = Math.round(h * 0.22);
    shapeMarkup = `
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" />
      <rect x="${x + padX}" y="${y + padY}" width="${w - padX * 2}" height="${h - padY * 2}" rx="2" class="svg-building-inner" />
    `;
  } else if (shape === 'h-block') {
    const wingW = Math.round(w * 0.28);
    const barH = Math.round(h * 0.26);
    const barY = y + Math.round((h - barH) / 2);
    const d = `M ${x} ${y} H ${x + wingW} V ${barY} H ${x + w - wingW} V ${y} H ${x + w} V ${y + h} H ${x + w - wingW} V ${barY + barH} H ${x + wingW} V ${y + h} H ${x} Z`;
    shapeMarkup = `<path d="${d}" />`;
  } else if (shape === 'stepped-l') {
    const w1 = Math.round(w * 0.52);
    const h1 = Math.round(h * 0.34);
    const h2 = Math.round(h * 0.68);
    const d = `M ${x + 14} ${y} H ${x + w1 + 14} V ${y + h1} H ${x + w} V ${y + h2} H ${x + w - 18} V ${y + h} H ${x + 28} V ${y + h2} H ${x} V ${y + h1} H ${x + 14} Z`;
    shapeMarkup = `<path d="${d}" />`;
  } else if (shape === 'temple') {
    const r = Math.min(w, h) * 0.34;
    shapeMarkup = `
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" />
      <circle cx="${cx}" cy="${cy - 8}" r="${r}" class="svg-building-inner" />
    `;
  } else {
    shapeMarkup = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" />`;
  }

  return `
    <g class="svg-building${isHighlighted ? ' highlighted' : ''}" data-building-id="${escapeHTML(b.buildingId)}">
      ${shapeMarkup}
      <text x="${cx}" y="${subtitle ? cy - 4 : cy + 4}" class="svg-building-title">${escapeHTML(title)}</text>
      ${subtitle ? `<text x="${cx}" y="${cy + 14}" class="svg-building-sub">${escapeHTML(subtitle)}</text>` : ''}
    </g>
  `;
}

function renderParkingBuildings() {
  const bLayer = document.getElementById('svgBuildingsLayer');
  if (!bLayer) return;
  bLayer.innerHTML = TransportStore.getMapBuildings()
    .map((b) => renderBuildingShapeSVG(b, false))
    .join('');
}

function renderParkingMap(routes) {
  renderParkingZones();
  renderParkingBuildings();
  const bays = TransportStore.getMapBays();
  const finderSelect = document.getElementById('standFinderSelect');
  if (finderSelect) {
    const prev = selectedStandRouteId;
    finderSelect.innerHTML =
      `<option value="">Select Bus Route to Locate Stand...</option>` +
      routes
        .map((r) => `<option value="${escapeHTML(r.id)}">Bus ${escapeHTML(r.id)} — ${escapeHTML(r.name)}</option>`)
        .join('');
    finderSelect.value = prev;
  }

  const layer = document.getElementById('svgBaysLayer');
  if (!layer) return;
  const routeMap = new Map(routes.map((r) => [r.id, r]));

  layer.innerHTML = bays
    .map((bay) => {
      const route = bay.routeId ? routeMap.get(bay.routeId) : null;
      const isEmpty = !bay.routeId;
      const label = bay.routeId || 'Ex';
      const cls = isEmpty
        ? 'svg-bay spare'
        : `svg-bay${selectedStandRouteId === bay.routeId ? ' highlighted' : ''}`;
      const cx = bay.x + bay.w / 2;
      const cy = bay.y + bay.h / 2;

      return `
        <g class="${cls}" data-route-id="${isEmpty ? '' : escapeHTML(bay.routeId)}" data-bay-id="${escapeHTML(bay.bayId)}">
          <title>${route ? `Route ${escapeHTML(route.id)}: ${escapeHTML(route.name)} (${escapeHTML(bay.zone)})` : isEmpty ? 'Empty / Extra Bay' : `Bus ${escapeHTML(bay.routeId)} (${escapeHTML(bay.zone)})`}</title>
          <rect x="${bay.x}" y="${bay.y}" width="${bay.w}" height="${bay.h}" />
          <text x="${cx}" y="${cy}">${escapeHTML(label)}</text>
        </g>
      `;
    })
    .join('');

  layer.querySelectorAll('.svg-bay:not(.spare)').forEach((g) => {
    g.addEventListener('click', () => {
      highlightBusStand(g.dataset.routeId);
      openRouteModal(g.dataset.routeId);
    });
  });
}

document.getElementById('standFinderSelect')?.addEventListener('change', (e) => {
  highlightBusStand(e.target.value);
});

document.getElementById('clearStandHighlightBtn')?.addEventListener('click', () => {
  highlightBusStand('');
});

function renderNotices(notices) {
  if (!notices.length) {
    elements.noticesList.innerHTML = `<div class="empty-state">No announcements posted yet.</div>`;
    return;
  }

  elements.noticesList.innerHTML = notices
    .map((n) => {
      const cls =
        n.priority === 'high'
          ? 'priority-high'
          : n.priority === 'delay'
          ? 'priority-delay'
          : '';
      return `
      <div class="notice-item ${cls}">
        <div class="notice-head">
          <strong>${escapeHTML(n.title)}</strong>
          <span class="notice-time">${escapeHTML(n.date)}</span>
        </div>
        <p style="font-size:0.88rem; color:var(--text-muted);">${escapeHTML(n.body)}</p>
      </div>
    `;
    })
    .join('');
}

function openRouteModal(routeId) {
  const route = TransportStore.getRoutes().find((r) => r.id === routeId);
  if (!route) return;

  elements.modalRouteCode.textContent = `Route ${route.id} • ${route.busNumber}`;
  elements.modalTitle.textContent = route.name;

  const stops = route.stops || [];
  const renderStopDetail = (index) => {
    const s = stops[index];
    if (!s) return '';
    return `
      <strong>Stop ${index + 1}: ${escapeHTML(s.name)}</strong><br/>
      Pickup Time: <strong>${escapeHTML(s.time)}</strong> • Info: ${escapeHTML(s.landmark || 'Scheduled Stop')}<br/>
      <span style="color:var(--text-muted);">Please arrive 5 minutes before scheduled pickup and carry your college bus pass.</span>
    `;
  };

  elements.modalBody.innerHTML = `
    <div class="route-meta" style="margin-bottom: 16px;">
      <div><span>Status</span><strong>${escapeHTML(route.status)}</strong></div>
      <div><span>Campus Parking Bay</span><strong>${escapeHTML(route.bayZone || 'Campus Bay')}</strong></div>
      <div><span>Starts At</span><strong>${escapeHTML(route.departureTime)}</strong></div>
      <div><span>Reaches College</span><strong>${escapeHTML(route.arrivalTime || '8:10 AM')}</strong></div>
    </div>

    <h4 style="margin-bottom: 4px;">Interactive Route Stops (${stops.length})</h4>
    <p style="font-size:0.84rem; color:var(--text-muted); margin-bottom:10px;">Click any stop below to inspect timing &amp; boarding details.</p>

    <div class="timeline" id="modalTimeline">
      ${stops
        .map(
          (s, idx) => `
        <div class="timeline-item ${idx === 0 ? 'active' : ''}" data-stop-idx="${idx}">
          <div class="timeline-row">
            <strong>${escapeHTML(s.name)}</strong>
            <span class="badge badge-green">${escapeHTML(s.time)}</span>
          </div>
          <div style="font-size:0.8rem; color:var(--text-muted); margin-top:3px;">
            ${escapeHTML(s.landmark || 'Scheduled Boarding Point')}
          </div>
        </div>
      `
        )
        .join('')}
    </div>

    <div class="stop-detail-box" id="stopDetailBox">
      ${stops.length ? renderStopDetail(0) : 'No stops configured for this route.'}
    </div>
  `;

  const timelineItems = elements.modalBody.querySelectorAll('.timeline-item');
  const detailBox = document.getElementById('stopDetailBox');
  timelineItems.forEach((item) => {
    item.addEventListener('click', () => {
      timelineItems.forEach((el) => el.classList.remove('active'));
      item.classList.add('active');
      detailBox.innerHTML = renderStopDetail(Number(item.dataset.stopIdx));
    });
  });

  elements.routeModal.classList.add('open');
}

function closeRouteModal() {
  elements.routeModal.classList.remove('open');
}

function renderAll() {
  const routes = TransportStore.getRoutes();
  const notices = TransportStore.getNotices();
  renderSettingsAndStats(routes, notices);
  renderRoutes(routes);
  renderParkingMap(routes);
  renderNotices(notices);
}

elements.searchInput.addEventListener('input', () => renderRoutes(TransportStore.getRoutes()));
elements.statusFilter.addEventListener('change', () => renderRoutes(TransportStore.getRoutes()));
elements.shiftFilter.addEventListener('change', () => renderRoutes(TransportStore.getRoutes()));
elements.resetFiltersBtn.addEventListener('click', () => {
  elements.searchInput.value = '';
  elements.statusFilter.value = 'all';
  elements.shiftFilter.value = 'all';
  renderRoutes(TransportStore.getRoutes());
});

elements.closeModalBtn.addEventListener('click', closeRouteModal);
elements.routeModal.addEventListener('click', (e) => {
  if (e.target === elements.routeModal) closeRouteModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeRouteModal();
});

elements.mobileMenuBtn.addEventListener('click', () => {
  elements.navLinks.classList.toggle('open');
});

window.addEventListener('storage', renderAll);

renderAll();
TransportStore.syncFromCloud().then((updated) => {
  if (updated) renderAll();
});
