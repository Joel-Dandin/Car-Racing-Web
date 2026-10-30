(function (A) {
  'use strict';
  const T = globalThis.THREE;
  // Extend the procedural asset factory without changing the original Formula model.
  const original = A.Assets.prototype.car;
  A.Assets.prototype.car = function (team, ghost = false, type = 'formula') {
    const definition = A.getCar(type);
    const model = definition.model === 'formula' ? original.call(this, team, ghost) : this.classCar(team, definition, ghost);
    model.name = 'car-' + definition.id + (ghost ? '-ghost' : '');
    model.userData.carType = definition.id; model.userData.camera = definition.camera;
    return model;
  };
  A.Assets.prototype.carWheels = function (group, definition, team) {
    const spec = definition.spec, rubber = this.material('#15191b', 0.92, 0.02), metal = this.material('#89939b', 0.32, 0.82), dark = this.material('#1e2932', 0.62, 0.4);
    const wheelSteer = [], wheelSpin = [], tireMaterials = [], brakeDiscs = [];
    const axle = spec.modelAxles || [spec.frontLength - 0.18, -spec.rearLength - 0.04];
    const offset = definition.model === 'classic' ? 0.79 : spec.halfWidth - 0.17;
    for (let index = 0; index < 2; index++) for (const side of [-1, 1]) {
      const front = index === 0, z = axle[index], width = definition.model === 'classic' ? front ? 0.25 : 0.33 : 0.30;
      const steer = new T.Group(); steer.position.set(side * offset, spec.wheelRadius + 0.07, z); group.add(steer);
      const spinning = new T.Group(); steer.add(spinning);
      const tire = new T.Mesh(new T.CylinderGeometry(spec.wheelRadius, spec.wheelRadius, width, 20), rubber); tire.rotation.z = Math.PI / 2; tire.castShadow = true; spinning.add(tire);
      const band = new T.MeshStandardMaterial({ color: A.CONFIG.tires.medium.color, roughness: 0.85 }); tireMaterials.push(band);
      for (const outside of [-1, 1]) {
        const x = outside * (width / 2 + 0.004);
        const hub = new T.Mesh(new T.CylinderGeometry(spec.wheelRadius * 0.68, spec.wheelRadius * 0.68, 0.008, 14), dark); hub.rotation.z = Math.PI / 2; hub.position.x = x; spinning.add(hub);
        const rim = new T.Mesh(new T.TorusGeometry(spec.wheelRadius * 0.65, 0.012, 5, 20), metal); rim.rotation.y = Math.PI / 2; rim.position.x = x + outside * 0.007; spinning.add(rim);
        const ring = new T.Mesh(new T.TorusGeometry(spec.wheelRadius * 0.89, 0.006, 5, 20), band); ring.rotation.y = Math.PI / 2; ring.position.x = x; spinning.add(ring);
        for (let k = 0; k < 6; k++) {
          const angle = k * Math.PI / 3, spoke = new T.Mesh(new T.BoxGeometry(0.009, spec.wheelRadius * 0.60, 0.023), metal);
          spoke.position.set(x + outside * 0.013, Math.cos(angle) * spec.wheelRadius * 0.31, Math.sin(angle) * spec.wheelRadius * 0.31); spoke.rotation.x = angle; spinning.add(spoke);
        }
        const bolt = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.013, 8), metal); bolt.rotation.z = Math.PI / 2; bolt.position.x = x + outside * 0.022; spinning.add(bolt);
      }
      const disc = new T.Mesh(new T.CylinderGeometry(spec.wheelRadius * 0.57, spec.wheelRadius * 0.57, 0.01, 12), new T.MeshStandardMaterial({ color: '#747b82', emissive: '#d73c16', emissiveIntensity: 0, roughness: 0.65, metalness: 0.7 }));
      disc.rotation.z = Math.PI / 2; disc.position.x = -side * 0.13; steer.add(disc); brakeDiscs.push(disc);
      if (front) wheelSteer.push(steer); wheelSpin.push(spinning);
    }
    return { wheelSteer, wheelSpin, tireMaterials, brakeDiscs };
  };
  A.Assets.prototype.classCar = function (team, definition, ghost) {
    const group = new T.Group(), body = new T.Group(); group.add(body);
    const spec = definition.spec, paint = this.material(team.color, 0.25, 0.4), accent = this.material(team.accent, 0.36, 0.32), carbon = this.material('#111c23', 0.65, 0.24);
    const wheels = this.carWheels(group, definition, team), drsPivot = new T.Group(); body.add(drsPivot);
    const rearLight = new T.Mesh(new T.BoxGeometry(0.16, 0.07, 0.023), new T.MeshStandardMaterial({ color: '#ff4c4b', emissive: '#ff2038', emissiveIntensity: 0.4 }));
    body.add(rearLight);
    if (definition.model === 'classic') this.classicBody(body, team, paint, accent, carbon, definition);
    else if (definition.model === 'prototype') this.prototypeBody(body, team, paint, accent, carbon, definition);
    else this.closedBody(body, team, paint, accent, carbon, definition);
    rearLight.position.set(0, definition.model === 'classic' ? 0.46 : 0.64, -spec.halfLength + 0.04);
    const shadowTexture = this.canvasTexture(64, 128, (ctx, w, h) => {
      const gradient = ctx.createRadialGradient(w / 2, h / 2, 5, w / 2, h / 2, h / 2);
      gradient.addColorStop(0, 'rgba(0,0,0,.62)'); gradient.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gradient; ctx.fillRect(0, 0, w, h);
    });
    const shadow = new T.Mesh(new T.PlaneGeometry(spec.halfWidth * 3.1, spec.halfLength * 2.8), new T.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.035; group.add(shadow);
    if (ghost) group.traverse(object => {
      if (!object.isMesh) return;
      object.material = object.material.clone(); object.material.transparent = true; object.material.opacity = 0.22; object.material.depthWrite = false; object.castShadow = false;
    });
    group.userData = { body, ...wheels, drsPivot, rearLight, shadow, tire: 'medium' };
    return group;
  };
  A.Assets.prototype.numberDecal = function (body, team, x, y, z, width, height, side = false) {
    const texture = this.label(String(team.number).padStart(2, '0'), '#f1f4ef', '#1b242e', 256, 256);
    const decal = new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshBasicMaterial({ map: texture, side: T.DoubleSide }));
    decal.position.set(x, y, z); if (side) decal.rotation.y = x < 0 ? -Math.PI / 2 : Math.PI / 2; else decal.rotation.x = -Math.PI / 2;
    body.add(decal); return decal;
  };
  A.Assets.prototype.fixedWing = function (body, width, y, z, accent, carbon) {
    this.box(body, width, 0.065, 0.37, 0, y, z, accent);
    for (const side of [-1, 1]) { this.box(body, 0.045, 0.35, 0.57, side * width / 2, y, z, carbon); this.box(body, 0.075, 0.49, 0.1, side * 0.55, y - 0.24, z, carbon); }
  };
  A.Assets.prototype.closedBody = function (body, team, paint, accent, carbon, definition) {
    const touring = definition.model === 'touring', spec = definition.spec, length = spec.halfLength, width = spec.halfWidth * 2;
    const bodySections = touring ? [[-length, width * 0.83, 0.24, 0.77], [-1.45, width, 0.25, 0.83], [0.2, width, 0.25, 0.80], [1.3, width * 0.98, 0.26, 0.76], [length, width * 0.81, 0.30, 0.63]] : [[-length, width * 0.78, 0.22, 0.64], [-1.55, width, 0.23, 0.76], [-0.1, width * 0.97, 0.22, 0.78], [1.4, width, 0.23, 0.65], [length, width * 0.87, 0.27, 0.46]];
    // A narrow central shell and notched side panels leave visible wheel arches.
    this.taperedBody(body, bodySections.map(([z, w, bottom, top]) => [z, w * 0.68, bottom, top]), paint);
    const axles = [spec.frontLength - 0.18, -spec.rearLength - 0.04].sort((a, b) => a - b);
    const radius = spec.wheelRadius + 0.065, centerY = spec.wheelRadius + 0.07, shape = new T.Shape();
    shape.moveTo(-length, 0.25);
    for (const axle of axles) {
      shape.lineTo(axle - radius, 0.25); shape.lineTo(axle - radius, centerY);
      for (let j = 0; j <= 22; j++) { const angle = Math.PI - j / 22 * Math.PI; shape.lineTo(axle + Math.cos(angle) * radius, centerY + Math.sin(angle) * radius); }
      shape.lineTo(axle + radius, 0.25);
    }
    shape.lineTo(length, 0.27); shape.lineTo(length, touring ? 0.68 : 0.52);
    shape.lineTo(axles[1] + 0.52, 0.81); shape.lineTo(axles[1], touring ? 0.91 : 0.90); shape.lineTo(axles[1] - 0.50, 0.82);
    shape.lineTo(axles[0] + 0.54, 0.82); shape.lineTo(axles[0], touring ? 0.92 : 0.91); shape.lineTo(axles[0] - 0.52, 0.80);
    shape.lineTo(-length, touring ? 0.79 : 0.66); shape.closePath();
    const sideMaterial = paint.clone(); sideMaterial.side = T.DoubleSide;
    for (const side of [-1, 1]) {
      const panel = new T.Mesh(new T.ShapeGeometry(shape), sideMaterial); panel.rotation.y = -Math.PI / 2;
      panel.position.x = side * (width / 2 - 0.005); panel.castShadow = true; body.add(panel);
      for (const axle of axles) {
        const arch = new T.Mesh(new T.TorusGeometry(radius + 0.012, 0.04, 7, 24, Math.PI), paint);
        arch.rotation.y = Math.PI / 2; arch.position.set(side * (width / 2 - 0.018), centerY, axle); arch.castShadow = true; body.add(arch);
      }
    }
    this.box(body, width * 0.95, 0.10, length * 1.9, 0, 0.22, -0.02, carbon);
    const glass = this.material('#203b49', 0.10, 0.55);
    const cabin = touring ? [[-1.53, 1.42, 0.78, 1.45], [-0.95, 1.39, 0.78, 1.56], [0.35, 1.28, 0.78, 1.52], [0.88, 1.42, 0.74, 0.80]] : [[-1.04, 1.40, 0.74, 0.85], [-0.63, 1.22, 0.75, 1.39], [0.15, 1.25, 0.76, 1.43], [0.95, 1.50, 0.73, 0.78]];
    this.taperedBody(body, cabin, glass);
    this.box(body, touring ? 1.31 : 1.18, 0.055, touring ? 1.54 : 0.83, 0, touring ? 1.565 : 1.445, touring ? -0.42 : -0.22, paint);
    const zPillar = touring ? [-1.42, -0.25, 0.65] : [-0.93, 0.02, 0.72];
    for (const side of [-1, 1]) {
      for (const z of zPillar) this.bar(body, [side * 0.68, 0.79, z], [side * 0.58, touring ? 1.51 : 1.37, z - 0.13], 0.035, paint);
      this.box(body, 0.018, 0.045, touring ? 2.58 : 2.02, side * (width / 2 + 0.015), 0.44, -0.17, accent);
      this.box(body, 0.19, 0.10, 0.20, side * (width / 2 + 0.035), 1.02, 0.62, accent);
      this.bar(body, [side * 0.69, 0.91, 0.45], [side * 0.95, 1.02, 0.62], 0.023, carbon);
      this.numberDecal(body, team, side * (width / 2 + 0.015), 0.65, -0.2, 0.38, 0.38, true);
      this.box(body, 0.44, 0.105, 0.04, side * 0.61, touring ? 0.68 : 0.46, length + 0.008, this.material('#c3e8ff', 0.14, 0.25));
      this.box(body, 0.42, 0.08, 0.04, side * 0.63, touring ? 0.65 : 0.63, -length - 0.012, this.material('#f35b62', 0.35, 0.1));
      const exhaust = new T.Mesh(new T.CylinderGeometry(0.068, 0.068, 0.20, 9), this.material('#727f85', 0.5, 0.8)); exhaust.rotation.x = Math.PI / 2; exhaust.position.set(side * 0.66, 0.31, -length); body.add(exhaust);
    }
    this.box(body, width * 0.82, 0.075, 0.22, 0, 0.25, length + 0.04, carbon);
    this.box(body, width * 0.75, 0.18, 0.026, 0, 0.46, length + 0.009, carbon);
    for (let i = -4; i <= 4; i++) this.box(body, 0.02, 0.12, 0.33, i * 0.15, 0.25, -length + 0.08, carbon);
    for (const z of [0.85, 1.28]) for (const side of [-1, 1]) this.box(body, 0.38, 0.012, 0.07, side * 0.48, touring ? 0.79 : 0.70, z, carbon);
    this.fixedWing(body, touring ? 1.50 : 1.90, touring ? 1.65 : 1.26, touring ? -1.66 : -1.98, accent, carbon);
    this.numberDecal(body, team, 0, touring ? 0.80 : 0.68, 1.18, 0.38, 0.42);
    this.bar(body, [-0.5, 1.28, -0.71], [0.5, 0.83, 0.42], 0.021, carbon);
    this.bar(body, [0.5, 1.28, -0.71], [-0.5, 0.83, 0.42], 0.021, carbon);
    // Colored center stripes remain paint-independent accents.
    this.box(body, 0.11, 0.012, touring ? 0.73 : 1.05, 0, touring ? 0.793 : 0.703, 1.39, accent);
  };
  A.Assets.prototype.prototypeBody = function (body, team, paint, accent, carbon, definition) {
    const spec = definition.spec;
    this.box(body, 2.14, 0.12, 5.0, 0, 0.22, 0, carbon);
    this.taperedBody(body, [[-2.56, 1.40, 0.24, 0.58], [-1.30, 1.60, 0.24, 0.66], [0.30, 1.46, 0.25, 0.64], [1.52, 1.24, 0.26, 0.45], [2.57, 0.92, 0.27, 0.33]], paint);
    for (const side of [-1, 1]) {
      const fender = new T.Group(); fender.position.x = side * 0.86; body.add(fender);
      this.taperedBody(fender, [[-2.49, 0.40, 0.27, 0.57], [-1.96, 0.62, 0.44, 0.74], [-1.40, 0.66, 0.85, 0.94], [-0.87, 0.61, 0.46, 0.88], [0.69, 0.56, 0.27, 0.55], [1.06, 0.65, 0.63, 0.83], [1.47, 0.68, 0.84, 0.91], [1.91, 0.58, 0.58, 0.73], [2.53, 0.50, 0.27, 0.43]], paint);
      this.box(body, 0.42, 0.015, 0.84, side * 0.86, 0.935, -1.34, accent);
      for (let i = 0; i < 4; i++) this.box(body, 0.38, 0.018, 0.032, side * 0.86, 0.915, 1.27 + i * 0.10, carbon);
      this.box(body, 0.31, 0.075, 0.055, side * 0.81, 0.53, 2.50, this.material('#d7f4ff', 0.13, 0.25));
      this.box(body, 0.3, 0.06, 0.03, side * 0.77, 0.57, -2.53, this.material('#ff586c', 0.4, 0.2));
      this.box(body, 0.15, 0.07, 0.23, side * 0.77, 0.88, 0.34, accent);
      this.numberDecal(body, team, side * 1.195, 0.55, -0.20, 0.38, 0.38, true);
    }
    const canopy = new T.Mesh(new T.SphereGeometry(0.67, 20, 12), this.material('#233f4d', 0.11, 0.65)); canopy.scale.set(0.78, 0.80, 1.72); canopy.position.set(0, 0.71, -0.27); canopy.castShadow = true; body.add(canopy);
    this.box(body, 0.10, 0.035, 1.61, 0, 1.20, -0.31, accent);
    this.bar(body, [-0.48, 0.69, 0.36], [0, 1.19, -0.58], 0.025, carbon); this.bar(body, [0.48, 0.69, 0.36], [0, 1.19, -0.58], 0.025, carbon);
    this.taperedBody(body, [[-2.31, 0.055, 0.54, 1.02], [-0.83, 0.055, 0.62, 1.17]], accent);
    this.fixedWing(body, 2.16, 1.16, -2.29, accent, carbon);
    this.numberDecal(body, team, 0, 0.53, 1.55, 0.34, 0.39);
    this.box(body, 2.25, 0.055, 0.25, 0, 0.26, 2.45, carbon);
    for (let i = -4; i <= 4; i++) this.box(body, 0.026, 0.15, 0.40, i * 0.21, 0.22, -2.42, carbon);
  };
  A.Assets.prototype.classicBody = function (body, team, paint, accent, carbon, definition) {
    const metal = this.material('#b2b9b3', 0.45, 0.76);
    this.taperedBody(body, [[-2.15, 0.48, 0.25, 0.52], [-1.24, 0.63, 0.25, 0.71], [-0.42, 0.76, 0.28, 0.80], [0.38, 0.63, 0.31, 0.68], [1.35, 0.45, 0.31, 0.54], [2.15, 0.32, 0.33, 0.40]], paint);
    this.box(body, 0.77, 0.10, 3.56, 0, 0.24, -0.03, carbon);
    const cockpit = new T.Mesh(new T.CapsuleGeometry(0.245, 0.39, 4, 12), carbon); cockpit.rotation.x = Math.PI / 2; cockpit.position.set(0, 0.75, -0.05); body.add(cockpit);
    const helmet = new T.Mesh(new T.SphereGeometry(0.215, 14, 10), this.material('#f2eee4', 0.3, 0.1)); helmet.position.set(0, 0.98, -0.18); body.add(helmet);
    const visor = this.box(body, 0.30, 0.065, 0.025, 0, 0.99, 0.018, this.material('#223342', 0.15, 0.7));
    const hoop = new T.Mesh(new T.TorusGeometry(0.29, 0.032, 7, 18, Math.PI), metal); hoop.position.set(0, 0.82, -0.58); body.add(hoop);
    for (const side of [-1, 1]) {
      for (const z of [1.21, -1.20]) for (const h of [0.34, 0.52]) this.bar(body, [side * 0.22, h, z - 0.26], [side * 0.79, 0.41, z], 0.022, metal);
      for (let i = 0; i < 4; i++) this.cylinder(body, 0.045, 0.045, 0.19, side * 0.21, 0.75, -0.82 - i * 0.15, metal, 7);
      const exhaust = new T.Mesh(new T.CylinderGeometry(0.065, 0.065, 1.35, 8), metal); exhaust.rotation.x = Math.PI / 2; exhaust.position.set(side * 0.44, 0.43, -1.43); body.add(exhaust);
      this.box(body, 0.032, 0.13, 0.44, side * 0.68, 0.37, 1.92, paint);
    }
    this.box(body, 1.40, 0.048, 0.32, 0, 0.33, 1.90, accent);
    this.fixedWing(body, 1.52, 0.83, -1.95, accent, carbon);
    this.box(body, 0.085, 0.01, 1.40, 0, 0.571, 0.94, accent);
    this.numberDecal(body, team, 0, 0.54, 1.22, 0.30, 0.34);
  };
})(globalThis.Apex = globalThis.Apex || {});
