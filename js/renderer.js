(function (A) {
  'use strict';
  const T = globalThis.THREE, M = A.Math;
  class Renderer {
    constructor(canvas, track, quality = 'high') {
      this.canvas = canvas; this.track = track; this.quality = quality;
      this.renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false });
      this.renderer.outputColorSpace = T.SRGBColorSpace;
      this.renderer.toneMapping = T.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.15;
      this.renderer.shadowMap.enabled = quality === 'high'; this.renderer.shadowMap.type = T.PCFSoftShadowMap;
      this.scene = new T.Scene(); this.scene.background = new T.Color('#a1c8d8'); this.scene.fog = new T.Fog('#b1c9ce', 350, 1650);
      this.camera = new T.PerspectiveCamera(60, 1, 0.08, 5000);
      this.assets = new A.Assets(this.renderer); this.models = []; this.cameraMode = 0;
      this.cameraNames = ['CHASE CAM', 'COCKPIT', 'TV / AERIAL']; this.cameraReady = false;
      this.lookTarget = new T.Vector3(); this.cameraGoal = new T.Vector3(); this.lookGoal = new T.Vector3();
      this.weather = 'dry'; this.menu = true; this.time = 0; this.menuOrbit = 0;
      this.options = { ...A.CONFIG.defaults }; this.showroomLivery = 'lime'; this.showroomType = 'formula'; this.ghostType = 'formula';
      this.buildLighting(); this.createWorld(); this.buildParticles();
      this.showroomCar = this.assets.car(A.CONFIG.teams[0]); this.scene.add(this.showroomCar);
      this.showroomCar.position.set(0, 0.1, 0); this.showroomCar.rotation.y = -0.38;
      this.showroom = new T.Group(); this.scene.add(this.showroom);
      const pad = new T.Mesh(new T.CylinderGeometry(8.5, 9, 0.25, 48), this.assets.material('#24343c', 0.5, 0.3)); pad.position.set(0, -0.02, 0); pad.receiveShadow = true; this.showroom.add(pad);
      const ring = new T.Mesh(new T.TorusGeometry(8.4, 0.025, 5, 64), new T.MeshBasicMaterial({ color: '#daff3e' })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.11; this.showroom.add(ring);
      this.ghostModel = this.assets.car({ ...A.CONFIG.teams[0], color: '#80d9ff', accent: '#bedfff' }, true); this.ghostModel.visible = false; this.scene.add(this.ghostModel);
      this.resize(); window.addEventListener('resize', () => this.resize());
      this.setWeather('dry');
    }
    buildLighting() {
      this.hemisphere = new T.HemisphereLight('#d6efff', '#5f7356', 2.0); this.scene.add(this.hemisphere);
      this.sun = new T.DirectionalLight('#fff0d7', 3.1); this.sun.position.set(-170, 230, 110); this.sun.castShadow = true;
      this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.camera.left = -65; this.sun.shadow.camera.right = 65;
      this.sun.shadow.camera.top = 65; this.sun.shadow.camera.bottom = -65; this.sun.shadow.camera.near = 10; this.sun.shadow.camera.far = 650;
      this.sun.shadow.bias = -0.00035; this.sun.shadow.normalBias = 0.025;
      this.scene.add(this.sun); this.scene.add(this.sun.target);
      this.headlight = new T.SpotLight('#dfeaff', 0, 150, Math.PI / 5, 0.65, 1.1);
      this.scene.add(this.headlight); this.scene.add(this.headlight.target);
    }
    createWorld() {
      const previous = new Set(this.scene.children);
      this.buildWorld(); this.buildRacingLine(); this.buildCircuitLights();
      this.world = new T.Group(); this.world.name = 'circuit-' + this.track.id + '-' + this.track.direction;
      for (const child of this.scene.children.slice()) if (!previous.has(child)) this.world.add(child);
      this.scene.add(this.world);
    }
    setTrack(track) {
      if (this.track.id === track.id && this.track.direction === track.direction) { this.track = track; return; }
      this.assets.release(this.world); this.track = track; this.createWorld();
      this.cameraReady = false; this.setWeather(this.weather);
    }
    applyOptions(settings) {
      this.options = { ...A.CONFIG.defaults, ...settings }; this.setQuality(this.options.quality);
      this.racingLine.visible = this.options.racingLine && !this.menu;
      if (this.showroomCar && (this.showroomLivery !== this.options.livery || this.showroomType !== this.options.carType)) {
        this.assets.release(this.showroomCar);
        const paint = A.CONFIG.liveries[this.options.livery];
        this.showroomCar = this.assets.car({ ...A.CONFIG.teams[0], color: paint.color, accent: paint.accent }, false, this.options.carType);
        this.showroomCar.position.set(0, 0.1, 0); this.showroomCar.rotation.y = -0.38;
        this.showroomCar.visible = this.menu; this.scene.add(this.showroomCar); this.showroomLivery = this.options.livery; this.showroomType = this.options.carType;
      }
      this.setWeather(this.menu ? 'dry' : this.options.weather);
    }
    buildRacingLine() {
      const positions = [];
      for (let s = 0; s < this.track.length; s += 7) {
        const p = this.track.sample(s, Math.sign(this.track.sample(s).curvature) * 1.25);
        const k = Math.abs(this.track.sample(s + 45).curvature);
        positions.push({ x: p.x, z: p.z, y: 0.071, yaw: p.yaw, color: k > 0.013 ? '#ff765c' : k > 0.006 ? '#ffd956' : '#b4f26c' });
      }
      this.racingLine = this.instances(new T.BoxGeometry(0.24, 0.01, 5.6), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, depthWrite: false }), positions);
      this.racingLine.visible = false;
    }
    buildCircuitLights() {
      const posts = [], lamps = [];
      for (let s = 15; s < this.track.length; s += 70) {
        const p = this.track.sample(s, -this.track.wall - 1.5);
        posts.push({ x: p.x, z: p.z, y: 4, yaw: p.yaw });
        lamps.push({ x: p.x, z: p.z, y: 8.1, yaw: p.yaw });
      }
      this.instances(new T.CylinderGeometry(0.075, 0.12, 8, 6), this.assets.material('#526574', 0.7, 0.4), posts);
      this.lampMaterial = new T.MeshStandardMaterial({ color: '#c9dff1', emissive: '#cfdfed', emissiveIntensity: 0.15 });
      this.instances(new T.BoxGeometry(0.45, 0.16, 1.05), this.lampMaterial, lamps);
    }
    strip(from, to, centerOffset, width, y, material, step = 2.5, colored = false) {
      const vertices = [], uv = [], indices = [], colors = [];
      const count = Math.ceil((to - from) / step);
      for (let i = 0; i <= count; i++) {
        const s = from + (to - from) * i / count;
        const center = typeof centerOffset === 'function' ? centerOffset(s) : centerOffset;
        const p = this.track.sample(s);
        for (const side of [-1, 1]) {
          const offset = center + side * width / 2;
          vertices.push(p.x + p.nx * offset, y, p.z + p.nz * offset); uv.push((side + 1) / 2, s / 12);
          if (colored) { const red = Math.floor(s / 4.5) % 2 === 0; colors.push(...(red ? [0.78, 0.07, 0.09] : [0.88, 0.9, 0.88])); }
        }
        if (i < count) { const a = i * 2; indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      }
      const geometry = new T.BufferGeometry(); geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3)); geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geometry.setIndex(indices);
      if (colored) geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      geometry.computeVertexNormals(); const mesh = new T.Mesh(geometry, material); mesh.receiveShadow = true; this.scene.add(mesh); return mesh;
    }
    instances(geometry, material, transforms, castShadow = false) {
      const mesh = new T.InstancedMesh(geometry, material, transforms.length), object = new T.Object3D();
      transforms.forEach((p, i) => {
        object.position.set(p.x, p.y || 0, p.z); object.rotation.set(p.rx || 0, p.yaw || 0, p.rz || 0);
        object.scale.set(p.sx || 1, p.sy || 1, p.sz || 1); object.updateMatrix(); mesh.setMatrixAt(i, object.matrix);
        if (p.color) mesh.setColorAt(i, new T.Color(p.color));
      });
      mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.castShadow = castShadow; mesh.receiveShadow = true; this.scene.add(mesh); return mesh;
    }
    buildWorld() {
      const assets = this.assets, track = this.track;
      const theme = track.definition.theme;
      const grassTexture = assets.surface(theme === 'desert' ? 'gravel' : theme === 'city' ? 'road' : 'grass'); grassTexture.repeat.set(450, 450);
      const ground = new T.Mesh(new T.PlaneGeometry(7000, 7000), new T.MeshStandardMaterial({ map: grassTexture, color: theme === 'desert' ? '#f1d0a3' : theme === 'city' ? '#9ba5ae' : theme === 'alpine' ? '#b3c9b2' : '#b2c2a8', roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.08; ground.receiveShadow = true; this.scene.add(ground);
      const gravelTexture = assets.surface('gravel');
      const gravelMaterial = new T.MeshStandardMaterial({ map: gravelTexture, roughness: 1, color: '#ded4bf' });
      this.strip(0, track.length, 0, track.wall * 2, -0.015, gravelMaterial);
      const roadTexture = assets.surface('road');
      this.roadMaterial = new T.MeshStandardMaterial({ map: roadTexture, roughness: 0.88, metalness: 0.04, color: '#d2d8da' });
      this.strip(0, track.length, 0, track.halfWidth * 2, 0.01, this.roadMaterial);
      const curbMaterial = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });
      for (const side of [-1, 1]) {
        this.strip(0, track.length, side * (track.halfWidth + 0.56), 1.12, 0.04, curbMaterial, 2.25, true);
        this.strip(0, track.length, side * (track.halfWidth - 0.18), 0.16, 0.025, assets.material('#e1e4da', 0.94, 0));
      }
      this.strip(track.pit.entry, track.length + track.pit.exit, s => track.pitOffset(s), track.pit.width, 0.027, assets.material('#5c6467', 0.88, 0.04));
      this.strip(track.pit.entry + 10, track.length + track.pit.exit - 7, s => track.pitOffset(s) + track.pit.width / 2, 0.13, 0.034, assets.material('#e9c541', 0.9, 0));
      this.buildBarriers(); this.buildGrid(); this.buildPits(); this.buildScenery();
      const oceanTexture = assets.canvasTexture(256, 256, (ctx, w, h) => {
        ctx.fillStyle = '#247e94'; ctx.fillRect(0, 0, w, h);
        const random = M.rng(37); for (let i = 0; i < 140; i++) { ctx.strokeStyle = `rgba(182,233,241,${random() * 0.16})`; ctx.beginPath(); const y = random() * h; ctx.moveTo(0, y); ctx.bezierCurveTo(85, y - 5, 155, y + 5, w, y); ctx.stroke(); }
      }); oceanTexture.wrapS = oceanTexture.wrapT = T.RepeatWrapping; oceanTexture.repeat.set(14, 35);
      this.ocean = new T.Mesh(new T.PlaneGeometry(2400, 6000), new T.MeshStandardMaterial({ map: oceanTexture, color: '#86c9cc', roughness: 0.35, metalness: 0.25 })); this.ocean.rotation.x = -Math.PI / 2; this.ocean.position.set(track.bounds.maxX + 1250, -1.4, -150); this.ocean.visible = theme === 'coast' || theme === 'city'; this.scene.add(this.ocean);
      const beach = new T.Mesh(new T.PlaneGeometry(85, 5700), assets.material('#cebea0', 1, 0)); beach.rotation.x = -Math.PI / 2; beach.position.set(track.bounds.maxX + 62, -0.04, -100); beach.visible = theme === 'coast'; this.scene.add(beach);
      const skyTexture = assets.canvasTexture(4, 256, (ctx, w, h) => { const gradient = ctx.createLinearGradient(0, 0, 0, h); gradient.addColorStop(0, '#4185b5'); gradient.addColorStop(0.5, '#9ccbdc'); gradient.addColorStop(0.7, '#d2e0df'); gradient.addColorStop(1, '#b0c1b5'); ctx.fillStyle = gradient; ctx.fillRect(0, 0, w, h); });
      this.sky = new T.Mesh(new T.SphereGeometry(4200, 24, 16), new T.MeshBasicMaterial({ map: skyTexture, side: T.BackSide, depthWrite: false, fog: false })); this.scene.add(this.sky);
      this.buildTrackSigns();
    }
    buildBarriers() {
      const rail = [], post = [], walls = [], fence = [];
      for (let s = 0; s < this.track.length; s += 8) for (const side of [-1, 1]) {
        const offset = side * this.track.wallOffset(M.mod(s, this.track.length), side);
        const p = this.track.sample(s, offset), next = this.track.sample(s + 8, side * this.track.wallOffset(M.mod(s + 8, this.track.length), side));
        const distance = Math.hypot(next.x - p.x, next.z - p.z), yaw = Math.atan2(next.x - p.x, next.z - p.z);
        if (distance > 14) continue;
        rail.push({ x: (p.x + next.x) / 2, z: (p.z + next.z) / 2, y: 0.65, yaw, sz: distance / 8 });
        post.push({ x: p.x, z: p.z, y: 0.57, yaw });
        if (s % 32 < 8) fence.push({ x: p.x, z: p.z, y: 1.8, yaw });
        if (Math.abs(p.curvature) > 0.015) walls.push({ x: p.x, z: p.z, y: 0.42, yaw, color: Math.floor(s / 8) % 2 ? '#ec4743' : '#eee8dd' });
      }
      this.instances(new T.BoxGeometry(0.16, 0.47, 8.12), this.assets.material('#abb5b6', 0.65, 0.45), rail, true);
      this.instances(new T.BoxGeometry(0.2, 1.08, 0.18), this.assets.material('#687782', 0.8, 0.35), post);
      this.instances(new T.BoxGeometry(0.08, 2.8, 0.09), this.assets.material('#788a91', 0.78, 0.5), fence);
      this.instances(new T.BoxGeometry(0.85, 0.8, 7.85), this.assets.material('#ffffff', 0.92, 0), walls, true);
    }
    buildGrid() {
      const finishTexture = this.assets.canvasTexture(512, 64, (ctx, w, h) => { const size = 32; for (let y = 0; y < h; y += size) for (let x = 0; x < w; x += size) { ctx.fillStyle = (x / size + y / size) % 2 ? '#172127' : '#faf7e8'; ctx.fillRect(x, y, size, size); } });
      const start = this.track.sample(0), line = new T.Mesh(new T.PlaneGeometry(this.track.halfWidth * 2 - 0.5, 2), new T.MeshStandardMaterial({ map: finishTexture, roughness: 0.85 }));
      line.rotation.set(-Math.PI / 2, 0, -start.yaw); line.position.set(start.x, 0.043, start.z); this.scene.add(line);
      const marks = [];
      for (let slot = 0; slot < 12; slot++) {
        const s = -12 - Math.floor(slot / 2) * 10 - (slot % 2) * 4.5, offset = slot % 2 ? 2.85 : -2.85;
        for (const side of [-1, 1]) { const p = this.track.sample(s, offset + side * 1.18); marks.push({ x: p.x, z: p.z, y: 0.045, yaw: p.yaw }); }
        const p = this.track.sample(s + 2.6, offset); marks.push({ x: p.x, z: p.z, y: 0.045, yaw: p.yaw + Math.PI / 2, sz: 2.4 / 4.9 });
      }
      this.instances(new T.BoxGeometry(0.09, 0.025, 4.9), this.assets.material('#dadcce', 0.95, 0), marks);
      this.gantry = new T.Group(); this.gantry.position.set(start.x, 0, start.z); this.gantry.rotation.y = start.yaw; this.scene.add(this.gantry);
      const metal = this.assets.material('#49535a', 0.6, 0.6);
      for (const side of [-1, 1]) this.assets.box(this.gantry, 0.5, 8.4, 0.6, side * 10.9, 4.2, 0, metal);
      this.assets.box(this.gantry, 22.4, 0.65, 0.65, 0, 8.1, 0, metal);
      const banner = new T.Mesh(new T.PlaneGeometry(18, 2.1), new T.MeshBasicMaterial({ map: this.assets.label(this.track.name.toUpperCase() + '  /  APEX FORMULA', '#162631', '#daff3e', 2048, 256), side: T.DoubleSide })); banner.rotation.y = Math.PI; banner.position.set(0, 7.1, -0.38); this.gantry.add(banner);
      this.gantryLights = [];
      const bank = new T.Group(); this.gantry.add(bank); bank.position.set(0, 5.25, -0.15); this.assets.box(bank, 3.1, 0.73, 0.35, 0, 0, 0, this.assets.material('#12171c'));
      for (let i = 0; i < 5; i++) { const light = new T.Mesh(new T.SphereGeometry(0.22, 10, 8), new T.MeshStandardMaterial({ color: '#31161b', emissive: '#ff1238', emissiveIntensity: 0 })); light.scale.z = 0.35; light.position.set((i - 2) * 0.57, 0, -0.21); bank.add(light); this.gantryLights.push(light); }
    }
    buildPits() {
      const pits = new T.Group(); this.scene.add(pits);
      for (let i = 0; i < 7; i++) {
        const p = this.track.sample(-47 + i * 28, this.track.pit.offset + 18.7), building = new T.Group(); building.position.set(p.x, 0, p.z); building.rotation.y = p.yaw; pits.add(building);
        this.assets.box(building, 16, 5.8, 26, 0, 2.9, 0, this.assets.material('#d4d6cd', 0.93, 0));
        this.assets.box(building, 17.5, 0.4, 27, 0, 5.95, 0, this.assets.material('#3b4c55', 0.6, 0.3));
        this.assets.box(building, 0.14, 3.2, 10, -8.08, 1.65, 0, this.assets.material('#1c2c37', 0.83, 0.2));
        this.assets.box(building, 0.17, 1.1, 25, -8.1, 4.75, 0, this.assets.material('#658995', 0.21, 0.6));
        const team = A.CONFIG.teams[i % A.CONFIG.teams.length];
        this.assets.box(building, 0.17, 0.16, 26, -8.16, 3.8, 0, this.assets.material(team.color, 0.55, 0.2));
        const sign = new T.Mesh(new T.PlaneGeometry(11, 0.75), new T.MeshBasicMaterial({ map: this.assets.label(i === 3 ? 'APEX  /  BOX 07' : team.short + '  MOTORSPORT', '#1a2832', team.color, 1024, 128) })); sign.position.set(-8.19, 3.35, 0); sign.rotation.y = -Math.PI / 2; building.add(sign);
        for (const z of [-7, 7]) this.assets.box(building, 0.5, 3.7, 0.5, -8.3, 1.85, z, this.assets.material('#c6cdd0', 0.8, 0.1));
      }
      this.pitCrew = new T.Group(); const box = this.track.sample(this.track.pit.box, this.track.pit.offset); this.pitCrew.position.set(box.x, 0, box.z); this.pitCrew.rotation.y = box.yaw; this.scene.add(this.pitCrew);
      const paint = this.assets.material('#daff3e', 0.8, 0), helmet = this.assets.material('#17222b', 0.35, 0.1);
      for (const [x, z] of [[-1.7, 1.6], [1.7, 1.6], [-1.7, -1.6], [1.7, -1.6], [0, 3.1], [0, -3.1]]) {
        const person = new T.Group(); person.position.set(x, 0, z); this.pitCrew.add(person);
        this.assets.cylinder(person, 0.18, 0.22, 0.58, 0, 0.83, 0, paint, 8);
        const head = new T.Mesh(new T.SphereGeometry(0.19, 8, 6), helmet); head.position.y = 1.27; person.add(head);
        for (const side of [-1, 1]) { this.assets.box(person, 0.13, 0.54, 0.14, side * 0.12, 0.31, 0, helmet); this.assets.box(person, 0.13, 0.44, 0.14, side * 0.27, 0.82, 0, paint); }
      }
      this.pitCrew.visible = false;
      const marks = [], p = this.track.sample(this.track.pit.box, this.track.pit.offset);
      for (const side of [-1, 1]) marks.push({ x: p.x + p.nx * side * 2, z: p.z + p.nz * side * 2, y: 0.045, yaw: p.yaw });
      this.instances(new T.BoxGeometry(0.08, 0.025, 6.5), paint, marks);
    }
    buildScenery() {
      const assets = this.assets, theme = this.track.definition.theme, random = M.rng(this.track.definition.seed);
      const mountain = [];
      for (let i = 0; i < 24; i++) mountain.push({ x: this.track.bounds.minX - 1000 - random() * 1700, z: -1700 + random() * 3400, y: 90 + random() * 130, sx: 1 + random() * 3, sy: 0.6 + random() * 1.6, sz: 1 + random() * 2.8, yaw: random() * Math.PI, color: (theme === 'desert' ? ['#bc906a', '#cba075', '#9d7757'] : ['#738980', '#849788', '#5f8071'])[i % 3] });
      const mountains = this.instances(new T.ConeGeometry(220, 380, 7), assets.material('#ffffff', 1, 0), mountain);
      mountains.visible = theme !== 'city';
      if (theme === 'alpine') this.instances(new T.ConeGeometry(75, 140, 7), assets.material('#dfe7ed', 1, 0), mountain.map(p => ({ ...p, y: p.y + 112 * p.sy })));
      if (theme === 'desert') {
        const dunes = []; for (let i = 0; i < 100; i++) {
          const d = { x: -1100 + random() * 2700, z: -1900 + random() * 3500, y: -20, sx: 1.5 + random() * 2, sy: 0.15 + random() * 0.15, sz: 0.8 + random() * 2 };
          if (this.track.project(d.x, d.z).distance > 115 * Math.max(d.sx, d.sz) + this.track.wall + 50) dunes.push(d);
        }
        this.instances(new T.SphereGeometry(115, 12, 7), assets.material('#d9b27d', 1, 0), dunes);
      }
      const treeTrunks = [], treeCrowns = [];
      for (let i = 0; i < (theme === 'desert' ? 35 : theme === 'city' ? 80 : 250); i++) {
        const b = this.track.bounds; const x = b.minX - 90 + random() * (b.maxX - b.minX + 180), z = b.minZ - 100 + random() * (b.maxZ - b.minZ + 200);
        const p = this.track.project(x, z); if (p.distance < 37 || (p.s < 180 && p.offset > 0 && p.offset < 65)) continue;
        const scale = 0.6 + random() * 0.65;
        treeTrunks.push({ x, z, y: 1.6 * scale, sx: scale, sy: scale, sz: scale });
        treeCrowns.push({ x, z, y: 4.3 * scale, sx: scale, sy: scale, sz: scale, yaw: random() * 6, color: i % 3 === 0 ? '#3c654b' : '#527957' });
      }
      this.instances(new T.CylinderGeometry(0.18, 0.26, 3.3, 7), assets.material('#6d5948', 1, 0), treeTrunks);
      this.instances(theme === 'alpine' ? new T.ConeGeometry(2.2, 6.8, 7) : new T.IcosahedronGeometry(2.5, 0), assets.material('#ffffff', 1, 0), treeCrowns);
      const palms = new T.Group(); this.scene.add(palms);
      for (let i = 0; i < (theme === 'alpine' ? 0 : 25); i++) {
        const x = this.track.bounds.maxX + 20 + random() * 48, z = this.track.bounds.minZ + random() * (this.track.bounds.maxZ - this.track.bounds.minZ);
        if (this.track.project(x, z).distance < 29) continue;
        const height = 7 + random() * 4;
        assets.cylinder(palms, 0.13, 0.26, height, x, height / 2, z, assets.material('#807263', 1, 0), 7);
        for (let j = 0; j < 7; j++) {
          const leaf = new T.Mesh(new T.ConeGeometry(0.46, 4.5, 4), assets.material('#467b55', 1, 0));
          const angle = j * M.TAU / 7 + i; leaf.position.set(x + Math.sin(angle) * 1.55, height + 0.1, z + Math.cos(angle) * 1.55); leaf.rotation.set(Math.PI / 2 + 0.23, angle, 0); palms.add(leaf);
        }
      }
      const buildings = [];
      for (let i = 0; i < (theme === 'city' ? 85 : theme === 'alpine' ? 12 : 30); i++) { const x = this.track.bounds.minX + random() * (this.track.bounds.maxX - this.track.bounds.minX + 100), z = this.track.bounds.maxZ + 90 + random() * 350, h = theme === 'alpine' ? 8 + random() * 13 : 15 + random() * (theme === 'city' ? 160 : 90); buildings.push({ x, z, y: h / 2, sx: 0.7 + random(), sy: h / 30, sz: 0.7 + random(), color: ['#d6d6c9', '#a4b6b7', '#b8c8ca', '#d6cbb5'][i % 4] }); }
      this.instances(new T.BoxGeometry(28, 30, 24), assets.material('#ffffff', 0.8, 0.12), buildings, true);
      const stands = new T.Group(); this.scene.add(stands);
      const length = this.track.length; const locations = [[160, -44], [length * 0.24, -38], [length * 0.43, -40], [length * 0.66, -38], [length * 0.87, -44]];
      for (const [s, offset] of locations) {
        const p = this.track.sample(s, offset), stand = new T.Group(); stand.position.set(p.x, 0, p.z); stand.rotation.y = p.yaw; stands.add(stand);
        for (let row = 0; row < 8; row++) {
          assets.box(stand, 2.2, 0.8, 64, -6.5 + row * 1.8, 0.4 + row * 0.65, 0, assets.material('#829099', 0.9, 0.1));
          assets.box(stand, 0.42, 0.16, 63, -6.8 + row * 1.8, 0.91 + row * 0.65, 0, assets.material('#507082', 0.85, 0.1));
          for (let j = 0; j < 32; j++) {
            const person = new T.Mesh(new T.BoxGeometry(0.38, 0.66, 0.37), assets.material(['#c4dae4', '#283c57', '#dba736', '#c25057', '#58a69c'][Math.floor(random() * 5)], 1, 0));
            person.position.set(-6.85 + row * 1.8, 1.27 + row * 0.65, -30 + j * 1.9 + random() * 0.3); stand.add(person);
          }
        }
        for (const z of [-31, 0, 31]) assets.box(stand, 0.4, 10.5, 0.4, 6.7, 5.2, z, assets.material('#c0cace', 0.6, 0.4));
        assets.box(stand, 19, 0.35, 67, 0, 10.5, 0, assets.material('#d2dcd9', 0.7, 0.18));
      }
      if (assets.mergeStatic) { assets.mergeStatic(palms); assets.mergeStatic(stands); }
    }
    buildTrackSigns() {
      const assets = this.assets, track = this.track;
      for (let s = 120; s < track.length; s += 210) {
        const p = track.sample(s, -track.wall - 1.1), board = new T.Mesh(new T.PlaneGeometry(24, 2.6), new T.MeshBasicMaterial({ map: assets.label(s % 420 < 210 ? 'CHASE THE LIMIT' : 'APEX FORMULA', '#182a36', '#daff3e', 1024, 128), side: T.DoubleSide }));
        board.position.set(p.x, 2.3, p.z); board.rotation.y = p.yaw + Math.PI / 2; this.scene.add(board);
      }
      for (const [start, end] of track.drsZones) for (const [s, label] of [[start, 'DRS'], [end, 'END']]) {
        const p = track.sample(s, -12), sign = new T.Mesh(new T.PlaneGeometry(2.1, 2.2), new T.MeshBasicMaterial({ map: assets.label(label, '#dfefd7', '#1c422c', 256, 256), side: T.DoubleSide }));
        sign.position.set(p.x, 2.1, p.z); sign.rotation.y = p.yaw + Math.PI; this.scene.add(sign);
        const pole = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 3, 6), assets.material('#737f7f')); pole.position.set(p.x, 1.5, p.z); this.scene.add(pole);
      }
      for (let s = 0; s < track.length; s += 160) {
        if (Math.abs(track.sample(s + 85).curvature) < 0.012) continue;
        const p = track.sample(s, -12), sign = new T.Mesh(new T.PlaneGeometry(1.3, 1.3), new T.MeshBasicMaterial({ map: assets.label('100', '#eff0e5', '#17222e', 256, 256), side: T.DoubleSide })); sign.position.set(p.x, 1.7, p.z); sign.rotation.y = p.yaw + Math.PI; this.scene.add(sign);
      }
    }
    buildParticles() {
      this.particleCount = 200; this.particlePositions = new Float32Array(this.particleCount * 3); this.particleLife = new Float32Array(this.particleCount); this.particleVelocity = new Float32Array(this.particleCount * 3); this.particleCursor = 0;
      this.particlePositions.fill(-500);
      const geometry = new T.BufferGeometry(); geometry.setAttribute('position', new T.BufferAttribute(this.particlePositions, 3).setUsage(T.DynamicDrawUsage));
      const texture = this.assets.canvasTexture(32, 32, (ctx) => { const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(225,218,192,.6)'); g.addColorStop(1, 'rgba(225,218,192,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 32); });
      this.particles = new T.Points(geometry, new T.PointsMaterial({ map: texture, color: '#d5c6a9', size: 1.4, transparent: true, opacity: 0.4, depthWrite: false })); this.particles.frustumCulled = false; this.scene.add(this.particles);
      const random = M.rng(179), count = 1000, vertices = new Float32Array(count * 6);
      for (let i = 0; i < count; i++) { const x = (random() - 0.5) * 90, y = random() * 45, z = (random() - 0.5) * 90; vertices.set([x, y, z, x - 0.35, y - 1.15, z - 0.2], i * 6); }
      const rainGeometry = new T.BufferGeometry(); rainGeometry.setAttribute('position', new T.BufferAttribute(vertices, 3));
      this.rain = new T.LineSegments(rainGeometry, new T.LineBasicMaterial({ color: '#c5d9e4', transparent: true, opacity: 0.28, depthWrite: false })); this.rain.frustumCulled = false; this.scene.add(this.rain); this.rain.visible = false;
    }
    setQuality(quality) {
      this.quality = quality; this.renderer.shadowMap.enabled = quality === 'high';
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === 'low' ? 1 : quality === 'medium' ? 1.25 : 1.65)); this.resize();
    }
    setWeather(weather) {
      this.weather = weather;
      const wet = weather === 'wet', night = this.options.timeOfDay === 'night', sunset = this.options.timeOfDay === 'sunset';
      this.sun.intensity = night ? 0.16 : wet ? 0.7 : sunset ? 2.1 : 3.1; this.hemisphere.intensity = night ? 0.9 : wet ? 1.5 : sunset ? 1.5 : 2;
      this.sun.color.set(night ? '#8aa7df' : sunset ? '#ffb575' : '#fff0d7');
      this.headlight.intensity = night && !this.menu ? 32 : 0; this.lampMaterial.emissiveIntensity = night ? 4 : sunset ? 1.2 : 0.15;
      this.hemisphere.color.set(wet ? '#b4c9dc' : '#d6efff');
      this.scene.fog.color.set(night ? '#1c2a40' : wet ? '#8499a5' : sunset ? '#c7a48d' : this.track.definition.theme === 'desert' ? '#d8c7ad' : '#b1c9ce'); this.scene.fog.near = wet ? 120 : 350; this.scene.fog.far = wet ? 850 : 1650;
      this.sky.material.color.set(night ? '#172643' : wet ? '#7f909e' : sunset ? '#eeb794' : '#ffffff'); this.roadMaterial.roughness = wet ? 0.32 : 0.88; this.roadMaterial.color.set(wet ? '#87949c' : '#d2d8da');
      this.renderer.toneMappingExposure = night ? 1.28 : wet ? 1.02 : 1.15; this.rain.visible = wet && !this.menu;
    }
    bindRace(race) {
      this.models.forEach(model => this.assets.release(model)); this.models = [];
      this.setTrack(race.track);
      race.cars.forEach(car => { const model = this.assets.car(car.team, false, car.carType); this.scene.add(model); this.models.push(model); this.assets.updateCar(model, car, 0); });
      this.menu = false; this.showroom.visible = false; this.showroomCar.visible = false;
      this.cameraReady = false; this.cameraMode = ['chase', 'cockpit', 'aerial'].indexOf(race.settings.camera);
      this.applyOptions(race.settings);
      if (this.ghostType !== race.settings.carType) {
        this.assets.release(this.ghostModel); this.ghostModel = this.assets.car({ ...A.CONFIG.teams[0], color: '#80d9ff', accent: '#bedfff' }, true, race.settings.carType);
        this.ghostModel.visible = false; this.scene.add(this.ghostModel); this.ghostType = race.settings.carType;
      }
      this.particleLife.fill(0); this.particlePositions.fill(-500);
    }
    showMenu() {
      this.menu = true; this.models.forEach(m => m.visible = false); this.showroom.visible = true; this.showroomCar.visible = true;
      this.ghostModel.visible = false; this.pitCrew.visible = false; this.rain.visible = false; this.cameraReady = false; this.setWeather('dry');
      this.gantryLights.forEach(l => l.material.emissiveIntensity = 0); this.racingLine.visible = false; this.headlight.intensity = 0;
    }
    cycleCamera() { this.cameraMode = (this.cameraMode + 1) % this.cameraNames.length; this.cameraReady = false; return this.cameraNames[this.cameraMode]; }
    update(dt, race, input = {}) {
      this.time += dt;
      if (this.menu) {
        this.menuOrbit += dt * 0.055;
        const angle = -0.65 + Math.sin(this.menuOrbit) * 0.16;
        this.camera.position.set(Math.sin(angle) * 10.2, 3.25, Math.cos(angle) * 10.2);
        // Shift the hero car left of the setup card and right of the large headline.
        this.camera.setViewOffset(window.innerWidth, window.innerHeight, -window.innerWidth * (window.innerWidth > 820 ? 0.10 : 0), 0, window.innerWidth, window.innerHeight);
        this.camera.lookAt(0, this.showroomType === 'touring' ? 0.73 : this.showroomType === 'gt' ? 0.66 : 0.55, 0); this.camera.fov = 50; this.camera.updateProjectionMatrix();
        this.sun.position.set(-18, 35, 15); this.sun.target.position.set(0, 0, 0);
      } else if (race.player) {
        this.camera.clearViewOffset(); this.models.forEach((model, i) => this.assets.updateCar(model, race.cars[i], this.time));
        const car = race.player, fx = Math.sin(car.yaw), fz = Math.cos(car.yaw), rx = fz, rz = -fx;
        const rear = input.rearView ? -1 : 1, view = car.definition.camera;
        if (this.cameraMode === 1) {
          this.cameraGoal.set(car.x + fx * view.forward, view.height, car.z + fz * view.forward);
          this.lookGoal.set(car.x + fx * 42 * rear, 1.05, car.z + fz * 42 * rear); this.camera.fov = 76 + this.options.fov;
          this.models[0].userData.body.visible = ['formula', 'classic'].includes(car.definition.model) && !input.rearView; this.models[0].visible = true;
        } else if (this.cameraMode === 2) {
          this.cameraGoal.set(car.x - fx * 23 * rear + rx * 18, 21, car.z - fz * 23 * rear + rz * 18);
          this.lookGoal.set(car.x + fx * 9, 0, car.z + fz * 9); this.camera.fov = 52 + this.options.fov; this.models[0].userData.body.visible = true;
        } else {
          const distance = view.chaseDistance + Math.min(2.4, car.speed * 0.027);
          this.cameraGoal.set(car.x - fx * distance * rear, view.chaseHeight + car.speed * 0.006, car.z - fz * distance * rear);
          this.lookGoal.set(car.x + fx * (7 + car.speed * 0.09) * rear + car.vx * 0.035, 0.7, car.z + fz * (7 + car.speed * 0.09) * rear + car.vz * 0.035);
          this.camera.fov = 59 + Math.min(10, car.speed * 0.1) + this.options.fov; this.models[0].userData.body.visible = true;
        }
        if (!this.cameraReady) { this.camera.position.copy(this.cameraGoal); this.lookTarget.copy(this.lookGoal); this.cameraReady = true; }
        else { const alpha = 1 - Math.exp(-dt * (this.cameraMode === 1 ? 30 : this.cameraMode === 2 ? 4 : 9)); this.camera.position.lerp(this.cameraGoal, alpha); this.lookTarget.lerp(this.lookGoal, alpha); }
        if (this.options.cameraShake && car.surface !== 'road' && car.speed > 10 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) this.camera.position.y += Math.sin(this.time * 63) * 0.009;
        this.camera.lookAt(this.lookTarget); this.camera.updateProjectionMatrix();
        this.sun.position.set(car.x - 170, 230, car.z + 110); this.sun.target.position.set(car.x, 0, car.z);
        this.gantryLights.forEach((light, i) => light.material.emissiveIntensity = race.state === 'countdown' && race.countdown >= i + 1 ? 2.5 : 0);
        this.pitCrew.visible = car.pitServicing; this.racingLine.visible = this.options.racingLine;
        this.headlight.position.set(car.x, 2.2, car.z); this.headlight.target.position.set(car.x + fx * 38, 0.1, car.z + fz * 38);
        const ghost = race.ghostPose(); this.ghostModel.visible = Boolean(ghost);
        if (ghost) { this.ghostModel.position.set(ghost.x, 0, ghost.z); this.ghostModel.rotation.y = ghost.yaw; }
        this.updateParticles(dt, car, race.state === 'running');
        this.rain.visible = this.weather === 'wet'; this.rain.position.set(car.x, -M.mod(this.time * 22, 30), car.z);
      }
      this.renderer.render(this.scene, this.camera);
    }
    updateParticles(dt, car, running) {
      for (let i = 0; i < this.particleCount; i++) {
        if (this.particleLife[i] > 0) {
          this.particleLife[i] -= dt; const o = i * 3;
          this.particlePositions[o] += this.particleVelocity[o] * dt;
          this.particlePositions[o + 1] += dt * 0.7;
          this.particlePositions[o + 2] += this.particleVelocity[o + 2] * dt;
          if (this.particleLife[i] <= 0) this.particlePositions[o + 1] = -500;
        }
      }
      if (running && car.speed > 9 && (car.surface === 'gravel' || car.slip > 0.2 || this.weather === 'wet')) {
        const count = Math.min(5, Math.ceil(car.speed / 22));
        for (let j = 0; j < count; j++) {
          const index = this.particleCursor++ % this.particleCount, o = index * 3;
          this.particleLife[index] = 0.5 + Math.random() * 0.65;
          this.particlePositions[o] = car.x - Math.sin(car.yaw) * 2 + Math.cos(car.yaw) * (Math.random() > 0.5 ? 1 : -1);
          this.particlePositions[o + 1] = 0.23; this.particlePositions[o + 2] = car.z - Math.cos(car.yaw) * 2;
          this.particleVelocity[o] = car.vx * 0.15; this.particleVelocity[o + 2] = car.vz * 0.15;
        }
      }
      this.particles.material.color.set(this.weather === 'wet' ? '#c9e3f2' : car.surface === 'gravel' ? '#d5c6a9' : '#cbd2d6');
      this.particles.geometry.attributes.position.needsUpdate = true;
    }
    resize() {
      const width = window.innerWidth, height = window.innerHeight;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.quality === 'low' ? 1 : this.quality === 'medium' ? 1.25 : 1.65));
      this.renderer.setSize(width, height, false); this.camera.aspect = width / height; this.camera.updateProjectionMatrix();
    }
  }
  A.Renderer = Renderer;
})(globalThis.Apex = globalThis.Apex || {});
