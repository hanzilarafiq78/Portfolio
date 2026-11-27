/**
 * HANZILA RAFIQ — BEYOND THE HORIZON
 * High-Performance Canvas Frame Sequence & WebGL Stardust Engine
 * Ultra-smooth, zero-stutter scroll-driven background rendering
 */

(function () {
  'use strict';

  // ---------------------------------------------------------------------------
  // 1. CONFIGURATION & STATE
  // ---------------------------------------------------------------------------
  const TOTAL_FRAMES = 143;
  const HOLD_FRAME = 142; // Final hold point during the Workprint Blanket

  const state = {
    scrollProgress: 0,
    targetFrame: 0,
    currentFrame: 0,
    loadedFramesCount: 0,
    isReady: false,
    activeChapter: 0,
    activeProject: 0,
    mouse: { x: 0, y: 0, targetX: 0, targetY: 0 },
    scrollSpeed: 0,
    fps: 60,
    soundActive: false,
    blanketActive: false,
    lastDrawnIndex: -1
  };

  const frames = new Array(TOTAL_FRAMES);

  const DOM = {
    seqCanvas: document.getElementById('sequence-canvas'),
    particlesCanvas: document.getElementById('particles-canvas'),
    preloader: document.getElementById('preloader'),
    preloaderLine: document.getElementById('preloader-line'),
    preloaderNum: document.getElementById('preloader-num'),
    siteHeader: document.getElementById('site-header'),
    bottomHud: document.querySelector('.bottom-hud'),
    cursorBubble: document.getElementById('cursor-bubble'),
    hudRailFill: document.getElementById('hud-rail-fill'),
    filmTimelineFill: document.getElementById('film-timeline-fill'),
    hudNodes: document.querySelectorAll('.hud-node'),
    navItems: document.querySelectorAll('.nav-item'),
    curCh: document.getElementById('cur-ch'),
    chTitle: document.getElementById('ch-title'),
    liveFps: document.getElementById('live-fps'),
    liveTime: document.getElementById('live-time'),
    scrollRunway: document.getElementById('scroll-runway'),
    stagePin: document.getElementById('stage-pin'),
    sceneProjects: document.getElementById('scene-projects'),
    projectCards: document.querySelectorAll('.project-arc-card'),
    projHudCur: document.getElementById('proj-hud-cur'),
    projDashes: document.querySelectorAll('.hud-dash'),
    projPrevBtn: document.getElementById('proj-prev-btn'),
    projNextBtn: document.getElementById('proj-next-btn'),
    soundSynthBtn: document.getElementById('sound-synth-btn'),
    soundStateLabel: document.getElementById('sound-state-label'),
    copyEmailBtn: document.getElementById('copy-email-btn'),
    emailStr: document.getElementById('email-str'),
    backToTopBtn: document.getElementById('back-to-top-btn'),
    heroExploreBtn: document.getElementById('hero-explore-btn')
  };

  const CHAPTER_NAMES = [
    'ARRIVAL',
    'ABOUT ME',
    'ABOUT ME',
    'SERVICES',
    'SELECTED WORK',
    'CONNECTION'
  ];

  const ctx = DOM.seqCanvas.getContext('2d', { alpha: false });

  // ---------------------------------------------------------------------------
  // 2. CANVAS FRAME SEQUENCE PRELOADER & RENDERER
  // ---------------------------------------------------------------------------
  let cachedW = window.innerWidth;
  let cachedH = window.innerHeight;

  function resizeCanvas() {
    const isMobile = window.innerWidth < 768;
    const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1 : 1.5);
    cachedW = window.innerWidth;
    cachedH = window.innerHeight;

    DOM.seqCanvas.width = Math.round(cachedW * dpr);
    DOM.seqCanvas.height = Math.round(cachedH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'low';

    // Force redraw current frame on resize
    if (state.lastDrawnIndex >= 0 && frames[state.lastDrawnIndex]) {
      drawFrame(frames[state.lastDrawnIndex]);
    }
  }

  function drawFrame(img) {
    if (!img || !img.complete || img.naturalWidth === 0) return;

    const w = cachedW;
    const h = cachedH;
    const imgW = img.naturalWidth || 2560;
    const imgH = img.naturalHeight || 1440;
    const imgAspect = imgW / imgH;
    const canvasAspect = w / h;

    let drawW, drawH, offsetX, offsetY;

    if (canvasAspect > imgAspect) {
      drawW = w;
      drawH = w / imgAspect;
      offsetX = 0;
      offsetY = (h - drawH) * 0.5;
    } else {
      drawH = h;
      drawW = h * imgAspect;
      offsetX = (w - drawW) * 0.5;
      offsetY = 0;
    }

    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  }

  function findNearestLoadedFrame(index) {
    if (frames[index] && frames[index].complete && frames[index].naturalWidth > 0) {
      return frames[index];
    }
    // Search outwards for nearest available frame
    for (let offset = 1; offset < 30; offset++) {
      const prev = index - offset;
      if (prev >= 0 && frames[prev] && frames[prev].complete && frames[prev].naturalWidth > 0) {
        return frames[prev];
      }
      const next = index + offset;
      if (next < TOTAL_FRAMES && frames[next] && frames[next].complete && frames[next].naturalWidth > 0) {
        return frames[next];
      }
    }
    return frames[0] || null;
  }

  const visualProgress = { value: 0 };

  function setVisualProgress(targetPct, onDone) {
    gsap.to(visualProgress, {
      value: targetPct,
      duration: 0.22,
      ease: 'power2.out',
      onUpdate: () => {
        const rounded = Math.round(visualProgress.value);
        if (DOM.preloaderLine) DOM.preloaderLine.style.width = rounded + '%';
        if (DOM.preloaderNum) DOM.preloaderNum.textContent = rounded + '%';
      },
      onComplete: () => {
        if (onDone) onDone();
      }
    });
  }

  function preloadFrames() {
    const isMobile = window.innerWidth < 768;
    const frameDir = isMobile ? 'frames-mobile' : 'frames';
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Initial gentle ramp
    setVisualProgress(25);

    // 1. Immediately load Frame 1 and paint instantly
    const firstImg = new Image();
    firstImg.decoding = 'async';
    firstImg.fetchPriority = 'high';
    firstImg.src = `${frameDir}/frame_0001.webp`;
    firstImg.onload = () => {
      frames[0] = firstImg;
      state.loadedFramesCount++;
      drawFrame(firstImg);
      state.lastDrawnIndex = 0;

      if (isMobile && !state.isReady) {
        state.isReady = true;
        setVisualProgress(100, hidePreloader);
      } else {
        setVisualProgress(55);
      }
    };

    // 2. Stream remaining frames (mobile uses 72 lightweight 854x480 pre-decoded frames)
    const frameStep = isMobile ? 2 : 1;
    let nextIndex = 1 + frameStep;
    const MAX_CONCURRENT = isMobile ? 6 : 10;
    let activeRequests = 0;

    function queueWorker() {
      while (activeRequests < MAX_CONCURRENT && nextIndex <= TOTAL_FRAMES) {
        const i = nextIndex;
        nextIndex += frameStep;
        activeRequests++;
        const pad = String(i).padStart(4, '0');
        const img = new Image();
        img.decoding = 'async';
        img.src = `${frameDir}/frame_${pad}.webp`;
        const onFrameDone = () => {
          frames[i - 1] = img;
          state.loadedFramesCount++;
          activeRequests--;

          // Unlock as soon as initial frames are buffered
          if (state.loadedFramesCount >= (isMobile ? 2 : 8) && !state.isReady) {
            state.isReady = true;
            setVisualProgress(100, hidePreloader);
          }

          // Continue queueing smoothly
          queueWorker();
        };
        img.onload = () => {
          if (isMobile && img.decode) {
            img.decode().catch(() => { }).finally(onFrameDone);
          } else {
            onFrameDone();
          }
        };
        img.onerror = onFrameDone;
      }
    }

    // Launch worker batch (slight yield on mobile so frame 1 + fonts get full bandwidth first)
    if (isMobile) {
      setTimeout(queueWorker, 150);
    } else {
      queueWorker();
    }

    // Safety fallback
    setTimeout(() => {
      if (!state.isReady) {
        state.isReady = true;
        setVisualProgress(100, hidePreloader);
      }
    }, isMobile ? 450 : 800);
  }

  function hidePreloader() {
    const isMobile = window.innerWidth < 768;
    const tl = gsap.timeline({
      onComplete: () => {
        document.body.classList.remove('is-loading');
        DOM.preloader.classList.add('is-hidden');
        DOM.preloader.style.display = 'none';
      }
    });

    // 1. Preloader text drifts upward gently and dissolves
    tl.to('.preloader-inner > *', {
      y: -16,
      opacity: 0,
      duration: isMobile ? 0.25 : 0.45,
      stagger: isMobile ? 0.02 : 0.04,
      ease: 'power3.out'
    }, 0)
      // 2. The 12 tilted midnight-indigo columns sweep up smoothly
      .set(DOM.preloader, { background: 'transparent' }, isMobile ? 0.04 : 0.08)
      .to('.veil-column', {
        yPercent: -125,
        duration: isMobile ? 0.45 : 0.95,
        stagger: isMobile ? 0.015 : 0.035,
        ease: 'expo.inOut'
      }, isMobile ? 0.04 : 0.08)
      // 3. Navbar fades in softly as the veil clears
      .fromTo(
        '.site-header',
        { opacity: 0, y: -10 },
        { opacity: 1, y: 0, duration: isMobile ? 0.35 : 0.65, ease: 'power3.out' },
        isMobile ? 0.14 : 0.38
      )
      // 4. Hero section fades & rises in smoothly AFTER the reveal opens
      .fromTo(
        '.hero-eyebrow',
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: isMobile ? 0.4 : 0.7, ease: 'power3.out' },
        isMobile ? 0.18 : 0.44
      )
      .fromTo(
        '#scene-hero .mask-reveal span',
        { y: '105%', opacity: 0 },
        { y: '0%', opacity: 1, duration: isMobile ? 0.5 : 0.9, stagger: isMobile ? 0.05 : 0.1, ease: 'power3.out' },
        isMobile ? 0.22 : 0.5
      )
      .fromTo(
        '.hero-tagline',
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: isMobile ? 0.4 : 0.75, ease: 'power3.out' },
        isMobile ? 0.3 : 0.68
      )
      .fromTo(
        ['.hero-actions', '.hero-scroll-cue'],
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: isMobile ? 0.4 : 0.7, stagger: 0.06, ease: 'power3.out' },
        isMobile ? 0.35 : 0.78
      );
  }

  // ---------------------------------------------------------------------------
  // 3. THREE.JS 3D FLOATING PARTICLES OVERLAY
  // ---------------------------------------------------------------------------
  let pScene, pCamera, pRenderer, pMesh;

  function initParticles() {
    if (window.innerWidth < 768) {
      if (DOM.particlesCanvas) DOM.particlesCanvas.style.display = 'none';
      return;
    }
    if (typeof THREE === 'undefined') {
      if (!window._loadingThreeJs) {
        window._loadingThreeJs = true;
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
        script.onload = () => initParticles();
        document.head.appendChild(script);
      }
      return;
    }

    const width = window.innerWidth;
    const height = window.innerHeight;

    pScene = new THREE.Scene();
    pCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    pRenderer = new THREE.WebGLRenderer({
      canvas: DOM.particlesCanvas,
      alpha: true,
      antialias: false,
      powerPreference: 'high-performance'
    });
    pRenderer.setSize(width, height);
    pRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));

    const particleCount = window.innerWidth < 768 ? 60 : 130;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const opacities = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3 + 0] = (Math.random() - 0.5) * 2.2;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 2.2;
      positions[i * 3 + 2] = Math.random() * 0.8;
      opacities[i] = Math.random() * 0.6 + 0.25;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aOpacity', new THREE.BufferAttribute(opacities, 1));

    const pMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute float aOpacity;
        varying float vOpacity;
        uniform float uProgress;
        uniform vec2 uMouse;
        void main() {
          vOpacity = aOpacity;
          vec3 pos = position;
          pos.x += uMouse.x * 0.04 * (1.0 + pos.z);
          pos.y += uMouse.y * 0.04 * (1.0 + pos.z);
          pos.z = mod(pos.z - uProgress * 0.5, 0.8);
          gl_Position = vec4(pos, 1.0);
          gl_PointSize = (1.2 + pos.z * 2.2) * 2.0;
        }
      `,
      fragmentShader: `
        varying float vOpacity;
        void main() {
          float dist = length(gl_PointCoord - vec2(0.5));
          if (dist > 0.5) discard;
          float strength = 1.0 - smoothstep(0.0, 0.5, dist);
          gl_FragColor = vec4(0.68, 0.82, 1.0, strength * vOpacity * 0.5);
        }
      `,
      uniforms: {
        uProgress: { value: 0 },
        uMouse: { value: new THREE.Vector2(0, 0) }
      }
    });

    pMesh = new THREE.Points(geometry, pMat);
    pScene.add(pMesh);

    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      pRenderer.setSize(w, h);
      pRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
    });
  }

  // ---------------------------------------------------------------------------
  // 4. LENIS SMOOTH SCROLL INTEGRATION
  // ---------------------------------------------------------------------------
  gsap.registerPlugin(ScrollTrigger);

  const isMobileViewport = window.innerWidth < 768;
  const lenis = new Lenis({
    duration: isMobileViewport ? 0.95 : 2.4,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    orientation: 'vertical',
    gestureOrientation: 'vertical',
    smoothWheel: true,
    wheelMultiplier: 0.5,
    touchMultiplier: isMobileViewport ? 2.4 : 0.95,
    infinite: false
  });

  const contactSceneRef = document.getElementById('scene-contact');
  lenis.on('scroll', (e) => {
    ScrollTrigger.update();
    state.scrollSpeed = gsap.utils.clamp(0, 10, Math.abs(e.velocity || 0));

    const projRect = DOM.sceneProjects ? DOM.sceneProjects.getBoundingClientRect() : null;
    const contactRect = contactSceneRef ? contactSceneRef.getBoundingClientRect() : null;
    const inProjects = projRect && projRect.top <= window.innerHeight * 0.98 && projRect.bottom >= window.innerHeight * 0.25;
    const inContact = contactRect && contactRect.top <= window.innerHeight * 0.98 && contactRect.bottom >= 0;

    if (window.innerWidth < 768) {
      if (inProjects || inContact) {
        lenis.options.touchMultiplier = 1.65;
        lenis.options.duration = 1.15;
      } else {
        lenis.options.touchMultiplier = 2.4;
        lenis.options.duration = 0.95;
      }
    } else if (inProjects || inContact) {
      lenis.options.wheelMultiplier = 0.28;
      lenis.options.touchMultiplier = 0.60;
      lenis.options.duration = 2.8;
    } else {
      lenis.options.wheelMultiplier = 0.5;
      lenis.options.touchMultiplier = 0.95;
      lenis.options.duration = 2.4;
    }
  });

  gsap.ticker.add((time) => {
    lenis.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);

  // ---------------------------------------------------------------------------
  // 5. MASTER CHOREOGRAPHY & PIECEWISE FRAME MAPPING
  // ---------------------------------------------------------------------------
  function syncArcVideosVisibility(isProjectsActive) {
    const cards = document.querySelectorAll('.project-arc-card');
    cards.forEach((card) => {
      const video = card.querySelector('.arc-card-video');
      if (!video) return;
      const isCardCenter = card.dataset.state === 'active';
      if (isProjectsActive && isCardCenter) {
        if (video.paused) {
          const p = video.play();
          if (p !== undefined) p.catch(() => { });
        }
      } else {
        if (!video.paused) {
          video.pause();
        }
      }
    });
  }

  function setActiveChapter(idx) {
    state.activeChapter = idx;
    if (DOM.curCh) {
      DOM.curCh.textContent = String(idx + 1).padStart(2, '0');
    }
    if (DOM.chTitle && CHAPTER_NAMES[idx]) {
      DOM.chTitle.textContent = CHAPTER_NAMES[idx];
    }
    if (DOM.hudNodes) {
      DOM.hudNodes.forEach((node) => {
        const nodeChapter = parseInt(node.dataset.chapter, 10);
        node.classList.toggle('is-active', nodeChapter === idx);
      });
    }
    if (DOM.navItems) {
      DOM.navItems.forEach((item) => {
        const itemChapter = parseInt(item.dataset.chapter, 10);
        item.classList.toggle('is-active', itemChapter === idx);
      });
    }
    // Only play active project video when in Selected Work chapter (idx === 4)
    syncArcVideosVisibility(idx === 4);
  }

  function initChoreography() {
    const runwayServices = document.getElementById('runway-services');
    const projectsScene = document.getElementById('scene-projects');

    // Global HUD Progress Tracking
    ScrollTrigger.create({
      trigger: document.body,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        state.scrollProgress = p;
        const pct = Math.round(p * 100);
        if (DOM.hudRailFill) DOM.hudRailFill.style.height = pct + '%';
        if (DOM.filmTimelineFill) DOM.filmTimelineFill.style.width = pct + '%';

        const shouldShowHuds = window.scrollY > window.innerHeight * 0.4;
        if (shouldShowHuds !== document.body.classList.contains('show-huds')) {
          document.body.classList.toggle('show-huds', shouldShowHuds);
        }
      }
    });

    const headerThemeEls = {
      footer: document.querySelector('.site-footer'),
      contact: document.getElementById('scene-contact'),
      projects: projectsScene,
      seo: document.getElementById('scene-seo'),
      qa: document.getElementById('scene-qa'),
      highend: document.getElementById('scene-highend'),
      services: document.getElementById('scene-services')
    };

    let lastThemeCheckScroll = -1;
    function updateHeaderTheme(force = false) {
      const sy = window.scrollY;
      const isAnimatingService =
        (headerThemeEls.seo && gsap.isTweening(headerThemeEls.seo)) ||
        (headerThemeEls.qa && gsap.isTweening(headerThemeEls.qa)) ||
        (headerThemeEls.highend && gsap.isTweening(headerThemeEls.highend)) ||
        (headerThemeEls.services && gsap.isTweening(headerThemeEls.services));

      if (!force && !lenis.isScrolling && sy === lastThemeCheckScroll && !isAnimatingService) {
        return;
      }
      lastThemeCheckScroll = sy;

      let isLightHeader = false;
      const midX = window.innerWidth * 0.5;
      const isCoveringCenter = (el) => {
        if (!el) return false;
        if (el.style.visibility === 'hidden' || (el.style.opacity !== '' && parseFloat(el.style.opacity) < 0.5)) {
          return false;
        }
        const r = el.getBoundingClientRect();
        return r.left <= midX && r.right >= midX && r.top <= 80 && r.bottom > 80;
      };

      if (isCoveringCenter(headerThemeEls.footer)) {
        isLightHeader = false;
      } else if (isCoveringCenter(headerThemeEls.contact)) {
        isLightHeader = true;
      } else if (isCoveringCenter(headerThemeEls.projects)) {
        isLightHeader = false;
      } else if (isCoveringCenter(headerThemeEls.seo)) {
        isLightHeader = true;
      } else if (isCoveringCenter(headerThemeEls.qa) || isCoveringCenter(headerThemeEls.highend)) {
        isLightHeader = false;
      } else if (isCoveringCenter(headerThemeEls.services)) {
        isLightHeader = true;
      }

      if (isLightHeader !== document.body.classList.contains('scene-services-active')) {
        document.body.classList.toggle('scene-services-active', isLightHeader);
      }
    }

    gsap.ticker.add(() => updateHeaderTheme(false));
    window.addEventListener('resize', () => updateHeaderTheme(true), { passive: true });

    // -------------------------------------------------------------------------
    // BLOCK 1: INTRO RUNWAY (Hero + About Me + Background Video)
    // -------------------------------------------------------------------------
    ScrollTrigger.create({
      trigger: DOM.scrollRunway,
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: (self) => {
        const p = self.progress;
        if (p < 0.96) {
          state.targetFrame = Math.min(TOTAL_FRAMES - 1, (p / 0.96) * (TOTAL_FRAMES - 1));
        } else {
          state.targetFrame = TOTAL_FRAMES - 1;
        }

        if (pMesh && pMesh.material && pMesh.material.uniforms && pMesh.material.uniforms.uProgress) {
          pMesh.material.uniforms.uProgress.value = p;
        }

        const activeIdx = p < 0.30 ? 0 : 1;
        if (activeIdx !== state.activeChapter) {
          setActiveChapter(activeIdx);
        }
      }
    });

    // Chapter 01 (Hero Exit)
    gsap.timeline({
      scrollTrigger: {
        trigger: DOM.scrollRunway,
        start: '12% top',
        end: '26% top',
        scrub: 1.4
      }
    }).to('#scene-hero', { opacity: 0, y: -36, scale: 0.97, autoAlpha: 0, ease: 'power2.inOut' });

    // Chapter 02 (About Me — Stays Intact & Pinned While Services Blanket Slides Over)
    const aboutScene = document.querySelector('#scene-about');
    if (aboutScene) {
      const aboutEyebrow = aboutScene.querySelector('.about-eyebrow');
      const aboutDisplay = aboutScene.querySelector('.about-display');
      const aboutBio = aboutScene.querySelector('.about-bio');
      const aboutCta = aboutScene.querySelector('.about-cta-wrap');

      const aboutTl = gsap.timeline({
        scrollTrigger: {
          trigger: DOM.scrollRunway,
          start: '28% top',
          end: '58% top',
          scrub: 2.4
        }
      });

      // Phase 1: Slow, subtle, staggered editorial entrance after Hero clears
      aboutTl
        .fromTo(aboutScene, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8, ease: 'power1.out' }, 0)
        .fromTo(aboutEyebrow, { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 1.4, ease: 'power3.out' }, 0.15)
        .fromTo(aboutDisplay, { y: 34, opacity: 0, scale: 0.99 }, { y: 0, opacity: 1, scale: 1, duration: 1.8, ease: 'power3.out' }, 0.35)
        .fromTo(aboutBio, { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 1.6, ease: 'power3.out' }, 0.65)
        .fromTo(aboutCta, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 1.4, ease: 'power3.out' }, 0.95);

      // Phase 2: Dwell & stay completely intact while Services blanket slides over
      aboutTl.to({}, { duration: 2.2 });
    }

    // -------------------------------------------------------------------------
    // BLOCK 2: SERVICES & DETAIL RUNWAY (Slides Over About Me)
    // -------------------------------------------------------------------------
    if (runwayServices) {
      ScrollTrigger.create({
        trigger: runwayServices,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: () => {
          if (state.activeChapter !== 3) {
            setActiveChapter(3);
          }
        }
      });
    }

    // -------------------------------------------------------------------------
    // CHAPTER 04: SERVICES (Smooth, Slow & Buttery Awwwards-Winning Left Slide)
    // -------------------------------------------------------------------------
    const servicesScene = document.querySelector('#scene-services');
    if (servicesScene && runwayServices) {
      gsap.set(servicesScene, {
        x: '-100vw',
        y: '0vh',
        scale: 1,
        autoAlpha: 1,
        opacity: 1,
        visibility: 'visible'
      });

      const servicesTl = gsap.timeline({
        scrollTrigger: {
          trigger: runwayServices,
          start: '1% top',
          end: '21% top',
          scrub: 2.8
        }
      });

      // 1. Butter-soft, constant-velocity slide-in from left (scrub: 2.8 provides silky ease)
      servicesTl.fromTo(
        servicesScene,
        { x: '-100vw', y: '0vh', autoAlpha: 1, force3D: true },
        {
          x: '0vw',
          y: '0vh',
          autoAlpha: 1,
          force3D: true,
          duration: 7.0,
          ease: 'none'
        }
      );

      // Multilayer parallax: internal content subtle drift while sliding in
      const servicesContainer = servicesScene.querySelector('.services-container');
      if (servicesContainer) {
        servicesTl.fromTo(
          servicesContainer,
          { x: '6vw', opacity: 0.9, force3D: true },
          { x: '0vw', opacity: 1, force3D: true, duration: 7.0, ease: 'none' },
          0
        );
      }

      // 2. Stick in place while High-End Development waits and slides smoothly over it
      servicesTl.to(servicesScene, { x: '0vw', y: '0vh', autoAlpha: 1, force3D: true, duration: 3.0 });
    }

    // -------------------------------------------------------------------------
    // CHAPTER 04B / DETAIL: HIGH-END DEVELOPMENT (Dark Blanket Slide-In from Right)
    // -------------------------------------------------------------------------
    const highendScene = document.querySelector('#scene-highend');
    if (highendScene && runwayServices) {
      gsap.set(highendScene, {
        x: '100vw',
        y: '0vh',
        scale: 1,
        autoAlpha: 1,
        opacity: 1,
        visibility: 'visible'
      });

      const highendTl = gsap.timeline({
        scrollTrigger: {
          trigger: runwayServices,
          start: '23% top',
          end: '43% top',
          scrub: 2.8
        }
      });

      // 1. Slow, constant-velocity slide-in from right edge over Services
      highendTl.fromTo(
        highendScene,
        { x: '100vw', y: '0vh', autoAlpha: 1 },
        {
          x: '0vw',
          y: '0vh',
          autoAlpha: 1,
          duration: 7.0,
          ease: 'none'
        }
      );

      // Multilayer parallax on content container & luminous golden arc
      const highendContainer = highendScene.querySelector('.highend-container');
      if (highendContainer) {
        highendTl.fromTo(
          highendContainer,
          { x: '6vw', opacity: 0.9 },
          { x: '0vw', opacity: 1, duration: 7.0, ease: 'none' },
          0
        );
      }

      const highendArc = highendScene.querySelector('.highend-glow-arc');
      if (highendArc) {
        highendTl.fromTo(
          highendArc,
          { x: '4vw', opacity: 0.8 },
          { x: '0vw', opacity: 1, duration: 7.0, ease: 'none' },
          0
        );
      }

      // 2. Stick in place while QA & Testing waits and slides smoothly over it
      highendTl.to(highendScene, { x: '0vw', y: '0vh', autoAlpha: 1, duration: 3.0 });
    }

    // -------------------------------------------------------------------------
    // CHAPTER 04C / DETAIL: QUALITY ASSURANCE & TESTING (Dark Blanket Slide-In from Left)
    // -------------------------------------------------------------------------
    const qaScene = document.querySelector('#scene-qa');
    if (qaScene && runwayServices) {
      gsap.set(qaScene, {
        x: '-100vw',
        y: '0vh',
        scale: 1,
        autoAlpha: 1,
        opacity: 1,
        visibility: 'visible'
      });

      const qaTl = gsap.timeline({
        scrollTrigger: {
          trigger: runwayServices,
          start: '46% top',
          end: '66% top',
          scrub: 2.8
        }
      });

      // 1. Slow, constant-velocity slide-in from left edge over High-End Development
      qaTl.fromTo(
        qaScene,
        { x: '-100vw', y: '0vh', autoAlpha: 1 },
        {
          x: '0vw',
          y: '0vh',
          autoAlpha: 1,
          duration: 7.0,
          ease: 'none'
        }
      );

      // Multilayer parallax on content container & luminous silver arc
      const qaContainer = qaScene.querySelector('.qa-container');
      if (qaContainer) {
        qaTl.fromTo(
          qaContainer,
          { x: '-6vw', opacity: 0.9 },
          { x: '0vw', opacity: 1, duration: 7.0, ease: 'none' },
          0
        );
      }

      const qaArc = qaScene.querySelector('.qa-glow-arc');
      if (qaArc) {
        qaTl.fromTo(
          qaArc,
          { x: '-4vw', opacity: 0.8 },
          { x: '0vw', opacity: 1, duration: 7.0, ease: 'none' },
          0
        );
      }

      // 2. Stick in place while SEO & Performance waits and slides smoothly over it
      qaTl.to(qaScene, { x: '0vw', y: '0vh', autoAlpha: 1, duration: 3.0 });
    }

    // -------------------------------------------------------------------------
    // CHAPTER 04D / DETAIL: SEO & PERFORMANCE GROWTH (Light Porcelain Slide-In from Right)
    // -------------------------------------------------------------------------
    const seoScene = document.querySelector('#scene-seo');
    if (seoScene && runwayServices) {
      gsap.set(seoScene, {
        x: '100vw',
        y: '0vh',
        scale: 1,
        autoAlpha: 1,
        opacity: 1,
        visibility: 'visible'
      });

      const seoTl = gsap.timeline({
        scrollTrigger: {
          trigger: runwayServices,
          start: '67% top',
          end: '85% top',
          scrub: 2.8
        }
      });

      // 1. Slow, constant-velocity slide-in from right edge over QA & Testing
      seoTl.fromTo(
        seoScene,
        { x: '100vw', y: '0vh', autoAlpha: 1 },
        {
          x: '0vw',
          y: '0vh',
          autoAlpha: 1,
          duration: 7.0,
          ease: 'none'
        }
      );

      // Multilayer parallax on content container
      const seoContainer = seoScene.querySelector('.seo-container');
      if (seoContainer) {
        seoTl.fromTo(
          seoContainer,
          { x: '6vw', opacity: 0.9 },
          { x: '0vw', opacity: 1, duration: 7.0, ease: 'none' },
          0
        );
      }

      // 2. Stick in place while Projects blanket waits and rises smoothly over SEO
      seoTl.to(seoScene, { x: '0vw', y: '0vh', autoAlpha: 1, duration: 3.0 });
    }

    // -------------------------------------------------------------------------
    // BLOCK 3: SELECTED WORK (Blankets over SEO, Unpinned Normal Flow -> Locked at Bottom)
    // -------------------------------------------------------------------------
    const contactScene = document.querySelector('#scene-contact');
    if (projectsScene) {
      ScrollTrigger.create({
        trigger: projectsScene,
        start: 'top 60%',
        end: 'bottom 40%',
        onEnter: () => setActiveChapter(4),
        onEnterBack: () => setActiveChapter(4)
      });

      if (seoScene) {
        const seoInner = seoScene.querySelector('.seo-container');
        if (seoInner) {
          gsap.fromTo(
            seoInner,
            { y: 0, scale: 1, opacity: 1 },
            {
              y: -36,
              scale: 0.97,
              opacity: 0.35,
              ease: 'none',
              scrollTrigger: {
                trigger: projectsScene,
                start: 'top bottom',
                end: 'top top',
                scrub: 3.0
              }
            }
          );
        }
      }

      const projectsCollection = projectsScene.querySelector('.expedition-collection');
      if (projectsCollection) {
        gsap.fromTo(
          projectsCollection,
          { y: 48, opacity: 0.2 },
          {
            y: 0,
            opacity: 1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: projectsScene,
              start: 'top 95%',
              end: 'top 12%',
              scrub: 2.8
            }
          }
        );
      }

      if (contactScene) {
        ScrollTrigger.create({
          trigger: projectsScene,
          start: 'bottom bottom',
          endTrigger: contactScene,
          end: 'top top',
          pin: true,
          pinSpacing: false,
          invalidateOnRefresh: true
        });

        const projectsInner = projectsScene.querySelectorAll('.expedition-header, .sanctuaries-index-wrapper');
        if (projectsInner.length) {
          gsap.fromTo(
            projectsInner,
            { y: 0, opacity: 1 },
            {
              y: -36,
              opacity: 0.32,
              ease: 'none',
              scrollTrigger: {
                trigger: contactScene,
                start: 'top bottom',
                end: 'top top',
                scrub: 3.0
              }
            }
          );
        }
      }
    }

    // -------------------------------------------------------------------------
    // BLOCK 4: CONTACT (Smooth Blanket Rise Over Locked Projects)
    // -------------------------------------------------------------------------
    if (contactScene) {
      const contactContent = contactScene.querySelector('.contact-minimal-container');
      if (contactContent) {
        gsap.fromTo(
          contactContent,
          { y: 56, scale: 0.988, opacity: 0.12 },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: contactScene,
              start: 'top bottom',
              end: 'top 10%',
              scrub: 3.0
            }
          }
        );
      }
      ScrollTrigger.create({
        trigger: contactScene,
        start: 'top 60%',
        end: 'bottom 20%',
        onEnter: () => setActiveChapter(5),
        onEnterBack: () => setActiveChapter(5)
      });

      const contactHalo = document.getElementById('contact-halo');
      if (contactHalo) {
        contactScene.addEventListener('mousemove', (e) => {
          const rect = contactScene.getBoundingClientRect();
          contactHalo.style.setProperty('--cmx', `${e.clientX - rect.left}px`);
          contactHalo.style.setProperty('--cmy', `${e.clientY - rect.top}px`);
        }, { passive: true });
      }

      // One-click Copy Email
      const copyBtn = document.getElementById('copy-email-btn');
      const copyTag = document.getElementById('copy-tag');
      if (copyBtn && copyTag) {
        copyBtn.addEventListener('click', () => {
          navigator.clipboard?.writeText('hanzilarafiq7@gmail.com').catch(() => { });
          copyBtn.classList.add('is-copied');
          copyTag.textContent = 'Copied ✓';
          setTimeout(() => {
            copyBtn.classList.remove('is-copied');
            copyTag.textContent = 'Copy email';
          }, 2200);
        });
      }
    }
  }

  function createSceneTween(selector, enterStart, enterEnd, exitStart, exitEnd) {
    const el = document.querySelector(selector);
    if (!el) return;

    gsap.timeline({
      scrollTrigger: {
        trigger: DOM.scrollRunway,
        start: `${enterStart * 100}% top`,
        end: `${exitEnd * 100}% top`,
        scrub: 0.5
      }
    })
      .fromTo(
        el,
        { opacity: 0, y: 40, scale: 0.96, autoAlpha: 0 },
        { opacity: 1, y: 0, scale: 1, autoAlpha: 1, duration: enterEnd - enterStart, ease: 'power2.out' }
      )
      .to(el, { opacity: 1, y: 0, duration: exitStart - enterEnd })
      .to(el, { opacity: 0, y: -40, scale: 0.98, autoAlpha: 0, duration: exitEnd - exitStart, ease: 'power2.in' });
  }

  // ---------------------------------------------------------------------------
  // 6. SELECTED WORKS (Curated Sanctuaries Accordion & GSAP Entrance)
  // ---------------------------------------------------------------------------
  function initCuratedProjects() {
    const section = document.getElementById('scene-projects');
    if (!section) return;

    const spotlight = document.getElementById('projects-spotlight');
    if (spotlight) {
      section.addEventListener('mousemove', (e) => {
        const rect = section.getBoundingClientRect();
        spotlight.style.setProperty('--mx', `${e.clientX - rect.left}px`);
        spotlight.style.setProperty('--my', `${e.clientY - rect.top}px`);
      }, { passive: true });
    }

    const header = section.querySelector('.expedition-header');
    if (header) {
      const tag = header.querySelector('.expedition-tag-wrapper');
      const title = header.querySelector('.expedition-title');
      const sub = header.querySelector('.expedition-subtitle');

      if (tag) {
        gsap.fromTo(tag, { y: 30, opacity: 0 }, {
          y: 0, opacity: 1, duration: 1.4, ease: 'power3.out',
          scrollTrigger: { trigger: header, start: 'top 90%', toggleActions: 'play none none reverse' }
        });
      }
      if (title) {
        gsap.fromTo(title, { y: 45, opacity: 0 }, {
          y: 0, opacity: 1, duration: 1.6, ease: 'power3.out',
          scrollTrigger: { trigger: header, start: 'top 87%', toggleActions: 'play none none reverse' }
        });
      }
      if (sub) {
        gsap.fromTo(sub, { y: 32, opacity: 0 }, {
          y: 0, opacity: 1, duration: 1.5, ease: 'power3.out',
          scrollTrigger: { trigger: header, start: 'top 84%', toggleActions: 'play none none reverse' }
        });
      }
    }

    const blocks = Array.from(section.querySelectorAll('.sanctuary-index-block'));
    blocks.forEach((block) => {
      const items = block.querySelectorAll('.collapsed-index, .collapsed-title, .collapsed-region');
      const toggleBtn = block.querySelector('.sanctuary-toggle-btn');

      if (items.length) {
        gsap.fromTo(items, { opacity: 0, y: 24 }, {
          opacity: 1, y: 0, duration: 1.8, stagger: 0.12, ease: 'power2.out',
          scrollTrigger: { trigger: block, start: 'top 92%', toggleActions: 'play none none reverse' }
        });
      }
      if (toggleBtn) {
        gsap.fromTo(toggleBtn, { opacity: 0, scale: 0.85 }, {
          opacity: 1, scale: 1, duration: 1.4, ease: 'power2.out',
          scrollTrigger: { trigger: block, start: 'top 92%', toggleActions: 'play none none reverse' }
        });
      }

      const row = block.querySelector('.sanctuary-collapsed-row');
      const drawer = block.querySelector('.sanctuary-expandable-drawer');
      if (!row) return;

      const toggleBlock = () => {
        const willOpen = !block.classList.contains('is-active');
        blocks.forEach((b) => {
          b.classList.remove('is-active');
          const r = b.querySelector('.sanctuary-collapsed-row');
          const d = b.querySelector('.sanctuary-expandable-drawer');
          if (r) r.setAttribute('aria-expanded', 'false');
          if (d) {
            d.setAttribute('aria-hidden', 'true');
            d.inert = true;
          }
        });

        if (willOpen) {
          block.classList.add('is-active');
          row.setAttribute('aria-expanded', 'true');
          if (drawer) {
            drawer.setAttribute('aria-hidden', 'false');
            drawer.inert = false;
          }
        }

        // Refresh ScrollTrigger positions after drawer height transition settles
        clearTimeout(section._refreshTimer);
        section._refreshTimer = setTimeout(() => {
          ScrollTrigger.refresh();
        }, 880);
      };

      row.addEventListener('click', toggleBlock);
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleBlock();
        }
      });
    });
  }

  function initProjectsArcCarousel() {
    initCuratedProjects();
    return;
    const cards = Array.from(document.querySelectorAll('.project-arc-card'));
    const prevBtn = document.getElementById('arc-prev-btn');
    const nextBtn = document.getElementById('arc-next-btn');
    const dots = Array.from(document.querySelectorAll('.arc-dot'));
    const stage = document.getElementById('projects-arc-stage');

    const zoomOverlay = document.getElementById('project-zoom-overlay');
    const zoomVideo = document.getElementById('zoom-card-video');
    const zoomTag = document.getElementById('zoom-card-tag');
    const zoomTitle = document.getElementById('zoom-card-title');
    const zoomDesc = document.getElementById('zoom-card-desc');
    const zoomViewBtn = document.getElementById('zoom-view-btn');
    const zoomCloseBtn = document.getElementById('zoom-close-btn');
    const zoomBackdrop = document.getElementById('zoom-backdrop');

    if (!cards.length) return;

    let activeIndex = 0;
    let isZoomed = false;

    function updateArc(animate = true) {
      const total = cards.length;
      dots.forEach((dot, idx) => {
        dot.classList.toggle('is-active', idx === activeIndex);
      });

      const isMobile = window.innerWidth < 768;
      const spacingX = isMobile ? 240 : 380;
      const dropY = isMobile ? 16 : 26;
      const depthZ = isMobile ? 140 : 180;
      const rotYAngle = isMobile ? 20 : 25;

      cards.forEach((card, idx) => {
        let offset = idx - activeIndex;
        if (offset > total / 2) offset -= total;
        if (offset < -total / 2) offset += total;

        const absOffset = Math.abs(offset);
        const isCenter = (offset === 0);

        card.dataset.state = isCenter ? 'active' : 'side';
        card.style.zIndex = 20 - Math.round(absOffset * 5);
        card.setAttribute('aria-selected', isCenter ? 'true' : 'false');

        const x = offset * spacingX;
        const y = absOffset * dropY;
        const z = -absOffset * depthZ;
        const rotY = -offset * rotYAngle;
        const scale = isCenter ? 1.0 : (1 - absOffset * 0.12);
        const opacity = absOffset > 1.5 ? 0 : (isCenter ? 1.0 : 0.65);

        if (animate && window.gsap) {
          gsap.to(card, {
            x: x,
            y: y,
            z: z,
            rotationY: rotY,
            scale: scale,
            opacity: opacity,
            duration: 0.65,
            ease: 'power2.out',
            overwrite: 'auto'
          });
        } else {
          card.style.transform = `translate3d(${x}px, ${y}px, ${z}px) rotateY(${rotY}deg) scale(${scale})`;
          card.style.opacity = opacity;
        }
      });

      // Synchronize video playback so only active visible card plays
      syncArcVideosVisibility(state.activeChapter === 4);
    }

    function goTo(index) {
      const total = cards.length;
      activeIndex = (index + total) % total;
      updateArc(true);
    }

    function next() { goTo(activeIndex + 1); }
    function prev() { goTo(activeIndex - 1); }

    function openZoom(card) {
      if (!zoomOverlay) return;
      isZoomed = true;

      const title = card.dataset.title || '';
      const tag = card.dataset.tag || '';
      const desc = card.dataset.desc || '';
      const link = card.dataset.link || '#';
      const videoSrc = card.dataset.video || '';
      const posterSrc = card.dataset.poster || '';

      if (zoomTitle) zoomTitle.textContent = title;
      if (zoomTag) zoomTag.textContent = tag;
      if (zoomDesc) zoomDesc.textContent = desc;
      if (zoomViewBtn) {
        zoomViewBtn.href = link;
        zoomViewBtn.setAttribute('aria-label', `View ${title} live project`);
      }

      if (zoomVideo) {
        zoomVideo.poster = posterSrc;
        zoomVideo.src = videoSrc;
        zoomVideo.currentTime = 0;
        const p = zoomVideo.play();
        if (p !== undefined) p.catch(() => { });
      }

      zoomOverlay.classList.add('is-active');
      zoomOverlay.setAttribute('aria-hidden', 'false');
      document.body.style.overflow = 'hidden';
    }

    function closeZoom() {
      if (!zoomOverlay) return;
      isZoomed = false;
      zoomOverlay.classList.remove('is-active');
      zoomOverlay.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (zoomVideo) {
        zoomVideo.pause();
      }
    }

    // Card interactions
    cards.forEach((card, idx) => {
      card.addEventListener('mouseenter', () => {
        if (state.activeChapter === 4) {
          const v = card.querySelector('.arc-card-video');
          if (v && v.paused) {
            const p = v.play();
            if (p !== undefined) p.catch(() => { });
          }
        }
      });

      card.addEventListener('mouseleave', () => {
        if (idx !== activeIndex) {
          const v = card.querySelector('.arc-card-video');
          if (v && !v.paused) v.pause();
        }
      });

      card.addEventListener('click', (e) => {
        if (idx !== activeIndex) {
          goTo(idx);
        } else {
          openZoom(card);
        }
      });

      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (idx !== activeIndex) {
            goTo(idx);
          } else {
            openZoom(card);
          }
        }
      });
    });

    // Carousel buttons & indicators
    if (prevBtn) prevBtn.addEventListener('click', prev);
    if (nextBtn) nextBtn.addEventListener('click', next);
    dots.forEach((dot, i) => dot.addEventListener('click', () => goTo(i)));

    // Zoom modal buttons
    if (zoomCloseBtn) zoomCloseBtn.addEventListener('click', closeZoom);
    if (zoomBackdrop) zoomBackdrop.addEventListener('click', closeZoom);

    // Keyboard navigation
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && isZoomed) {
        closeZoom();
      }
      if (!isZoomed) {
        const scene = document.querySelector('#scene-projects');
        if (scene) {
          const rect = scene.getBoundingClientRect();
          if (rect.top <= window.innerHeight * 0.4 && rect.bottom >= window.innerHeight * 0.4) {
            if (e.key === 'ArrowLeft') prev();
            if (e.key === 'ArrowRight') next();
          }
        }
      }
    });

    // Touch / Pointer swipe gesture on stage
    if (stage) {
      let startX = 0;
      let diffX = 0;
      let isDragging = false;

      stage.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button, a')) return;
        startX = e.clientX;
        diffX = 0;
        isDragging = true;
      });

      window.addEventListener('pointermove', (e) => {
        if (!isDragging) return;
        diffX = e.clientX - startX;
      });

      window.addEventListener('pointerup', () => {
        if (!isDragging) return;
        isDragging = false;
        if (Math.abs(diffX) > 40) {
          if (diffX < 0) next();
          else prev();
        }
      });
    }

    // Initial positioning
    updateArc(false);
    window.addEventListener('resize', () => updateArc(false));
  }

  // ---------------------------------------------------------------------------
  // 7. NAVIGATION & CHAPTER JUMPING
  // ---------------------------------------------------------------------------
  function initNavClicks() {
    function getRunwayY(el, progress) {
      if (!el) return 0;
      const max = Math.max(0, el.offsetHeight - window.innerHeight);
      return el.offsetTop + progress * max;
    }

    function getRunwayPctY(el, pct) {
      if (!el) return 0;
      const max = Math.max(0, el.offsetHeight - window.innerHeight);
      return Math.min(el.offsetTop + max, el.offsetTop + pct * el.offsetHeight);
    }

    let directServiceTweens = [];
    let activeServiceTarget = null;
    function clearDirectServiceTweens() {
      if (directServiceTweens.length) {
        directServiceTweens.forEach((t) => t.kill());
        directServiceTweens = [];
        ['scene-services', 'scene-highend', 'scene-qa', 'scene-seo'].forEach((id) => {
          const el = document.getElementById(id);
          if (el) {
            el.classList.remove('is-temp-hidden', 'is-temp-backdrop');
          }
        });
        snapAllRunways();
      }
      activeServiceTarget = null;
    }

    window.addEventListener('wheel', clearDirectServiceTweens, { passive: true });
    window.addEventListener('touchstart', clearDirectServiceTweens, { passive: true });

    function jumpToServiceDetail(serviceKey) {
      if (directServiceTweens.length > 0 && activeServiceTarget === serviceKey) return;

      const runwayServices = document.getElementById('runway-services');
      if (!runwayServices) return;

      const configMap = {
        highend: {
          id: 'scene-highend',
          containerSel: '.highend-container',
          pct: 0.40,
          fromNum: 100,
          innerFromNum: 6
        },
        qa: {
          id: 'scene-qa',
          containerSel: '.qa-container',
          pct: 0.63,
          fromNum: -100,
          innerFromNum: -6
        },
        seo: {
          id: 'scene-seo',
          containerSel: '.seo-container',
          pct: 0.86,
          fromNum: 100,
          innerFromNum: 6
        }
      };

      const cfg = configMap[serviceKey];
      if (!cfg) return;

      const servicesEl = document.getElementById('scene-services');
      const targetEl = document.getElementById(cfg.id);
      const otherIds = ['scene-highend', 'scene-qa', 'scene-seo'].filter((id) => id !== cfg.id);

      clearDirectServiceTweens();
      activeServiceTarget = serviceKey;

      // Jump scroll immediately to the exact dwell center of the desired section
      const targetScroll = getRunwayPctY(runwayServices, cfg.pct);
      window.scrollTo(0, targetScroll);
      lenis.scrollTo(targetScroll, { immediate: true, force: true });
      snapAllRunways();

      // Keep Services visible as the clean backdrop via CSS class (never kill ScrollTrigger tweens)
      if (servicesEl) {
        servicesEl.classList.add('is-temp-backdrop');
      }

      // Temporarily hide intermediate/other detail sections via CSS class
      otherIds.forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.classList.add('is-temp-hidden');
      });

      if (targetEl) {
        const innerEl = targetEl.querySelector(cfg.containerSel);
        const proxy = { x: cfg.fromNum, innerX: cfg.innerFromNum, innerOp: 0.9 };
        targetEl.style.transform = `translate3d(${proxy.x}vw, 0, 0)`;
        if (innerEl) {
          innerEl.style.transform = `translate3d(${proxy.innerX}vw, 0, 0)`;
          innerEl.style.opacity = String(proxy.innerOp);
        }

        const slideTween = gsap.to(proxy, {
          x: 0,
          innerX: 0,
          innerOp: 1,
          duration: 2.3,
          ease: 'sine.inOut',
          onUpdate: () => {
            targetEl.style.transform = `translate3d(${proxy.x}vw, 0, 0)`;
            if (innerEl) {
              innerEl.style.transform = `translate3d(${proxy.innerX}vw, 0, 0)`;
              innerEl.style.opacity = String(proxy.innerOp);
            }
          },
          onComplete: () => {
            directServiceTweens = [];
            activeServiceTarget = null;
            if (servicesEl) servicesEl.classList.remove('is-temp-backdrop');
            otherIds.forEach((id) => {
              const el = document.getElementById(id);
              if (el) el.classList.remove('is-temp-hidden');
            });
            snapAllRunways();
          }
        });
        directServiceTweens.push(slideTween);
      }
    }

    let navVeilEl = null;
    let navVeilTl = null;
    let activeVeilTarget = null;
    function getNavVeil() {
      if (!navVeilEl) {
        navVeilEl = document.createElement('div');
        navVeilEl.id = 'nav-transition-veil';
        Object.assign(navVeilEl.style, {
          position: 'fixed',
          inset: '0',
          backgroundColor: '#0a090c',
          opacity: '0',
          pointerEvents: 'none',
          zIndex: '9990'
        });
        document.body.appendChild(navVeilEl);
      }
      return navVeilEl;
    }

    function getElementDocTop(el) {
      if (!el) return 0;
      if (getComputedStyle(el).position === 'fixed') {
        const runwayServices = document.getElementById('runway-services');
        if (el.id === 'scene-projects' && runwayServices) {
          return runwayServices.offsetTop + runwayServices.offsetHeight - window.innerHeight;
        }
      }
      return el.getBoundingClientRect().top + window.scrollY;
    }

    function snapAllRunways() {
      ScrollTrigger.update();
      ScrollTrigger.getAll().forEach((st) => {
        if (st.vars && st.vars.scrub && st.animation) {
          const scrubTween = st.getTween && st.getTween();
          if (scrubTween) scrubTween.progress(1);
          st.animation.progress(st.progress);
        }
      });
    }

    function jumpTo(chapterIdx) {
      if (chapterIdx === 'highend' || chapterIdx === 'qa' || chapterIdx === 'seo') {
        jumpToServiceDetail(chapterIdx);
        return;
      }

      clearDirectServiceTweens();
      const runwayIntro = DOM.scrollRunway;
      const projectsScene = document.getElementById('scene-projects');
      const runwayServices = document.getElementById('runway-services');
      const contactScene = document.getElementById('scene-contact');
      let targetScroll = 0;

      if (chapterIdx === 0) {
        targetScroll = 0;
      } else if (chapterIdx === 1 || chapterIdx === 2) {
        targetScroll = getRunwayPctY(runwayIntro, 0.48);
      } else if (chapterIdx === 3 || chapterIdx === 'services') {
        targetScroll = getRunwayPctY(runwayServices, 0.17);
      } else if (chapterIdx === 4 || chapterIdx === 'projects') {
        targetScroll = getElementDocTop(projectsScene);
      } else if (chapterIdx === 5 || chapterIdx === 'contact') {
        targetScroll = getElementDocTop(contactScene);
      }

      const currentY = window.scrollY || window.pageYOffset || 0;
      const distance = Math.abs(targetScroll - currentY);
      if (distance < 4) return;
      if (navVeilTl && navVeilTl.isActive() && activeVeilTarget === chapterIdx) return;
      const projectsTop = getElementDocTop(projectsScene);
      const isWorkToFromContact =
        projectsScene &&
        contactScene &&
        currentY >= projectsTop - 50 &&
        (chapterIdx === 4 || chapterIdx === 'projects' || chapterIdx === 5 || chapterIdx === 'contact');

      // Use a smooth, unhurried Lenis scroll for adjacent sections;
      // use a subtle veil transition when jumping across multiple pinned blankets.
      if (distance <= window.innerHeight * 1.8 || isWorkToFromContact) {
        if (navVeilTl && navVeilTl.isActive()) {
          navVeilTl.kill();
          gsap.set(getNavVeil(), { opacity: 0 });
        }
        activeVeilTarget = null;
        lenis.scrollTo(targetScroll, {
          duration: 2.5,
          easing: (t) => 1 - Math.pow(1 - t, 3.5)
        });
      } else {
        const veil = getNavVeil();
        if (navVeilTl) navVeilTl.kill();
        activeVeilTarget = chapterIdx;
        navVeilTl = gsap.timeline();
        navVeilTl
          .to(veil, {
            opacity: 0.94,
            duration: 0.5,
            ease: 'power2.inOut'
          })
          .add(() => {
            window.scrollTo(0, targetScroll);
            lenis.scrollTo(targetScroll, { immediate: true, force: true });
            snapAllRunways();
          })
          .to(veil, {
            opacity: 0,
            duration: 0.9,
            delay: 0.06,
            ease: 'power2.out',
            onComplete: () => {
              activeVeilTarget = null;
              ScrollTrigger.update();
            }
          });
      }
    }

    DOM.navItems.forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.chapter, 10);
        jumpTo(idx);
      });
    });

    DOM.hudNodes.forEach((node) => {
      node.addEventListener('click', () => {
        const idx = parseInt(node.dataset.chapter, 10);
        jumpTo(idx);
      });
    });

    if (DOM.heroExploreBtn) {
      DOM.heroExploreBtn.addEventListener('click', () => jumpTo('projects'));
    }

    const headerTalkBtn = document.getElementById('header-talk-btn');
    if (headerTalkBtn) {
      headerTalkBtn.addEventListener('click', (e) => {
        e.preventDefault();
        jumpTo('contact');
      });
    }

    const aboutCtaBtn = document.getElementById('about-cta-btn');
    if (aboutCtaBtn) {
      aboutCtaBtn.addEventListener('click', () => jumpTo('projects'));
    }

    // Services Rows Interactive Click-to-Detail Blankets:
    const serviceRows = document.querySelectorAll('.services-row');
    serviceRows.forEach((row) => {
      const openService = () => {
        const sId = row.dataset.service;
        if (sId === '1') jumpTo('highend');
        else if (sId === '2') jumpTo('qa');
        else if (sId === '3') jumpTo('seo');
      };
      row.addEventListener('click', openService);
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openService();
        }
      });
    });

    // High-End Development Section "VIEW PROJECTS ->" CTA Button:
    const highendViewProjectsBtn = document.getElementById('highend-view-projects');
    if (highendViewProjectsBtn) {
      highendViewProjectsBtn.addEventListener('click', () => {
        jumpTo('projects');
      });
    }

    // Quality Assurance & Testing Section "VIEW PROJECTS ->" CTA Button:
    const qaViewProjectsBtn = document.getElementById('qa-view-projects');
    if (qaViewProjectsBtn) {
      qaViewProjectsBtn.addEventListener('click', () => {
        jumpTo('projects');
      });
    }

    // SEO & Performance Growth Section "VIEW PROJECTS ->" CTA Button:
    const seoViewProjectsBtn = document.getElementById('seo-view-projects');
    if (seoViewProjectsBtn) {
      seoViewProjectsBtn.addEventListener('click', () => {
        jumpTo('projects');
      });
    }

    const brandLink = document.getElementById('brand-link');
    if (brandLink) {
      brandLink.addEventListener('click', (e) => {
        e.preventDefault();
        jumpTo(0);
      });
    }

    const scrollCue = document.querySelector('.hero-scroll-cue');
    if (scrollCue) {
      scrollCue.style.cursor = 'pointer';
      scrollCue.addEventListener('click', () => jumpTo(1));
    }

    const footerBackToTop = document.getElementById('footer-back-to-top');
    if (footerBackToTop) {
      footerBackToTop.addEventListener('click', () => {
        jumpTo(0);
      });
    }

    document.querySelectorAll('.footer-nav-link[data-chapter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.chapter, 10);
        jumpTo(idx);
      });
    });
  }

  // ---------------------------------------------------------------------------
  // 8. MOUSE PARALLAX & FLUID INVERSION BUBBLE CURSOR
  // ---------------------------------------------------------------------------
  const cursorState = {
    curX: window.innerWidth / 2,
    curY: window.innerHeight / 2,
    targetX: window.innerWidth / 2,
    targetY: window.innerHeight / 2,
    scale: 1,
    targetScale: 1,
    bubble: null,
    active: false
  };

  function initMouseTracking() {
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
      cursorState.active = false;
      return;
    }

    cursorState.bubble = DOM.cursorBubble || document.getElementById('cursor-bubble');

    window.addEventListener('mousemove', (e) => {
      cursorState.targetX = e.clientX;
      cursorState.targetY = e.clientY;

      const normX = (e.clientX / window.innerWidth) * 2 - 1;
      const normY = -(e.clientY / window.innerHeight) * 2 + 1;
      state.mouse.targetX = normX;
      state.mouse.targetY = normY;

      if (!cursorState.active) {
        cursorState.active = true;
        if (cursorState.bubble) cursorState.bubble.style.opacity = '1';
        cursorState.curX = e.clientX;
        cursorState.curY = e.clientY;
      }
    });

    document.addEventListener('mouseleave', () => {
      cursorState.active = false;
      if (cursorState.bubble) cursorState.bubble.style.opacity = '0';
    });

    document.addEventListener('mouseenter', () => {
      cursorState.active = true;
      if (cursorState.bubble) cursorState.bubble.style.opacity = '1';
    });

    // Mousedown / Mouseup Elastic Tactile Recoil
    window.addEventListener('mousedown', () => {
      cursorState.targetScale = 0.75;
    });

    window.addEventListener('mouseup', () => {
      cursorState.targetScale = 1;
    });

    // Event delegation for all interactable elements (Expands to 64px difference inversion bubble)
    const interactableSelector = 'a, button, [role="button"], input, textarea, select, .sanctuary-collapsed-row, .expanded-reserve-btn, .services-row, .contact-ledger-row, .contact-copy-btn';

    document.addEventListener('mouseover', (e) => {
      const target = e.target.closest(interactableSelector);
      if (target && cursorState.bubble) {
        cursorState.bubble.classList.add('is-hover');
      }
    });

    document.addEventListener('mouseout', (e) => {
      const target = e.target.closest(interactableSelector);
      if (target && cursorState.bubble) {
        if (e.relatedTarget && target.contains(e.relatedTarget)) return;
        cursorState.bubble.classList.remove('is-hover');
      }
    });
  }

  // ---------------------------------------------------------------------------
  // 9. ATMOSPHERIC AMBIENT SYNTH (WEB AUDIO API)
  // ---------------------------------------------------------------------------
  let audioCtx, masterGain, osc1, osc2, filter, lfo, lfoGain;

  function initAudio() {
    if (!DOM.soundSynthBtn) return;

    DOM.soundSynthBtn.addEventListener('click', () => {
      if (!state.soundActive) {
        startSound();
      } else {
        stopSound();
      }
    });
  }

  function startSound() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioCtx();

      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(0.001, audioCtx.currentTime);
      masterGain.gain.exponentialRampToValueAtTime(0.05, audioCtx.currentTime + 2.5);
      masterGain.connect(audioCtx.destination);

      osc1 = audioCtx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(55, audioCtx.currentTime); // Low A1

      osc2 = audioCtx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(110, audioCtx.currentTime); // A2 sub-harmonic

      filter = audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(260, audioCtx.currentTime);

      lfo = audioCtx.createOscillator();
      lfo.frequency.setValueAtTime(0.12, audioCtx.currentTime);
      lfoGain = audioCtx.createGain();
      lfoGain.gain.setValueAtTime(35, audioCtx.currentTime);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(masterGain);

      osc1.start();
      osc2.start();
      lfo.start();

      state.soundActive = true;
      DOM.soundSynthBtn.classList.add('is-active');
      if (DOM.soundStateLabel) DOM.soundStateLabel.textContent = 'ATMOSPHERE: LIVE';
    } catch (e) {
      console.warn('Audio synthesis initialized with error:', e);
    }
  }

  function stopSound() {
    if (masterGain && audioCtx) {
      masterGain.gain.setValueAtTime(masterGain.gain.value, audioCtx.currentTime);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 1.0);
      setTimeout(() => {
        if (osc1) osc1.stop();
        if (osc2) osc2.stop();
        if (lfo) lfo.stop();
        if (audioCtx) audioCtx.close();
        state.soundActive = false;
        DOM.soundSynthBtn.classList.remove('is-active');
        if (DOM.soundStateLabel) DOM.soundStateLabel.textContent = 'ATMOSPHERE: MUTED';
      }, 1000);
    }
  }

  // ---------------------------------------------------------------------------
  // 10. ANIMATION TICKER & FRAME INTERPOLATION
  // ---------------------------------------------------------------------------
  let frameCounter = 0;
  let lastFpsCheck = performance.now();

  let cachedIntroCutoffY = Infinity;
  let lastParticleProgress = -1;

  function updateIntroCutoff() {
    const servicesRunway = document.getElementById('runway-services');
    if (servicesRunway) {
      // Once Services has fully covered the viewport (21% of runway-services), Intro canvas & WebGL are occluded
      cachedIntroCutoffY = servicesRunway.offsetTop + servicesRunway.offsetHeight * 0.21;
    } else if (DOM.scrollRunway) {
      cachedIntroCutoffY = DOM.scrollRunway.offsetTop + DOM.scrollRunway.offsetHeight;
    }
  }

  function animate(time) {
    requestAnimationFrame(animate);

    // FPS Telemetry
    frameCounter++;
    const now = performance.now();
    if (now - lastFpsCheck >= 1000) {
      state.fps = Math.round((frameCounter * 1000) / (now - lastFpsCheck));
      frameCounter = 0;
      lastFpsCheck = now;
      if (DOM.liveFps) DOM.liveFps.textContent = state.fps;
    }

    // Hardware-Accelerated Smooth Cursor Lerp
    if (cursorState.active && cursorState.bubble) {
      const dx = cursorState.targetX - cursorState.curX;
      const dy = cursorState.targetY - cursorState.curY;
      const ds = cursorState.targetScale - cursorState.scale;
      if (Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05 || Math.abs(ds) > 0.002) {
        cursorState.curX += dx * 0.22;
        cursorState.curY += dy * 0.22;
        cursorState.scale += ds * 0.25;
        cursorState.bubble.style.transform = `translate3d(${cursorState.curX}px, ${cursorState.curY}px, 0) translate(-50%, -50%) scale(${cursorState.scale})`;
      }
    }

    const isIntroVisible = window.scrollY <= cachedIntroCutoffY;

    if (isIntroVisible) {
      // Smooth Mouse Lerping for 3D Shaders
      const mxDelta = state.mouse.targetX - state.mouse.x;
      const myDelta = state.mouse.targetY - state.mouse.y;
      const mouseMoved = Math.abs(mxDelta) > 0.0002 || Math.abs(myDelta) > 0.0002;
      if (mouseMoved) {
        state.mouse.x += mxDelta * 0.05;
        state.mouse.y += myDelta * 0.05;
      }

      // BUTTERY SMOOTH INERTIA LERP ON CANVAS FRAMES:
      const frameDelta = state.targetFrame - state.currentFrame;
      if (Math.abs(frameDelta) > 0.005) {
        const lerpFactor = window.innerWidth < 768 ? 0.22 : 0.055;
        state.currentFrame += frameDelta * lerpFactor;
      } else {
        state.currentFrame = state.targetFrame;
      }

      const nearestIndex = Math.min(TOTAL_FRAMES - 1, Math.max(0, Math.round(state.currentFrame)));

      if (nearestIndex !== state.lastDrawnIndex) {
        const frameToDraw = findNearestLoadedFrame(nearestIndex);
        if (frameToDraw) {
          drawFrame(frameToDraw);
          state.lastDrawnIndex = nearestIndex;
        }
        // Telemetry updated only on frame changes to avoid continuous DOM reflows
        if (DOM.liveTime) {
          const padNum = String(nearestIndex + 1).padStart(3, '0');
          DOM.liveTime.textContent = `${padNum}/${TOTAL_FRAMES}`;
        }
      }

      // 3D Particles Mouse Tilt — only re-render WebGL when mouse or scroll progress changed
      if (pMesh && pRenderer && pScene && pCamera) {
        const curProgress = pMesh.material.uniforms.uProgress.value;
        if (mouseMoved || curProgress !== lastParticleProgress) {
          pMesh.material.uniforms.uMouse.value.set(state.mouse.x, state.mouse.y);
          pRenderer.render(pScene, pCamera);
          lastParticleProgress = curProgress;
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 11. BOOTSTRAP
  // ---------------------------------------------------------------------------
  function cleanUrl() {
    if (!window.history || !window.history.replaceState) return;
    let path = window.location.pathname.replace(/\/index\.html$/i, '/');
    if (path === '') path = '/';
    const hash = window.location.hash;
    const validHash = hash && hash.length > 1 && document.getElementById(hash.slice(1)) ? hash : '';
    const nextUrl = path + validHash;
    const currentUrl = window.location.pathname + window.location.search + window.location.hash;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(null, '', nextUrl);
    }
  }

  function init() {
    cleanUrl();
    preloadFrames();
    initParticles();
    initChoreography();
    initProjectsArcCarousel();
    initNavClicks();
    initMouseTracking();
    initAudio();
    updateIntroCutoff();
    window.addEventListener('resize', updateIntroCutoff, { passive: true });

    // Ensure ScrollTrigger recalculates once web fonts & images settle in production
    window.addEventListener('load', () => {
      updateIntroCutoff();
      ScrollTrigger.refresh();
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        ScrollTrigger.refresh();
      });
    }

    // Kick off 60-120fps RAF loop
    requestAnimationFrame(animate);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
