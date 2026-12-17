// Nested scene of prototype B. Imported only when the reader enters it,
// and disposed when they leave.
import { THREE } from '../shared.js';
import { feature } from 'https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/+esm';

const EVENTS = [
  { year: '753 до н. э.', title: 'Основание Рима', lat: 41.9, lon: 12.5, text: 'Традиционная дата. Из города на Тибре вырастет империя вокруг Средиземного моря.' },
  { year: '1453', title: 'Падение Константинополя', lat: 41.0, lon: 28.98, text: 'Османы берут столицу Византии.' },
  { year: '1492', title: 'Колумб достигает Америки', lat: 24.0, lon: -74.5, text: 'Первая высадка на Багамских островах.' },
  { year: '1961', title: 'Человек в космосе', lat: 45.96, lon: 63.3, text: 'Юрий Гагарин стартует с Байконура и облетает Землю.' },
];

const R = 2.6;
const RAD = Math.PI / 180;

async function worldTexture() {
  const topo = await (await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-110m.json')).json();
  const land = feature(topo, topo.objects.land);
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 1024;
  const g = c.getContext('2d');
  const X = (lon) => ((lon + 180) / 360) * c.width;
  const Y = (lat) => ((90 - lat) / 180) * c.height;
  g.fillStyle = '#101a3a';
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = '#22305c';
  g.lineWidth = 2;
  for (let lon = -180; lon <= 180; lon += 30) g.strokeRect(X(lon), 0, 0, c.height);
  for (let lat = -60; lat <= 60; lat += 30) g.strokeRect(0, Y(lat), c.width, 0);
  g.fillStyle = '#3f6f5c';
  g.strokeStyle = '#8fd6b4';
  const features = land.features ?? [land];
  for (const f of features) {
    const polygons = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
    for (const polygon of polygons) {
      // Draw three copies one map width apart, so a ring that crosses the
      // 180th meridian appears on both edges instead of striping the map.
      for (const shift of [-360, 0, 360]) {
        g.beginPath();
        for (const ring of polygon) {
          // Antarctica runs along the pole on purpose, so leave it as it is.
          const polar = ring.some(([, lat]) => lat < -89);
          let previous = ring[0][0];
          ring.forEach(([lon, lat], i) => {
            if (!polar) lon += Math.round((previous - lon) / 360) * 360;
            previous = lon;
            g[i ? 'lineTo' : 'moveTo'](X(lon + shift), Y(lat));
          });
          g.closePath();
        }
        g.fill('evenodd');
        g.stroke();
      }
    }
  }
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export async function createHistoryScene(canvas) {
  const texture = await worldTexture();
  const group = new THREE.Group();
  const dotGeometry = new THREE.SphereGeometry(0.07, 16, 8);
  const dotMaterial = () => new THREE.MeshBasicMaterial({ color: 0xffb454 });

  const globe = new THREE.Group();
  globe.add(new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), new THREE.MeshBasicMaterial({ map: texture })));
  const flat = new THREE.Group();
  const W = 10;
  const H = 5;
  flat.add(new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: texture })));
  flat.visible = false;

  const dots = EVENTS.map((e) => {
    const phi = (e.lon + 180) * RAD;
    const theta = (90 - e.lat) * RAD;
    const onGlobe = new THREE.Mesh(dotGeometry, dotMaterial());
    onGlobe.position.set(-R * Math.cos(phi) * Math.sin(theta), R * Math.cos(theta), R * Math.sin(phi) * Math.sin(theta));
    globe.add(onGlobe);
    const onFlat = new THREE.Mesh(dotGeometry, dotMaterial());
    onFlat.position.set((e.lon / 180) * (W / 2), (e.lat / 90) * (H / 2), 0.05);
    flat.add(onFlat);
    return [onGlobe, onFlat];
  });
  group.add(globe, flat);

  const ui = document.createElement('div');
  ui.className = 'history';
  ui.innerHTML = `
    <div class="head"><a class="btn" href="#map">← К карте знаний</a> <button class="mode">Плоская карта</button></div>
    <div class="card"><h3></h3><h2></h2><p></p></div>
    <div class="timeline">${EVENTS.map((e, i) => `<button data-i="${i}">${e.year}</button>`).join('')}</div>`;
  document.body.append(ui);

  let current = 0;
  const aim = { x: 0, y: 0 };
  const select = (i) => {
    current = i;
    const e = EVENTS[i];
    ui.querySelector('h3').textContent = e.year;
    ui.querySelector('h2').textContent = e.title;
    ui.querySelector('p').textContent = e.text;
    ui.querySelectorAll('.timeline button').forEach((b, k) => b.classList.toggle('on', k === i));
    dots.forEach((pair, k) => pair.forEach((d) => {
      d.scale.setScalar(k === i ? 2 : 1);
      d.material.color.set(k === i ? 0xff6b81 : 0xffb454);
    }));
    aim.x = e.lat * RAD;
    // shortest way round the globe
    const y = -Math.PI / 2 - e.lon * RAD;
    aim.y = y + Math.round((globe.rotation.y - y) / (2 * Math.PI)) * 2 * Math.PI;
  };
  ui.querySelectorAll('.timeline button').forEach((b) => b.addEventListener('click', () => select(Number(b.dataset.i))));
  ui.querySelector('.mode').addEventListener('click', (ev) => {
    flat.visible = !flat.visible;
    globe.visible = !flat.visible;
    ev.target.textContent = flat.visible ? 'Глобус' : 'Плоская карта';
  });

  let drag = null;
  const down = (e) => { drag = { x: e.clientX, y: e.clientY }; };
  const up = () => { drag = null; };
  const move = (e) => {
    if (!drag || !globe.visible) return;
    aim.y += (e.clientX - drag.x) * 0.006;
    aim.x = Math.max(-1.4, Math.min(1.4, aim.x + (e.clientY - drag.y) * 0.004));
    drag = { x: e.clientX, y: e.clientY };
  };
  canvas.addEventListener('pointerdown', down);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointermove', move);

  select(0);

  return {
    group,
    tick(dt) {
      const k = 1 - Math.exp(-4 * dt);
      globe.rotation.x += (aim.x - globe.rotation.x) * k;
      globe.rotation.y += (aim.y - globe.rotation.y) * k;
      dots[current].forEach((d) => d.scale.setScalar(2 + Math.sin(performance.now() / 250) * 0.4));
    },
    dispose() {
      canvas.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointermove', move);
      ui.remove();
      group.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
      texture.dispose();
    },
  };
}
