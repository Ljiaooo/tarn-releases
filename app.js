(() => {
  'use strict';

  // ---------------------------------------------------------------------------
  // 1. Hero Topographic Route & Elevation Playhead Synchronization
  // Sample route: 武功山 · 绝望坡—金顶线（15.40 km，+1018 m）
  // ---------------------------------------------------------------------------
  const routePts = [
    { dist: 0.0, ele: 1420, grade: 4.8, x: 186, y: 406, label: '龙山村起点' },
    { dist: 1.8, ele: 1510, grade: 5.0, x: 248, y: 368, label: '林间石阶' },
    { dist: 3.5, ele: 1625, grade: 6.8, x: 314, y: 322, label: '高山草甸' },
    { dist: 5.2, ele: 1580, grade: -2.6, x: 386, y: 294, label: '发云界补给点' },
    { dist: 6.4, ele: 1680, grade: 8.3, x: 454, y: 252, label: '风车口脊线' },
    { dist: 8.6, ele: 1615, grade: -3.0, x: 528, y: 234, label: '绝望坡垭口' },
    { dist: 10.6, ele: 1742, grade: 6.4, x: 598, y: 190, label: '好汉坡' },
    { dist: 12.9, ele: 1810, grade: 3.0, x: 668, y: 156, label: '观音宕水源' },
    { dist: 14.1, ele: 1855, grade: 3.8, x: 722, y: 130, label: '吊马桩' },
    { dist: 15.4, ele: 1918, grade: 4.8, x: 774, y: 102, label: '武功山金顶' },
  ];
  const totalDist = routePts[routePts.length - 1].dist;

  const seekRange = document.getElementById('route-seek');
  const walkedPath = document.getElementById('hero-walked-path');
  const walkedCasing = document.getElementById('hero-walked-casing');
  const hikerHalo = document.getElementById('hero-hiker-halo');
  const hikerPuck = document.getElementById('hero-hiker-puck');
  const eleLine = document.getElementById('ele-playhead');
  const eleDot = document.getElementById('ele-dot');
  const seekSummary = document.getElementById('seek-summary');
  const playBtn = document.getElementById('btn-play-route');

  let playing = false;
  let rafId = 0;
  let lastTs = 0;
  let progressPct = 56; // Opens paused at 8.60 km · 绝望坡垭口
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function sampleRoute(pct) {
    const targetD = (Math.max(0, Math.min(100, pct)) / 100) * totalDist;
    let idx = 0;
    while (idx < routePts.length - 2 && routePts[idx + 1].dist < targetD) {
      idx++;
    }
    const a = routePts[idx];
    const b = routePts[idx + 1];
    const span = Math.max(0.0001, b.dist - a.dist);
    const t = Math.max(0, Math.min(1, (targetD - a.dist) / span));
    return {
      idx,
      t,
      dist: targetD,
      ele: a.ele + (b.ele - a.ele) * t,
      grade: a.grade + (b.grade - a.grade) * t,
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      label: t < 0.55 ? a.label : b.label,
    };
  }

  function renderPlayhead(pct) {
    progressPct = Math.max(0, Math.min(100, pct));
    const s = sampleRoute(progressPct);

    // Build walked polyline SVG path up to current interpolated point
    const segs = [`M ${routePts[0].x} ${routePts[0].y}`];
    for (let i = 1; i <= s.idx; i++) {
      segs.push(`L ${routePts[i].x} ${routePts[i].y}`);
    }
    segs.push(`L ${s.x.toFixed(1)} ${s.y.toFixed(1)}`);
    const dStr = segs.join(' ');
    if (walkedPath) walkedPath.setAttribute('d', dStr);
    if (walkedCasing) walkedCasing.setAttribute('d', dStr);
    if (hikerHalo) {
      hikerHalo.setAttribute('cx', s.x.toFixed(1));
      hikerHalo.setAttribute('cy', s.y.toFixed(1));
    }
    if (hikerPuck) {
      hikerPuck.setAttribute('cx', s.x.toFixed(1));
      hikerPuck.setAttribute('cy', s.y.toFixed(1));
    }

    // Elevation strip sync (viewBox 0 0 800 54, ele range 1380..1960)
    const ex = (progressPct / 100) * 784 + 8;
    const ey = 48 - ((s.ele - 1380) / (1960 - 1380)) * 40;
    if (eleLine) {
      eleLine.setAttribute('x1', ex.toFixed(1));
      eleLine.setAttribute('x2', ex.toFixed(1));
    }
    if (eleDot) {
      eleDot.setAttribute('cx', ex.toFixed(1));
      eleDot.setAttribute('cy', ey.toFixed(1));
    }

    if (seekSummary) {
      const sign = s.grade >= 0 ? '+' : '';
      seekSummary.textContent = `武功山示例轨迹 · ${s.dist.toFixed(2)} / ${totalDist.toFixed(2)} km · 海拔 ${Math.round(s.ele)} m · 坡度 ${sign}${s.grade.toFixed(1)}% · ${s.label}`;
    }
    if (seekRange && Number(seekRange.value) !== Math.round(progressPct)) {
      seekRange.value = String(Math.round(progressPct));
    }
  }

  function stopPlayback() {
    playing = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
    if (playBtn) {
      playBtn.textContent = '播放轨迹';
      playBtn.setAttribute('aria-pressed', 'false');
    }
  }

  function tick(ts) {
    if (!playing) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(80, ts - lastTs);
    lastTs = ts;
    progressPct += (dt / 1000) * 9.5;
    if (progressPct >= 100) {
      renderPlayhead(100);
      stopPlayback();
      return;
    }
    renderPlayhead(progressPct);
    rafId = requestAnimationFrame(tick);
  }

  if (seekRange) {
    seekRange.addEventListener('input', () => {
      if (playing) stopPlayback();
      renderPlayhead(Number(seekRange.value));
    });
  }

  if (playBtn) {
    playBtn.addEventListener('click', () => {
      if (playing) {
        stopPlayback();
        return;
      }
      if (reducedMotion.matches) {
        renderPlayhead(progressPct >= 99 ? 0 : 100);
        return;
      }
      if (progressPct >= 99) progressPct = 0;
      playing = true;
      lastTs = 0;
      playBtn.textContent = '暂停演示';
      playBtn.setAttribute('aria-pressed', 'true');
      rafId = requestAnimationFrame(tick);
    });
  }

  renderPlayhead(56);

  // ---------------------------------------------------------------------------
  // 2. Interactive Map Layer & Contour Workbench (Section 3)
  // ---------------------------------------------------------------------------
  const layerConfigs = {
    topo_light: {
      img: 'assets/thumb_topo_light.png',
      label: '地形图 · 档案暖纸（默认）',
      contourColor: '#6f4e28',
      dark: false,
    },
    topo_dark: {
      img: 'assets/thumb_topo_dark.png',
      label: '地形图 · 曜石夜行',
      contourColor: '#d8b78c',
      dark: true,
    },
    satellite: {
      img: 'assets/thumb_satellite.png',
      label: '卫星影像 + 等高线叠加',
      contourColor: '#f3ead8',
      dark: true,
    },
    minimal: {
      img: 'assets/thumb_minimal_light.png',
      label: '极简省电底图',
      contourColor: '#7a756b',
      dark: false,
    },
  };

  let wbLayer = 'topo_light';
  let wbInterval = 50;
  let wbContourOp = 50;
  let wbHillshade = 50;
  let wbOfflineOnly = false;

  const wbImg = document.getElementById('wb-bg-img');
  const wbShade = document.getElementById('wb-hillshade');
  const wbStatus = document.getElementById('wb-status-chip');
  const wbMeta = document.getElementById('wb-meta-chip');
  const wbContourMajor = document.getElementById('wb-contours-major');
  const wbContourMid = document.getElementById('wb-contours-mid');
  const wbContourFine = document.getElementById('wb-contours-fine');
  const wbOpRange = document.getElementById('wb-contour-op');
  const wbOpVal = document.getElementById('wb-contour-op-val');
  const wbHsRange = document.getElementById('wb-hillshade-op');
  const wbHsVal = document.getElementById('wb-hillshade-op-val');
  const wbOfflineCheck = document.getElementById('wb-offline-only');
  const wbResetBtn = document.getElementById('wb-reset-btn');
  const layerBtns = document.querySelectorAll('[data-wb-layer]');
  const intervalBtns = document.querySelectorAll('[data-wb-interval]');

  function renderWorkbench() {
    const activeKey = wbOfflineOnly && wbLayer === 'satellite' ? 'topo_light' : wbLayer;
    const cfg = layerConfigs[activeKey] || layerConfigs.topo_light;

    if (wbImg) {
      wbImg.src = cfg.img;
      wbImg.alt = cfg.label;
    }
    if (wbShade) {
      wbShade.style.opacity = String((wbHillshade / 100) * 0.85);
    }

    const op = wbContourOp / 100;
    if (wbContourMajor) {
      wbContourMajor.setAttribute('stroke', cfg.contourColor);
      wbContourMajor.style.opacity = String(Math.min(1, op * 1.15));
    }
    if (wbContourMid) {
      wbContourMid.setAttribute('stroke', cfg.contourColor);
      wbContourMid.style.opacity = wbInterval <= 50 ? String(op * 0.78) : '0';
    }
    if (wbContourFine) {
      wbContourFine.setAttribute('stroke', cfg.contourColor);
      wbContourFine.style.opacity = wbInterval <= 25 ? String(op * 0.58) : '0';
    }

    if (wbStatus) {
      wbStatus.textContent = wbOfflineOnly
        ? `离线模式 · ${activeKey === 'topo_dark' ? '暗夜护眼' : '日间原色'}`
        : cfg.label;
    }
    if (wbMeta) {
      const tier = wbInterval === 25 ? '25m 密' : wbInterval === 50 ? '50m 适中' : '100m 疏';
      wbMeta.textContent = `等高线 ${tier} · 透明度 ${wbContourOp}% · 山影 ${wbHillshade}%`;
    }
    if (wbOpVal) wbOpVal.textContent = `${wbContourOp}%`;
    if (wbHsVal) wbHsVal.textContent = `${wbHillshade}%`;

    layerBtns.forEach((btn) => {
      const k = btn.getAttribute('data-wb-layer');
      btn.setAttribute('aria-pressed', String(k === activeKey));
      btn.disabled = wbOfflineOnly && k === 'satellite';
    });
    intervalBtns.forEach((btn) => {
      const m = Number(btn.getAttribute('data-wb-interval'));
      btn.setAttribute('aria-pressed', String(m === wbInterval));
    });
  }

  layerBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      wbLayer = btn.getAttribute('data-wb-layer') || 'topo_light';
      renderWorkbench();
    });
  });

  intervalBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      wbInterval = Number(btn.getAttribute('data-wb-interval')) || 50;
      renderWorkbench();
    });
  });

  if (wbOpRange) {
    wbOpRange.addEventListener('input', () => {
      wbContourOp = Number(wbOpRange.value);
      renderWorkbench();
    });
  }
  if (wbHsRange) {
    wbHsRange.addEventListener('input', () => {
      wbHillshade = Number(wbHsRange.value);
      renderWorkbench();
    });
  }
  if (wbOfflineCheck) {
    wbOfflineCheck.addEventListener('change', () => {
      wbOfflineOnly = wbOfflineCheck.checked;
      renderWorkbench();
    });
  }
  if (wbResetBtn) {
    wbResetBtn.addEventListener('click', () => {
      wbLayer = 'topo_light';
      wbInterval = 50;
      wbContourOp = 50;
      wbHillshade = 50;
      wbOfflineOnly = false;
      if (wbOpRange) wbOpRange.value = '50';
      if (wbHsRange) wbHsRange.value = '50';
      if (wbOfflineCheck) wbOfflineCheck.checked = false;
      renderWorkbench();
    });
  }

  renderWorkbench();

  // ---------------------------------------------------------------------------
  // 3. Off-Route Hysteresis & Return Vector Inspector (Section 5)
  // ---------------------------------------------------------------------------
  const offRouteStates = {
    deviated: {
      safe: false,
      title: '偏离参考轨迹 74 m',
      sub: '向 274° 方向返回主步道 · 息屏时震动提醒',
      dotX: 432,
      dotY: 162,
      showReturn: true,
    },
    far: {
      safe: false,
      title: '偏离参考轨迹 1.24 km',
      sub: '超过 1000 m 自动换算 km · 点击弹窗居中定位参考轨迹',
      dotX: 544,
      dotY: 224,
      showReturn: true,
    },
    onroute: {
      safe: true,
      title: '已回到主步道 · 循迹正常',
      sub: '距绝望坡垭口 0.42 km · 累计爬升 +518 m',
      dotX: 312,
      dotY: 158,
      showReturn: false,
    },
  };

  const orBanner = document.getElementById('offroute-banner');
  const orTitle = document.getElementById('offroute-title');
  const orSub = document.getElementById('offroute-sub');
  const orDot = document.getElementById('offroute-dot');
  const orHalo = document.getElementById('offroute-halo');
  const orLine = document.getElementById('offroute-return-line');
  const orBtns = document.querySelectorAll('[data-offroute-state]');

  function setOffRouteState(key) {
    const st = offRouteStates[key] || offRouteStates.deviated;
    if (orBanner) orBanner.classList.toggle('is-safe', st.safe);
    if (orTitle) orTitle.textContent = st.title;
    if (orSub) orSub.textContent = st.sub;
    if (orDot) {
      orDot.setAttribute('cx', String(st.dotX));
      orDot.setAttribute('cy', String(st.dotY));
      orDot.setAttribute('fill', st.safe ? '#2b6e53' : '#c94e18');
    }
    if (orHalo) {
      orHalo.setAttribute('cx', String(st.dotX));
      orHalo.setAttribute('cy', String(st.dotY));
      orHalo.setAttribute('fill', st.safe ? 'rgba(43,110,83,0.22)' : 'rgba(201,78,24,0.22)');
    }
    if (orLine) {
      orLine.setAttribute('x1', String(st.dotX));
      orLine.setAttribute('y1', String(st.dotY));
      orLine.style.opacity = st.showReturn ? '1' : '0';
    }
    orBtns.forEach((b) => {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-offroute-state') === key));
    });
  }

  orBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      setOffRouteState(btn.getAttribute('data-offroute-state') || 'deviated');
    });
  });

  setOffRouteState('deviated');

  // ---------------------------------------------------------------------------
  // 4. 26-Week Activity Heatmap (Section 7 — Sample Data Clearly Labeled)
  // ---------------------------------------------------------------------------
  const heatmapEl = document.getElementById('heatmap-grid');
  const heatmapDetail = document.getElementById('heatmap-detail');
  if (heatmapEl) {
    const sampleHikes = {
      12: { date: '2026-07-11', dist: '14.2 km', asc: '+780 m', level: 3 },
      26: { date: '2026-07-25', dist: '18.9 km', asc: '+1310 m', level: 4 },
      47: { date: '2026-08-15', dist: '7.3 km', asc: '+420 m', level: 2 },
      61: { date: '2026-08-29', dist: '12.4 km', asc: '+680 m', level: 3 },
      75: { date: '2026-09-12', dist: '5.8 km', asc: '+260 m', level: 1 },
      96: { date: '2026-10-03', dist: '21.4 km', asc: '+1190 m', level: 4 },
      110: { date: '2026-10-17', dist: '13.8 km', asc: '+620 m', level: 3 },
      131: { date: '2026-11-07', dist: '9.6 km', asc: '+485 m', level: 2 },
      145: { date: '2026-11-21', dist: '15.2 km', asc: '+740 m', level: 3 },
      159: { date: '2026-12-05', dist: '11.8 km', asc: '+842 m', level: 3 },
      166: { date: '2026-12-12', dist: '6.4 km', asc: '+310 m', level: 1 },
      173: { date: '2026-12-19', dist: '19.5 km', asc: '+1120 m', level: 4 },
    };

    const frag = document.createDocumentFragment();
    let selectedCell = null;

    for (let i = 0; i < 182; i++) {
      const info = sampleHikes[i];
      const cell = document.createElement('span');
      cell.className = 'heat-cell';
      cell.dataset.level = info ? String(info.level) : '0';
      cell.dataset.idx = String(i);
      const show = () => {
        if (selectedCell) selectedCell.classList.remove('is-selected');
        selectedCell = cell;
        cell.classList.add('is-selected');
        if (heatmapDetail) {
          heatmapDetail.textContent = info
            ? `${info.date} · ${info.dist} · 爬升 ${info.asc}（示例数据）`
            : '当日无徒步记录（示例数据）';
        }
      };
      cell.addEventListener('mouseenter', show);
      if (i === 173) {
        selectedCell = cell;
        cell.classList.add('is-selected');
      }
      frag.appendChild(cell);
    }
    heatmapEl.appendChild(frag);

    const samplePickBtns = document.querySelectorAll('[data-heat-pick]');
    samplePickBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-heat-pick'));
        const info = sampleHikes[idx];
        const cell = heatmapEl.querySelector(`[data-idx="${idx}"]`);
        if (selectedCell) selectedCell.classList.remove('is-selected');
        if (cell) {
          selectedCell = cell;
          cell.classList.add('is-selected');
        }
        if (heatmapDetail && info) {
          heatmapDetail.textContent = `${info.date} · ${info.dist} · 爬升 ${info.asc}（示例数据）`;
        }
        samplePickBtns.forEach((b) =>
          b.setAttribute('aria-pressed', String(b === btn))
        );
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 5. Dynamic Sync from release.json + One-Click SHA-256 Copy
  // ---------------------------------------------------------------------------
  function applyReleaseMetadata(meta) {
    if (!meta || typeof meta !== 'object') return;
    const dlLinks = document.querySelectorAll('[data-release-download]');
    dlLinks.forEach((a) => {
      if (meta.downloadUrl) a.setAttribute('href', meta.downloadUrl);
      if (a.dataset.releaseLabel === 'short' && meta.tag) {
        a.textContent = `下载 ${meta.tag}`;
      } else if (meta.tag) {
        a.textContent = `下载 Android 安装包 (${meta.tag})`;
      }
    });

    const map = {
      'rel-version': `${meta.tag || ''}（versionCode ${meta.versionCode || ''} · ${meta.releasedAt || ''}）`,
      'rel-file': `${meta.apkFileName || ''}（${meta.apkSizeMb || ''} · ${meta.platform || ''}）`,
      'rel-sha': meta.sha256 || '',
      'hero-meta-text': `${meta.platform || 'Android 7.0+ (arm64-v8a)'} · ${meta.apkSizeMb || '42.5 MB'} · 覆盖安装保留本地数据 · `,
    };
    Object.entries(map).forEach(([id, text]) => {
      const el = document.getElementById(id);
      if (el && text) el.textContent = text;
    });

    const sumsLink = document.getElementById('rel-sums-link');
    if (sumsLink && meta.checksumsUrl) sumsLink.setAttribute('href', meta.checksumsUrl);
    const releaseLink = document.getElementById('rel-page-link');
    if (releaseLink && meta.releaseUrl) releaseLink.setAttribute('href', meta.releaseUrl);
    const issuesLink = document.getElementById('rel-issues-link');
    if (issuesLink && meta.issuesUrl) issuesLink.setAttribute('href', meta.issuesUrl);

    const clEl = document.getElementById('rel-changelog');
    if (clEl && Array.isArray(meta.changelog) && meta.changelog.length > 0) {
      clEl.innerHTML = '';
      meta.changelog.forEach((line) => {
        const li = document.createElement('li');
        li.textContent = line;
        clEl.appendChild(li);
      });
    }
  }

  if (window.location.protocol.startsWith('http')) {
    fetch('./release.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) applyReleaseMetadata(data);
      })
      .catch(() => {});
  }

  const copyShaBtn = document.getElementById('btn-copy-sha');
  if (copyShaBtn) {
    copyShaBtn.addEventListener('click', () => {
      const sha = document.getElementById('rel-sha')?.textContent?.trim();
      if (!sha) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(sha)
          .then(() => {
            copyShaBtn.textContent = '已复制';
            setTimeout(() => {
              copyShaBtn.textContent = '复制校验码';
            }, 1800);
          })
          .catch(() => {
            copyShaBtn.textContent = '请手动选中复制';
          });
      }
    });
  }
})();
