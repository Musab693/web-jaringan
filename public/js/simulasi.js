const REDUCED_MOTION = () =>
  Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

// Satu helper bersama untuk semua simulasi kanvas
function loop(kanvas, gambar) {
  let jalan = !REDUCED_MOTION();
  let id = 0;

  function tick(t) {
    if (!kanvas.isConnected) {
      cancelAnimationFrame(id);
      return;
    }
    if (jalan && !document.hidden) gambar(t);
    id = requestAnimationFrame(tick);
  }

  gambar(0);
  id = requestAnimationFrame(tick);
  return {
    jeda: () => { jalan = false; },
    putar: () => { jalan = true; },
    aktif: () => jalan,
    stop: () => cancelAnimationFrame(id)
  };
}

function pasangTombolPutarDom(wadah, tombol) {
  let jalan = !REDUCED_MOTION();
  const terapkan = () => {
    wadah.classList.toggle('jeda-animasi', !jalan);
    wadah.classList.toggle('sim-manual', jalan);
    tombol.textContent = jalan ? 'Jeda' : 'Putar';
  };
  terapkan();
  tombol.addEventListener('click', () => {
    jalan = !jalan;
    terapkan();
  });
}

function kabelVsNirkabel(wadah) {
  let mode = 'kabel';
  let jarak = 110;
  let fase = 0;
  const maxKabel = 145;
  const maxWifi = 210;

  wadah.innerHTML = `
    <div class="kontrol-sim">
      <button type="button" class="tombol tombol-kecil" data-mode="kabel">Mode Kabel</button>
      <button type="button" class="tombol tombol-kecil tombol-sekunder" data-mode="nirkabel">Mode Nirkabel</button>
      <button type="button" class="tombol tombol-kecil tombol-sekunder" id="btn-putar-sim">Jeda</button>
    </div>
    <div class="kontrol-sim">
      <label class="grup-slider">
        <span>Jarak Perangkat dari Router: <strong id="val-jarak-1">110</strong> cm (geser atau klik kanvas)</span>
        <input type="range" id="in-jarak-1" min="50" max="240" value="110">
      </label>
    </div>
    <canvas id="cv-kabel" width="560" height="230" aria-label="Simulasi jaringan kabel vs nirkabel"></canvas>
    <div id="info-kabel" class="kotak-info-sim"></div>
  `;

  const cv = wadah.querySelector('#cv-kabel');
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const slider = wadah.querySelector('#in-jarak-1');
  const btnPutar = wadah.querySelector('#btn-putar-sim');
  const info = wadah.querySelector('#info-kabel');

  function perbaruiInfo() {
    wadah.querySelector('#val-jarak-1').textContent = String(jarak);
    const putusKabel = mode === 'kabel' && jarak > maxKabel;
    const putusWifi = mode === 'nirkabel' && jarak > maxWifi;
    if (mode === 'kabel') {
      info.innerHTML = `
        <p style="margin:0 0 6px;"><strong>Mode Kabel:</strong> ${putusKabel ? '<span style="color:var(--merah);">Kabel tegang & putus! Perangkat tidak bisa digeser terlalu jauh.</span>' : 'Koneksi Laptop & Printer stabil, paket data mengalir lancar sepanjang kabel.'}</p>
        <p style="margin:0;"><strong>Catatan HP:</strong> HP tidak punya port LAN bawaan sehingga tidak bisa memakai kabel UTP langsung.</p>
      `;
    } else {
      info.innerHTML = `
        <p style="margin:0 0 6px;"><strong>Mode Nirkabel:</strong> ${putusWifi ? '<span style="color:var(--merah);">Di luar jangkauan gelombang WiFi! Dekatkan perangkat ke cincin router.</span>' : 'Laptop, HP, dan Printer bebas bergerak di dalam cincin gelombang router.'}</p>
        <p style="margin:0;"><strong>Mobilitas:</strong> Tinggi — tanpa tarikan kabel fisik.</p>
      `;
    }
  }

  function gambar(t) {
    if (t) fase += 0.04;
    ctx.fillStyle = '#101820';
    ctx.fillRect(0, 0, cv.width, cv.height);

    const rx = 70;
    const ry = cv.height / 2;
    const skala = (cv.width - 140) / 240;
    const tx = rx + Math.round(jarak * skala);
    const daftar = [
      { nama: 'Laptop', y: 45, bisaKabel: true },
      { nama: 'HP', y: 115, bisaKabel: false },
      { nama: 'Printer', y: 185, bisaKabel: true }
    ];

    // Cincin gelombang saat mode nirkabel
    if (mode === 'nirkabel') {
      const rMax = Math.round(maxWifi * skala);
      for (let i = 0; i < 3; i++) {
        const r = ((fase * 28 + i * (rMax / 3)) % rMax);
        ctx.strokeStyle = r > rMax * 0.78 ? '#ffd23f' : '#4dd0e1';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rx, ry, r, -Math.PI / 2, Math.PI / 2);
        ctx.stroke();
      }
      ctx.strokeStyle = '#3ddc84';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.arc(rx, ry, rMax, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    daftar.forEach((dev, idx) => {
      const nyambung = mode === 'kabel'
        ? (dev.bisaKabel && jarak <= maxKabel)
        : (jarak <= maxWifi);

      if (mode === 'kabel' && dev.bisaKabel) {
        ctx.strokeStyle = nyambung ? '#3ddc84' : '#ff5a5f';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(rx + 18, ry);
        if (nyambung) {
          ctx.lineTo(tx - 16, dev.y);
        } else {
          ctx.lineTo((rx + tx) / 2 - 12, (ry + dev.y) / 2);
        }
        ctx.stroke();
      } else if (mode === 'nirkabel' && nyambung) {
        ctx.strokeStyle = '#1b2a38';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(rx + 18, ry);
        ctx.lineTo(tx - 16, dev.y);
        ctx.stroke();
      }

      if (nyambung) {
        const p = (fase * 0.7 + idx * 0.3) % 1;
        const px = rx + 18 + (tx - 34 - rx) * p;
        const py = ry + (dev.y - ry) * p;
        ctx.fillStyle = mode === 'kabel' ? '#ffd23f' : '#4dd0e1';
        ctx.fillRect(Math.round(px) - 4, Math.round(py) - 4, 8, 8);
      }

      // Kotak perangkat
      ctx.fillStyle = nyambung ? '#3ddc84' : '#ff5a5f';
      ctx.fillRect(tx - 16, dev.y - 16, 32, 32);
      ctx.fillStyle = '#101820';
      ctx.fillRect(tx - 12, dev.y - 12, 24, 24);
      ctx.fillStyle = '#f4f1e8';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(dev.nama, tx + 22, dev.y + 4);
    });

    // Router
    ctx.fillStyle = '#f4f1e8';
    ctx.fillRect(rx - 18, ry - 16, 36, 32);
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(rx - 12, ry - 26, 4, 10);
    ctx.fillRect(rx + 8, ry - 26, 4, 10);
    ctx.fillStyle = '#1b2a38';
    ctx.fillRect(rx - 12, ry - 10, 24, 18);
    ctx.fillStyle = '#3ddc84';
    ctx.fillRect(rx - 8, ry - 2, 6, 4);
    ctx.fillStyle = '#4dd0e1';
    ctx.fillRect(rx + 2, ry - 2, 6, 4);
    ctx.fillStyle = '#f4f1e8';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('Router', rx - 20, ry + 32);
  }

  const ctrl = loop(cv, gambar);

  wadah.querySelectorAll('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      mode = btn.dataset.mode;
      wadah.querySelectorAll('[data-mode]').forEach((b) => {
        b.className = `tombol tombol-kecil ${b.dataset.mode === mode ? '' : 'tombol-sekunder'}`;
      });
      perbaruiInfo();
      gambar(0);
    });
  });

  slider.addEventListener('input', () => {
    jarak = Number(slider.value);
    perbaruiInfo();
    gambar(0);
  });

  cv.addEventListener('click', (e) => {
    const rect = cv.getBoundingClientRect();
    const xKlik = ((e.clientX - rect.left) / rect.width) * cv.width;
    const skala = (cv.width - 140) / 240;
    jarak = Math.max(50, Math.min(240, Math.round((xKlik - 70) / skala)));
    slider.value = String(jarak);
    perbaruiInfo();
    gambar(0);
  });

  btnPutar.textContent = ctrl.aktif() ? 'Jeda' : 'Putar';
  btnPutar.addEventListener('click', () => {
    if (ctrl.aktif()) ctrl.jeda();
    else ctrl.putar();
    btnPutar.textContent = ctrl.aktif() ? 'Jeda' : 'Putar';
  });

  perbaruiInfo();
}

function gelombang(wadah) {
  let frekuensi = 3;
  let amplitudo = 34;
  let fase = 0;

  wadah.innerHTML = `
    <div class="kontrol-sim">
      <button type="button" class="tombol tombol-kecil" id="preset-24">Preset 2,4 GHz</button>
      <button type="button" class="tombol tombol-kecil tombol-sekunder" id="preset-5">Preset 5 GHz</button>
      <button type="button" class="tombol tombol-kecil tombol-sekunder" id="btn-putar-gel">Jeda</button>
    </div>
    <div class="kontrol-sim">
      <label class="grup-slider">
        <span>Frekuensi: <strong id="nilai-frek">3</strong> gelombang</span>
        <input type="range" id="slider-frek" min="1" max="8" value="3">
      </label>
      <label class="grup-slider">
        <span>Amplitudo: <strong id="nilai-amp">34</strong> px</span>
        <input type="range" id="slider-amp" min="12" max="50" value="34">
      </label>
    </div>
    <canvas id="kanvas-gelombang" width="560" height="270" aria-label="Gelombang sinus bergerak dan perbandingan 2,4 GHz vs 5 GHz"></canvas>
    <div id="info-gelombang" class="kotak-info-sim"></div>
  `;

  const cv = wadah.querySelector('#kanvas-gelombang');
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const sliderFrek = wadah.querySelector('#slider-frek');
  const sliderAmp = wadah.querySelector('#slider-amp');
  const btnPutar = wadah.querySelector('#btn-putar-gel');
  const info = wadah.querySelector('#info-gelombang');

  function perbaruiInfo() {
    wadah.querySelector('#nilai-frek').textContent = String(frekuensi);
    wadah.querySelector('#nilai-amp').textContent = String(amplitudo);
    const band = frekuensi <= 4 ? 'Karakter 2,4 GHz (gelombang panjang, jangkauan luas)' : 'Karakter 5 GHz (gelombang rapat, kecepatan data tinggi)';
    info.innerHTML = `<p style="margin:0;"><strong>Analisis Gelombang:</strong> ${band}.</p>`;
  }

  function gambar(t) {
    if (t) fase += 0.06 + frekuensi * 0.015;
    ctx.fillStyle = '#101820';
    ctx.fillRect(0, 0, cv.width, cv.height);

    // Bagian atas: Gelombang interaktif bergerak
    const midTop = 65;
    ctx.strokeStyle = '#1b2a38';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, midTop);
    ctx.lineTo(cv.width, midTop);
    ctx.stroke();

    ctx.strokeStyle = frekuensi >= 5 ? '#ffd23f' : '#4dd0e1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 16; x <= cv.width - 16; x += 2) {
      const sudut = ((x - 16) / (cv.width - 32)) * Math.PI * 2 * frekuensi - fase;
      const y = midTop - Math.sin(sudut) * amplitudo;
      if (x === 16) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Pemisah panel perbandingan 2,4 GHz vs 5 GHz
    ctx.fillStyle = '#1b2a38';
    ctx.fillRect(0, 130, cv.width, 4);
    ctx.fillRect(cv.width / 2 - 2, 134, 4, 136);

    const panelData = [
      { x0: 0, judul: '2,4 GHz (Jangkauan Luas)', frek: 2, warna: '#4dd0e1', rMax: 52 },
      { x0: cv.width / 2, judul: '5 GHz (Cepat, Jarak Pendek)', frek: 6, warna: '#ffd23f', rMax: 30 }
    ];

    panelData.forEach((p) => {
      ctx.fillStyle = '#f4f1e8';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(p.judul, p.x0 + 12, 152);

      // Gelombang kecil
      ctx.strokeStyle = p.warna;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 12; x <= 140; x += 2) {
        const s = (x / 128) * Math.PI * 2 * p.frek - fase;
        const y = 185 - Math.sin(s) * 14;
        if (x === 12) ctx.moveTo(p.x0 + x, y);
        else ctx.lineTo(p.x0 + x, y);
      }
      ctx.stroke();

      // Lingkaran jangkauan membesar
      const cx = p.x0 + 215;
      const cy = 212;
      const rAnim = 8 + ((fase * 16) % (p.rMax - 8));
      ctx.strokeStyle = p.warna;
      ctx.beginPath();
      ctx.arc(cx, cy, rAnim, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#3ddc84';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(cx, cy, p.rMax, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#f4f1e8';
      ctx.fillRect(cx - 4, cy - 4, 8, 8);
    });
  }

  const ctrl = loop(cv, gambar);

  sliderFrek.addEventListener('input', () => {
    frekuensi = Number(sliderFrek.value);
    perbaruiInfo();
    gambar(0);
  });

  sliderAmp.addEventListener('input', () => {
    amplitudo = Number(sliderAmp.value);
    perbaruiInfo();
    gambar(0);
  });

  wadah.querySelector('#preset-24').addEventListener('click', () => {
    frekuensi = 2;
    amplitudo = 40;
    sliderFrek.value = '2';
    sliderAmp.value = '40';
    perbaruiInfo();
    gambar(0);
  });

  wadah.querySelector('#preset-5').addEventListener('click', () => {
    frekuensi = 7;
    amplitudo = 28;
    sliderFrek.value = '7';
    sliderAmp.value = '28';
    perbaruiInfo();
    gambar(0);
  });

  btnPutar.textContent = ctrl.aktif() ? 'Jeda' : 'Putar';
  btnPutar.addEventListener('click', () => {
    if (ctrl.aktif()) ctrl.jeda();
    else ctrl.putar();
    btnPutar.textContent = ctrl.aktif() ? 'Jeda' : 'Putar';
  });

  perbaruiInfo();
}

function standarWifi(wadah) {
  const dataStandar = {
    b: { nama: '802.11b', alias: 'Generasi awal', band: '2,4 GHz', kec: '11 Mbps', persenKec: 12, jangkauan: 55, paket: 1, durasi: '2.6s', ket: 'Standar lama, paket data mengalir jarang dan lambat.' },
    a: { nama: '802.11a', alias: 'Awal 5 GHz', band: '5 GHz', kec: '54 Mbps', persenKec: 22, jangkauan: 35, paket: 2, durasi: '2.2s', ket: 'Lebih cepat dari 11b tapi jangkauan lebih pendek.' },
    g: { nama: '802.11g', alias: 'Populer lama', band: '2,4 GHz', kec: '54 Mbps', persenKec: 25, jangkauan: 60, paket: 2, durasi: '2.0s', ket: 'Memakai 2,4 GHz dengan laju hingga 54 Mbps.' },
    n: { nama: '802.11n', alias: 'WiFi 4', band: '2,4 & 5 GHz', kec: '600 Mbps', persenKec: 52, jangkauan: 80, paket: 4, durasi: '1.3s', ket: 'Dual-band dengan aliran paket lebih padat.' },
    ac: { nama: '802.11ac', alias: 'WiFi 5', band: '5 GHz', kec: '3,5 Gbps', persenKec: 78, jangkauan: 68, paket: 6, durasi: '0.9s', ket: 'Kecepatan sangat tinggi di pita 5 GHz.' },
    ax: { nama: '802.11ax', alias: 'WiFi 6', band: '2,4 & 5 GHz', kec: '9,6 Gbps', persenKec: 100, jangkauan: 92, paket: 8, durasi: '0.65s', ket: 'Paket paling rapat, cepat, dan efisien untuk banyak perangkat.' }
  };

  const tantangan = [
    { soal: 'Aula sekolah berisi 40 laptop aktif bersamaan. Pilih standar paling efisien!', kunci: 'ax' },
    { soal: 'Kamu butuh standar khusus pita 5 GHz berjuluk WiFi 5 untuk streaming 4K.', kunci: 'ac' },
    { soal: 'Standar yang populer sebagai WiFi 4 dengan dukungan dual-band 2,4 & 5 GHz.', kunci: 'n' }
  ];

  let aktif = 'ax';
  let idxTantangan = 0;

  wadah.innerHTML = `
    <div class="kontrol-sim">
      ${Object.keys(dataStandar).map((k) => `
        <button type="button" class="tombol tombol-kecil ${k === aktif ? '' : 'tombol-sekunder'}" data-std="${k}">${dataStandar[k].nama}</button>
      `).join('')}
      <button type="button" class="tombol tombol-kecil tombol-sekunder" id="btn-putar-std">Jeda</button>
    </div>
    <div class="kotak-info-sim">
      <p id="std-judul" style="margin:0 0 6px;"></p>
      <p id="std-ket" style="margin:0 0 10px;"></p>
      <div style="font-size:0.9rem;margin-bottom:4px;">Kecepatan Relatif (<span id="std-kec"></span>):</div>
      <div class="bar-meter-luar" style="margin-bottom:10px;"><div id="bar-kec" class="bar-meter-isi cepat" style="width:0%;background-color:var(--kuning);"></div></div>
      <div style="font-size:0.9rem;margin-bottom:4px;">Jangkauan Relatif:</div>
      <div class="bar-meter-luar" style="margin-bottom:10px;"><div id="bar-jang" class="bar-meter-isi cepat" style="width:0%;"></div></div>
      <div style="font-size:0.9rem;">Kepadatan Aliran Paket Data:</div>
      <div id="jalur-std" class="jalur-paket"></div>
    </div>
    <div id="box-tantangan-std" class="kotak-info-sim" style="border-color: var(--kuning);">
      <p id="teks-misi-std" style="margin:0 0 8px;"></p>
      <button type="button" class="tombol tombol-hijau tombol-kecil" id="cek-tantangan"></button>
      <p id="hasil-tantangan" style="margin:8px 0 0;"></p>
    </div>
  `;

  function perbaruiTampilan() {
    const info = dataStandar[aktif];
    const misi = tantangan[idxTantangan];
    wadah.querySelector('#std-judul').innerHTML = `<strong>${info.nama} (${info.alias})</strong> — Pita: ${info.band}`;
    wadah.querySelector('#std-ket').textContent = info.ket;
    wadah.querySelector('#std-kec').textContent = info.kec;
    wadah.querySelector('#bar-kec').style.width = `${info.persenKec}%`;
    wadah.querySelector('#bar-jang').style.width = `${info.jangkauan}%`;

    let titik = '';
    for (let i = 0; i < info.paket; i++) {
      const jeda = (i * (parseFloat(info.durasi) / info.paket)).toFixed(2);
      titik += `<span class="titik-paket ${info.paket >= 6 ? 'hijau' : ''}" style="animation-duration:${info.durasi};animation-delay:-${jeda}s;"></span>`;
    }
    wadah.querySelector('#jalur-std').innerHTML = titik;
    wadah.querySelector('#teks-misi-std').innerHTML = `<strong>Mode Tantangan (${idxTantangan + 1}/${tantangan.length}):</strong> ${misi.soal}`;
    wadah.querySelector('#cek-tantangan').textContent = `Pilih ${info.nama} sebagai Jawaban`;
  }

  wadah.querySelectorAll('[data-std]').forEach((btn) => {
    btn.addEventListener('click', () => {
      aktif = btn.dataset.std;
      wadah.querySelectorAll('[data-std]').forEach((b) => {
        b.className = `tombol tombol-kecil ${b.dataset.std === aktif ? '' : 'tombol-sekunder'}`;
      });
      wadah.querySelector('#hasil-tantangan').textContent = '';
      perbaruiTampilan();
    });
  });

  wadah.querySelector('#cek-tantangan').addEventListener('click', () => {
    const box = wadah.querySelector('#box-tantangan-std');
    const hasil = wadah.querySelector('#hasil-tantangan');
    box.classList.remove('anim-lompat', 'anim-goyang');
    void box.offsetWidth;
    if (aktif === tantangan[idxTantangan].kunci) {
      box.style.borderColor = 'var(--hijau)';
      box.classList.add('anim-lompat');
      hasil.innerHTML = '<strong style="color:var(--hijau);">Benar!</strong> Standar ini tepat untuk skenario tersebut.';
      idxTantangan = (idxTantangan + 1) % tantangan.length;
      perbaruiTampilan();
    } else {
      box.style.borderColor = 'var(--merah)';
      box.classList.add('anim-goyang');
      hasil.innerHTML = '<strong style="color:var(--merah);">Kurang tepat.</strong> Perhatikan kecepatan & band lalu coba lagi.';
    }
  });

  pasangTombolPutarDom(wadah, wadah.querySelector('#btn-putar-std'));
  perbaruiTampilan();
}

function rakitJaringan(wadah) {
  const perangkat = [
    { id: 'router', nama: 'Wireless Router', ikon: 'router.svg' },
    { id: 'ap', nama: 'Access Point', ikon: 'antena.svg' },
    { id: 'controller', nama: 'Wireless Controller', ikon: 'sinyal.svg' },
    { id: 'nic', nama: 'Wireless NIC', ikon: 'laptop.svg' }
  ];

  const slotList = [
    { id: 's1', label: 'Slot 1: Gerbang internet & pembagi IP utama', benar: 'router', isi: null, status: '', salah: false },
    { id: 's2', label: 'Slot 2: Pemancar WiFi tambahan di Ruang Kelas 2', benar: 'ap', isi: null, status: '', salah: false },
    { id: 's3', label: 'Slot 3: Pengatur terpusat untuk 20 AP sekolah', benar: 'controller', isi: null, status: '', salah: false },
    { id: 's4', label: 'Slot 4: Kartu WiFi di dalam PC desktop siswa', benar: 'nic', isi: null, status: '', salah: false }
  ];

  let dipilih = 'router';
  let nyalaBeruntun = false;

  wadah.innerHTML = `
    <div class="kontrol-sim">
      ${perangkat.map((p) => `
        <button type="button" class="tombol tombol-kecil ${dipilih === p.id ? '' : 'tombol-sekunder'}" data-pilih="${p.id}">
          <img src="img/${p.ikon}" alt="" width="18" height="18" class="ikon-pixel"> ${p.nama}
        </button>
      `).join('')}
      <button type="button" class="tombol tombol-kecil tombol-sekunder" id="btn-putar-rakit">Jeda</button>
    </div>
    <p id="status-rakit" style="margin:0 0 8px;"></p>
    <div id="daftar-slot-rakit" class="daftar-slot"></div>
  `;

  function renderSlot() {
    const jumlahBenar = slotList.filter((s) => s.isi === s.benar).length;
    const semuaBenar = jumlahBenar === slotList.length;
    wadah.querySelector('#status-rakit').innerHTML = `<strong>Klik Slot Tujuan (${jumlahBenar}/4 benar):</strong>${semuaBenar ? ' <span style="color:var(--hijau);">Seluruh jaringan aktif!</span>' : ''}`;

    const box = wadah.querySelector('#daftar-slot-rakit');
    box.innerHTML = slotList.map((s, idx) => {
      const obj = perangkat.find((p) => p.id === s.isi);
      const benar = s.isi === s.benar;
      const kelasAnim = s.salah ? 'anim-goyang' : (benar ? 'anim-lompat' : '');
      const tunda = nyalaBeruntun ? `${idx * 0.18}s` : '0s';
      return `
        <button type="button" class="slot-target ${benar ? 'terisi' : ''} ${kelasAnim}" data-slot="${s.id}" style="text-align:left;color:var(--teks);border-color:${s.salah ? 'var(--merah)' : ''};">
          <div style="display:flex;justify-content:space-between;align-items:center;width:100%;">
            <strong>${s.label}</strong>
            <span class="lampu-led ${benar ? 'hijau anim-kedip' : (s.salah ? 'merah' : '')}" style="animation-delay:${tunda};"></span>
          </div>
          <span>${obj ? 'Terpasang: ' + obj.nama : 'Klik untuk pasang di sini'}</span>
          <div class="garis-koneksi ${benar ? 'terhubung' : ''}"></div>
          ${benar ? `<div class="jalur-paket" style="height:14px;"><span class="titik-paket hijau" style="top:1px;animation-delay:${tunda};"></span></div>` : ''}
          ${s.status ? `<span style="color:${benar ? 'var(--hijau)' : 'var(--merah)'};">${s.status}</span>` : ''}
        </button>
      `;
    }).join('');

    box.querySelectorAll('[data-slot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = slotList.find((s) => s.id === btn.dataset.slot);
        if (dipilih === slot.benar) {
          slot.isi = dipilih;
          slot.salah = false;
          slot.status = 'Tepat! Koneksi & paket data aktif.';
          nyalaBeruntun = slotList.every((x) => x.isi === x.benar);
          renderSlot();
        } else {
          slot.isi = null;
          slot.salah = true;
          slot.status = 'Belum cocok! Perangkat dikembalikan.';
          renderSlot();
          setTimeout(() => {
            slot.salah = false;
          }, 400);
        }
      });
    });
  }

  wadah.querySelectorAll('[data-pilih]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dipilih = btn.dataset.pilih;
      wadah.querySelectorAll('[data-pilih]').forEach((b) => {
        b.className = `tombol tombol-kecil ${b.dataset.pilih === dipilih ? '' : 'tombol-sekunder'}`;
      });
    });
  });

  pasangTombolPutarDom(wadah, wadah.querySelector('#btn-putar-rakit'));
  renderSlot();
}

function modeTopologi(wadah) {
  const modes = {
    adhoc: { nama: 'Ad-Hoc (IBSS)', ket: 'Dua perangkat bertukar paket langsung tanpa Access Point.' },
    infra: { nama: 'Infrastructure (BSS)', ket: 'Semua paket data klien melewati Access Point di tengah jaringan.' },
    repeater: { nama: 'Repeater', ket: 'Perangkat tengah memperpanjang jangkauan dengan memancarkan cincin gelombang kedua.' },
    roaming: { nama: 'Roaming (ESS)', ket: 'Perangkat bergerak dari AP 1 menuju AP 2; koneksi berpindah otomatis.' }
  };

  let aktif = 'infra';
  let fase = 0;

  wadah.innerHTML = `
    <div class="kontrol-sim">
      ${Object.keys(modes).map((k) => `
        <button type="button" class="tombol tombol-kecil ${k === aktif ? '' : 'tombol-sekunder'}" data-top="${k}">${modes[k].nama}</button>
      `).join('')}
      <button type="button" class="tombol tombol-kecil tombol-sekunder" id="btn-putar-top">Jeda</button>
    </div>
    <canvas id="cv-topologi" width="560" height="200" aria-label="Animasi alur data topologi nirkabel"></canvas>
    <div id="info-top" class="kotak-info-sim"></div>
    <div id="box-tantangan-top" class="kotak-info-sim" style="border-color: var(--kuning);">
      <p style="margin:0 0 8px;"><strong>Tantangan:</strong> Sekolah memakai dua AP di koridor agar laptop tidak putus saat siswa berjalan. Mode apakah yang bekerja?</p>
      <button type="button" class="tombol tombol-hijau tombol-kecil" id="jawab-top">Pilih Mode yang Sedang Aktif</button>
      <p id="hasil-top" style="margin:8px 0 0;"></p>
    </div>
  `;

  const cv = wadah.querySelector('#cv-topologi');
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  function drawNode(x, y, warna, label) {
    ctx.fillStyle = warna;
    ctx.fillRect(x - 16, y - 16, 32, 32);
    ctx.fillStyle = '#101820';
    ctx.fillRect(x - 10, y - 10, 20, 20);
    ctx.fillStyle = '#f4f1e8';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(label, x - 22, y + 30);
  }

  function drawPaket(x1, y1, x2, y2, p, warna) {
    const px = x1 + (x2 - x1) * p;
    const py = y1 + (y2 - y1) * p;
    ctx.fillStyle = warna;
    ctx.fillRect(Math.round(px) - 5, Math.round(py) - 5, 10, 10);
  }

  function gambar(t) {
    if (t) fase += 0.025;
    ctx.fillStyle = '#101820';
    ctx.fillRect(0, 0, cv.width, cv.height);
    const p = fase % 1;

    if (aktif === 'adhoc') {
      ctx.strokeStyle = '#4dd0e1';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(130, 95);
      ctx.lineTo(430, 95);
      ctx.stroke();
      drawPaket(130, 95, 430, 95, p, '#ffd23f');
      drawNode(130, 95, '#3ddc84', 'Laptop A');
      drawNode(430, 95, '#3ddc84', 'Laptop B');
    } else if (aktif === 'infra') {
      ctx.strokeStyle = '#3ddc84';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(100, 95);
      ctx.lineTo(280, 95);
      ctx.lineTo(460, 95);
      ctx.stroke();
      if (p < 0.5) drawPaket(100, 95, 280, 95, p * 2, '#ffd23f');
      else drawPaket(280, 95, 460, 95, (p - 0.5) * 2, '#4dd0e1');
      drawNode(100, 95, '#f4f1e8', 'Laptop');
      drawNode(280, 95, '#4dd0e1', 'AP Pusat');
      drawNode(460, 95, '#ffd23f', 'Router');
    } else if (aktif === 'repeater') {
      const r1 = 15 + ((fase * 65) % 95);
      const r2 = 15 + (((fase + 0.5) * 65) % 95);
      ctx.strokeStyle = '#4dd0e1';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(100, 95, r1, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ffd23f';
      ctx.beginPath(); ctx.arc(280, 95, r2, 0, Math.PI * 2); ctx.stroke();
      drawPaket(100, 95, 460, 95, p, '#3ddc84');
      drawNode(100, 95, '#4dd0e1', 'Router');
      drawNode(280, 95, '#ffd23f', 'Repeater');
      drawNode(460, 95, '#3ddc84', 'HP Klien');
    } else {
      const cx = 120 + 320 * (0.5 - 0.5 * Math.cos(fase * Math.PI));
      const keAp2 = cx > 280;
      ctx.strokeStyle = '#1b2a38';
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.arc(140, 65, 95, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(420, 65, 95, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);

      const apX = keAp2 ? 420 : 140;
      ctx.strokeStyle = '#3ddc84';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx, 135); ctx.lineTo(apX, 65); ctx.stroke();
      drawPaket(cx, 135, apX, 65, p, '#ffd23f');
      drawNode(140, 65, keAp2 ? '#f4f1e8' : '#3ddc84', 'AP 1');
      drawNode(420, 65, keAp2 ? '#3ddc84' : '#f4f1e8', 'AP 2');
      drawNode(Math.round(cx), 135, '#4dd0e1', 'Siswa');
    }
  }

  const ctrl = loop(cv, gambar);

  function perbaruiInfo() {
    wadah.querySelector('#info-top').innerHTML = `<p style="margin:0;"><strong>${modes[aktif].nama}:</strong> ${modes[aktif].ket}</p>`;
  }

  wadah.querySelectorAll('[data-top]').forEach((btn) => {
    btn.addEventListener('click', () => {
      aktif = btn.dataset.top;
      wadah.querySelectorAll('[data-top]').forEach((b) => {
        b.className = `tombol tombol-kecil ${b.dataset.top === aktif ? '' : 'tombol-sekunder'}`;
      });
      wadah.querySelector('#hasil-top').textContent = '';
      perbaruiInfo();
      gambar(0);
    });
  });

  wadah.querySelector('#jawab-top').addEventListener('click', () => {
    const box = wadah.querySelector('#box-tantangan-top');
    const h = wadah.querySelector('#hasil-top');
    box.classList.remove('anim-lompat', 'anim-goyang');
    void box.offsetWidth;
    if (aktif === 'roaming') {
      box.style.borderColor = 'var(--hijau)';
      box.classList.add('anim-lompat');
      h.innerHTML = '<strong style="color:var(--hijau);">Benar!</strong> Roaming pada ESS memindahkan koneksi antar AP secara otomatis.';
    } else {
      box.style.borderColor = 'var(--merah)';
      box.classList.add('anim-goyang');
      h.innerHTML = '<strong style="color:var(--merah);">Belum tepat.</strong> Coba pilih mode perpindahan koneksi antar dua AP.';
    }
  });

  const btnPutar = wadah.querySelector('#btn-putar-top');
  btnPutar.textContent = ctrl.aktif() ? 'Jeda' : 'Putar';
  btnPutar.addEventListener('click', () => {
    if (ctrl.aktif()) ctrl.jeda();
    else ctrl.putar();
    btnPutar.textContent = ctrl.aktif() ? 'Jeda' : 'Putar';
  });

  perbaruiInfo();
}

function kekuatanSinyal(wadah) {
  let jarak = 12;
  let dinding = 1;
  let antena = 'omni';
  let channelMode = 'bentrok';
  let fase = 0;

  wadah.innerHTML = `
    <div class="kontrol-sim">
      <label class="grup-slider">
        <span>Jarak ke AP: <strong id="val-jarak">12</strong> m</span>
        <input type="range" id="in-jarak" min="2" max="50" value="12">
      </label>
      <label class="grup-slider">
        <span>Jumlah Dinding: <strong id="val-dinding">1</strong></span>
        <input type="range" id="in-dinding" min="0" max="4" value="1">
      </label>
    </div>
    <div class="kontrol-sim">
      <button type="button" class="tombol tombol-kecil" id="btn-omni">Omnidirectional</button>
      <button type="button" class="tombol tombol-kecil tombol-sekunder" id="btn-dir">Directional</button>
      <button type="button" class="tombol tombol-kecil tombol-merah" id="btn-ch">Channel: Bentrok (6 vs 7)</button>
      <button type="button" class="tombol tombol-kecil tombol-sekunder" id="btn-putar-sig">Jeda</button>
    </div>
    <canvas id="cv-sinyal" width="560" height="220" aria-label="Visualisasi redaman sinyal, antena, dan interferensi channel"></canvas>
    <div id="hasil-sinyal" class="kotak-info-sim"></div>
  `;

  const cv = wadah.querySelector('#cv-sinyal');
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const inJarak = wadah.querySelector('#in-jarak');
  const inDinding = wadah.querySelector('#in-dinding');
  const btnOmni = wadah.querySelector('#btn-omni');
  const btnDir = wadah.querySelector('#btn-dir');
  const btnCh = wadah.querySelector('#btn-ch');
  const hasil = wadah.querySelector('#hasil-sinyal');

  function hitung() {
    const bonusAntena = antena === 'directional' ? 10 : 0;
    const penaltiCh = channelMode === 'bentrok' ? 8 : 0;
    const dbm = Math.max(-98, Math.min(-28, -32 - Math.round(jarak * 0.85) - dinding * 8 + bonusAntena - penaltiCh));
    const persen = Math.round(((dbm + 98) / 70) * 100);
    let warna = 'var(--hijau)';
    let label = 'Kuat';
    if (dbm < -75) { warna = 'var(--merah)'; label = 'Lemah'; }
    else if (dbm < -60) { warna = 'var(--kuning)'; label = 'Sedang'; }

    wadah.querySelector('#val-jarak').textContent = String(jarak);
    wadah.querySelector('#val-dinding').textContent = String(dinding);
    hasil.innerHTML = `
      <p style="margin:0 0 8px;"><strong>Kekuatan Sinyal:</strong> ${dbm} dBm — <span style="color:${warna};font-weight:700;">${label}</span> (${channelMode === 'bentrok' ? 'Terkena interferensi channel!' : 'Channel 1, 6, 11 bersih'})</p>
      <div class="bar-meter-luar"><div class="bar-meter-isi cepat" style="width:${persen}%;background-color:${warna};"></div></div>
    `;
  }

  function gambar(t) {
    if (t) fase += 0.04;
    ctx.fillStyle = '#101820';
    ctx.fillRect(0, 0, cv.width, cv.height);

    const apX = 75;
    const apY = 110;
    const skala = (cv.width - 150) / 50;
    const devX = apX + Math.round(jarak * skala);
    const maxR = antena === 'directional' ? 380 : 280;
    const batasDinding = dinding > 0 ? 155 : maxR;

    // Cincin gelombang dari AP
    for (let i = 0; i < 4; i++) {
      const r = ((fase * 50 + i * 70) % maxR);
      const teredam = r > batasDinding && dinding > 0;
      ctx.strokeStyle = r < 110 ? '#3ddc84' : (r < 200 ? '#ffd23f' : '#ff5a5f');
      ctx.globalAlpha = teredam ? Math.max(0.15, 0.7 - dinding * 0.15) : 1;
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (antena === 'directional') {
        ctx.arc(apX, apY, r, -0.35, 0.35);
      } else {
        ctx.arc(apX, apY, r, 0, Math.PI * 2);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Dinding beton
    for (let d = 0; d < dinding; d++) {
      ctx.fillStyle = '#f4f1e8';
      ctx.fillRect(155 + d * 12, 35, 6, 150);
    }

    // Demo interferensi AP tetangga
    const ap2X = cv.width - 75;
    const r2 = ((fase * 45) % 150);
    ctx.strokeStyle = channelMode === 'bentrok' ? '#ff5a5f' : '#4dd0e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ap2X, apY, r2, 0, Math.PI * 2);
    ctx.stroke();
    if (channelMode === 'bentrok' && Math.floor(fase * 4) % 2 === 0) {
      ctx.fillStyle = '#ff5a5f';
      ctx.fillRect(cv.width / 2 - 48, 12, 96, 22);
      ctx.fillStyle = '#101820';
      ctx.font = 'bold 11px monospace';
      ctx.fillText('INTERFERENSI!', cv.width / 2 - 42, 27);
    }

    // AP utama, AP tetangga, dan perangkat
    ctx.fillStyle = '#4dd0e1';
    ctx.fillRect(apX - 12, apY - 12, 24, 24);
    ctx.fillStyle = '#f4f1e8';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('AP 1', apX - 14, apY + 26);

    ctx.fillStyle = channelMode === 'bentrok' ? '#ff5a5f' : '#3ddc84';
    ctx.fillRect(ap2X - 10, apY - 10, 20, 20);
    ctx.fillStyle = '#f4f1e8';
    ctx.fillText(channelMode === 'bentrok' ? 'AP Ch7' : 'AP Ch11', ap2X - 24, apY + 26);

    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(devX - 10, apY - 10, 20, 20);
    ctx.fillStyle = '#f4f1e8';
    ctx.fillText('HP', devX - 8, apY + 26);
  }

  const ctrl = loop(cv, gambar);

  inJarak.addEventListener('input', () => { jarak = Number(inJarak.value); hitung(); gambar(0); });
  inDinding.addEventListener('input', () => { dinding = Number(inDinding.value); hitung(); gambar(0); });
  btnOmni.addEventListener('click', () => {
    antena = 'omni';
    btnOmni.className = 'tombol tombol-kecil';
    btnDir.className = 'tombol tombol-kecil tombol-sekunder';
    hitung();
    gambar(0);
  });
  btnDir.addEventListener('click', () => {
    antena = 'directional';
    btnDir.className = 'tombol tombol-kecil';
    btnOmni.className = 'tombol tombol-kecil tombol-sekunder';
    hitung();
    gambar(0);
  });
  btnCh.addEventListener('click', () => {
    channelMode = channelMode === 'bentrok' ? 'aman' : 'bentrok';
    btnCh.className = `tombol tombol-kecil ${channelMode === 'bentrok' ? 'tombol-merah' : 'tombol-hijau'}`;
    btnCh.textContent = channelMode === 'bentrok' ? 'Channel: Bentrok (6 vs 7)' : 'Channel: Aman (1, 6, 11)';
    hitung();
    gambar(0);
  });

  const btnPutar = wadah.querySelector('#btn-putar-sig');
  btnPutar.textContent = ctrl.aktif() ? 'Jeda' : 'Putar';
  btnPutar.addEventListener('click', () => {
    if (ctrl.aktif()) ctrl.jeda();
    else ctrl.putar();
    btnPutar.textContent = ctrl.aktif() ? 'Jeda' : 'Putar';
  });

  hitung();
}

function konfigurasiRouter(wadah) {
  wadah.innerHTML = `
    <div class="kontrol-sim">
      <button type="button" class="tombol tombol-kecil tombol-sekunder" id="btn-putar-cfg">Jeda</button>
      <div style="display:flex;align-items:center;gap:6px;">
        <span>LED Router:</span>
        <span id="led-pwr" class="lampu-led hijau"></span>
        <span id="led-wifi" class="lampu-led kuning"></span>
        <span id="led-net" class="lampu-led"></span>
      </div>
    </div>
    <div class="kotak-info-sim" style="margin-top:0;margin-bottom:14px;border-color:var(--kuning);">
      <strong>Misi:</strong> Atur SSID agar <strong>tidak bentrok</strong> dengan router tetangga di <strong>Channel 6</strong>, pakai lebar <strong>20 MHz</strong>, minimal <strong>WPA2</strong>, sandi ≥ <strong>8 karakter</strong>, dan aktifkan <strong>DHCP</strong>.
    </div>
    <div id="vis-channel" class="kotak-info-sim" style="margin-bottom:14px;"></div>
    <form id="form-router-sim" class="form-router">
      <label>Nama WiFi (SSID)<input type="text" id="cfg-ssid" value="WiFi-Lab-TKJ" maxlength="24"></label>
      <label>Channel 2,4 GHz
        <select id="cfg-channel">
          <option value="1">Channel 1</option>
          <option value="5">Channel 5</option>
          <option value="6" selected>Channel 6 (Dipakai tetangga)</option>
          <option value="7">Channel 7</option>
          <option value="11">Channel 11</option>
        </select>
      </label>
      <label>Lebar Channel
        <select id="cfg-lebar">
          <option value="20">20 MHz</option>
          <option value="40" selected>40 MHz</option>
        </select>
      </label>
      <label>Mode Keamanan
        <select id="cfg-aman">
          <option value="open">Terbuka (Tanpa Sandi)</option>
          <option value="wep">WEP (Usang)</option>
          <option value="wpa2">WPA2-AES</option>
          <option value="wpa3">WPA3-Personal</option>
        </select>
      </label>
      <label>Kata Sandi WiFi<input type="text" id="cfg-pass" value="12345"></label>
      <label>DHCP Server
        <select id="cfg-dhcp">
          <option value="off">Nonaktif</option>
          <option value="on">Aktif</option>
        </select>
      </label>
      <div><button type="submit" class="tombol tombol-hijau">Simpan & Uji Konfigurasi</button></div>
    </form>
    <div id="restart-bar" class="tersembunyi" style="margin-top:12px;">
      <p style="margin:0 0 6px;">Merestart router dan menerapkan pengaturan...</p>
      <div class="bar-meter-luar"><div id="restart-isi" class="bar-meter-isi cepat" style="width:0%;background-color:var(--cyan);"></div></div>
    </div>
    <div id="hasil-router" class="kotak-info-sim tersembunyi"></div>
  `;

  const chSel = wadah.querySelector('#cfg-channel');
  const vis = wadah.querySelector('#vis-channel');

  function gambarChannel() {
    const ch = chSel.value;
    const bentrok = ch !== '1' && ch !== '11';
    vis.innerHTML = `
      <div style="margin-bottom:6px;"><strong>Peta Cincin Channel 2,4 GHz:</strong></div>
      <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;">
        <span style="padding:6px 10px;border:3px solid var(--merah);" class="anim-gelombang">Tetangga: Channel 6</span>
        <span style="padding:6px 10px;border:3px solid ${bentrok ? 'var(--merah)' : 'var(--hijau)'};" class="${bentrok ? 'anim-goyang' : 'anim-gelombang'}">
          Router Kamu: Channel ${ch} (${bentrok ? 'Bentrok!' : 'Bebas Gangguan'})
        </span>
      </div>
    `;
  }

  chSel.addEventListener('change', gambarChannel);
  gambarChannel();

  wadah.querySelector('#form-router-sim').addEventListener('submit', (e) => {
    e.preventDefault();
    const ssidEl = wadah.querySelector('#cfg-ssid');
    const lebarEl = wadah.querySelector('#cfg-lebar');
    const amanEl = wadah.querySelector('#cfg-aman');
    const passEl = wadah.querySelector('#cfg-pass');
    const dhcpEl = wadah.querySelector('#cfg-dhcp');

    const barBox = wadah.querySelector('#restart-bar');
    const barIsi = wadah.querySelector('#restart-isi');
    const box = wadah.querySelector('#hasil-router');
    const ledWifi = wadah.querySelector('#led-wifi');
    const ledNet = wadah.querySelector('#led-net');

    box.classList.add('tersembunyi');
    barBox.classList.remove('tersembunyi');
    barIsi.style.width = '15%';
    ledWifi.className = 'lampu-led kuning anim-kedip';
    ledNet.className = 'lampu-led cyan anim-kedip';

    setTimeout(() => { barIsi.style.width = '100%'; }, 80);
    setTimeout(() => {
      barBox.classList.add('tersembunyi');
      const masalah = [];
      [ssidEl, chSel, lebarEl, amanEl, passEl, dhcpEl].forEach((el) => el.classList.remove('anim-goyang'));

      if (!ssidEl.value.trim()) { masalah.push('SSID tidak boleh kosong.'); ssidEl.classList.add('anim-goyang'); }
      if (chSel.value !== '1' && chSel.value !== '11') { masalah.push(`Channel ${chSel.value} bertumpuk dengan Channel 6.`); chSel.classList.add('anim-goyang'); }
      if (lebarEl.value !== '20') { masalah.push('Gunakan lebar 20 MHz di pita 2,4 GHz.'); lebarEl.classList.add('anim-goyang'); }
      if (amanEl.value !== 'wpa2' && amanEl.value !== 'wpa3') { masalah.push('Pilih keamanan minimal WPA2-AES.'); amanEl.classList.add('anim-goyang'); }
      if (passEl.value.length < 8) { masalah.push('Kata sandi minimal 8 karakter.'); passEl.classList.add('anim-goyang'); }
      if (dhcpEl.value !== 'on') { masalah.push('Aktifkan DHCP agar klien dapat IP otomatis.'); dhcpEl.classList.add('anim-goyang'); }

      box.classList.remove('tersembunyi', 'anim-lompat', 'anim-goyang');
      void box.offsetWidth;
      if (masalah.length === 0) {
        ledWifi.className = 'lampu-led hijau';
        ledNet.className = 'lampu-led hijau';
        box.style.borderColor = 'var(--hijau)';
        box.classList.add('anim-lompat');
        box.innerHTML = `<strong>Misi Berhasil!</strong> "${ssidEl.value.trim()}" memancar stabil di Channel ${chSel.value} (20 MHz).`;
      } else {
        ledWifi.className = 'lampu-led merah anim-kedip';
        ledNet.className = 'lampu-led merah';
        box.style.borderColor = 'var(--merah)';
        box.classList.add('anim-goyang');
        box.innerHTML = `<strong>Perlu Perbaikan:</strong><ul>${masalah.map((m) => `<li>${m}</li>`).join('')}</ul>`;
      }
    }, 550);
  });

  pasangTombolPutarDom(wadah, wadah.querySelector('#btn-putar-cfg'));
}

function keamananWifi(wadah) {
  const kasusList = [
    { judul: 'Kasus 1: Laptop mendapat IP 169.254.15.20 dan gagal akses web.', opsi: ['Layanan DHCP gagal memberi IP otomatis', 'Sinyal WiFi terlalu kuat', 'Antena bertipe omni'], benar: 0, led: { sig: 'hijau', auth: 'hijau', dhcp: 'merah', net: 'merah' }, info: 'IP 169.254.x.x berarti perangkat gagal memperoleh IP dari DHCP server.' },
    { judul: 'Kasus 2: Sinyal hanya 1 bar (-86 dBm) di ruang pojok dan sering putus.', opsi: ['Sinyal terlalu lemah, dekatkan AP atau tambah AP', 'Kata sandi terlalu panjang', 'DHCP aktif pada router'], benar: 0, led: { sig: 'merah', auth: 'hijau', dhcp: 'hijau', net: 'merah' }, info: 'Sinyal -86 dBm terlalu lemah akibat jarak atau redaman dinding.' }
  ];

  let idxKasus = 0;

  wadah.innerHTML = `
    <div class="kontrol-sim">
      <button type="button" class="tombol tombol-kecil tombol-sekunder" id="btn-putar-sec">Jeda</button>
    </div>
    <div class="kotak-info-sim" style="margin-top:0;">
      <p style="margin:0 0 8px;"><strong>A. Uji Kekuatan Enkripsi & Aliran Paket</strong></p>
      <div class="form-router">
        <label>Jenis Keamanan
          <select id="sec-proto">
            <option value="open">Terbuka (Tanpa Enkripsi)</option>
            <option value="wep">WEP</option>
            <option value="wpa">WPA-TKIP</option>
            <option value="wpa2" selected>WPA2-AES</option>
            <option value="wpa3">WPA3-Personal</option>
          </select>
        </label>
        <label>Contoh Kata Sandi<input type="text" id="sec-pass" value="tkj12345"></label>
      </div>
      <div style="margin-top:10px;">Estimasi Ketahanan Terhadap Bobol:</div>
      <div class="bar-meter-luar"><div id="bar-bobol" class="bar-meter-isi cepat" style="width:70%;"></div></div>
      <div id="paket-aman" class="jalur-paket" style="height:28px;"></div>
      <p id="sec-hasil" style="margin:8px 0 0;"></p>
    </div>
    <div id="box-evil" class="kotak-info-sim" style="border-color: var(--kuning);">
      <p style="margin:0 0 8px;"><strong>B. Waspada Evil Twin:</strong> Pilih jaringan sekolah yang aman untuk disambungkan!</p>
      <div class="daftar-pilihan">
        <button type="button" class="tombol-pilihan" data-ssid="palsu">WiFi-Sekolah-Free (Terbuka / Tanpa Sandi)</button>
        <button type="button" class="tombol-pilihan" data-ssid="asli">WiFi-Sekolah (Terkunci WPA2/WPA3)</button>
      </div>
      <p id="hasil-evil" style="margin:8px 0 0;"></p>
    </div>
    <div id="sec-kasus" class="kotak-info-sim"></div>
  `;

  const proto = wadah.querySelector('#sec-proto');
  const pass = wadah.querySelector('#sec-pass');

  function evaluasiSandi() {
    const p = proto.value;
    const sandi = pass.value;
    const kuat = /[A-Z]/.test(sandi) && /[0-9]/.test(sandi) && sandi.length >= 12;
    const bar = wadah.querySelector('#bar-bobol');
    const jalur = wadah.querySelector('#paket-aman');
    const hasil = wadah.querySelector('#sec-hasil');

    if (p === 'open' || p === 'wep') {
      bar.style.width = '15%';
      bar.style.backgroundColor = 'var(--merah)';
      jalur.innerHTML = '<span class="titik-paket merah" style="width:auto;padding:0 4px;height:18px;font-size:11px;color:#101820;font-weight:700;">DATA TERBUKA</span>';
      hasil.innerHTML = '<strong style="color:var(--merah);">Sangat Rentan:</strong> Paket mudah terbaca penyadap dan cepat ditembus.';
    } else if (p === 'wpa' || sandi.length < 8) {
      bar.style.width = '40%';
      bar.style.backgroundColor = 'var(--kuning)';
      jalur.innerHTML = '<span class="titik-paket" style="width:auto;padding:0 4px;height:18px;font-size:11px;color:#101820;font-weight:700;">[KUNCI LEMAH]</span>';
      hasil.innerHTML = '<strong style="color:var(--kuning);">Kurang Kuat:</strong> Gunakan minimal WPA2-AES dan sandi ≥ 8 karakter.';
    } else {
      bar.style.width = kuat ? '100%' : '75%';
      bar.style.backgroundColor = 'var(--hijau)';
      jalur.innerHTML = '<span class="titik-paket hijau" style="width:auto;padding:0 4px;height:18px;font-size:11px;color:#101820;font-weight:700;">[GEMBOK AMAN]</span>';
      hasil.innerHTML = `<strong style="color:var(--hijau);">${kuat ? 'Sangat Kuat:' : 'Aman:'}</strong> Paket terenkripsi aman dan tidak terbaca pihak luar.`;
    }
  }

  wadah.querySelectorAll('[data-ssid]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const box = wadah.querySelector('#box-evil');
      const h = wadah.querySelector('#hasil-evil');
      box.classList.remove('anim-lompat', 'anim-goyang');
      void box.offsetWidth;
      if (btn.dataset.ssid === 'asli') {
        box.style.borderColor = 'var(--hijau)';
        box.classList.add('anim-lompat');
        h.innerHTML = '<strong style="color:var(--hijau);">Aman!</strong> Kamu memilih SSID resmi yang terenkripsi.';
      } else {
        box.style.borderColor = 'var(--merah)';
        box.classList.add('anim-goyang');
        h.innerHTML = '<strong style="color:var(--merah);">Awas Evil Twin!</strong> Data bocor ke pemancar terbuka tiruan.';
      }
    });
  });

  function renderKasus(statusTerakhir) {
    const k = kasusList[idxKasus];
    const box = wadah.querySelector('#sec-kasus');
    const led = statusTerakhir === 'ok' ? { sig: 'hijau', auth: 'hijau', dhcp: 'hijau', net: 'hijau' } : k.led;
    box.innerHTML = `
      <p style="margin:0 0 8px;"><strong>C. Diagnosis Troubleshooting (${idxKasus + 1}/${kasusList.length})</strong></p>
      <div style="display:flex;flex-wrap:wrap;gap:12px;margin-bottom:10px;">
        <span><span class="lampu-led ${led.sig}"></span> Sinyal</span>
        <span><span class="lampu-led ${led.auth}"></span> Sandi</span>
        <span><span class="lampu-led ${led.dhcp}"></span> DHCP</span>
        <span><span class="lampu-led ${led.net}"></span> Internet</span>
      </div>
      <p style="margin:0 0 10px;">${k.judul}</p>
      <div class="daftar-pilihan">
        ${k.opsi.map((o, i) => `<button type="button" class="tombol-pilihan" data-diag="${i}">${o}</button>`).join('')}
      </div>
      <p id="umpan-diag" style="margin:10px 0 0;"></p>
    `;

    box.querySelectorAll('[data-diag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        box.classList.remove('anim-lompat', 'anim-goyang');
        void box.offsetWidth;
        if (Number(btn.dataset.diag) === k.benar) {
          box.classList.add('anim-lompat');
          idxKasus = (idxKasus + 1) % kasusList.length;
          renderKasus('ok');
          wadah.querySelector('#umpan-diag').innerHTML = `<strong style="color:var(--hijau);">Tepat!</strong> ${k.info}`;
        } else {
          box.classList.add('anim-goyang');
          wadah.querySelector('#umpan-diag').innerHTML = '<strong style="color:var(--merah);">Belum tepat.</strong> Periksa lampu indikator yang merah.';
        }
      });
    });
  }

  proto.addEventListener('change', evaluasiSandi);
  pass.addEventListener('input', evaluasiSandi);
  pasangTombolPutarDom(wadah, wadah.querySelector('#btn-putar-sec'));
  evaluasiSandi();
  renderKasus('');
}

const SIMULASI = {
  kabelVsNirkabel,
  gelombang,
  standarWifi,
  rakitJaringan,
  modeTopologi,
  kekuatanSinyal,
  konfigurasiRouter,
  keamananWifi
};
