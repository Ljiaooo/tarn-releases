(() => {
  'use strict';

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;

  // ===========================================================================
  // 1. AMBIENT GENERATIVE TOPOGRAPHIC CONTOUR FIELD (Subtle 60fps Hero Canvas)
  // Whispered mountain altitude isolines that gently breathe & respond to pointer
  // ===========================================================================
  const heroCanvas = document.getElementById('ambient-contours');
  if (heroCanvas) {
    const ctx = heroCanvas.getContext('2d');
    let cw = 0, ch = 0, dpr = 1;
    let mx = 0.5, my = 0.45, targetMx = 0.5, targetMy = 0.45;
    let phase = 0;
    let canvasInView = true;

    function resizeCanvas() {
      const rect = heroCanvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cw = Math.max(300, rect.width);
      ch = Math.max(300, rect.height);
      heroCanvas.width = Math.round(cw * dpr);
      heroCanvas.height = Math.round(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawAmbientContours(t) {
      ctx.clearRect(0, 0, cw, ch);
      mx = lerp(mx, targetMx, 0.045);
      my = lerp(my, targetMy, 0.045);

      const lineCount = 13;
      const dxShift = (mx - 0.5) * 28;
      const dyShift = (my - 0.5) * 18;

      for (let i = 0; i < lineCount; i++) {
        const ratio = i / (lineCount - 1);
        const baseY = ch * (0.14 + ratio * 0.78) + dyShift * (0.4 + ratio * 0.6);
        const isIndex = i % 4 === 2;

        ctx.beginPath();
        const steps = 64;
        for (let s = 0; s <= steps; s++) {
          const u = s / steps;
          const x = u * (cw + 40) - 20;
          // Smooth multi-harmonic ridge isoline profile
          const ridgeA = Math.sin(u * Math.PI * 2.2 + i * 0.42 + t * 0.28) * (24 + i * 2.1);
          const ridgeB = Math.cos(u * Math.PI * 4.1 - i * 0.35 + t * 0.19) * 11;
          const peakLift = Math.exp(-Math.pow((u - (0.52 + (mx - 0.5) * 0.12)) / 0.26, 2)) * (-42 * (1 - ratio * 0.55));
          const y = baseY + ridgeA + ridgeB + peakLift;
          if (s === 0) ctx.moveTo(x + dxShift * 0.3, y);
          else ctx.lineTo(x + dxShift * 0.3, y);
        }

        ctx.lineWidth = isIndex ? 1.15 : 0.75;
        ctx.strokeStyle = isIndex
          ? 'rgba(230, 122, 60, 0.13)'
          : 'rgba(245, 244, 240, 0.065)';
        ctx.stroke();
      }
    }

    resizeCanvas();
    window.addEventListener('resize', () => {
      resizeCanvas();
      if (reducedMotion.matches) drawAmbientContours(0);
    });
    window.addEventListener('pointermove', (e) => {
      targetMx = clamp(e.clientX / Math.max(1, window.innerWidth), 0, 1);
      targetMy = clamp(e.clientY / Math.max(1, window.innerHeight), 0, 1);
    }, { passive: true });

    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver((entries) => {
        canvasInView = entries[0]?.isIntersecting ?? true;
        if (canvasInView) resume();
      }, { threshold: 0.01 });
      obs.observe(heroCanvas);
    }

    let frame = 0;
    const loop = () => {
      frame = 0;
      if (document.hidden || reducedMotion.matches || !canvasInView) return;
      phase += 0.012;
      drawAmbientContours(phase);
      frame = requestAnimationFrame(loop);
    };
    function resume() {
      if (!frame) loop();
    }
    drawAmbientContours(0);
    reducedMotion.addEventListener('change', resume);
    document.addEventListener('visibilitychange', resume);
    resume();
  }

  // ===========================================================================
  // 2. FLOATING TOP BAR SCROLL PROGRESS, ACTIVE NAV & STUDIO DEPTH SCALE
  // ===========================================================================
  const navHeader = document.getElementById('nav-header');
  const navProgress = document.getElementById('nav-progress');
  const studioStage = document.getElementById('studio-stage');
  const navLinks = document.querySelectorAll('[data-nav]');
  const navSectionIds = Array.from(navLinks, (link) => link.dataset.nav);

  // The menu stays a list of ordinary anchors. Keyboard and touch share its state.
  const menu = document.querySelector('.menu-toggle');
  const narrowNav = window.matchMedia('(max-width: 1023px)');
  const setMenu = (open) => {
    menu.setAttribute('aria-expanded', String(open));
    menu.textContent = open ? '关闭' : '菜单';
  };
  const refreshMenu = () => {
    setMenu(false);
    menu.hidden = !narrowNav.matches;
  };
  refreshMenu();
  narrowNav.addEventListener('change', refreshMenu);
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('click', (event) => {
    if (menu.getAttribute('aria-expanded') === 'true' && !menu.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menu.focus();
    }
  });
  navHeader.addEventListener('focusout', (event) => {
    if (!navHeader.contains(event.relatedTarget)) setMenu(false);
  });

  // Each panel controls the same map. Keep the user's last choice across rotations.
  const smallStudio = window.matchMedia('(max-width: 1020px)');
  const switcher = document.querySelector('.studio-switch');
  const switches = switcher.querySelectorAll('button');
  const refreshStudio = () => {
    switcher.hidden = !smallStudio.matches;
    for (const button of switches) {
      const panel = document.getElementById(button.getAttribute('aria-controls'));
      panel.hidden = smallStudio.matches && button.getAttribute('aria-pressed') !== 'true';
    }
  };
  switches.forEach((button) => button.addEventListener('click', () => {
    switches.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
    refreshStudio();
    if (!document.getElementById('controls-route').hidden) return;
    stopMotion();
  }));
  smallStudio.addEventListener('change', refreshStudio);
  refreshStudio();

  let scrollRaf = 0;
  function onScrollFrame() {
    scrollRaf = 0;
    const y = window.scrollY;
    const vh = window.innerHeight;
    const maxS = Math.max(1, document.documentElement.scrollHeight - vh);
    const ratio = clamp(y / maxS, 0, 1);

    if (navHeader) navHeader.classList.toggle('is-scrolled', y > 24);
    if (navProgress) navProgress.style.transform = `scaleX(${ratio.toFixed(4)})`;

    // Subtle Apple Keynote scale-in on studio stage as it enters viewport
    if (studioStage && !reducedMotion.matches) {
      const rect = studioStage.getBoundingClientRect();
      const enterP = clamp(1 - (rect.top - vh * 0.14) / (vh * 0.72), 0, 1);
      const scale = lerp(0.955, 1.0, enterP * (2 - enterP));
      studioStage.style.transform = `scale(${scale.toFixed(4)})`;
    }

    // Active top nav pill tracking
    let active = '';
    const probe = y + vh * 0.35;
    for (const id of navSectionIds) {
      const el = document.getElementById(id);
      if (el && el.offsetTop <= probe) active = id;
    }
    navLinks.forEach((a) => a.classList.toggle('is-active', a.dataset.nav === active));
  }

  window.addEventListener('scroll', () => {
    if (!scrollRaf) scrollRaf = requestAnimationFrame(onScrollFrame);
  }, { passive: true });
  onScrollFrame();

  // ===========================================================================
  // 3. STAGGERED BLUR-TO-SHARP SCROLL REVEALS & MOUSE SPECULAR CARD SHEEN
  // ===========================================================================
  document.documentElement.classList.add('motion-ready');
  const reveals = document.querySelectorAll('[data-reveal]');
  if (reducedMotion.matches || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('is-in'));
  } else {
    const revObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            revObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
    );
    reveals.forEach((el) => revObs.observe(el));
  }

  document.querySelectorAll('[data-specular]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
      card.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
    }, { passive: true });
  });

  // ===========================================================================
  // 4. REAL 武功山反穿.kml TRACK STUDIO (260 real points + smooth flight!)
  // ===========================================================================
  const track = window.TARN_TRACK_DATA || null;
  const pts = track ? track.points : [];
  const landmarks = track ? track.landmarks : [];
  const totalDist = track ? track.distanceKm : 23.67;
  const minEle = track ? track.minEleM : 565;
  const maxEle = track ? track.maxEleM : 1919;

  const walkedPathEl = document.getElementById('hero-walked-path');
  const walkedCasingEl = document.getElementById('hero-walked-casing');
  const hikerHalo = document.getElementById('hero-hiker-halo');
  const hikerPuck = document.getElementById('hero-hiker-puck');
  const landmarksG = document.getElementById('hero-landmarks');
  const endpointsG = document.getElementById('hero-endpoints');
  const eleAreaPath = document.getElementById('ele-area-path');
  const eleLinePath = document.getElementById('ele-line-path');
  const elePlayhead = document.getElementById('ele-playhead');
  const eleDot = document.getElementById('ele-dot');
  const eleBox = document.getElementById('ele-chart-box');
  const eleSvg = eleBox.querySelector('.ele-svg');
  const plot = eleLinePath.ownerSVGElement.viewBox.baseVal;
  const insetX = 4;
  const plotWidth = plot.width - 2 * insetX;
  const eleSpan = Math.max(100, maxEle - minEle);
  const elePoints = pts.map((p, i) => ({
    x: (insetX + i / Math.max(1, pts.length - 1) * plotWidth).toFixed(1),
    y: (61 - (p.e - minEle) / eleSpan * 51).toFixed(1),
  }));
  const seekRange = document.getElementById('route-seek');
  const seekSummary = document.getElementById('seek-summary');
  const playBtn = document.getElementById('btn-play-route');
  const resetBtn = document.getElementById('btn-reset-route');
  const jumpChips = document.querySelectorAll('[data-jump-km]');

  function buildSvgPath(list) {
    if (!list.length) return '';
    let d = `M ${list[0].x} ${list[0].y}`;
    for (let i = 1; i < list.length; i++) d += ` L ${list[i].x} ${list[i].y}`;
    return d;
  }

  function indexForKm(km) {
    let bestIdx = 0, bestDiff = Infinity;
    for (let i = 0; i < pts.length; i++) {
      const diff = Math.abs(pts[i].d - km);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  function nearestLandmark(distKm) {
    if (!landmarks.length) return '武功山脊线';
    let best = landmarks[0], bestDiff = Infinity;
    for (const lm of landmarks) {
      const diff = Math.abs(lm.d - distKm);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = lm;
      }
    }
    return bestDiff <= 1.25 ? best.name : `武功山脊线（近${best.name}）`;
  }

  let currentIdx = 132;
  let playing = false;
  let rafPlay = 0;
  let rafFlight = 0;
  let floatIdx = 132;
  let lastPlayTs = 0;

  if (pts.length >= 2) {
    const fullD = buildSvgPath(pts);
    ['jcard-sat-path'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.setAttribute('d', fullD);
    });

    const lineD = buildSvgPath(elePoints);
    if (eleLinePath) eleLinePath.setAttribute('d', lineD);
    if (eleAreaPath) eleAreaPath.setAttribute('d', `${lineD} L ${plot.width - insetX} 65 L ${insetX} 65 Z`);

    currentIdx = indexForKm(12.08);
    floatIdx = currentIdx;
    if (seekRange) {
      seekRange.max = String(pts.length - 1);
      seekRange.value = String(currentIdx);
    }

    if (landmarksG) {
      const ns = 'http://www.w3.org/2000/svg';
      landmarks.forEach((lm, idx) => {
        if (idx === 0 || idx === landmarks.length - 1) return;
        const c = document.createElementNS(ns, 'circle');
        c.setAttribute('cx', String(lm.x));
        c.setAttribute('cy', String(lm.y));
        c.setAttribute('r', lm.name === '武功山金顶' ? '7.5' : '5');
        c.setAttribute('fill', lm.name === '武功山金顶' ? '#e67a3c' : '#1f6e99');
        c.setAttribute('stroke', '#ffffff');
        c.setAttribute('stroke-width', '2.2');
        landmarksG.appendChild(c);
      });
    }

    if (endpointsG) {
      const sPt = pts[0];
      const ePt = pts[pts.length - 1];
      endpointsG.innerHTML = `
        <circle cx="${sPt.x}" cy="${sPt.y}" r="16" fill="#245e46" stroke="#ffffff" stroke-width="3" />
        <text x="${sPt.x}" y="${sPt.y + 5}" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="700">起</text>
        <circle cx="${ePt.x}" cy="${ePt.y}" r="16" fill="#285a80" stroke="#ffffff" stroke-width="3" />
        <text x="${ePt.x}" y="${ePt.y + 5}" text-anchor="middle" fill="#ffffff" font-size="14" font-weight="700">终</text>
      `;
    }

    if (track && track.offRouteZoom && track.offRouteZoom.points.length >= 2) {
      const zp = track.offRouteZoom.points;
      const zd = zp.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt[0]} ${pt[1]}`).join(' ');
      ['offroute-corridor', 'offroute-trail-casing', 'offroute-trail'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.setAttribute('d', zd);
      });
    }
  }

  function renderTrackAt(rawIdx) {
    if (!pts.length) return;
    const idx = clamp(Math.round(rawIdx), 0, pts.length - 1);
    currentIdx = idx;
    const p = pts[idx];

    let wd = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i <= idx; i++) wd += ` L ${pts[i].x} ${pts[i].y}`;
    if (walkedPathEl) walkedPathEl.setAttribute('d', wd);
    if (walkedCasingEl) walkedCasingEl.setAttribute('d', wd);
    if (hikerHalo) {
      hikerHalo.setAttribute('cx', String(p.x));
      hikerHalo.setAttribute('cy', String(p.y));
    }
    if (hikerPuck) {
      hikerPuck.setAttribute('cx', String(p.x));
      hikerPuck.setAttribute('cy', String(p.y));
    }

    // Only the curve stretches. Its cursor uses the same vertices, mapped
    // to the outer SVG in percentages so its radius stays in CSS pixels.
    const point = elePoints[idx];
    const x = `${100 * point.x / plot.width}%`;
    if (elePlayhead) {
      elePlayhead.setAttribute('x1', x);
      elePlayhead.setAttribute('x2', x);
    }
    if (eleDot) {
      eleDot.setAttribute('cx', x);
      eleDot.setAttribute('cy', `${100 * point.y / plot.height}%`);
    }

    if (seekSummary) {
      const sign = p.g >= 0 ? '+' : '';
      seekSummary.innerHTML = `<strong>${nearestLandmark(p.d)}</strong> · ${p.d.toFixed(2)} / ${totalDist.toFixed(2)} km · ${p.e} m · 坡度 ${sign}${p.g.toFixed(1)}%`;
    }
    if (seekRange) seekRange.setAttribute('aria-valuetext', p.d.toFixed(2) + ' 公里，海拔 ' + p.e + ' 米');
    if (seekRange && Number(seekRange.value) !== idx) {
      seekRange.value = String(idx);
    }

    jumpChips.forEach((chip) => {
      const targetKm = Number(chip.dataset.jumpKm);
      chip.setAttribute('aria-pressed', String(Math.abs(p.d - targetKm) < 0.75));
    });
  }

  function stopMotion() {
    playing = false;
    if (rafPlay) cancelAnimationFrame(rafPlay);
    if (rafFlight) cancelAnimationFrame(rafFlight);
    rafPlay = 0;
    rafFlight = 0;
    if (playBtn) {
      playBtn.textContent = '漫游轨迹';
      playBtn.setAttribute('aria-pressed', 'false');
    }
  }

  // Smooth eased trajectory flight between landmarks!
  function flyToIndex(targetIdx) {
    stopMotion();
    if (reducedMotion.matches) {
      floatIdx = targetIdx;
      renderTrackAt(targetIdx);
      return;
    }
    const startIdx = floatIdx;
    const startTime = performance.now();
    const dur = clamp(Math.abs(targetIdx - startIdx) * 6, 360, 880);
    const step = (now) => {
      const t = clamp((now - startTime) / dur, 0, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      floatIdx = lerp(startIdx, targetIdx, ease);
      renderTrackAt(floatIdx);
      if (t < 1) rafFlight = requestAnimationFrame(step);
      else rafFlight = 0;
    };
    rafFlight = requestAnimationFrame(step);
  }

  function tickPlay(ts) {
    if (!playing) return;
    if (!lastPlayTs) lastPlayTs = ts;
    const dt = Math.min(80, ts - lastPlayTs);
    lastPlayTs = ts;
    floatIdx += (dt / 1000) * 26;
    if (floatIdx >= pts.length - 1) {
      renderTrackAt(pts.length - 1);
      stopMotion();
      return;
    }
    renderTrackAt(floatIdx);
    rafPlay = requestAnimationFrame(tickPlay);
  }

  if (seekRange) {
    seekRange.addEventListener('input', () => {
      stopMotion();
      floatIdx = Number(seekRange.value);
      renderTrackAt(floatIdx);
    });
  }

  // Direct touch/pointer scrubbing right on the elevation SVG box!
  if (eleBox) {
    let scrubbingEle = false;
    const scrubEleFromEvent = (e) => {
      const rect = eleSvg.getBoundingClientRect();
      const x = (e.clientX - rect.left) / Math.max(1, rect.width) * plot.width;
      const frac = clamp((x - insetX) / plotWidth, 0, 1);
      stopMotion();
      floatIdx = frac * (pts.length - 1);
      renderTrackAt(floatIdx);
    };
    eleBox.addEventListener('pointerdown', (e) => {
      scrubbingEle = true;
      eleBox.setPointerCapture(e.pointerId);
      scrubEleFromEvent(e);
    });
    eleBox.addEventListener('pointermove', (e) => {
      if (scrubbingEle) scrubEleFromEvent(e);
    });
    eleBox.addEventListener('lostpointercapture', () => { scrubbingEle = false; });
    eleBox.addEventListener('pointerup', (e) => {
      scrubbingEle = false;
      try { eleBox.releasePointerCapture(e.pointerId); } catch (_) {}
    });
  }

  if (playBtn) {
    playBtn.addEventListener('click', () => {
      if (playing) {
        stopMotion();
        return;
      }
      stopMotion();
      if (currentIdx >= pts.length - 2) floatIdx = 0;
      else floatIdx = currentIdx;
      playing = true;
      lastPlayTs = 0;
      playBtn.textContent = '暂停漫游';
      playBtn.setAttribute('aria-pressed', 'true');
      rafPlay = requestAnimationFrame(tickPlay);
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => flyToIndex(indexForKm(12.08)));
  }

  jumpChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      flyToIndex(indexForKm(Number(chip.dataset.jumpKm)));
    });
  });

  renderTrackAt(currentIdx);

  // ===========================================================================
  // 5. HD MAP LAYER SWITCHER, GLIDER PILL & REAL DEM CONTOUR/HILLSHADE SLIDERS
  // ===========================================================================
  const layerConfigs = {
    topo_light: { img: 'assets/wugongshan_topo_light.jpg', short: '档案暖纸', ink: '#5b3c1c' },
    topo_dark: { img: 'assets/wugongshan_topo_dark.jpg', short: '曜石夜行', ink: '#e4c79c' },
    satellite: { img: 'assets/wugongshan_satellite.jpg', short: '卫星影像', ink: '#ffffff' },
    minimal: { img: 'assets/wugongshan_minimal.jpg', short: '极简省电', ink: '#9aa4b2' },
  };

  let wbLayer = 'topo_light';
  let wbInterval = 50;
  let wbContourOp = 50;
  let wbHillshade = 50;
  let wbOfflineOnly = false;

  const wbImg = document.getElementById('wb-bg-img');
  const wbShadeImg = document.getElementById('wb-hillshade');
  const wbContourLayer = document.getElementById('wb-contours-layer');
  const wbMetaReadout = document.getElementById('wb-meta-readout');
  const wbStatusMode = document.getElementById('wb-status-mode');
  const wbOpRange = document.getElementById('wb-contour-op');
  const wbOpVal = document.getElementById('wb-contour-op-val');
  const wbHsRange = document.getElementById('wb-hillshade-op');
  const wbHsVal = document.getElementById('wb-hillshade-op-val');
  const wbOfflineCheck = document.getElementById('wb-offline-only');
  const wbResetBtn = document.getElementById('wb-reset-btn');
  const intervalGlider = document.getElementById('interval-glider');
  const layerBtns = document.querySelectorAll('[data-wb-layer]');
  const intervalBtns = document.querySelectorAll('[data-wb-interval]');

  function renderWorkbench() {
    const activeKey = wbOfflineOnly && wbLayer === 'satellite' ? 'topo_light' : wbLayer;
    const cfg = layerConfigs[activeKey] || layerConfigs.topo_light;

    if (wbImg && !wbImg.src.endsWith(cfg.img)) {
      wbImg.src = cfg.img;
      wbImg.alt = `武功山反穿 ${cfg.short} 高清底图`;
    }
    if (wbShadeImg) {
      const shadeScale = activeKey === 'minimal' ? 0.35 : activeKey === 'satellite' ? 0.55 : 1.0;
      wbShadeImg.style.opacity = ((wbHillshade / 100) * shadeScale).toFixed(3);
    }
    if (wbContourLayer) {
      const maskUrl = `url("assets/wugongshan_contours_${wbInterval}.webp")`;
      wbContourLayer.style.webkitMaskImage = maskUrl;
      wbContourLayer.style.maskImage = maskUrl;
      wbContourLayer.style.backgroundColor = cfg.ink;
      const visOp = wbContourOp <= 0 ? 0 : clamp((wbContourOp / 100) * 1.15, 0, 1);
      wbContourLayer.style.opacity = visOp.toFixed(3);
    }

    if (wbMetaReadout) {
      wbMetaReadout.textContent = `${cfg.short} · 等高线 ${wbInterval}m · 透明度 ${wbContourOp}% · 山影 ${wbHillshade}%`;
    }
    if (wbStatusMode) {
      wbStatusMode.textContent = wbOfflineOnly
        ? `离线示例 · ${cfg.short}`
        : `图层示例 · ${cfg.short}`;
    }
    if (wbOpVal) wbOpVal.textContent = `${wbContourOp}%`;
    if (wbHsVal) wbHsVal.textContent = `${wbHillshade}%`;

    layerBtns.forEach((btn) => {
      const k = btn.getAttribute('data-wb-layer');
      btn.setAttribute('aria-pressed', String(k === activeKey));
      btn.disabled = wbOfflineOnly && k === 'satellite';
    });

    const idxMap = { 25: 0, 50: 1, 100: 2 };
    const activeIdx = idxMap[wbInterval] ?? 1;
    if (intervalGlider) {
      intervalGlider.style.transform = `translateX(${activeIdx * 100}%)`;
    }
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

  // ===========================================================================
  // 6. INTERACTIVE SATELLITE ↔ TOPOGRAPHIC SPLIT-CURTAIN LENS
  // ===========================================================================
  const compareStage = document.getElementById('compare-stage');
  const compareKnob = document.getElementById('compare-knob');
  if (compareStage && compareKnob) {
    let splitPct = 52;
    let draggingCompare = false;

    function setSplit(pct) {
      splitPct = clamp(pct, 8, 92);
      compareStage.style.setProperty('--split', `${splitPct.toFixed(2)}%`);
      compareKnob.setAttribute('aria-valuenow', String(Math.round(splitPct)));
    }

    function updateFromPointer(clientX) {
      const rect = compareStage.getBoundingClientRect();
      setSplit(((clientX - rect.left) / Math.max(1, rect.width)) * 100);
    }

    compareStage.addEventListener('pointerdown', (e) => {
      draggingCompare = true;
      compareStage.classList.add('is-dragging');
      compareStage.setPointerCapture(e.pointerId);
      updateFromPointer(e.clientX);
    });
    compareStage.addEventListener('pointermove', (e) => {
      if (draggingCompare) updateFromPointer(e.clientX);
    });
    compareStage.addEventListener('lostpointercapture', () => {
      draggingCompare = false;
      compareStage.classList.remove('is-dragging');
    });
    compareStage.addEventListener('pointerup', (e) => {
      draggingCompare = false;
      compareStage.classList.remove('is-dragging');
      try { compareStage.releasePointerCapture(e.pointerId); } catch (_) {}
    });
    compareKnob.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); setSplit(splitPct - 4); }
      if (e.key === 'ArrowRight') { e.preventDefault(); setSplit(splitPct + 4); }
    });

    compareKnob.addEventListener('keydown', (event) => {
      if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault();
        setSplit(event.key === 'Home' ? 8 : 92);
      }
    });
  }

  // ===========================================================================
  // 7. OFF-ROUTE INSPECTOR, 山记 COVER CROSS-FADE & HEATMAP WAVE REVEAL
  // ===========================================================================
  const offRouteStates = {
    deviated: {
      safe: false,
      title: '偏离参考轨迹 74 m',
      sub: '示例方位 274° · 返回参考轨迹',
      dotX: 636,
      dotY: 302,
      showReturn: true,
    },
    far: {
      safe: false,
      title: '偏离参考轨迹 1.24 km',
      sub: '示例距离超过 1 公里，显示为千米',
      dotX: 774,
      dotY: 288,
      showReturn: true,
    },
    onroute: {
      safe: true,
      title: '已回到主步道 · 循迹正常',
      sub: '距观音宕营地 1.18 km · 累计爬升 +1,526 m',
      dotX: 504.5,
      dotY: 310.7,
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
      orDot.setAttribute('fill', st.safe ? '#3dbb85' : '#e67a3c');
    }
    if (orHalo) {
      orHalo.setAttribute('cx', String(st.dotX));
      orHalo.setAttribute('cy', String(st.dotY));
      orHalo.setAttribute('fill', st.safe ? 'rgba(61,187,133,0.3)' : 'rgba(230,122,60,0.3)');
    }
    if (orLine) {
      orLine.setAttribute('x1', String(st.dotX));
      orLine.setAttribute('y1', String(st.dotY));
      orLine.style.opacity = st.showReturn ? '1' : '0';
    }
    orBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.offrouteState === key)));
  }

  orBtns.forEach((btn) => {
    btn.addEventListener('click', () => setOffRouteState(btn.dataset.offrouteState || 'deviated'));
  });
  setOffRouteState('deviated');

  // Interactive Offline Corridor Width Toggle (1 / 2 / 5 km)
  const corridorConfigs = {
    1: { width: 22, label: '沿轨迹 ±1 km 范围', size: '示例 18.4 MB' },
    2: { width: 40, label: '沿轨迹 ±2 km 范围', size: '示例 36.2 MB' },
    5: { width: 64, label: '沿轨迹 ±5 km 范围', size: '示例 78.5 MB' },
  };
  const corridorBand = document.getElementById('corridor-band');
  const corridorLabel = document.getElementById('corridor-label');
  const corridorSize = document.getElementById('corridor-size');
  const corridorBtns = document.querySelectorAll('[data-corridor]');
  corridorBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const km = Number(btn.dataset.corridor) || 2;
      const cfg = corridorConfigs[km] || corridorConfigs[2];
      if (corridorBand) corridorBand.setAttribute('stroke-width', String(cfg.width));
      if (corridorLabel) corridorLabel.textContent = cfg.label;
      if (corridorSize) corridorSize.textContent = cfg.size;
      corridorBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    });
  });

  // 山记 Cover Switcher (smooth scale + cross-fade)
  const jTopo = document.getElementById('jcover-topo');
  const jSat = document.getElementById('jcover-sat');
  const jBtns = document.querySelectorAll('[data-jcover]');
  jBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.jcover;
      if (jTopo) jTopo.classList.toggle('is-hidden', mode !== 'topo');
      if (jSat) jSat.classList.toggle('is-hidden', mode !== 'sat');
      jBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    });
  });

  // 26-Week Heatmap with Staggered Diagonal Cascade Reveal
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
      173: { date: '2026-12-19', dist: '23.67 km', asc: '+2279 m（武功山反穿）', level: 4 },
    };

    const frag = document.createDocumentFragment();
    let selectedCell = null;
    for (let i = 0; i < 182; i++) {
      const col = Math.floor(i / 7);
      const row = i % 7;
      const info = sampleHikes[i];
      const cell = document.createElement('span');
      cell.className = 'heat-cell';
      cell.dataset.level = info ? String(info.level) : '0';
      cell.dataset.idx = String(i);
      cell.style.transitionDelay = `${(col * 14 + row * 12)}ms`;
      cell.addEventListener('mouseenter', () => {
        if (!info) return;
        if (selectedCell) selectedCell.classList.remove('is-selected');
        pickBtns.forEach((button) => button.setAttribute('aria-pressed', String(Number(button.dataset.heatPick) === i)));
        selectedCell = cell;
        cell.classList.add('is-selected');
        if (heatmapDetail) {
          heatmapDetail.textContent = info
            ? `${info.date} · ${info.dist} · 爬升 ${info.asc}`
            : '当日无徒步记录（示例）';
        }
      });
      if (i === 173) {
        selectedCell = cell;
        cell.classList.add('is-selected');
      }
      frag.appendChild(cell);
    }
    heatmapEl.appendChild(frag);

    if (reducedMotion.matches || !('IntersectionObserver' in window)) {
      heatmapEl.classList.add('is-visible');
    } else {
      const hObs = new IntersectionObserver((entries) => {
        if (entries[0]?.isIntersecting) {
          heatmapEl.classList.add('is-visible');
          hObs.disconnect();
        }
      }, { threshold: 0.2 });
      hObs.observe(heatmapEl);
    }

    const pickBtns = document.querySelectorAll('[data-heat-pick]');
    pickBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.heatPick);
        const info = sampleHikes[idx];
        const cell = heatmapEl.querySelector(`[data-idx="${idx}"]`);
        if (selectedCell) selectedCell.classList.remove('is-selected');
        if (cell) {
          selectedCell = cell;
          cell.classList.add('is-selected');
        }
        if (heatmapDetail && info) {
          heatmapDetail.textContent = `${info.date} · ${info.dist} · 爬升 ${info.asc}`;
        }
        pickBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      });
    });
  }

  // ===========================================================================
  // 8. DYNAMIC SYNC FROM release.json + ONE-CLICK SHA-256 COPY
  // ===========================================================================
  function applyReleaseMetadata(meta) {
    // 同一发布标签可能替换安装包。旧清单或残缺的请求结果不能覆盖页面内的完整版本信息。
    const currentBuild = 2020;
    const releaseBase = 'https://github.com/Ljiaooo/tarn-releases/releases/';
    if (!meta || !Number.isInteger(meta.versionCode) || meta.versionCode < currentBuild ||
        !/^v\d+\.\d+\.\d+$/.test(meta.tag) || meta.tag !== 'v' + meta.version ||
        !/^[a-f0-9]{64}$/i.test(meta.sha256) || !meta.platform || !meta.apkSizeMb ||
        !/^\d{4}-\d{2}-\d{2}/.test(meta.releasedAt) ||
        meta.apkFileName !== 'tarn-' + meta.tag + '-android-arm64-v8a.apk' ||
        meta.downloadUrl !== releaseBase + 'download/' + meta.tag + '/' + meta.apkFileName ||
        meta.checksumsUrl !== releaseBase + 'download/' + meta.tag + '/SHA256SUMS.txt' ||
        meta.releaseUrl !== releaseBase + 'tag/' + meta.tag ||
        !Array.isArray(meta.changelog) || !meta.changelog.length ||
        !meta.changelog.every(line => typeof line === 'string' && line.trim())) return;
    // Keep the local checksum if a CDN partially revalidated one release.
    if (meta.versionCode === currentBuild && meta.sha256 !== document.getElementById('rel-sha').textContent.trim()) return;
    document.querySelectorAll('[data-release-download]').forEach((a) => {
      if (meta.downloadUrl) a.setAttribute('href', meta.downloadUrl);
      if (a.dataset.releaseLabel === 'short' && meta.tag) {
        a.textContent = `下载 ${meta.tag}`;
      } else if (meta.tag) {
        a.textContent = `下载 Android ${meta.tag}`;
      }
    });

    const map = {
      'nav-ver': meta.tag + ' · 构建 ' + meta.versionCode,
      'hero-footnote': `${meta.platform} · ${meta.apkSizeMb}`,
      'rel-ver-line': `${meta.tag}（构建 ${meta.versionCode}） · 更新于 ${meta.releasedAt}`,
      'rel-filename': meta.apkFileName || '',
      'rel-platform': meta.platform || '',
      'rel-size-vc': `${meta.apkSizeMb || ''} · versionCode ${meta.versionCode || ''}`,
      'rel-sha': meta.sha256 || '',
    };
    Object.entries(map).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el && val) el.textContent = val;
    });

    const links = {
      'rel-sums-link': meta.checksumsUrl,
      'rel-page-link': meta.releaseUrl,
    };
    Object.entries(links).forEach(([id, href]) => {
      const el = document.getElementById(id);
      if (el && href) el.setAttribute('href', href);
    });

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


  // Leave selected text for manual copy when the browser denies clipboard access.
  document.querySelectorAll('[data-copy-target]').forEach((btn) => {
    const label = btn.textContent.trim();
    btn.setAttribute('aria-live', 'polite');
    let reset;
    btn.addEventListener('click', async () => {
      const target = document.getElementById(btn.dataset.copyTarget);
      if (!target || !target.textContent.trim()) return;
      clearTimeout(reset);
      try {
        await navigator.clipboard.writeText(target.textContent.trim());
        btn.textContent = '已复制';
      } catch {
        target.hidden = false;
        const range = document.createRange();
        range.selectNodeContents(target);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        btn.textContent = '请手动复制';
      }
      reset = setTimeout(() => { btn.textContent = label; }, 2400);
    });
  });
})();
