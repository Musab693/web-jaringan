const KUNCI_SIMPAN = 'nirkabelQuest';
const KUNCI_SESI_LOAD = 'nirkabelQuestLoaded';
const IKON_LEVEL = [
  'router.svg',
  'antena.svg',
  'sinyal.svg',
  'laptop.svg',
  'hp.svg',
  'antena.svg',
  'router.svg',
  'perisai.svg'
];

function bacaProgres() {
  try {
    const mentah = localStorage.getItem(KUNCI_SIMPAN);
    return mentah ? JSON.parse(mentah) : {};
  } catch (e) {
    return {};
  }
}

function simpanProgresKosong() {
  try {
    localStorage.removeItem(KUNCI_SIMPAN);
  } catch (e) {
    // Abaikan jika penyimpanan browser diblokir
  }
}

function jalankanLayarLoading() {
  const layar = document.getElementById('layar-loading');
  const bar = document.getElementById('bar-loading-isi');
  if (!layar || !bar) return;

  let sudahTampil = false;
  try {
    sudahTampil = sessionStorage.getItem(KUNCI_SESI_LOAD) === '1';
  } catch (e) {
    sudahTampil = false;
  }

  if (sudahTampil) return;

  layar.classList.remove('tersembunyi');
  let persen = 0;
  const interval = setInterval(() => {
    persen += 20;
    bar.style.width = `${Math.min(persen, 100)}%`;
    if (persen >= 100) {
      clearInterval(interval);
    }
  }, 250);

  setTimeout(() => {
    layar.classList.add('tersembunyi');
    try {
      sessionStorage.setItem(KUNCI_SESI_LOAD, '1');
    } catch (e) {
      // Abaikan jika sessionStorage diblokir
    }
  }, 1500);
}

function buatBintangHtml(jumlah) {
  let html = '<span class="deret-bintang" aria-label="' + jumlah + ' dari 3 bintang">';
  for (let i = 1; i <= 3; i++) {
    const src = i <= jumlah ? 'img/bintang.svg' : 'img/bintang-kosong.svg';
    html += `<img src="${src}" alt="" width="18" height="18" class="ikon-pixel">`;
  }
  html += '</span>';
  return html;
}

function tampilkanBeranda(levels) {
  const progres = bacaProgres();
  const wadahPeta = document.getElementById('peta-level');
  const elBintang = document.getElementById('stat-bintang');
  const elXp = document.getElementById('stat-xp');
  const elProgres = document.getElementById('stat-progres');
  const tombolMulai = document.getElementById('tombol-mulai');

  let totalBintang = 0;
  let totalXp = 0;
  let jumlahSelesai = 0;
  let levelBerikutnya = 1;

  levels.forEach((lvl) => {
    const data = progres[String(lvl.id)];
    if (data && data.bintang > 0) {
      totalBintang += data.bintang;
      const benar = typeof data.benar === 'number'
        ? data.benar
        : Math.round((data.skor / 100) * lvl.kuis.length);
      totalXp += benar * 10;
      jumlahSelesai += 1;
      if (lvl.id < levels.length) {
        levelBerikutnya = lvl.id + 1;
      } else {
        levelBerikutnya = lvl.id;
      }
    }
  });

  elBintang.textContent = String(totalBintang);
  elXp.textContent = String(totalXp);
  elProgres.textContent = `${jumlahSelesai}/${levels.length} level`;
  tombolMulai.href = `level.html?id=${levelBerikutnya}`;
  tombolMulai.textContent = jumlahSelesai === levels.length
    ? 'Ulangi Level Terakhir'
    : `Mulai Belajar (Level ${levelBerikutnya})`;

  wadahPeta.innerHTML = levels.map((lvl, idx) => {
    const data = progres[String(lvl.id)];
    const selesai = Boolean(data && data.bintang > 0);
    const prevData = idx === 0 ? { bintang: 1 } : progres[String(levels[idx - 1].id)];
    const terbuka = idx === 0 || Boolean(prevData && prevData.bintang > 0);

    let statusKelas = 'terkunci';
    let labelStatus = 'Terkunci';
    let badgeKelas = 'status-terkunci';
    if (selesai) {
      statusKelas = 'selesai';
      labelStatus = 'Selesai';
      badgeKelas = 'status-selesai';
    } else if (terbuka) {
      statusKelas = 'terbuka';
      labelStatus = 'Terbuka';
      badgeKelas = 'status-terbuka';
    }

    const ikonFile = terbuka ? (IKON_LEVEL[idx] || 'router.svg') : 'gembok.svg';
    const tag = terbuka ? 'a' : 'div';
    const atributLink = terbuka ? `href="level.html?id=${lvl.id}"` : 'aria-disabled="true"';

    return `
      <${tag} class="kartu-level ${statusKelas}" ${atributLink}>
        <div class="kartu-atas">
          <span class="nomor-level">LEVEL ${lvl.id}</span>
          <span class="label-status ${badgeKelas}">${labelStatus}</span>
        </div>
        <div class="kartu-ikon-judul">
          <img src="img/${ikonFile}" alt="Ikon Level ${lvl.id}" width="40" height="40" class="ikon-pixel">
          <div>
            <h3>${lvl.judul}</h3>
            <p class="tingkat-level">${lvl.tingkat}</p>
          </div>
        </div>
        <div class="kartu-bawah">
          ${selesai ? buatBintangHtml(data.bintang) : `<span>${terbuka ? 'Siap dipelajari' : 'Selesaikan level ' + (lvl.id - 1)}</span>`}
        </div>
      </${tag}>
    `;
  }).join('');
}

async function muatBeranda() {
  jalankanLayarLoading();

  try {
    const res = await fetch('data/levels.json');
    if (!res.ok) throw new Error('Gagal memuat data level');
    const levels = await res.json();
    tampilkanBeranda(levels);

    const tombolReset = document.getElementById('tombol-reset');
    tombolReset.addEventListener('click', () => {
      if (confirm('Hapus semua progres belajar, bintang, dan XP?')) {
        simpanProgresKosong();
        tampilkanBeranda(levels);
      }
    });
  } catch (err) {
    document.getElementById('peta-level').innerHTML =
      '<p>Gagal memuat data level. Pastikan server Node.js berjalan.</p>';
  }
}

document.addEventListener('DOMContentLoaded', muatBeranda);
