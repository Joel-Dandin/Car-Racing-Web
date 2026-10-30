(function (A) {
  'use strict';
  const T = globalThis.THREE, M = A.Math;
  class Assets {
    constructor(renderer) {
      this.renderer = renderer; this.cache = new Map(); this.textures = [];
    }
    material(color, roughness = 0.6, metalness = 0.1) {
      const key = color + '-' + roughness + '-' + metalness;
      if (!this.cache.has(key)) this.cache.set(key, new T.MeshStandardMaterial({ color, roughness, metalness }));
      return this.cache.get(key);
    }
    canvasTexture(width, height, draw) {
      const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
      draw(canvas.getContext('2d'), width, height);
      const texture = new T.CanvasTexture(canvas); texture.colorSpace = T.SRGBColorSpace;
      texture.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
      this.textures.push(texture); return texture;
    }
    surface(kind) {
      const random = M.rng(kind === 'road' ? 421 : kind === 'grass' ? 91 : 211);
      const texture = this.canvasTexture(256, 256, (ctx, w, h) => {
        ctx.fillStyle = kind === 'road' ? '#45494a' : kind === 'grass' ? '#4e7050' : '#b7a68a'; ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 12000; i++) {
          const value = Math.floor(random() * 60 + (kind === 'road' ? 42 : 75));
          ctx.fillStyle = kind === 'road' ? `rgba(${value},${value + 2},${value + 3},.3)` : kind === 'grass' ? `rgba(${value * 0.6},${value},${value * 0.5},.2)` : `rgba(${value + 55},${value + 40},${value + 10},.25)`;
          ctx.fillRect(random() * w, random() * h, 1 + random() * 2, 1 + random() * 2);
        }
        if (kind === 'road') { ctx.strokeStyle = 'rgba(20,24,27,.12)'; for (const x of [88, 166]) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 3, h); ctx.lineWidth = 12; ctx.stroke(); } }
      });
      texture.wrapS = texture.wrapT = T.RepeatWrapping; return texture;
    }
    label(text, background = '#152331', color = '#f1f5f7', width = 512, height = 128) {
      return this.canvasTexture(width, height, (ctx, w, h) => {
        ctx.fillStyle = background; ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `italic 900 ${h * 0.53}px Arial`;
        ctx.fillText(text, w / 2, h / 2 + 2, w * 0.91);
        ctx.fillStyle = color; ctx.fillRect(0, h - 5, w, 5);
      });
    }
    box(parent, w, h, d, x, y, z, material, cast = true) {
      const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), material);
      mesh.position.set(x, y, z); mesh.castShadow = cast; mesh.receiveShadow = true; parent.add(mesh); return mesh;
    }
    cylinder(parent, top, bottom, height, x, y, z, material, segments = 12) {
      const mesh = new T.Mesh(new T.CylinderGeometry(top, bottom, height, segments), material);
      mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
    }
    bar(parent, a, b, radius, material) {
      const start = new T.Vector3(...a), end = new T.Vector3(...b), direction = end.clone().sub(start);
      const mesh = new T.Mesh(new T.CylinderGeometry(radius, radius, direction.length(), 7), material);
      mesh.position.copy(start.add(end).multiplyScalar(0.5));
      mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), direction.normalize());
      mesh.castShadow = true; parent.add(mesh); return mesh;
    }
    taperedBody(parent, sections, material) {
      const vertices = [], indices = [];
      sections.forEach(([z, width, bottom, top]) => vertices.push(-width / 2, bottom, z, width / 2, bottom, z, width / 2, top, z, -width / 2, top, z));
      for (let i = 0; i < sections.length - 1; i++) for (let side = 0; side < 4; side++) {
        const a = i * 4 + side, b = i * 4 + (side + 1) % 4, c = (i + 1) * 4 + side, d = (i + 1) * 4 + (side + 1) % 4;
        indices.push(a, b, c, b, d, c);
      }
      indices.push(0, 2, 1, 0, 3, 2);
      const end = (sections.length - 1) * 4; indices.push(end, end + 1, end + 2, end, end + 2, end + 3);
      const geometry = new T.BufferGeometry(); geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3)); geometry.setIndex(indices); geometry.computeVertexNormals();
      const mesh = new T.Mesh(geometry, material); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
    }
    car(team, ghost = false) {
      const group = new T.Group(), body = new T.Group(); group.add(body);
      const paint = this.material(team.color, 0.27, 0.38), accent = this.material(team.accent, 0.34, 0.28);
      const carbon = this.material('#10171e', 0.63, 0.25), rubber = this.material('#15191b', 0.92, 0.02), metal = this.material('#6f7a81', 0.35, 0.8);
      const tireMaterials = [];
      this.box(body, 1.65, 0.11, 4.3, 0, 0.18, -0.1, carbon);
      this.taperedBody(body, [[-2.05, 0.62, 0.23, 0.43], [-1.3, 0.82, 0.23, 0.73], [-0.55, 0.88, 0.24, 0.85], [0.55, 0.58, 0.28, 0.68], [1.25, 0.38, 0.34, 0.56], [2.55, 0.24, 0.38, 0.42]], paint);
      for (const side of [-1, 1]) {
        const pod = new T.Group(); body.add(pod); pod.position.x = side * 0.61;
        this.taperedBody(pod, [[-1.75, 0.28, 0.24, 0.44], [-1.02, 0.72, 0.25, 0.66], [0.18, 0.73, 0.28, 0.63], [0.72, 0.43, 0.3, 0.46]], paint);
        this.box(body, 0.48, 0.13, 0.16, side * 0.61, 0.5, 0.73, carbon);
        this.box(body, 0.055, 0.045, 1.2, side * 0.89, 0.5, -0.65, accent);
        this.box(body, 0.11, 0.22, 0.55, side * 0.91, 0.37, 0.33, carbon);
        this.box(body, 0.16, 0.08, 0.36, side * 0.55, 0.87, 0.58, accent);
        this.bar(body, [side * 0.28, 0.72, 0.42], [side * 0.5, 0.86, 0.57], 0.035, carbon);
      }
      // Cockpit, driver helmet, roll hoop and the characteristic halo safety structure.
      const cockpit = new T.Mesh(new T.CapsuleGeometry(0.27, 0.4, 4, 10), carbon); cockpit.rotation.x = Math.PI / 2; cockpit.scale.y = 1.08; cockpit.position.set(0, 0.76, 0.08); body.add(cockpit);
      const helmetMaterial = this.material('#f4f8ec', 0.23, 0.15);
      const helmet = new T.Mesh(new T.SphereGeometry(0.245, 14, 10), helmetMaterial); helmet.scale.set(0.9, 1, 1); helmet.position.set(0, 1.0, -0.12); body.add(helmet);
      const visor = new T.Mesh(new T.SphereGeometry(0.249, 12, 6, 0, Math.PI * 2, Math.PI * 0.34, Math.PI * 0.25), this.material('#171f36', 0.14, 0.65)); visor.position.copy(helmet.position); body.add(visor);
      this.taperedBody(body, [[-1.35, 0.18, 0.53, 0.88], [-0.55, 0.33, 0.54, 1.1], [-0.32, 0.23, 0.69, 1.24]], paint);
      this.box(body, 0.19, 0.14, 0.13, 0, 1.18, -0.29, carbon);
      this.bar(body, [0, 0.69, 0.75], [0, 1.16, 0.58], 0.032, carbon);
      const haloCurve = new T.CatmullRomCurve3([new T.Vector3(-0.34, 0.82, -0.36), new T.Vector3(-0.4, 1.16, 0.1), new T.Vector3(0, 1.19, 0.62), new T.Vector3(0.4, 1.16, 0.1), new T.Vector3(0.34, 0.82, -0.36)]);
      const halo = new T.Mesh(new T.TubeGeometry(haloCurve, 24, 0.037, 7, false), carbon); halo.castShadow = true; body.add(halo);
      const wheelSteer = [], wheelSpin = [], brakeDiscs = [];
      for (const z of [1.63, -1.72]) for (const side of [-1, 1]) {
        const front = z > 0, steerGroup = new T.Group(); steerGroup.position.set(side * 1.08, 0.43, z); group.add(steerGroup);
        const spinning = new T.Group(); steerGroup.add(spinning);
        const tire = new T.Mesh(new T.CylinderGeometry(0.405, 0.405, front ? 0.33 : 0.41, 20), rubber); tire.rotation.z = Math.PI / 2; tire.castShadow = true; spinning.add(tire);
        const bandMat = new T.MeshStandardMaterial({ color: A.CONFIG.tires.medium.color, roughness: 0.8 }); tireMaterials.push(bandMat);
        for (const direction of [-1, 1]) {
          const outer = side * (front ? 0.177 : 0.215) * direction;
          const ring = new T.Mesh(new T.TorusGeometry(0.315, 0.009, 5, 20), bandMat); ring.rotation.y = Math.PI / 2; ring.position.x = outer; spinning.add(ring);
          const hub = new T.Mesh(new T.CylinderGeometry(0.215, 0.215, 0.01, 12), carbon); hub.rotation.z = Math.PI / 2; hub.position.x = outer + Math.sign(outer) * 0.005; spinning.add(hub);
          const bolt = new T.Mesh(new T.CylinderGeometry(0.065, 0.065, 0.013, 8), metal); bolt.rotation.z = Math.PI / 2; bolt.position.x = outer + Math.sign(outer) * 0.013; spinning.add(bolt);
          for (let k = 0; k < 5; k++) {
            const spoke = new T.Mesh(new T.BoxGeometry(0.012, 0.17, 0.025), metal); const angle = k * Math.PI * 2 / 5;
            spoke.position.set(outer + Math.sign(outer) * 0.011, Math.cos(angle) * 0.095, Math.sin(angle) * 0.095); spoke.rotation.x = angle; spinning.add(spoke);
          }
        }
        const disc = new T.Mesh(new T.CylinderGeometry(0.19, 0.19, 0.014, 12), new T.MeshStandardMaterial({ color: '#64696c', emissive: '#d73c16', emissiveIntensity: 0, roughness: 0.65, metalness: 0.7 })); disc.rotation.z = Math.PI / 2; disc.position.x = -side * 0.15; steerGroup.add(disc); brakeDiscs.push(disc);
        if (front) wheelSteer.push(steerGroup); wheelSpin.push(spinning);
        for (const dz of [-0.2, 0.23]) {
          this.bar(body, [side * 0.25, 0.35, z + dz * 1.6], [side * 1.06, 0.43, z + dz], 0.025, carbon);
          this.bar(body, [side * 0.3, 0.61, z + dz * 1.25], [side * 1.05, 0.45, z + dz], 0.022, carbon);
        }
      }
      // Multi-element front wing, endplates, diffuser and movable rear DRS flap.
      this.box(body, 2.18, 0.055, 0.43, 0, 0.29, 2.25, carbon);
      for (let k = 0; k < 3; k++) {
        const wing = this.box(body, 2.05 - k * 0.05, 0.045, 0.13, 0, 0.32 + k * 0.055, 2.26 - k * 0.15, k === 2 ? paint : carbon); wing.rotation.x = -0.08 - k * 0.035;
      }
      for (const side of [-1, 1]) { this.box(body, 0.035, 0.26, 0.7, side * 1.08, 0.35, 2.17, paint); this.box(body, 0.045, 0.37, 0.59, side * 0.9, 1.01, -2.18, paint); }
      this.box(body, 0.09, 0.6, 0.07, -0.31, 0.71, -2.13, carbon); this.box(body, 0.09, 0.6, 0.07, 0.31, 0.71, -2.13, carbon);
      this.box(body, 1.8, 0.065, 0.3, 0, 1.0, -2.2, carbon);
      const drsPivot = new T.Group(); drsPivot.position.set(0, 1.17, -2.22); body.add(drsPivot); this.box(drsPivot, 1.77, 0.045, 0.29, 0, 0, 0, accent);
      const wingLabel = new T.Mesh(new T.PlaneGeometry(1.4, 0.17), new T.MeshBasicMaterial({ map: this.label('APEX FORMULA', team.accent, team.color, 512, 64), side: T.DoubleSide })); wingLabel.position.set(0, 1.19, -2.06); wingLabel.rotation.x = -0.38; body.add(wingLabel);
      for (let i = -3; i <= 3; i++) this.box(body, 0.04, 0.2, 0.44, i * 0.23, 0.24, -2.16, carbon);
      const rearLight = new T.Mesh(new T.BoxGeometry(0.13, 0.12, 0.035), new T.MeshStandardMaterial({ color: '#ff3344', emissive: '#ff1538', emissiveIntensity: 1.2 })); rearLight.position.set(0, 0.4, -2.44); body.add(rearLight);
      const number = new T.Mesh(new T.PlaneGeometry(0.22, 0.39), new T.MeshBasicMaterial({ map: this.label(String(team.number), team.color, team.accent, 128, 192), transparent: false })); number.rotation.x = -Math.PI / 2 + 0.03; number.position.set(0, 0.575, 1.25); body.add(number);
      const shadowTexture = this.canvasTexture(64, 128, (ctx, w, h) => { const gradient = ctx.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, h / 2); gradient.addColorStop(0, 'rgba(0,0,0,.6)'); gradient.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gradient; ctx.fillRect(0, 0, w, h); });
      const shadow = new T.Mesh(new T.PlaneGeometry(3.5, 6.5), new T.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.035; group.add(shadow);
      if (ghost) group.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.24; o.material.depthWrite = false; o.castShadow = false; } });
      group.userData = { body, wheelSteer, wheelSpin, drsPivot, tireMaterials, rearLight, brakeDiscs, shadow, tire: 'medium' };
      return group;
    }
    updateCar(model, car, time) {
      model.position.set(car.x, 0, car.z); model.rotation.y = car.yaw;
      const d = model.userData;
      d.body.rotation.z = M.clamp(-car.sideSpeed * 0.003, -0.035, 0.035);
      d.body.rotation.x = car.brake * 0.018 - car.throttle * 0.01;
      d.body.position.y = car.surface === 'curb' || car.surface === 'gravel' ? Math.sin(time * 62) * 0.013 * Math.min(car.speed / 30, 1) : Math.sin(time * 24) * 0.002;
      d.wheelSteer.forEach(w => w.rotation.y = car.steer); d.wheelSpin.forEach(w => w.rotation.x = car.wheelSpin);
      d.drsPivot.rotation.x = car.drs ? -0.65 : 0;
      d.rearLight.material.emissiveIntensity = car.weather === 'wet' || car.pitActive ? (Math.sin(time * 15) > 0 ? 2 : 0.25) : 0.5;
      d.brakeDiscs.forEach(disc => disc.material.emissiveIntensity = car.brake * Math.min(0.8, car.speed / 85));
      if (d.tire !== car.tire) { d.tireMaterials.forEach(material => material.color.set(A.CONFIG.tires[car.tire].color)); d.tire = car.tire; }
    }
    mergeStatic(root) {
      root.updateMatrixWorld(true);
      const inverse = root.matrixWorld.clone().invert(), buckets = new Map(), old = new Set();
      root.traverse(mesh => {
        if (!mesh.isMesh || Array.isArray(mesh.material)) return;
        let geometry = mesh.geometry.clone();
        if (geometry.index) { const indexed = geometry; geometry = indexed.toNonIndexed(); indexed.dispose(); }
        geometry.applyMatrix4(inverse.clone().multiply(mesh.matrixWorld));
        if (!buckets.has(mesh.material.uuid)) buckets.set(mesh.material.uuid, { material: mesh.material, geometries: [], cast: false });
        const bucket = buckets.get(mesh.material.uuid); bucket.geometries.push(geometry); bucket.cast = bucket.cast || mesh.castShadow;
        old.add(mesh.geometry);
      });
      root.clear();
      for (const bucket of buckets.values()) {
        const geometry = new T.BufferGeometry();
        for (const name of ['position', 'normal', 'uv']) {
          const attributes = bucket.geometries.map(g => g.getAttribute(name));
          if (attributes.some(a => !a)) continue;
          const length = attributes.reduce((n, a) => n + a.array.length, 0), array = new Float32Array(length);
          let offset = 0; attributes.forEach(a => { array.set(a.array, offset); offset += a.array.length; });
          geometry.setAttribute(name, new T.BufferAttribute(array, attributes[0].itemSize));
        }
        geometry.computeBoundingSphere();
        const mesh = new T.Mesh(geometry, bucket.material); mesh.castShadow = bucket.cast; mesh.receiveShadow = true; root.add(mesh);
        bucket.geometries.forEach(g => g.dispose());
      }
      old.forEach(g => g.dispose());
    }
    release(root) {
      const shared = new Set(this.cache.values()), geometry = new Set(), materials = new Set(), textures = new Set();
      root.traverse(object => {
        if (object.geometry) geometry.add(object.geometry);
        if (object.material) for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
          if (shared.has(material)) continue;
          materials.add(material);
          for (const key of ['map', 'normalMap', 'roughnessMap', 'emissiveMap']) if (material[key]) textures.add(material[key]);
        }
      });
      geometry.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); textures.forEach(t => t.dispose());
      this.textures = this.textures.filter(t => !textures.has(t));
      root.removeFromParent(); root.clear();
    }
    dispose() { this.cache.forEach(m => m.dispose()); this.textures.forEach(t => t.dispose()); }
  }
  A.Assets = Assets;
})(globalThis.Apex = globalThis.Apex || {});
