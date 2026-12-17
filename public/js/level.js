const KUNCI_SIMPAN = 'nirkabelQuest';

function bacaProgres() {
  try {
    const mentah = localStorage.getItem(KUNCI_SIMPAN);
    return mentah ? JSON.parse(mentah) : {};
  } catch (e) {
    return {};
  }
}

function simpanNilaiLevel(id, bintang, skor, benar) {
  try {
    const progres = bacaProgres();
    const lama = progres[String(id)];
    progres[String(id)] = {
      bintang: lama ? Math.max(lama.bintang || 0, bintang) : bintang,
      skor: lama ? Math.max(lama.skor || 0, skor) : skor,
      benar: lama ? Math.max(lama.benar || 0, benar) : benar
    };
    localStorage.setItem(KUNCI_SIMPAN, JSON.stringify(progres));
  } catch (e) {
    // Abaikan jika penyimpanan browser diblokir
  }
}

function acakSoal(kuisAsli) {
  return kuisAsli.map((item) => {
    const pasangan = item.pilihan.map((teks, idx) => ({ teks, adalahBenar: idx === item.benar }));
    for (let i = pasangan.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pasangan[i], pasangan[j]] = [pasangan[j], pasangan[i]];
    }
    return {
      tanya: item.tanya,
      pilihan: pasangan.map((p) => p.teks),
      benar: pasangan.findIndex((p) => p.adalahBenar),
      bahas: item.bahas
    };
  });
}

function tampilkanMateri(level) {
  document.getElementById('wadah-materi').innerHTML = level.materi.map((m) => `
    <div class="blok-materi">
      <h3>${m.sub}</h3>
      <p>${m.isi}</p>
    </div>
  `).join('');

  document.getElementById('wadah-istilah').innerHTML = `
    <h3>Istilah Penting</h3>
    <ul class="daftar-istilah">
      ${level.istilah.map((ist) => `<li><strong>${ist.kata}:</strong> ${ist.arti}</li>`).join('')}
    </ul>
  `;
}

function tampilkanVideo(video) {
  const wadah = document.getElementById('wadah-video');
  const id = video && video.id ? video.id.trim() : '';

  if (!id || id === 'ISI_ID_VIDEO_YOUTUBE') {
    wadah.innerHTML = `
      <div class="pesan-video">
        <p style="margin:0;">Video belum dipasang untuk level ini.</p>
      </div>
    `;
    return;
  }

  const judul = video.judul || 'Video Pembelajaran';
  const idAman = encodeURIComponent(id);
  wadah.innerHTML = `
    <p style="margin-top:0;"><strong>${judul}</strong></p>
    <div class="wadah-video">
      <iframe src="https://www.youtube-nocookie.com/embed/${idAman}" title="${judul}" loading="lazy" allowfullscreen></iframe>
    </div>
    <p style="margin:10px 0 0;font-size:0.95rem;">
      Video tidak bisa diputar? <a href="https://youtu.be/${idAman}" target="_blank" rel="noopener noreferrer">Tonton di YouTube</a>
    </p>
  `;
}

function jalankanSimulasi(level) {
  document.getElementById('petunjuk-simulasi').textContent = level.petunjukSimulasi;
  const wadah = document.getElementById('wadah-simulasi');
  const fungsiSim = SIMULASI[level.simulasi];

  if (typeof fungsiSim === 'function') {
    fungsiSim(wadah);
    document.getElementById('tombol-ulangi-sim').addEventListener('click', () => {
      wadah.innerHTML = '';
      fungsiSim(wadah);
    });
  } else {
    wadah.innerHTML = '<p>Simulasi belum tersedia untuk level ini.</p>';
  }
}

function jalankanKuis(level, totalLevel) {
  const wadah = document.getElementById('wadah-kuis');
  let daftarSoal = level.kuis;
  let indeks = 0;
  let jumlahBenar = 0;
  let sudahJawab = false;

  function renderSoal() {
    const soal = daftarSoal[indeks];
    sudahJawab = false;

    wadah.innerHTML = `
      <div class="kotak-soal">
        <div class="info-kuis">
          <span>SOAL ${indeks + 1} DARI ${daftarSoal.length}</span>
          <span>BENAR: ${jumlahBenar}</span>
        </div>
        <p class="teks-soal">${soal.tanya}</p>
        <div class="daftar-pilihan">
          ${soal.pilihan.map((teks, i) => `
            <button type="button" class="tombol-pilihan" data-opsi="${i}">${teks}</button>
          `).join('')}
        </div>
        <div id="wadah-umpan" class="tersembunyi"></div>
      </div>
    `;

    wadah.querySelectorAll('.tombol-pilihan').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (sudahJawab) return;
        sudahJawab = true;

        const pilihan = Number(btn.dataset.opsi);
        const adalahBenar = pilihan === soal.benar;
        if (adalahBenar) jumlahBenar += 1;

        wadah.querySelectorAll('.tombol-pilihan').forEach((b, i) => {
          b.disabled = true;
          if (i === soal.benar) b.classList.add('benar', 'anim-lompat');
          else if (i === pilihan) b.classList.add('salah', 'anim-goyang');
        });

        const umpan = document.getElementById('wadah-umpan');
        umpan.className = `umpan-balik ${adalahBenar ? 'benar anim-lompat' : 'salah anim-goyang'}`;
        umpan.innerHTML = `
          <p style="margin:0 0 10px;"><strong>${adalahBenar ? 'Benar!' : 'Kurang tepat.'}</strong> ${soal.bahas}</p>
          <button type="button" id="tombol-lanjut" class="tombol tombol-kecil">
            ${indeks + 1 < daftarSoal.length ? 'Soal Berikutnya' : 'Lihat Hasil Kuis'}
          </button>
        `;

        document.getElementById('tombol-lanjut').addEventListener('click', () => {
          indeks += 1;
          if (indeks < daftarSoal.length) renderSoal();
          else renderHasil();
        });
      });
    });
  }

  function renderHasil() {
    const skor = Math.round((jumlahBenar / daftarSoal.length) * 100);
    const lulus = skor >= 70;
    let bintang = 0;
    if (skor === 100) bintang = 3;
    else if (skor >= 85) bintang = 2;
    else if (skor >= 70) bintang = 1;

    const xp = jumlahBenar * 10;
    if (lulus) simpanNilaiLevel(level.id, bintang, skor, jumlahBenar);

    let ikonBintang = '';
    for (let i = 1; i <= 3; i++) {
      const src = i <= bintang ? 'img/bintang.svg' : 'img/bintang-kosong.svg';
      ikonBintang += `<img src="${src}" alt="" width="28" height="28" class="ikon-pixel">`;
    }

    const tombolLanjut = lulus && level.id < totalLevel
      ? `<a href="level.html?id=${level.id + 1}" class="tombol tombol-hijau">Level Berikutnya</a>`
      : `<a href="index.html" class="tombol tombol-hijau">Kembali ke Peta</a>`;

    wadah.innerHTML = `
      <div class="kotak-soal hasil-kuis">
        <div class="deret-bintang" style="justify-content:center;margin-bottom:12px;">${ikonBintang}</div>
        <h3 style="color:${lulus ? 'var(--hijau)' : 'var(--merah)'};font-size:1rem;">
          ${lulus ? 'LEVEL LULUS!' : 'BELUM LULUS'}
        </h3>
        <p>Nilai kamu: <strong>${skor}</strong> (${jumlahBenar}/${daftarSoal.length} benar) | XP didapat: <strong>+${xp}</strong></p>
        <p>${lulus ? 'Hebat! Level berikutnya sudah terbuka.' : 'Minimal nilai 70 untuk lulus. Ayo ulangi kuis!'}</p>
        <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin-top:16px;">
          <button type="button" id="tombol-ulangi-kuis" class="tombol tombol-sekunder">Ulangi Kuis</button>
          ${lulus ? tombolLanjut : ''}
        </div>
      </div>
    `;

    document.getElementById('tombol-ulangi-kuis').addEventListener('click', () => {
      daftarSoal = acakSoal(level.kuis);
      indeks = 0;
      jumlahBenar = 0;
      renderSoal();
    });
  }

  renderSoal();
}

async function muatLevel() {
  const params = new URLSearchParams(window.location.search);
  const idDiminta = Number(params.get('id')) || 1;

  try {
    const res = await fetch('data/levels.json');
    if (!res.ok) throw new Error('Gagal memuat JSON');
    const levels = await res.json();
    const level = levels.find((l) => l.id === idDiminta) || levels[0];

    document.title = `Level ${level.id}: ${level.judul} — NirKabel Quest`;
    document.getElementById('judul-level').textContent = `Level ${level.id}: ${level.judul}`;
    document.getElementById('ringkasan-level').textContent = level.ringkasan;
    document.getElementById('indikator-level').textContent = `Level ${level.id} dari ${levels.length}`;

    const progres = bacaProgres();
    const terbuka = level.id === 1 || Boolean(progres[String(level.id - 1)] && progres[String(level.id - 1)].bintang > 0);

    if (!terbuka) {
      document.getElementById('konten-level').classList.add('tersembunyi');
      document.getElementById('pesan-terkunci').classList.remove('tersembunyi');
      return;
    }

    tampilkanMateri(level);
    tampilkanVideo(level.video);
    jalankanSimulasi(level);
    jalankanKuis(level, levels.length);
  } catch (err) {
    document.getElementById('konten-level').innerHTML =
      '<p>Gagal memuat materi level. Pastikan server Node.js sedang berjalan.</p>';
  }
}

document.addEventListener('DOMContentLoaded', muatLevel);
