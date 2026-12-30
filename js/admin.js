import { TransportStore } from './data.js';

const ADMIN_SESSION_KEY = 'campusride_admin_unlocked';
const ADMIN_PASS_SESSION_KEY = 'campusride_admin_passcode';
const adminLoginGate = document.getElementById('adminLoginGate');
const adminProtectedContent = document.getElementById('adminProtectedContent');
const adminLoginForm = document.getElementById('adminLoginForm');
const adminPasscodeInput = document.getElementById('adminPasscodeInput');
const adminLoginError = document.getElementById('adminLoginError');
const adminLogoutBtn = document.getElementById('adminLogoutBtn');

function updateAdminAuthUI() {
  const unlocked =
    sessionStorage.getItem(ADMIN_SESSION_KEY) === '1' &&
    Boolean(sessionStorage.getItem(ADMIN_PASS_SESSION_KEY));
  if (adminLoginGate) adminLoginGate.hidden = unlocked;
  if (adminProtectedContent) adminProtectedContent.hidden = !unlocked;
  if (adminLogoutBtn) adminLogoutBtn.hidden = !unlocked;
  if (unlocked && window.location.hash === '#mapEditor') {
    activateTab('mapEditorTab');
  }
}

adminLoginForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const entered = adminPasscodeInput.value;
  const valid = await TransportStore.verifyPasscodeCloud(entered);
  if (valid) {
    sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
    sessionStorage.setItem(ADMIN_PASS_SESSION_KEY, entered);
    adminLoginError.hidden = true;
    adminPasscodeInput.value = '';
    await TransportStore.syncFromCloud();
    renderRoutesTable();
    renderAdminNotices();
    loadSettingsForm();
    renderAdminMap();
    updateAdminAuthUI();
    showToast('Admin dashboard unlocked (Cloud sync active)');
  } else {
    adminLoginError.hidden = false;
  }
});

adminLogoutBtn?.addEventListener('click', () => {
  sessionStorage.removeItem(ADMIN_SESSION_KEY);
  sessionStorage.removeItem(ADMIN_PASS_SESSION_KEY);
  updateAdminAuthUI();
  showToast('Admin dashboard locked');
});

const toastEl = document.getElementById('toast');
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toastEl.classList.remove('show'), 2600);
}

function escapeHTML(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Tabs & Hash Navigation
function activateTab(tabId) {
  document.querySelectorAll('.tab-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === tabId);
  });
  document.querySelectorAll('.tab-panel').forEach((p) => {
    p.hidden = p.id !== tabId;
  });
  if (tabId === 'mapEditorTab') {
    renderAdminMap();
  }
}

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => activateTab(btn.dataset.tab));
});

// Routes Management
const routeForm = document.getElementById('routeForm');
const routeFormTitle = document.getElementById('routeFormTitle');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const editingRouteId = document.getElementById('editingRouteId');

function parseStops(raw) {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [name, time, landmark] = line.split('|').map((p) => p.trim());
      return {
        name: name || 'Stop',
        time: time || 'TBD',
        landmark: landmark || 'Main Bus Bay'
      };
    });
}

function formatStops(stops) {
  return (stops || []).map((s) => `${s.name} | ${s.time} | ${s.landmark || ''}`).join('\n');
}

function renderRoutesTable() {
  const routes = TransportStore.getRoutes();
  document.getElementById('adminRouteCount').textContent = routes.length;
  const tbody = document.getElementById('adminRoutesTable');

  if (!routes.length) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--text-muted);">No routes added yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = routes
    .map(
      (r) => `
    <tr>
      <td>
        <strong>${escapeHTML(r.id)}</strong><br/>
        <span style="color:var(--text-muted); font-size:0.82rem;">${escapeHTML(r.name)} (${(r.stops || []).length} stops)</span>
      </td>
      <td>
        <strong>${escapeHTML(r.busNumber)}</strong><br/>
        <span style="color:var(--text-muted); font-size:0.82rem;">${escapeHTML(r.driverName)}</span>
      </td>
      <td>
        ${escapeHTML(r.departureTime)} → ${escapeHTML(r.returnTime)}<br/>
        <span style="color:var(--text-muted); font-size:0.78rem;">${escapeHTML(r.shift)}</span>
      </td>
      <td>
        <select class="select status-quick-select" data-id="${escapeHTML(r.id)}" style="padding:5px 8px; font-size:0.8rem;">
          <option value="On Time" ${r.status === 'On Time' ? 'selected' : ''}>On Time</option>
          <option value="Delayed" ${r.status === 'Delayed' ? 'selected' : ''}>Delayed</option>
          <option value="Cancelled" ${r.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
        </select>
      </td>
      <td>
        <div style="display:flex; gap:6px;">
          <button type="button" class="btn btn-outline btn-sm edit-route-btn" data-id="${escapeHTML(r.id)}">Edit</button>
          <button type="button" class="btn btn-danger btn-sm delete-route-btn" data-id="${escapeHTML(r.id)}">Delete</button>
        </div>
      </td>
    </tr>
  `
    )
    .join('');

  tbody.querySelectorAll('.status-quick-select').forEach((sel) => {
    sel.addEventListener('change', () => {
      const target = TransportStore.getRoutes().find((r) => r.id === sel.dataset.id);
      if (!target) return;
      target.status = sel.value;
      TransportStore.upsertRoute(target);
      showToast(`Updated ${target.id} status to ${sel.value}`);
    });
  });

  tbody.querySelectorAll('.edit-route-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const r = TransportStore.getRoutes().find((item) => item.id === btn.dataset.id);
      if (!r) return;
      editingRouteId.value = r.id;
      document.getElementById('routeId').value = r.id;
      document.getElementById('routeId').readOnly = true;
      document.getElementById('routeName').value = r.name;
      document.getElementById('busNumber').value = r.busNumber;
      document.getElementById('driverName').value = r.driverName;
      document.getElementById('driverPhone').value = r.driverPhone;
      document.getElementById('capacity').value = r.capacity;
      document.getElementById('shift').value = r.shift;
      document.getElementById('departureTime').value = r.departureTime;
      document.getElementById('returnTime').value = r.returnTime;
      document.getElementById('status').value = r.status;
      document.getElementById('delayNote').value = r.delayNote || '';
      document.getElementById('stopsInput').value = formatStops(r.stops);
      routeFormTitle.textContent = `Edit Route ${r.id}`;
      cancelEditBtn.hidden = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  tbody.querySelectorAll('.delete-route-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      TransportStore.deleteRoute(btn.dataset.id);
      renderRoutesTable();
      showToast(`Deleted route ${btn.dataset.id}`);
    });
  });
}

function resetRouteForm() {
  routeForm.reset();
  editingRouteId.value = '';
  document.getElementById('routeId').readOnly = false;
  routeFormTitle.textContent = 'Add New Bus Route';
  cancelEditBtn.hidden = true;
}

cancelEditBtn.addEventListener('click', resetRouteForm);

routeForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const route = {
    id: document.getElementById('routeId').value.trim().toUpperCase(),
    name: document.getElementById('routeName').value.trim(),
    busNumber: document.getElementById('busNumber').value.trim().toUpperCase(),
    driverName: document.getElementById('driverName').value.trim(),
    driverPhone: document.getElementById('driverPhone').value.trim(),
    capacity: Number(document.getElementById('capacity').value) || 48,
    shift: document.getElementById('shift').value,
    departureTime: document.getElementById('departureTime').value.trim(),
    returnTime: document.getElementById('returnTime').value.trim(),
    status: document.getElementById('status').value,
    delayNote: document.getElementById('delayNote').value.trim(),
    stops: parseStops(document.getElementById('stopsInput').value)
  };

  TransportStore.upsertRoute(route);
  renderRoutesTable();
  resetRouteForm();
  showToast(`Saved route ${route.id}`);
});

// Notices Management
function renderAdminNotices() {
  const notices = TransportStore.getNotices();
  const list = document.getElementById('adminNoticesList');
  if (!notices.length) {
    list.innerHTML = `<div class="empty-state">No announcements published.</div>`;
    return;
  }

  list.innerHTML = notices
    .map(
      (n) => `
    <div class="notice-item ${n.priority === 'high' ? 'priority-high' : n.priority === 'delay' ? 'priority-delay' : ''}">
      <div class="notice-head">
        <strong>${escapeHTML(n.title)}</strong>
        <button type="button" class="btn btn-danger btn-sm delete-notice-btn" data-id="${escapeHTML(n.id)}">Remove</button>
      </div>
      <p style="font-size:0.86rem; color:var(--text-muted); margin-bottom:6px;">${escapeHTML(n.body)}</p>
      <span class="notice-time">${escapeHTML(n.date)} • Priority: ${escapeHTML(n.priority)}</span>
    </div>
  `
    )
    .join('');

  list.querySelectorAll('.delete-notice-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      TransportStore.deleteNotice(btn.dataset.id);
      renderAdminNotices();
      showToast('Announcement removed');
    });
  });
}

document.getElementById('noticeForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const now = new Date();
  const formatted = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  TransportStore.addNotice({
    id: `N-${Date.now()}`,
    title: document.getElementById('noticeTitle').value.trim(),
    priority: document.getElementById('noticePriority').value,
    date: formatted,
    body: document.getElementById('noticeBody').value.trim()
  });
  e.target.reset();
  renderAdminNotices();
  showToast('Announcement published to student portal');
});

// Settings Management
function loadSettingsForm() {
  const s = TransportStore.getSettings();
  document.getElementById('adminCollegeLabel').textContent = s.collegeName;
  document.getElementById('collegeNameInput').value = s.collegeName;
  document.getElementById('officePhoneInput').value = s.transportOfficePhone;
  document.getElementById('emergencyPhoneInput').value = s.emergencyHelpline;
  document.getElementById('officeHoursInput').value = s.officeHours;
  const passEl = document.getElementById('adminNewPasscodeInput');
  if (passEl) passEl.value = sessionStorage.getItem(ADMIN_PASS_SESSION_KEY) || '';
}

document.getElementById('settingsForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const currentPass = sessionStorage.getItem(ADMIN_PASS_SESSION_KEY) || 'rmkadmin2026';
  const newPass = document.getElementById('adminNewPasscodeInput')?.value.trim();
  if (newPass && newPass !== currentPass) {
    const ok = await TransportStore.updatePasscodeCloud(currentPass, newPass);
    if (ok) {
      sessionStorage.setItem(ADMIN_PASS_SESSION_KEY, newPass);
    }
  }
  TransportStore.saveSettings({
    collegeName: document.getElementById('collegeNameInput').value.trim(),
    logoDataUrl: 'assets/logo-crest.png',
    transportOfficePhone: document.getElementById('officePhoneInput').value.trim(),
    emergencyHelpline: document.getElementById('emergencyPhoneInput').value.trim(),
    officeHours: document.getElementById('officeHoursInput').value.trim()
  });
  loadSettingsForm();
  showToast('College settings saved to cloud');
});

document.getElementById('resetDemoBtn').addEventListener('click', () => {
  TransportStore.resetAll();
  renderRoutesTable();
  renderAdminNotices();
  loadSettingsForm();
  showToast('Demo data restored');
});

// Campus Map Editor
let selectedBayId = '';
let selectedBuildingId = '';
let selectedZoneId = '';
let mapEditorMode = 'select'; // 'select' | 'add' | 'addBuilding' | 'addZone' | 'move' | 'swap'
let swapFirstBayId = '';

const adminLineMap = document.getElementById('adminLineMap');
const adminSvgBaysLayer = document.getElementById('adminSvgBaysLayer');
const adminSvgBuildingsLayer = document.getElementById('adminSvgBuildingsLayer');
const adminSvgZonesLayer = document.getElementById('adminSvgZonesLayer');
const mapModeBanner = document.getElementById('mapModeBanner');
const bayEditorForm = document.getElementById('bayEditorForm');
const buildingEditorForm = document.getElementById('buildingEditorForm');
const zoneEditorForm = document.getElementById('zoneEditorForm');
const bayRouteSelect = document.getElementById('bayRouteSelect');
const bayZoneInput = document.getElementById('bayZoneInput');
const bayXInput = document.getElementById('bayXInput');
const bayYInput = document.getElementById('bayYInput');
const saveBayBtn = document.getElementById('saveBayBtn');
const moveBayOnMapBtn = document.getElementById('moveBayOnMapBtn');
const deleteBayBtn = document.getElementById('deleteBayBtn');
const buildingTitleInput = document.getElementById('buildingTitleInput');
const buildingSubInput = document.getElementById('buildingSubInput');
const buildingShapeSelect = document.getElementById('buildingShapeSelect');
const buildingWInput = document.getElementById('buildingWInput');
const buildingHInput = document.getElementById('buildingHInput');
const zoneLabelInput = document.getElementById('zoneLabelInput');
const zoneSubInput = document.getElementById('zoneSubInput');
const zoneKindSelect = document.getElementById('zoneKindSelect');
const zoneXInput = document.getElementById('zoneXInput');
const zoneYInput = document.getElementById('zoneYInput');
const zoneWInput = document.getElementById('zoneWInput');
const zoneHInput = document.getElementById('zoneHInput');
const zoneDashedCheck = document.getElementById('zoneDashedCheck');

function setMapMode(mode, bannerMsg = '') {
  mapEditorMode = mode;
  if (bannerMsg) {
    mapModeBanner.hidden = false;
    mapModeBanner.textContent = bannerMsg;
  } else {
    mapModeBanner.hidden = true;
    mapModeBanner.textContent = '';
  }
  if (adminLineMap) {
    adminLineMap.style.cursor =
      mode === 'add' || mode === 'addBuilding' || mode === 'addZone' || mode === 'move' ? 'crosshair' : 'default';
  }
}

function populateBayRouteOptions(selectedRouteId = '') {
  const routes = TransportStore.getRoutes();
  bayRouteSelect.innerHTML =
    `<option value="">Empty / Extra Bay (Ex)</option>` +
    routes
      .map((r) => `<option value="${escapeHTML(r.id)}">Bus ${escapeHTML(r.id)} — ${escapeHTML(r.name)}</option>`)
      .join('');
  bayRouteSelect.value = selectedRouteId;
}

function selectBayForEdit(bayId) {
  selectedBayId = bayId;
  selectedBuildingId = '';
  selectedZoneId = '';
  bayEditorForm.hidden = false;
  buildingEditorForm.hidden = true;
  zoneEditorForm.hidden = true;
  const bay = TransportStore.getMapBays().find((b) => b.bayId === bayId);
  if (!bay) return;

  document.getElementById('editBayId').value = bay.bayId;
  populateBayRouteOptions(bay.routeId || '');
  bayRouteSelect.disabled = false;
  bayZoneInput.disabled = false;
  bayZoneInput.value = bay.zone || '';
  bayXInput.disabled = false;
  bayXInput.value = bay.x;
  bayYInput.disabled = false;
  bayYInput.value = bay.y;
  saveBayBtn.disabled = false;
  moveBayOnMapBtn.disabled = false;
  deleteBayBtn.disabled = false;
  renderAdminMap();
}

function selectBuildingForEdit(buildingId) {
  selectedBuildingId = buildingId;
  selectedBayId = '';
  selectedZoneId = '';
  bayEditorForm.hidden = true;
  buildingEditorForm.hidden = false;
  zoneEditorForm.hidden = true;
  const b = TransportStore.getMapBuildings().find((item) => item.buildingId === buildingId);
  if (!b) return;
  document.getElementById('editBuildingId').value = b.buildingId;
  buildingTitleInput.value = b.title || '';
  buildingSubInput.value = b.subtitle || '';
  if (buildingShapeSelect) buildingShapeSelect.value = b.shape || 'rect';
  buildingWInput.value = b.w;
  buildingHInput.value = b.h;
  renderAdminMap();
}

function selectZoneForEdit(zoneId) {
  selectedZoneId = zoneId;
  selectedBayId = '';
  selectedBuildingId = '';
  bayEditorForm.hidden = true;
  buildingEditorForm.hidden = true;
  zoneEditorForm.hidden = false;
  const z = TransportStore.getMapZones().find((item) => item.zoneId === zoneId);
  if (!z) return;
  document.getElementById('editZoneId').value = z.zoneId;
  zoneLabelInput.value = z.label || '';
  zoneSubInput.value = z.sublabel || '';
  zoneKindSelect.value = z.kind || 'parking';
  if (zoneXInput) zoneXInput.value = z.x;
  if (zoneYInput) zoneYInput.value = z.y;
  zoneWInput.value = z.w;
  zoneHInput.value = z.h;
  zoneDashedCheck.checked = Boolean(z.dashed);
  renderAdminMap();
}

function clearBayEditorForm() {
  selectedBayId = '';
  selectedBuildingId = '';
  selectedZoneId = '';
  bayEditorForm.hidden = false;
  buildingEditorForm.hidden = true;
  zoneEditorForm.hidden = true;
  document.getElementById('editBayId').value = '';
  bayRouteSelect.innerHTML = `<option value="">Select a bay on the map first...</option>`;
  bayRouteSelect.disabled = true;
  bayZoneInput.value = '';
  bayZoneInput.disabled = true;
  bayXInput.value = '';
  bayXInput.disabled = true;
  bayYInput.value = '';
  bayYInput.disabled = true;
  saveBayBtn.disabled = true;
  moveBayOnMapBtn.disabled = true;
  deleteBayBtn.disabled = true;
}

let dragState = null;

function toSvgPoint(evt) {
  const rect = adminLineMap.getBoundingClientRect();
  return {
    x: ((evt.clientX - rect.left) / rect.width) * 1100,
    y: ((evt.clientY - rect.top) / rect.height) * 860
  };
}

function renderAdminBuildingShape(b, isHighlighted) {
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

  const resizeHandle = isHighlighted
    ? `<rect class="svg-resize-handle" data-resize-kind="building" data-resize-id="${escapeHTML(b.buildingId)}" x="${x + w - 7}" y="${y + h - 7}" width="14" height="14" />`
    : '';

  return `
    <g class="svg-building${isHighlighted ? ' highlighted' : ''}" data-building-id="${escapeHTML(b.buildingId)}">
      ${shapeMarkup}
      <text x="${cx}" y="${subtitle ? cy - 4 : cy + 4}" class="svg-building-title">${escapeHTML(title)}</text>
      ${subtitle ? `<text x="${cx}" y="${cy + 14}" class="svg-building-sub">${escapeHTML(subtitle)}</text>` : ''}
      ${resizeHandle}
    </g>
  `;
}

function renderAdminBuildings() {
  if (!adminSvgBuildingsLayer) return;
  const buildings = TransportStore.getMapBuildings();
  adminSvgBuildingsLayer.innerHTML = buildings
    .map((b) => renderAdminBuildingShape(b, b.buildingId === selectedBuildingId))
    .join('');

  adminSvgBuildingsLayer.querySelectorAll('.svg-building').forEach((g) => {
    g.addEventListener('pointerdown', (e) => {
      if (mapEditorMode !== 'select') return;
      e.stopPropagation();
      const buildingId = g.dataset.buildingId;
      const b = TransportStore.getMapBuildings().find((item) => item.buildingId === buildingId);
      if (!b) return;
      const pt = toSvgPoint(e);
      dragState = {
        kind: 'building',
        id: buildingId,
        g,
        rectEl: g.querySelector('rect'),
        titleEl: g.querySelector('.svg-building-title'),
        subEl: g.querySelector('.svg-building-sub'),
        w: b.w,
        h: b.h,
        hasSub: Boolean(b.subtitle),
        offsetX: pt.x - b.x,
        offsetY: pt.y - b.y,
        startX: pt.x,
        startY: pt.y,
        moved: false,
        x: b.x,
        y: b.y
      };
      g.classList.add('dragging');
      if (g.setPointerCapture) {
        try { g.setPointerCapture(e.pointerId); } catch {}
      }
    });

    g.addEventListener('click', (e) => {
      e.stopPropagation();
      if (dragState?.moved) return;
      selectBuildingForEdit(g.dataset.buildingId);
    });
  });
}

function renderAdminZones() {
  if (!adminSvgZonesLayer) return;
  const zones = TransportStore.getMapZones();
  adminSvgZonesLayer.innerHTML = zones
    .map((z) => {
      const fill = z.kind === 'park' ? '#dcfce7' : z.kind === 'dark' ? '#064e3b' : '#f8fafc';
      const stroke = z.kind === 'park' ? '#16a34a' : z.kind === 'dark' ? '#022c22' : '#64748b';
      const dash = z.dashed ? 'stroke-dasharray="6 4"' : '';
      const rx = z.kind === 'park' ? 12 : 8;
      const cx = z.x + z.w / 2;
      const cy = z.y + z.h / 2;
      const isSel = z.zoneId === selectedZoneId;
      const cls = isSel ? 'svg-zone highlighted' : 'svg-zone';
      const resizeHandle = isSel
        ? `<rect class="svg-resize-handle" data-resize-kind="zone" data-resize-id="${escapeHTML(z.zoneId)}" x="${z.x + z.w - 7}" y="${z.y + z.h - 7}" width="14" height="14" />`
        : '';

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
        <g class="${cls}" data-zone-id="${escapeHTML(z.zoneId)}">
          <rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="2" ${dash} />
          ${labelSVG}
          ${resizeHandle}
        </g>
      `;
    })
    .join('');

  adminSvgZonesLayer.querySelectorAll('.svg-zone').forEach((g) => {
    g.addEventListener('pointerdown', (e) => {
      if (mapEditorMode !== 'select') return;
      if (e.target.classList.contains('svg-resize-handle')) return;
      e.stopPropagation();
      const zoneId = g.dataset.zoneId;
      const z = TransportStore.getMapZones().find((item) => item.zoneId === zoneId);
      if (!z) return;
      const pt = toSvgPoint(e);
      dragState = {
        kind: 'zone',
        id: zoneId,
        g,
        rectEl: g.querySelector('rect'),
        w: z.w,
        h: z.h,
        offsetX: pt.x - z.x,
        offsetY: pt.y - z.y,
        startX: pt.x,
        startY: pt.y,
        moved: false,
        x: z.x,
        y: z.y
      };
      g.classList.add('dragging');
      if (g.setPointerCapture) {
        try { g.setPointerCapture(e.pointerId); } catch {}
      }
    });

    g.addEventListener('click', (e) => {
      e.stopPropagation();
      if (dragState?.moved) return;
      selectZoneForEdit(g.dataset.zoneId);
    });
  });
}

function renderAdminMap() {
  renderAdminZones();
  renderAdminBuildings();
  if (!adminSvgBaysLayer) return;
  const bays = TransportStore.getMapBays();
  adminSvgBaysLayer.innerHTML = bays
    .map((bay) => {
      const isEmpty = !bay.routeId;
      const isSelected = bay.bayId === selectedBayId || bay.bayId === swapFirstBayId;
      const cls = isSelected
        ? 'svg-bay highlighted'
        : isEmpty
        ? 'svg-bay spare'
        : 'svg-bay';
      const cx = bay.x + bay.w / 2;
      const cy = bay.y + bay.h / 2;
      return `
        <g class="${cls}" data-bay-id="${escapeHTML(bay.bayId)}">
          <rect x="${bay.x}" y="${bay.y}" width="${bay.w}" height="${bay.h}" />
          <text x="${cx}" y="${cy}">${escapeHTML(bay.routeId || 'Ex')}</text>
        </g>
      `;
    })
    .join('');

  adminSvgBaysLayer.querySelectorAll('.svg-bay').forEach((g) => {
    g.addEventListener('pointerdown', (e) => {
      if (mapEditorMode !== 'select') return;
      e.stopPropagation();
      const bayId = g.dataset.bayId;
      const bay = TransportStore.getMapBays().find((b) => b.bayId === bayId);
      if (!bay) return;
      const pt = toSvgPoint(e);
      dragState = {
        bayId,
        g,
        rectEl: g.querySelector('rect'),
        textEl: g.querySelector('text'),
        w: bay.w,
        h: bay.h,
        offsetX: pt.x - bay.x,
        offsetY: pt.y - bay.y,
        startX: pt.x,
        startY: pt.y,
        moved: false,
        x: bay.x,
        y: bay.y
      };
      g.classList.add('dragging');
      if (g.setPointerCapture) {
        try { g.setPointerCapture(e.pointerId); } catch {}
      }
    });

    g.addEventListener('click', (e) => {
      e.stopPropagation();
      if (dragState?.moved) return;
      const clickedBayId = g.dataset.bayId;
      if (mapEditorMode === 'swap') {
        if (!swapFirstBayId) {
          swapFirstBayId = clickedBayId;
          setMapMode('swap', 'Now click the SECOND bus bay to swap positions with.');
          renderAdminMap();
        } else if (swapFirstBayId !== clickedBayId) {
          const baysList = TransportStore.getMapBays();
          const a = baysList.find((b) => b.bayId === swapFirstBayId);
          const b = baysList.find((b) => b.bayId === clickedBayId);
          if (a && b) {
            const temp = a.routeId;
            a.routeId = b.routeId;
            b.routeId = temp;
            TransportStore.saveMapBays(baysList);
            showToast(`Swapped Bus ${a.routeId || 'Ex'} and Bus ${b.routeId || 'Ex'}`);
          }
          swapFirstBayId = '';
          setMapMode('select');
          renderAdminMap();
          if (selectedBayId) selectBayForEdit(selectedBayId);
        }
        return;
      }
      selectBayForEdit(clickedBayId);
    });
  });

  adminLineMap.querySelectorAll('.svg-resize-handle').forEach((handle) => {
    handle.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      const kind = handle.dataset.resizeKind;
      const id = handle.dataset.resizeId;
      const item =
        kind === 'zone'
          ? TransportStore.getMapZones().find((z) => z.zoneId === id)
          : TransportStore.getMapBuildings().find((b) => b.buildingId === id);
      if (!item) return;
      const pt = toSvgPoint(e);
      const parentG = handle.closest('g');
      dragState = {
        kind: `resize-${kind}`,
        id,
        g: parentG,
        rectEl: parentG.querySelector('rect'),
        handleEl: handle,
        startX: pt.x,
        startY: pt.y,
        origX: item.x,
        origY: item.y,
        origW: item.w,
        origH: item.h,
        w: item.w,
        h: item.h,
        moved: false
      };
      if (handle.setPointerCapture) {
        try { handle.setPointerCapture(e.pointerId); } catch {}
      }
    });
  });
}

window.addEventListener('pointermove', (e) => {
  if (!dragState) return;
  const pt = toSvgPoint(e);
  if (Math.hypot(pt.x - dragState.startX, pt.y - dragState.startY) > 3) {
    dragState.moved = true;
  }
  const newX = Math.round(Math.max(10, Math.min(1090 - dragState.w, pt.x - dragState.offsetX)));
  const newY = Math.round(Math.max(10, Math.min(850 - dragState.h, pt.y - dragState.offsetY)));
  if (dragState.kind === 'resize-zone' || dragState.kind === 'resize-building') {
    const newW = Math.round(Math.max(32, Math.min(1050 - dragState.origX, dragState.origW + (pt.x - dragState.startX))));
    const newH = Math.round(Math.max(24, Math.min(840 - dragState.origY, dragState.origH + (pt.y - dragState.startY))));
    dragState.w = newW;
    dragState.h = newH;
    dragState.rectEl?.setAttribute('width', newW);
    dragState.rectEl?.setAttribute('height', newH);
    dragState.handleEl?.setAttribute('x', dragState.origX + newW - 7);
    dragState.handleEl?.setAttribute('y', dragState.origY + newH - 7);
    if (dragState.kind === 'resize-zone') {
      zoneWInput.value = newW;
      zoneHInput.value = newH;
    } else {
      buildingWInput.value = newW;
      buildingHInput.value = newH;
    }
    return;
  }
  dragState.x = newX;
  dragState.y = newY;
  dragState.rectEl.setAttribute('x', newX);
  dragState.rectEl.setAttribute('y', newY);
  if (dragState.kind === 'building') {
    const cx = newX + dragState.w / 2;
    const cy = newY + dragState.h / 2;
    dragState.titleEl?.setAttribute('x', cx);
    dragState.titleEl?.setAttribute('y', dragState.hasSub ? cy - 6 : cy + 4);
    dragState.subEl?.setAttribute('x', cx);
    dragState.subEl?.setAttribute('y', cy + 16);
  } else if (dragState.kind === 'zone') {
    // rect already moved; labels re-center on pointerup
  } else {
    dragState.textEl.setAttribute('x', newX + dragState.w / 2);
    dragState.textEl.setAttribute('y', newY + dragState.h / 2);
    if (selectedBayId === dragState.bayId) {
      bayXInput.value = newX;
      bayYInput.value = newY;
    }
  }
});

window.addEventListener('pointerup', () => {
  if (!dragState) return;
  const finished = dragState;
  dragState = null;
  finished.g.classList.remove('dragging');
  if (finished.moved) {
    if (finished.kind === 'resize-zone') {
      const list = TransportStore.getMapZones();
      const z = list.find((item) => item.zoneId === finished.id);
      if (z) {
        z.w = finished.w;
        z.h = finished.h;
        TransportStore.saveMapZones(list);
        selectZoneForEdit(z.zoneId);
        showToast(`Resized ${z.label || 'Square'} to ${z.w}×${z.h}`);
      }
      return;
    }
    if (finished.kind === 'resize-building') {
      const list = TransportStore.getMapBuildings();
      const b = list.find((item) => item.buildingId === finished.id);
      if (b) {
        b.w = finished.w;
        b.h = finished.h;
        TransportStore.saveMapBuildings(list);
        selectBuildingForEdit(b.buildingId);
        showToast(`Resized ${b.title} to ${b.w}×${b.h}`);
      }
      return;
    }
    if (finished.kind === 'building') {
      const list = TransportStore.getMapBuildings();
      const b = list.find((item) => item.buildingId === finished.id);
      if (b) {
        b.x = finished.x;
        b.y = finished.y;
        TransportStore.saveMapBuildings(list);
        selectBuildingForEdit(b.buildingId);
        showToast(`Moved ${b.title} to (${b.x}, ${b.y})`);
      }
    } else if (finished.kind === 'zone') {
      const list = TransportStore.getMapZones();
      const z = list.find((item) => item.zoneId === finished.id);
      if (z) {
        z.x = finished.x;
        z.y = finished.y;
        TransportStore.saveMapZones(list);
        selectZoneForEdit(z.zoneId);
        showToast(`Moved ${z.label || 'Square'} to (${z.x}, ${z.y})`);
      }
    } else {
      const bays = TransportStore.getMapBays();
      const bay = bays.find((b) => b.bayId === finished.bayId);
      if (bay) {
        bay.x = finished.x;
        bay.y = finished.y;
        TransportStore.saveMapBays(bays);
        selectBayForEdit(bay.bayId);
        showToast(`Moved ${bay.routeId ? `Bus ${bay.routeId}` : 'Bay'} to (${bay.x}, ${bay.y})`);
      }
    }
  }
});

function getSvgCoords(evt) {
  const rect = adminLineMap.getBoundingClientRect();
  const x = Math.round(((evt.clientX - rect.left) / rect.width) * 1100);
  const y = Math.round(((evt.clientY - rect.top) / rect.height) * 860);
  return {
    x: Math.max(10, Math.min(1030, x - 28)),
    y: Math.max(10, Math.min(820, y - 16))
  };
}

document.querySelectorAll('.map-zoom-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (adminLineMap) {
      adminLineMap.style.width = btn.dataset.zoom;
    }
  });
});

adminLineMap?.addEventListener('click', (evt) => {
  if (mapEditorMode === 'add') {
    const { x, y } = getSvgCoords(evt);
    const bays = TransportStore.getMapBays();
    const newBay = {
      bayId: `B-${Date.now()}`,
      routeId: '',
      zone: 'Custom Campus Bay',
      x,
      y,
      w: 56,
      h: 32
    };
    bays.push(newBay);
    TransportStore.saveMapBays(bays);
    setMapMode('select');
    selectBayForEdit(newBay.bayId);
    showToast('Added new bus bay! Assign a bus route on the left.');
  } else if (mapEditorMode === 'addBuilding') {
    const { x, y } = getSvgCoords(evt);
    const buildings = TransportStore.getMapBuildings();
    const newBuilding = {
      buildingId: `BLD-${Date.now()}`,
      title: 'NEW BUILDING',
      subtitle: 'Custom Campus Block',
      x: Math.max(10, Math.min(880, x - 60)),
      y: Math.max(10, Math.min(740, y - 35)),
      w: 180,
      h: 96
    };
    buildings.push(newBuilding);
    TransportStore.saveMapBuildings(buildings);
    setMapMode('select');
    selectBuildingForEdit(newBuilding.buildingId);
    showToast('Added new building! Edit its text above.');
  } else if (mapEditorMode === 'addZone') {
    const { x, y } = getSvgCoords(evt);
    const zones = TransportStore.getMapZones();
    const newZone = {
      zoneId: `Z-${Date.now()}`,
      label: 'NEW PARKING ZONE',
      sublabel: '',
      kind: 'parking',
      x: Math.max(10, Math.min(860, x - 80)),
      y: Math.max(10, Math.min(720, y - 50)),
      w: 200,
      h: 120,
      dashed: true,
      labelPos: 'bottom'
    };
    zones.push(newZone);
    TransportStore.saveMapZones(zones);
    setMapMode('select');
    selectZoneForEdit(newZone.zoneId);
    showToast('Added new square! Edit its label and size above.');
  } else if (mapEditorMode === 'move' && selectedBayId) {
    const { x, y } = getSvgCoords(evt);
    const bays = TransportStore.getMapBays();
    const bay = bays.find((b) => b.bayId === selectedBayId);
    if (bay) {
      bay.x = x;
      bay.y = y;
      TransportStore.saveMapBays(bays);
      setMapMode('select');
      selectBayForEdit(bay.bayId);
      showToast('Bus bay moved to new position');
    }
  }
});

document.getElementById('addBayModeBtn')?.addEventListener('click', () => {
  swapFirstBayId = '';
  setMapMode('add', 'Click anywhere on the campus map to place a new bus bay.');
});

document.getElementById('addBuildingModeBtn')?.addEventListener('click', () => {
  swapFirstBayId = '';
  setMapMode('addBuilding', 'Click anywhere on the campus map to place a new building.');
});

document.getElementById('addZoneModeBtn')?.addEventListener('click', () => {
  swapFirstBayId = '';
  setMapMode('addZone', 'Click anywhere on the campus map to place a new square / zone.');
});

document.getElementById('swapBayModeBtn')?.addEventListener('click', () => {
  swapFirstBayId = '';
  setMapMode('swap', 'Click the FIRST bus bay you want to swap.');
});

moveBayOnMapBtn?.addEventListener('click', () => {
  if (!selectedBayId) return;
  setMapMode('move', 'Click anywhere on the map to move the selected bus bay.');
});

document.getElementById('bayEditorForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!selectedBayId) return;
  const bays = TransportStore.getMapBays();
  const bay = bays.find((b) => b.bayId === selectedBayId);
  if (!bay) return;
  bay.routeId = bayRouteSelect.value;
  bay.zone = bayZoneInput.value.trim() || 'Campus Bay';
  bay.x = Number(bayXInput.value) || bay.x;
  bay.y = Number(bayYInput.value) || bay.y;
  TransportStore.saveMapBays(bays);
  renderAdminMap();
  showToast(`Saved bay (${bay.routeId || 'Ex'})`);
});

deleteBayBtn?.addEventListener('click', () => {
  if (!selectedBayId) return;
  const bays = TransportStore.getMapBays().filter((b) => b.bayId !== selectedBayId);
  TransportStore.saveMapBays(bays);
  clearBayEditorForm();
  renderAdminMap();
  showToast('Bus bay removed from map');
});

document.getElementById('resetMapBtn')?.addEventListener('click', () => {
  TransportStore.resetMapBays();
  TransportStore.resetMapBuildings();
  TransportStore.resetMapZones();
  clearBayEditorForm();
  setMapMode('select');
  renderAdminMap();
  showToast('Campus map layout reset to default');
});

zoneEditorForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!selectedZoneId) return;
  const list = TransportStore.getMapZones();
  const z = list.find((item) => item.zoneId === selectedZoneId);
  if (!z) return;
  z.label = zoneLabelInput.value.trim();
  z.sublabel = zoneSubInput.value.trim();
  z.kind = zoneKindSelect.value;
  if (zoneXInput) z.x = Math.max(10, Math.min(1050, Number(zoneXInput.value) || z.x));
  if (zoneYInput) z.y = Math.max(10, Math.min(820, Number(zoneYInput.value) || z.y));
  z.w = Math.max(24, Math.min(1000, Number(zoneWInput.value) || z.w));
  z.h = Math.max(24, Math.min(600, Number(zoneHInput.value) || z.h));
  z.dashed = zoneDashedCheck.checked;
  TransportStore.saveMapZones(list);
  renderAdminMap();
  showToast(`Saved square "${z.label || 'Zone'}"`);
});

document.getElementById('deleteZoneBtn')?.addEventListener('click', () => {
  if (!selectedZoneId) return;
  const list = TransportStore.getMapZones().filter((item) => item.zoneId !== selectedZoneId);
  TransportStore.saveMapZones(list);
  clearBayEditorForm();
  renderAdminMap();
  showToast('Square removed from map');
});

buildingEditorForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!selectedBuildingId) return;
  const list = TransportStore.getMapBuildings();
  const b = list.find((item) => item.buildingId === selectedBuildingId);
  if (!b) return;
  b.title = buildingTitleInput.value.trim() || 'BUILDING';
  b.subtitle = buildingSubInput.value.trim();
  if (buildingShapeSelect) b.shape = buildingShapeSelect.value;
  b.w = Math.max(80, Math.min(500, Number(buildingWInput.value) || b.w));
  b.h = Math.max(50, Math.min(400, Number(buildingHInput.value) || b.h));
  TransportStore.saveMapBuildings(list);
  renderAdminMap();
  showToast(`Saved building "${b.title}"`);
});

document.getElementById('deleteBuildingBtn')?.addEventListener('click', () => {
  if (!selectedBuildingId) return;
  const list = TransportStore.getMapBuildings().filter((item) => item.buildingId !== selectedBuildingId);
  TransportStore.saveMapBuildings(list);
  clearBayEditorForm();
  renderAdminMap();
  showToast('Building removed from map');
});

// Init
renderRoutesTable();
renderAdminNotices();
loadSettingsForm();
renderAdminMap();
updateAdminAuthUI();
