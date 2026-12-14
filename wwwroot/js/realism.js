// realism.js - realistic road (markings, cars, street lamps) and garden (lawn, paths, trees, fountain, benches, flowers)
export function createRealism(THREE, scene, { CX, CY, bbox, extrude }) {
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;   // stable "random" so the layout never changes on reload
    const rr = (a, b) => a + (b - a) * rnd();
    const mat = c => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
    const box = (w, h, d, c, x, y, z, parent) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));
        m.position.set(x, y, z); parent.add(m); return m;
    };
    const cars = [], sways = [];

    /* ---------------- CARS ---------------- */
    const CAR_COLORS = [0xdc2626, 0x2563eb, 0xf8fafc, 0x111827, 0xf59e0b, 0x94a3b8, 0x16a34a];
    const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 12); wheelGeo.rotateX(Math.PI / 2);
    const wheelMat = mat(0x111111), glassMat = mat(0x7dd3fc);
    const headMat = new THREE.MeshBasicMaterial({ color: 0xfff7b0 }), tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

    function makeCar(color) {                       // car faces +X
        const g = new THREE.Group();
        box(4.4, 0.8, 1.9, color, 0, 0.8, 0, g);                       // body
        box(2.3, 0.65, 1.75, 0x7dd3fc, -0.2, 1.52, 0, g);              // glass cabin
        box(2.1, 0.1, 1.8, color, -0.2, 1.9, 0, g);                    // roof
        [[1.4, .95], [1.4, -.95], [-1.4, .95], [-1.4, -.95]].forEach(([x, z]) => {
            const w = new THREE.Mesh(wheelGeo, wheelMat); w.position.set(x, 0.42, z); g.add(w);
        });
        [[.6], [-.6]].forEach(([z]) => {
            const h = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.25, 0.4), headMat); h.position.set(2.2, 0.95, z); g.add(h);
            const t = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.25, 0.4), tailMat); t.position.set(-2.2, 0.95, z); g.add(t);
        });
        return g;
    }

    /* ---------------- ROAD ---------------- */
    function roadTexture(L, W) {
        const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
        const g = c.getContext('2d');
        for (let i = 0; i < 900; i++) {                                  // asphalt grain
            g.fillStyle = `rgba(${rnd() > .5 ? '255,255,255' : '0,0,0'},${rr(.03, .09)})`;
            g.fillRect(rnd() * 1024, rnd() * 128, 2, 2);
        }
        g.fillStyle = '#f8fafc'; g.fillRect(0, 7, 1024, 4); g.fillRect(0, 117, 1024, 4);       // edge lines
        g.fillStyle = '#facc15'; g.fillRect(0, 62, 512, 4);                                      // dashed centre line
        const t = new THREE.CanvasTexture(c);
        t.wrapS = THREE.RepeatWrapping; t.repeat.set(L / 40, 1); t.anisotropy = 8;
        return t;
    }

    function road(points) {
        extrude(points, 0.6, 0x3b3f45, 0x1f2328);                        // asphalt body (keeps exact polygon)
        const cx = points.reduce((s, p) => s + p[0], 0) / points.length;
        const cy = points.reduce((s, p) => s + p[1], 0) / points.length;
        let sxx = 0, syy = 0, sxy = 0;                                   // principal axis of the strip
        points.forEach(p => { const dx = p[0] - cx, dy = p[1] - cy; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; });
        const a = 0.5 * Math.atan2(2 * sxy, sxx - syy), ux = Math.cos(a), uy = Math.sin(a);
        let s0 = 1e9, s1 = -1e9, t0 = 1e9, t1 = -1e9;
        points.forEach(p => {
            const s = (p[0] - cx) * ux + (p[1] - cy) * uy, t = -(p[0] - cx) * uy + (p[1] - cy) * ux;
            s0 = Math.min(s0, s); s1 = Math.max(s1, s); t0 = Math.min(t0, t); t1 = Math.max(t1, t);
        });
        const L = s1 - s0 - 4, W = t1 - t0, sm = (s0 + s1) / 2, tm = (t0 + t1) / 2;
        const grp = new THREE.Group();
        grp.position.set(cx + ux * sm - uy * tm - CX, 0.62, cy + uy * sm + ux * tm - CY);
        grp.rotation.y = -a;                                             // local X = along road, local Z = across
        scene.add(grp);

        const marks = new THREE.Mesh(new THREE.PlaneGeometry(L, W - 1),
            new THREE.MeshBasicMaterial({ map: roadTexture(L, W), transparent: true, depthWrite: false }));
        marks.rotation.x = -Math.PI / 2; marks.position.y = 0.03; grp.add(marks);

        const lane = W * 0.25, n = Math.max(2, Math.floor(L / 45));      // cars: one lane each way
        [1, -1].forEach(dir => {
            const speed = rr(9, 13);
            for (let i = 0; i < n; i++) {
                const car = makeCar(CAR_COLORS[Math.floor(rnd() * CAR_COLORS.length)]);
                const s = -L / 2 + (L / n) * (i + rnd() * 0.4);
                car.position.set(s, 0, dir * lane);
                if (dir < 0) car.rotation.y = Math.PI;
                grp.add(car); cars.push({ car, s, dir, speed, L });
            }
        });

        for (let s = -L / 2 + 15; s < L / 2; s += 50) [1, -1].forEach(side => {   // street lamps
            const x = s, z = side * (W / 2 - 0.7);
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.18, 6, 6), mat(0x64748b));
            pole.position.set(x, 3, z); grp.add(pole);
            const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff3b0 }));
            head.position.set(x, 6.1, z); grp.add(head);
        });
    }

    /* ---------------- GARDEN ---------------- */
    const GREENS = [0x2f7d3a, 0x3f9b4a, 0x4fae52, 0x2c6e3a];
    const FLOWERS = [0xf43f5e, 0xfacc15, 0xf8fafc, 0xc084fc, 0xfb923c];

    function tree(x, z, parent) {
        const g = new THREE.Group(), h = rr(2.2, 3.2);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, h, 6), mat(0x7c4a21));
        trunk.position.y = h / 2; g.add(trunk);
        for (let k = 0; k < 3; k++) {
            const f = new THREE.Mesh(new THREE.IcosahedronGeometry(2.3 - k * 0.55, 1), mat(GREENS[Math.floor(rnd() * GREENS.length)]));
            f.position.set(rr(-.4, .4), h + 0.7 + k * 1.2, rr(-.4, .4)); g.add(f);
        }
        g.scale.setScalar(rr(0.8, 1.25)); g.position.set(x, 0.8, z);
        parent.add(g); sways.push({ g, ph: rnd() * 6 });
    }

    function garden(points) {
        const b = bbox(points), W = b.w, H = b.h, px = 8;
        extrude(points, 0.8, 0x4d9a4a, 0x14532d);
        const grp = new THREE.Group(); grp.position.set(b.x - CX, 0, b.y - CY); scene.add(grp);

        // lawn texture: mowing stripes, grass speckle, stone paths, plaza
        const c = document.createElement('canvas'); c.width = Math.ceil(W * px); c.height = Math.ceil(H * px);
        const g = c.getContext('2d');
        for (let x = 0; x < c.width; x += 40) { g.fillStyle = (x / 40) % 2 ? '#4f9d4f' : '#5aab58'; g.fillRect(x, 0, 40, c.height); }
        for (let i = 0; i < c.width * c.height / 60; i++) {
            g.fillStyle = `rgba(${rnd() > .5 ? '20,83,45' : '190,242,100'},${rr(.1, .3)})`; g.fillRect(rnd() * c.width, rnd() * c.height, 2, 3);
        }
        const inset = 4 * px, w3 = 3 * px;
        const path = (col, extra) => {
            g.strokeStyle = col; g.lineWidth = w3 + extra; g.lineJoin = 'round';
            g.strokeRect(inset, inset, c.width - 2 * inset, c.height - 2 * inset);
            g.beginPath(); g.moveTo(c.width / 2, 0); g.lineTo(c.width / 2, c.height); g.moveTo(0, c.height / 2); g.lineTo(c.width, c.height / 2); g.stroke();
            g.beginPath(); g.arc(c.width / 2, c.height / 2, 9 * px, 0, 7); g.fillStyle = col; g.fill();
        };
        path('#b8a579', 6); path('#e0d2ae', 0);
        const tex = new THREE.CanvasTexture(c); tex.anisotropy = 8;
        const lawn = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshLambertMaterial({ map: tex }));
        lawn.rotation.x = -Math.PI / 2; lawn.position.y = 0.85; grp.add(lawn);

        // hedge around the park (gap at path entrances)
        const hy = 0.8 + 0.55, hw = 0.9, ho = 0.7;
        [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => {
            box(W / 2 - 3, 1.1, hw, 0x2f7d3a, sx * (W / 4 + 1.5), hy, sz * (H / 2 - ho), grp);
            box(hw, 1.1, H / 2 - 3, 0x2f7d3a, sx * (W / 2 - ho), hy, sz * (H / 4 + 1.5), grp);
        });

        // fountain
        const f = new THREE.Mesh(new THREE.CylinderGeometry(5, 5.3, 1, 20), mat(0x9ca3af)); f.position.y = 1.3; grp.add(f);
        const water = new THREE.Mesh(new THREE.CylinderGeometry(4.3, 4.3, 0.1, 20), new THREE.MeshLambertMaterial({ color: 0x38bdf8 })); water.position.y = 1.8; grp.add(water);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.7, 2.6, 8), mat(0xcbd5e1)); col.position.y = 2.6; grp.add(col);
        const spray = new THREE.Mesh(new THREE.ConeGeometry(1.1, 1.8, 8), new THREE.MeshLambertMaterial({ color: 0xbae6fd, transparent: true, opacity: .8 })); spray.position.y = 4.3; grp.add(spray);

        // trees
        const free = (u, v, m = 0) => {
            const e = Math.min(W / 2 - Math.abs(u), H / 2 - Math.abs(v));
            return Math.abs(u) > 3 + m && Math.abs(v) > 3 + m && Math.hypot(u, v) > 10 + m && e > 6.5 + m;
        };
        const placed = [], want = Math.min(30, Math.max(8, Math.floor(W * H / 110)));
        for (let i = 0; i < 300 && placed.length < want; i++) {
            const u = rr(-W / 2, W / 2), v = rr(-H / 2, H / 2);
            if (free(u, v) && placed.every(p => Math.hypot(p[0] - u, p[1] - v) > 6)) { placed.push([u, v]); tree(u, v, grp); }
        }

        // benches + lamps
        [[12, 2.6], [-12, 2.6], [12, -2.6], [-12, -2.6]].forEach(([x, z]) => {
            if (Math.abs(x) > W / 2 - 6) return;
            const bn = new THREE.Group(); bn.position.set(x, 0.85, z); if (z > 0) bn.rotation.y = Math.PI;
            box(2.2, 0.15, 0.7, 0x92400e, 0, 0.55, 0, bn); box(2.2, 0.5, 0.1, 0x92400e, 0, 0.9, -0.3, bn);
            box(0.15, 0.5, 0.6, 0x475569, -0.9, 0.25, 0, bn); box(0.15, 0.5, 0.6, 0x475569, 0.9, 0.25, 0, bn);
            grp.add(bn);
        });
        [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => {
            const x = sx * (W / 2 - 4), z = sz * (H / 2 - 4);
            const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 4, 6), mat(0x374151)); p.position.set(x, 2.8, z); grp.add(p);
            const l = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff3b0 })); l.position.set(x, 5, z); grp.add(l);
        });

        // flowers (instanced = cheap)
        const N = Math.floor(W * H / 10), fl = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 6, 5), new THREE.MeshLambertMaterial({ color: 0xffffff }), N);
        const d = new THREE.Object3D(), col2 = new THREE.Color(); let k = 0;
        for (let i = 0; i < N * 4 && k < N; i++) {
            const u = rr(-W / 2 + 1, W / 2 - 1), v = rr(-H / 2 + 1, H / 2 - 1);
            if (!free(u, v, 1) && Math.min(W / 2 - Math.abs(u), H / 2 - Math.abs(v)) > 6.5) continue;
            if (Math.abs(u) < 3.5 || Math.abs(v) < 3.5 || Math.hypot(u, v) < 10 || Math.abs(Math.min(W / 2 - Math.abs(u), H / 2 - Math.abs(v)) - 4) < 3) continue;
            d.position.set(u, 1.0, v); d.updateMatrix(); fl.setMatrixAt(k, d.matrix);
            fl.setColorAt(k, col2.setHex(FLOWERS[Math.floor(rnd() * FLOWERS.length)])); k++;
        }
        fl.count = k; grp.add(fl);
    }

    /* ---------------- animation (call every frame) ---------------- */
    function update(dt, t) {
        cars.forEach(o => {
            o.s += o.dir * o.speed * dt;
            if (o.s > o.L / 2) o.s -= o.L; else if (o.s < -o.L / 2) o.s += o.L;
            o.car.position.x = o.s;
        });
        sways.forEach(o => { o.g.rotation.z = Math.sin(t * 1.2 + o.ph) * 0.025; });
    }

    return { road, garden, update };
}
