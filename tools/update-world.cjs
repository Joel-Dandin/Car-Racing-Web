'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
function patch(file, edits) {
  const target = path.join(root, file); let source = fs.readFileSync(target, 'utf8');
  for (const [before, after] of edits) {
    if (!source.includes(before)) { if (source.includes(after)) continue; throw new Error('Expected text not found in ' + file + ': ' + before.slice(0, 80)); }
    source = source.replace(before, after);
  }
  fs.writeFileSync(target, source); console.log('Updated:', file);
}
patch('js/assets.js', [
  ["    dispose() { this.cache.forEach(m => m.dispose()); this.textures.forEach(t => t.dispose()); }", `    release(root) {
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
    dispose() { this.cache.forEach(m => m.dispose()); this.textures.forEach(t => t.dispose()); }`]
]);
patch('js/renderer.js', [
  ["this.weather = 'dry'; this.menu = true; this.time = 0; this.menuOrbit = 0;\n      this.buildLighting(); this.buildWorld(); this.buildParticles();", "this.weather = 'dry'; this.menu = true; this.time = 0; this.menuOrbit = 0;\n      this.options = { ...A.CONFIG.defaults }; this.showroomLivery = 'lime';\n      this.buildLighting(); this.createWorld(); this.buildParticles();"],
  ["this.scene.add(this.sun); this.scene.add(this.sun.target);", "this.scene.add(this.sun); this.scene.add(this.sun.target);\n      this.headlight = new T.SpotLight('#dfeaff', 0, 150, Math.PI / 5, 0.65, 1.1);\n      this.scene.add(this.headlight); this.scene.add(this.headlight.target);"],
  ["    strip(from, to,", `    createWorld() {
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
      if (this.showroomCar && this.showroomLivery !== this.options.livery) {
        this.assets.release(this.showroomCar);
        const paint = A.CONFIG.liveries[this.options.livery];
        this.showroomCar = this.assets.car({ ...A.CONFIG.teams[0], color: paint.color, accent: paint.accent });
        this.showroomCar.position.set(0, 0.1, 0); this.showroomCar.rotation.y = -0.38;
        this.showroomCar.visible = this.menu; this.scene.add(this.showroomCar); this.showroomLivery = this.options.livery;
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
    strip(from, to,`],
  ["const grassTexture = assets.surface('grass'); grassTexture.repeat.set(450, 450);", "const theme = track.definition.theme;\n      const grassTexture = assets.surface(theme === 'desert' ? 'gravel' : theme === 'city' ? 'road' : 'grass'); grassTexture.repeat.set(450, 450);"],
  ["color: '#b2c2a8', roughness: 1", "color: theme === 'desert' ? '#f1d0a3' : theme === 'city' ? '#9ba5ae' : theme === 'alpine' ? '#b3c9b2' : '#b2c2a8', roughness: 1"],
  ["this.strip(0, track.length, 0, 38,", "this.strip(0, track.length, 0, track.wall * 2,"],
  ["0, A.CONFIG.track.width, 0.01", "0, track.halfWidth * 2, 0.01"],
  ["this.strip(track.length - 235, track.length + 225, s => track.pitOffset(M.mod(s, track.length)), 4.85", "this.strip(track.pit.entry, track.length + track.pit.exit, s => track.pitOffset(s), track.pit.width"],
  ["this.strip(track.length - 225, track.length + 218, s => track.pitOffset(M.mod(s, track.length)) + 2.43", "this.strip(track.pit.entry + 10, track.length + track.pit.exit - 7, s => track.pitOffset(s) + track.pit.width / 2"],
  ["this.ocean.position.set(1680, -1.4, -150); this.scene.add(this.ocean);", "this.ocean.position.set(track.bounds.maxX + 1250, -1.4, -150); this.ocean.visible = theme === 'coast' || theme === 'city'; this.scene.add(this.ocean);"],
  ["beach.position.set(452, -0.04, -100); this.scene.add(beach);", "beach.position.set(track.bounds.maxX + 62, -0.04, -100); beach.visible = theme === 'coast'; this.scene.add(beach);"],
  ["new T.PlaneGeometry(17.5, 2)", "new T.PlaneGeometry(this.track.halfWidth * 2 - 0.5, 2)"],
  ["this.assets.label('AZURE COAST  /  APEX FORMULA'", "this.assets.label(this.track.name.toUpperCase() + '  /  APEX FORMULA'"],
  ["this.track.sample(-47 + i * 28, 33)", "this.track.sample(-47 + i * 28, this.track.pit.offset + 18.7)"],
  ["this.track.sample(58, 14.3)", "this.track.sample(this.track.pit.box, this.track.pit.offset)"],
  ["const marks = [], p = this.track.sample(58, 14.3);", "const marks = [], p = this.track.sample(this.track.pit.box, this.track.pit.offset);"],
  ["const assets = this.assets, random = M.rng(94);", "const assets = this.assets, theme = this.track.definition.theme, random = M.rng(this.track.definition.seed);"],
  ["color: ['#738980', '#849788', '#5f8071'][i % 3]", "color: (theme === 'desert' ? ['#bc906a', '#cba075', '#9d7757'] : ['#738980', '#849788', '#5f8071'])[i % 3]"],
  ["this.instances(new T.ConeGeometry(220, 380, 7), assets.material('#ffffff', 1, 0), mountain);", "const mountains = this.instances(new T.ConeGeometry(220, 380, 7), assets.material('#ffffff', 1, 0), mountain);\n      mountains.visible = theme !== 'city';\n      if (theme === 'alpine') this.instances(new T.ConeGeometry(75, 140, 7), assets.material('#dfe7ed', 1, 0), mountain.map(p => ({ ...p, y: p.y + 112 * p.sy })));\n      if (theme === 'desert') {\n        const dunes = []; for (let i = 0; i < 35; i++) dunes.push({ x: -750 + random() * 2200, z: -1700 + random() * 3100, y: -20, sx: 1.5 + random() * 2, sy: 0.15 + random() * 0.15, sz: 0.8 + random() * 2 });\n        this.instances(new T.SphereGeometry(115, 12, 7), assets.material('#d9b27d', 1, 0), dunes);\n      }"],
  ["for (let i = 0; i < 250; i++)", "for (let i = 0; i < (theme === 'desert' ? 35 : theme === 'city' ? 80 : 250); i++)"],
  ["const x = -430 + random() * 860, z = -600 + random() * 1170;", "const b = this.track.bounds; const x = b.minX - 90 + random() * (b.maxX - b.minX + 180), z = b.minZ - 100 + random() * (b.maxZ - b.minZ + 200);"],
  ["this.instances(new T.IcosahedronGeometry(2.5, 0), assets.material('#ffffff', 1, 0), treeCrowns);", "this.instances(theme === 'alpine' ? new T.ConeGeometry(2.2, 6.8, 7) : new T.IcosahedronGeometry(2.5, 0), assets.material('#ffffff', 1, 0), treeCrowns);"],
  ["for (let i = 0; i < 25; i++)", "for (let i = 0; i < (theme === 'alpine' ? 0 : 25); i++)"],
  ["const x = 413 + random() * 48, z = -480 + random() * 930;", "const x = this.track.bounds.maxX + 20 + random() * 48, z = this.track.bounds.minZ + random() * (this.track.bounds.maxZ - this.track.bounds.minZ);"],
  ["for (let i = 0; i < 30; i++) { const x = -100 + random() * 450, z = 510 + random() * 350, h = 15 + random() * 90;", "for (let i = 0; i < (theme === 'city' ? 85 : theme === 'alpine' ? 12 : 30); i++) { const x = this.track.bounds.minX + random() * (this.track.bounds.maxX - this.track.bounds.minX + 100), z = this.track.bounds.maxZ + 90 + random() * 350, h = theme === 'alpine' ? 8 + random() * 13 : 15 + random() * (theme === 'city' ? 160 : 90);"],
  ["const locations = [[160, -44], [350, -38], [1040, -40], [1760, -38], [2450, -44]];", "const length = this.track.length; const locations = [[160, -44], [length * 0.24, -38], [length * 0.43, -40], [length * 0.66, -38], [length * 0.87, -44]];"],
  ["const p = track.sample(s, -20.1)", "const p = track.sample(s, -track.wall - 1.1)"],
  ["    setWeather(weather) {", "    setWeather(weather) {"],
  ["const wet = weather === 'wet'; this.sun.intensity = wet ? 0.7 : 3.1; this.hemisphere.intensity = wet ? 1.5 : 2;", "const wet = weather === 'wet', night = this.options.timeOfDay === 'night', sunset = this.options.timeOfDay === 'sunset';\n      this.sun.intensity = night ? 0.16 : wet ? 0.7 : sunset ? 2.1 : 3.1; this.hemisphere.intensity = night ? 0.9 : wet ? 1.5 : sunset ? 1.5 : 2;\n      this.sun.color.set(night ? '#8aa7df' : sunset ? '#ffb575' : '#fff0d7');\n      this.headlight.intensity = night && !this.menu ? 32 : 0; this.lampMaterial.emissiveIntensity = night ? 4 : sunset ? 1.2 : 0.15;"],
  ["this.scene.fog.color.set(wet ? '#8499a5' : '#b1c9ce');", "this.scene.fog.color.set(night ? '#1c2a40' : wet ? '#8499a5' : sunset ? '#c7a48d' : this.track.definition.theme === 'desert' ? '#d8c7ad' : '#b1c9ce');"],
  ["this.sky.material.color.set(wet ? '#7f909e' : '#ffffff');", "this.sky.material.color.set(night ? '#172643' : wet ? '#7f909e' : sunset ? '#eeb794' : '#ffffff');"],
  ["this.renderer.toneMappingExposure = wet ? 1.02 : 1.15;", "this.renderer.toneMappingExposure = night ? 1.28 : wet ? 1.02 : 1.15;"],
  ["this.models.forEach(model => { this.scene.remove(model); model.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }); this.models = [];", "this.models.forEach(model => this.assets.release(model)); this.models = [];\n      this.setTrack(race.track);"],
  ["this.cameraReady = false; this.cameraMode = 0; this.setWeather(race.settings.weather); this.setQuality(race.settings.quality);", "this.cameraReady = false; this.cameraMode = ['chase', 'cockpit', 'aerial'].indexOf(race.settings.camera);\n      this.applyOptions(race.settings);"],
  ["this.gantryLights.forEach(l => l.material.emissiveIntensity = 0);", "this.gantryLights.forEach(l => l.material.emissiveIntensity = 0); this.racingLine.visible = false; this.headlight.intensity = 0;"],
  ["this.camera.fov = 76;", "this.camera.fov = 76 + this.options.fov;"],
  ["this.camera.fov = 52;", "this.camera.fov = 52 + this.options.fov;"],
  ["this.camera.fov = 59 + Math.min(10, car.speed * 0.1);", "this.camera.fov = 59 + Math.min(10, car.speed * 0.1) + this.options.fov;"],
  ["if (car.surface !== 'road' && car.speed > 10", "if (this.options.cameraShake && car.surface !== 'road' && car.speed > 10"],
  ["this.pitCrew.visible = car.pitServicing;", "this.pitCrew.visible = car.pitServicing; this.racingLine.visible = this.options.racingLine;\n        this.headlight.position.set(car.x, 2.2, car.z); this.headlight.target.position.set(car.x + fx * 38, 0.1, car.z + fz * 38);"]
]);
