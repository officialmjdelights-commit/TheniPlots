// import * as THREE from 'three';
// import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/+esm';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js/+esm';
import { createRealism } from './realism.js';                            // NEW: realistic road + garden

const COLORS = {
    plot: 0xf3f5f7, hover: 0x93c5fd, selected: 0x2563eb, Booked: 0xfcd34d, Sold: 0xfca5a5,
    road: 0xf59e0b, existing: 0xfde047, park: 0x22c55e, utility: 0xcbd5e1
};
const PLOT_H = 3, SELECT_SCALE = 2.2;
const CX = 245, CY = 255;               // layout centre in drawing units

const container = document.getElementById('viewport');
const tooltip = document.getElementById('tooltip');
const panel = document.getElementById('details');

const WHATSAPP_NO = panel?.dataset?.whatsapp;

// if (!WHATSAPP_NO) {
//     console.warn('WhatsApp number not set in #details[data-whatsapp]'); 
// }


const scene = new THREE.Scene();
scene.background = new THREE.Color(0xffffff);
const camera = new THREE.PerspectiveCamera(45, 1, 1, 3000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI / 2.05;
controls.minDistance = 60; controls.maxDistance = 900;

scene.add(new THREE.AmbientLight(0xffffff, 0.75));
const sun = new THREE.DirectionalLight(0xffffff, 0.8);
sun.position.set(150, 300, 120);
scene.add(sun);

const VIEWS = {
    '3d': { pos: new THREE.Vector3(0, 300, 330) },
    'top': { pos: new THREE.Vector3(0, 560, 1) }
};
let camTarget = null;
camera.position.copy(VIEWS['3d'].pos);

const toVec = p => new THREE.Vector2(p[0] - CX, -(p[1] - CY));   // drawing (x,y-down) -> shape (x,y-up)

function extrude(points, depth, color, edge = 0x555555) {
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(toVec)), { depth, bevelEnabled: false });
    const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color }));
    mesh.rotation.x = -Math.PI / 2;                                   // shape Y(up) -> world -Z, depth -> +Y
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: edge })));
    scene.add(mesh);
    return mesh;
}
function bbox(points) {
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    return {
        x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2,
        w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys)
    };
}

const real = createRealism(THREE, scene, { CX, CY, bbox, extrude }); // NEW (must come after extrude/bbox)
const clock = new THREE.Clock();                                      // NEW

function label(text, points, y, color = '#000000', maxSize = 14) { //#dc2626
    const b = bbox(points);
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = color; g.font = 'bold 72px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 64, 68);
    const size = Math.min(Math.min(b.w, b.h) * 0.95, maxSize);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(b.x - CX, y, b.y - CY);
    scene.add(m);
    return m;
}
function textLabel(text, points, color, size) {          // roads / parks, long text
    const b = bbox(points);
    const c = document.createElement('canvas'); c.width = 512; c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = color; g.font = 'bold 34px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 256, 34);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size / 8),
        new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    if (b.h > b.w) m.rotation.z = Math.PI / 2;
    m.position.set(b.x - CX, 0.9, b.y - CY);
    scene.add(m);
}

/* ---------- build scene ---------- */
const plots = new Map();          // plotNo -> { mesh, label, data, baseColor }
const pickables = [];
let hovered = null, selected = null;

async function build() {
    const layout = await (await fetch('/api/layout')).json(); //0xe9edf1

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 520), new THREE.MeshBasicMaterial({ color: 0xf1f5f0 })); //new THREE.MeshLambertMaterial({ color: 0xf8fafc }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.2; scene.add(ground);

    layout.roads.forEach(r => { extrude(r.points, 0.6, COLORS.road, 0xb45309); textLabel(r.name.toUpperCase(), r.points, '#111', Math.min(bbox(r.points).w, bbox(r.points).h > bbox(r.points).w ? bbox(r.points).h : bbox(r.points).w) * 0.5); });

    // CHANGED: existing road -> real asphalt road with lane markings, street lamps and moving cars
    layout.existingRoads.forEach(r => real.road(r.points));

    layout.utilities.forEach(u => { extrude(u.points, 2, COLORS.utility); label(u.name, u.points, 2.4, '#111', 10); });

    // CHANGED: parks -> real garden (lawn, paths, fountain, trees, hedge, benches, lamps, flowers)
    layout.parks.forEach(p => {
        real.garden(p.points);
        textLabel(p.name.toUpperCase(), p.points, '#14532d', 40);
    });

    const bl = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(
        layout.boundary.map(p => new THREE.Vector3(p[0] - CX, 1, p[1] - CY))),
        new THREE.LineBasicMaterial({ color: 0xef4444 }));
    scene.add(bl);

    layout.plots.forEach(p => {
        const base = COLORS[p.status] ?? COLORS.plot;
        const mesh = extrude(p.points, PLOT_H, base);
        mesh.userData.plotNo = p.plotNo;
        const lbl = label(String(p.plotNo), p.points, PLOT_H + 0.3);
        plots.set(p.plotNo, { mesh, lbl, data: p, baseColor: base });
        pickables.push(mesh);
    });
}

/* ---------- interaction ---------- */
function setColor(no, color) { plots.get(no)?.mesh.material.color.setHex(color); }
function refresh(no) {
    const e = plots.get(no); if (!e) return;
    const sel = selected === no;
    e.mesh.material.color.setHex(sel ? COLORS.selected : hovered === no ? COLORS.hover : e.baseColor);
    e.mesh.scale.z = sel ? SELECT_SCALE : 1;
    e.lbl.position.y = (sel ? PLOT_H * SELECT_SCALE : PLOT_H) + 0.3;
}

async function selectPlot(no) {
    const prev = selected; selected = no;
    if (prev) refresh(prev);
    if (no == null) { panel.hidden = true; markRow(null); return; }
    refresh(no); markRow(no);
    let d;
    try { d = await (await fetch(`/api/plots/${no}`)).json(); } catch { d = plots.get(no).data; }
    document.getElementById('d-no').textContent = d.plotNo;
    document.getElementById('d-sft').textContent = d.areaSqFt.toLocaleString('en-IN', { minimumFractionDigits: 2 });
    document.getElementById('d-cent').textContent = d.areaCent.toFixed(2);
    document.getElementById('d-sqm').textContent = d.areaSqM.toFixed(2);
    document.getElementById('d-sqyd').textContent = d.areaSqYd.toFixed(2);
    document.getElementById('d-facing').textContent = d.facing || '-';
    const st = document.getElementById('d-status'); st.textContent = d.status; st.className = 'badge ' + d.status;

    const message =
        `Hello, I am interested in your property.\n\n` +
        `Plot Number: ${d.plotNo}\n` +
        `Area Sq.Ft: ${d.areaSqFt.toFixed(2)} sq.ft \n` +
        `Area Cent: ${d.areaCent.toFixed(2)} cent \n` +
        `Please share more details about this plot.`;

    const whatsappUrl =
        `https://wa.me/${WHATSAPP_NO}?text=${encodeURIComponent(message)}`;

    document.getElementById('d-whatsapp').href = whatsappUrl;

    // window.open(whatsappUrl, "_blank");

    panel.hidden = false;
}
function markRow(no) {
    document.querySelectorAll('.plot-table tr.active').forEach(r => r.classList.remove('active'));
    if (no == null) return;
    const row = document.querySelector(`.plot-table tr[data-plot="${no}"]`);
    row?.classList.add('active'); row?.scrollIntoView({ block: 'nearest' });
}

const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
function pick(ev) {
    const r = renderer.domElement.getBoundingClientRect();
    ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    return ray.intersectObjects(pickables, false)[0]?.object.userData.plotNo ?? null;
}

let down = null;
renderer.domElement.addEventListener('pointerdown', e => down = { x: e.clientX, y: e.clientY });
renderer.domElement.addEventListener('pointerup', e => {
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 5) selectPlot(pick(e));   // click, not drag
    down = null;
});
renderer.domElement.addEventListener('pointermove', e => {
    if (e.buttons) return;
    const no = pick(e), prev = hovered; hovered = no;
    if (prev !== no) { if (prev) refresh(prev); if (no) refresh(no); }
    renderer.domElement.style.cursor = no ? 'pointer' : 'default';
    if (no) {
        const d = plots.get(no).data, r = container.getBoundingClientRect();
        tooltip.textContent = `Plot ${no} · ${d.areaSqFt.toFixed(2)} sft · ${d.areaCent.toFixed(2)} cent`;
        tooltip.style.left = (e.clientX - r.left + 14) + 'px'; tooltip.style.top = (e.clientY - r.top + 14) + 'px';
        tooltip.hidden = false;
    } else tooltip.hidden = true;
});
renderer.domElement.addEventListener('pointerleave', () => { tooltip.hidden = true; });

document.querySelectorAll('.plot-table tr[data-plot]').forEach(r =>
    r.addEventListener('click', () => selectPlot(+r.dataset.plot)));
document.getElementById('closeDetails').addEventListener('click', () => selectPlot(null));

document.querySelectorAll('.toolbar button').forEach(b => b.addEventListener('click', () => {
    const v = b.dataset.view === 'reset' ? '3d' : b.dataset.view;
    document.querySelectorAll('.toolbar button').forEach(x => x.classList.toggle('active', x.dataset.view === v));
    camTarget = VIEWS[v].pos.clone(); controls.target.set(0, 0, 0);
    if (b.dataset.view === 'reset') selectPlot(null);
}));

/* ---------- loop / resize ---------- */
function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.position.z = camera.position.z; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(container);
resize();

(function loop() {
    requestAnimationFrame(loop);
    if (camTarget) { camera.position.lerp(camTarget, 0.08); if (camera.position.distanceTo(camTarget) < 0.5) camTarget = null; }
    real.update(Math.min(clock.getDelta(), 0.05), clock.elapsedTime);   // NEW: cars drive, trees sway
    controls.update();
    renderer.render(scene, camera);
})();

build();
