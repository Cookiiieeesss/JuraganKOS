    /* =====================================================================
     * 6. INISIALISASI SCENE, KAMERA, RENDERER, ORBITCONTROLS
     * ===================================================================== */
    setStatus('Menyiapkan fitur game...', 22);
    const canvas = document.getElementById('game-canvas');
    const isCompactDevice = () => (
      window.innerWidth <= 768 ||
      (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches)
    );
    const getTargetPixelRatio = (level = 'ultra') => {
      const dpr = window.devicePixelRatio || 1;
      const compact = isCompactDevice();
      if (level === 'low') return 1;
      if (level === 'med') return Math.min(dpr, compact ? 1.0 : 1.25);
      if (level === 'high') return Math.min(dpr, compact ? 1.2 : 1.5);
      return Math.min(dpr, compact ? 1.35 : 1.75);
    };
    const _adaptiveGfx = {
      currentDpr: getTargetPixelRatio('ultra'),
      avgDt: 1 / 60,
      sampleTime: 0,
      cooldown: 2.0,
      warmupFrames: 45
    };
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(_adaptiveGfx.currentDpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xc7dff2, 0.0036);

    function buildProceduralPbrEnvironment() {
      if (typeof THREE.PMREMGenerator !== 'function') return null;
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader?.();
      const envScene = new THREE.Scene();
      const skyGeo = new THREE.SphereGeometry(20, 24, 16);
      const skyEnvMat = new THREE.ShaderMaterial({
        side: THREE.BackSide,
        vertexShader: 'varying vec3 vPos; void main(){ vPos = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `
          varying vec3 vPos;
          void main(){
            float h = clamp(vPos.y * 0.5 + 0.5, 0.0, 1.0);
            vec3 ground = vec3(0.24, 0.27, 0.22);
            vec3 horizon = vec3(0.86, 0.91, 0.98);
            vec3 zenith = vec3(0.28, 0.56, 0.92);
            vec3 col = vPos.y >= 0.0 ? mix(horizon, zenith, pow(vPos.y, 0.55)) : mix(horizon, ground, smoothstep(0.0, -0.55, vPos.y));
            float sun = pow(max(dot(vPos, normalize(vec3(0.55, 0.72, 0.42))), 0.0), 18.0);
            col += vec3(1.0, 0.94, 0.80) * sun * 1.45;
            gl_FragColor = vec4(col, 1.0);
          }
        `
      });
      const envDome = new THREE.Mesh(skyGeo, skyEnvMat);
      envScene.add(envDome);
      const softboxGeo = new THREE.PlaneGeometry(8, 5);
      const warmPanelMat = new THREE.MeshBasicMaterial({ color: 0xfff5e0, side: THREE.DoubleSide });
      const coolPanelMat = new THREE.MeshBasicMaterial({ color: 0xdbeafe, side: THREE.DoubleSide });
      const warmPanel = new THREE.Mesh(softboxGeo, warmPanelMat);
      warmPanel.position.set(10, 9, 8); warmPanel.lookAt(0, 0, 0); envScene.add(warmPanel);
      const coolPanel = new THREE.Mesh(softboxGeo, coolPanelMat);
      coolPanel.position.set(-11, 7, -6); coolPanel.lookAt(0, 0, 0); envScene.add(coolPanel);
      const envRT = pmrem.fromScene(envScene, 0.035);
      skyGeo.dispose(); skyEnvMat.dispose();
      softboxGeo.dispose(); warmPanelMat.dispose(); coolPanelMat.dispose();
      pmrem.dispose();
      return envRT;
    }
    let _pbrEnvRT = null;
    try {
      _pbrEnvRT = buildProceduralPbrEnvironment();
      if (_pbrEnvRT?.texture) {
        scene.environment = _pbrEnvRT.texture;
        scene.environmentIntensity = 0.72;
      }
    } catch (envErr) {
      console.warn('PBR environment map dilewati:', envErr?.message || envErr);
    }

    canvas?.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
    }, false);
    canvas?.addEventListener('webglcontextrestored', () => {
      try {
        _pbrEnvRT?.dispose?.();
        _pbrEnvRT = buildProceduralPbrEnvironment();
        if (_pbrEnvRT?.texture) scene.environment = _pbrEnvRT.texture;
      } catch (_) {}
      renderer.shadowMap.needsUpdate = true;
      if (typeof updateLighting === 'function') updateLighting(state.lightingTime, 0);
      if (typeof ensureAnimationLoopRunning === 'function' && state.hasSessionStarted && !state.menuOpen) {
        ensureAnimationLoopRunning({ resetTime: true });
      }
    }, false);

    const camera = new THREE.PerspectiveCamera(44, window.innerWidth / Math.max(1, window.innerHeight), 0.2, 480);
    const getResponsiveCamOffset = () => {
      const aspect = window.innerWidth / Math.max(1, window.innerHeight);
      const scale = aspect < 0.8 ? 1.42 : aspect < 1.15 ? 1.18 : 1.0;
      // Keep the Kos and night market close at the player's pinned zoom.
      return new THREE.Vector3(17.64 * scale, 26.46 * scale, 30.87 * scale);
    };
    const getPinnedCameraDistance = () => getResponsiveCamOffset().length();
    const DEFAULT_CAM_TGT = new THREE.Vector3(1.0, 0.5, -14.0);
    const DEFAULT_CAM_POS = DEFAULT_CAM_TGT.clone().add(getResponsiveCamOffset());
    camera.position.copy(DEFAULT_CAM_POS);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(DEFAULT_CAM_TGT);
    controls.enableDamping = true;
    controls.dampingFactor = 0.09;
    controls.panSpeed = 1.0;
    controls.rotateSpeed = 0.7;
    controls.enableRotate = false;
    controls.enableZoom = false;
    controls.enablePan = true;
    controls.screenSpacePanning = false;
    controls.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
    controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_PAN };
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minDistance = getPinnedCameraDistance();
    controls.maxDistance = getPinnedCameraDistance();
    controls.update();

    const RAIN_DROP_COUNT = 220;
    const RAIN_DROP_LENGTH = 1.25;
    const rainDropTops = new Float32Array(RAIN_DROP_COUNT * 3);
    const rainDropSpeeds = new Float32Array(RAIN_DROP_COUNT);
    const rainPositions = new Float32Array(RAIN_DROP_COUNT * 6);
    for (let i = 0; i < RAIN_DROP_COUNT; i++) {
      const offset = i * 3;
      rainDropTops[offset] = rand(-32, 32);
      rainDropTops[offset + 1] = rand(0, 34);
      rainDropTops[offset + 2] = rand(-32, 32);
      rainDropSpeeds[i] = rand(18, 26);
    }
    const rainGeometry = new THREE.BufferGeometry();
    rainGeometry.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3).setUsage(THREE.DynamicDrawUsage));
    const rainMaterial = new THREE.LineBasicMaterial({
      color: 0xb9d9f2,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      depthTest: false
    });
    const rainLines = new THREE.LineSegments(rainGeometry, rainMaterial);
    rainLines.frustumCulled = false;
    rainLines.visible = false;
    scene.add(rainLines);

    function updateRainVisual(realDt) {
      const intensity = state.weather.intensity;
      rainLines.visible = intensity > 0.015;
      if (!rainLines.visible) return;

      rainLines.position.set(camera.position.x, 0, camera.position.z);
      rainMaterial.opacity = 0.42 * intensity;
      const dropLength = RAIN_DROP_LENGTH * (0.85 + intensity * 0.6);
      for (let i = 0; i < RAIN_DROP_COUNT; i++) {
        const topOffset = i * 3;
        const lineOffset = i * 6;
        let x = rainDropTops[topOffset];
        let y = rainDropTops[topOffset + 1] - rainDropSpeeds[i] * (0.75 + intensity * 0.55) * realDt;
        let z = rainDropTops[topOffset + 2];
        if (y < -dropLength) {
          x = rand(-32, 32);
          y = rand(24, 36);
          z = rand(-32, 32);
        }
        rainDropTops[topOffset] = x;
        rainDropTops[topOffset + 1] = y;
        rainDropTops[topOffset + 2] = z;
        rainPositions[lineOffset] = x;
        rainPositions[lineOffset + 1] = y;
        rainPositions[lineOffset + 2] = z;
        rainPositions[lineOffset + 3] = x + 0.08;
        rainPositions[lineOffset + 4] = y - dropLength;
        rainPositions[lineOffset + 5] = z + 0.04;
      }
      rainGeometry.attributes.position.needsUpdate = true;
    }

    controls.addEventListener('start', () => {
      state.camGoalPos = null;
      state.camGoalTarget = null;
      if (state.mode !== 'walk') state.followNpc = null;
    });

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
      camera.updateProjectionMatrix();
      if (state.mode !== 'walk') {
        const pinned = getPinnedCameraDistance();
        controls.minDistance = pinned;
        controls.maxDistance = pinned;
      }
      const targetPixelRatio = getTargetPixelRatio(state.settings?.graphicsQuality || 'ultra');
      _adaptiveGfx.currentDpr = targetPixelRatio;
      _adaptiveGfx.cooldown = 3.0;
      if (Math.abs(renderer.getPixelRatio() - targetPixelRatio) > 0.001) {
        renderer.setPixelRatio(targetPixelRatio);
      }
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    /* =====================================================================
     * 7. PENCAHAYAAN UTAMA & KONSTANTA JALAN KAMPUNG
     * ===================================================================== */
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x475569, 0.85);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff7e2, 2.25);
    sunLight.position.set(34, 48, 30);
    sunLight.castShadow = true;
    const initialShadowSize = isCompactDevice() ? 1024 : 2048;
    sunLight.shadow.mapSize.set(initialShadowSize, initialShadowSize);
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 165;
    sunLight.shadow.camera.left = -52;
    sunLight.shadow.camera.right = 52;
    sunLight.shadow.camera.top = 52;
    sunLight.shadow.camera.bottom = -52;
    sunLight.shadow.bias = -0.0003;
    sunLight.shadow.normalBias = 0.02;
    sunLight.shadow.radius = 2.6;
    scene.add(sunLight);

    const KAMPUNG_ROAD_W = 4.0;
    const KAMPUNG_V_ROADS = [-73.2, -48.2, -23.2, 25.2, 50.2, 75.2];
    const KAMPUNG_CENTER_V_ROAD = 1.0;
    const KAMPUNG_H_ROADS = [-35.4, -60.4, -85.4, -109.4];
    const KAMPUNG_MAP_BOUNDS = { minX: -75.8, maxX: 77.8, minZ: -111.4, maxZ: 12.7 };
    const isInsideKampungMap = (x, z) =>
      x >= KAMPUNG_MAP_BOUNDS.minX && x <= KAMPUNG_MAP_BOUNDS.maxX &&
      z >= KAMPUNG_MAP_BOUNDS.minZ && z <= KAMPUNG_MAP_BOUNDS.maxZ;
    const KAMPUNG_ALUN_ALUN = { minX: -21.5, maxX: 23.5, minZ: -107.4, maxZ: -87.4, centerX: 1.0, centerZ: -97.4 };
    const isInsideKampungAlunAlun = (x, z) =>
      x >= KAMPUNG_ALUN_ALUN.minX && x <= KAMPUNG_ALUN_ALUN.maxX &&
      z >= KAMPUNG_ALUN_ALUN.minZ && z <= KAMPUNG_ALUN_ALUN.maxZ;
    /* =====================================================================
     * 8. TEKSTUR PROSEDURAL PBR ULTRA HIGH GRAPHIC & SHADER GLSL
     * ===================================================================== */
    setStatus('Membuat Tekstur PBR Ultra High Graphic & Shader GLSL...', 36);
    const ULTRA_TEX_LIST = [];
    const MAX_TEX_ANISO = Math.min(isCompactDevice() ? 8 : 16, renderer.capabilities.getMaxAnisotropy?.() || 4);

    function makeRng(seed = 1) {
      let s = (seed >>> 0) || 1;
      return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      };
    }

    function makeCanvasTex(w, h, drawFn, rx = 1, ry = 1, isColor = true) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d');
      drawFn(g, w, h);
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(rx, ry);
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = MAX_TEX_ANISO;
      ULTRA_TEX_LIST.push(tex);
      return tex;
    }

    // Dinding plester stucco realistis dengan sapuan kuas, pori mikro, dan variasi warna hangat
    const texWallMap = makeCanvasTex(512, 512, (g, w, h) => {
      const rnd = makeRng(101);
      const base = g.createLinearGradient(0, 0, 0, h);
      base.addColorStop(0, '#f3ede2');
      base.addColorStop(0.55, '#ede6d8');
      base.addColorStop(1, '#e3dac8');
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 140; i++) {
        const x = rnd() * w, y = rnd() * h, rad = 14 + rnd() * 34;
        const v = 224 + Math.floor(rnd() * 24);
        const gr = g.createRadialGradient(x, y, 1, x, y, rad);
        gr.addColorStop(0, `rgba(${v},${v - 5},${v - 14},0.18)`);
        gr.addColorStop(1, 'rgba(235,228,214,0)');
        g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
      for (let i = 0; i < 4000; i++) {
        const v = 212 + Math.floor(rnd() * 34);
        g.fillStyle = `rgba(${v},${v - 6},${v - 15},${0.22 + rnd() * 0.25})`;
        g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
      }
      for (let i = 0; i < 35; i++) {
        const sx = rnd() * w, sy = rnd() * h * 0.3, len = 40 + rnd() * 140;
        g.fillStyle = `rgba(120,108,92,${0.015 + rnd() * 0.025})`;
        g.fillRect(sx, sy, 1 + rnd() * 2.5, len);
      }
    }, 2, 2, true);
    const texWallBump = makeCanvasTex(256, 256, (g, w, h) => {
      const rnd = makeRng(102);
      g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 120; i++) {
        const v = 104 + Math.floor(rnd() * 48);
        const x = rnd() * w, y = rnd() * h, r = 8 + rnd() * 18;
        const gr = g.createRadialGradient(x, y, 1, x, y, r);
        gr.addColorStop(0, `rgba(${v},${v},${v},0.22)`);
        gr.addColorStop(1, 'rgba(128,128,128,0)');
        g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
      }
      for (let i = 0; i < 3200; i++) {
        const v = 90 + Math.floor(rnd() * 78);
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(rnd() * w, rnd() * h, 1 + rnd(), 1 + rnd());
      }
    }, 2, 2, false);
    const texWallRough = makeCanvasTex(512, 512, (g, w, h) => {
      const rnd = makeRng(103);
      g.fillStyle = '#dadada'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 6000; i++) {
        const v = 200 + Math.floor(rnd() * 48);
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 4, 2 + rnd() * 4);
      }
    }, 2, 2, false);

    // Panel aksen arsitektural bertekstur garis tegas dengan bevel
    const texAccent = makeCanvasTex(512, 512, (g, w, h) => {
      const rnd = makeRng(201);
      g.fillStyle = '#3f4c5e'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 24) {
        const gr = g.createLinearGradient(0, y, 0, y + 24);
        gr.addColorStop(0, '#5a6a80');
        gr.addColorStop(0.18, '#475569');
        gr.addColorStop(0.82, '#3b485b');
        gr.addColorStop(1, '#26303d');
        g.fillStyle = gr;
        g.fillRect(0, y, w, 24);
      }
      for (let i = 0; i < 4500; i++) {
        const v = 60 + Math.floor(rnd() * 55);
        g.fillStyle = `rgba(${v},${v + 8},${v + 16},0.12)`;
        g.fillRect(rnd() * w, rnd() * h, 6 + rnd() * 18, 1);
      }
    }, 2, 2, true);
    const texAccentBump = makeCanvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 24) {
        const gr = g.createLinearGradient(0, y, 0, y + 24);
        gr.addColorStop(0, '#dcdcdc'); gr.addColorStop(0.2, '#b0b0b0');
        gr.addColorStop(0.8, '#8a8a8a'); gr.addColorStop(1, '#282828');
        g.fillStyle = gr; g.fillRect(0, y, w, 24);
      }
    }, 2, 2, false);

    // Keramik lantai granit/porcelain 512px dengan urat marmer tipis, nat dalam, dan peta kekasaran
    const texTile = makeCanvasTex(512, 512, (g, w, h) => {
      const rnd = makeRng(301);
      g.fillStyle = '#b4bfcc'; g.fillRect(0, 0, w, h);
      const s = 128;
      for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
        const baseL = ((x + y) / s) % 2 === 0 ? 242 : 233;
        const jitter = Math.floor((rnd() - 0.5) * 6);
        const gr = g.createLinearGradient(x, y, x + s, y + s);
        gr.addColorStop(0, `rgb(${baseL + jitter},${baseL + 2 + jitter},${baseL + 6 + jitter})`);
        gr.addColorStop(1, `rgb(${baseL - 8 + jitter},${baseL - 5 + jitter},${baseL + jitter})`);
        g.fillStyle = gr;
        g.fillRect(x + 3, y + 3, s - 6, s - 6);
        g.save();
        g.beginPath(); g.rect(x + 3, y + 3, s - 6, s - 6); g.clip();
        for (let v = 0; v < 4; v++) {
          g.beginPath();
          let px = x + rnd() * s * 0.4, py = y + rnd() * s;
          g.moveTo(px, py);
          for (let step = 0; step < 5; step++) {
            px += s * 0.22; py += (rnd() - 0.5) * 22;
            g.lineTo(px, py);
          }
          g.strokeStyle = `rgba(148,163,184,${0.08 + rnd() * 0.08})`;
          g.lineWidth = 1 + rnd() * 1.5;
          g.stroke();
        }
        g.strokeStyle = 'rgba(255,255,255,0.65)'; g.lineWidth = 1;
        g.strokeRect(x + 3, y + 3, s - 6, s - 6);
        g.restore();
      }
      for (let i = 0; i < 1200; i++) {
        g.fillStyle = `rgba(100,116,139,${rnd() * 0.06})`;
        g.fillRect(rnd() * w, rnd() * h, 1.5, 1.5);
      }
    }, 4, 4, true);
    const texTileBump = makeCanvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#303030'; g.fillRect(0, 0, w, h);
      const s = 64;
      for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
        g.fillStyle = '#d8d8d8'; g.fillRect(x + 2, y + 2, s - 4, s - 4);
        g.fillStyle = '#efefef'; g.fillRect(x + 4, y + 4, s - 8, s - 8);
      }
    }, 4, 4, false);
    const texTileRough = makeCanvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, w, h); // nat matte
      const s = 128;
      for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
        g.fillStyle = '#484848'; g.fillRect(x + 3, y + 3, s - 6, s - 6); // permukaan keramik mengilap
      }
    }, 4, 4, false);

    // Lantai & dinding kamar mandi dengan anti-slip motif & keramik subway glossy
    const texBathFloor = makeCanvasTex(512, 512, (g, w, h) => {
      const rnd = makeRng(401);
      g.fillStyle = '#475569'; g.fillRect(0, 0, w, h);
      const s = 128;
      for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
        const even = ((x + y) / s) % 2 === 0;
        g.fillStyle = even ? '#94a3b8' : '#7f93a8';
        g.fillRect(x + 4, y + 4, s - 8, s - 8);
        g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 2;
        g.strokeRect(x + 6, y + 6, s - 12, s - 12);
        for (let d = 0; d < 18; d++) {
          g.fillStyle = `rgba(30,41,59,${0.08 + rnd() * 0.08})`;
          g.fillRect(x + 12 + rnd() * (s - 24), y + 12 + rnd() * (s - 24), 4, 4);
        }
      }
    }, 2, 2, true);
    const texBathFloorBump = makeCanvasTex(512, 512, (g, w, h) => {
      const rnd = makeRng(402);
      g.fillStyle = '#2c2c2c'; g.fillRect(0, 0, w, h);
      const s = 128;
      for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
        g.fillStyle = '#d4d4d4'; g.fillRect(x + 4, y + 4, s - 8, s - 8);
        for (let d = 0; d < 22; d++) {
          g.fillStyle = '#f2f2f2';
          g.fillRect(x + 10 + rnd() * (s - 20), y + 10 + rnd() * (s - 20), 4, 4);
        }
      }
    }, 2, 2, false);
    const texBathWall = makeCanvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#b6c4d4'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 64) {
        const off = (y / 64) % 2 === 0 ? 0 : 64;
        for (let x = -64; x < w + 64; x += 128) {
          const gr = g.createLinearGradient(x + off, y, x + off, y + 64);
          gr.addColorStop(0, '#f0f9ff'); gr.addColorStop(0.5, '#e0f2fe'); gr.addColorStop(1, '#cbe7f9');
          g.fillStyle = gr; g.fillRect(x + off + 3, y + 3, 122, 58);
        }
      }
    }, 2, 2, true);
    const texBathWallBump = makeCanvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#303030'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 64) {
        const off = (y / 64) % 2 === 0 ? 0 : 64;
        for (let x = -64; x < w + 64; x += 128) {
          g.fillStyle = '#e5e5e5'; g.fillRect(x + off + 3, y + 3, 122, 58);
        }
      }
    }, 2, 2, false);

    // Genteng terakota Indonesia 512px dengan gelombang dalam, bayangan tumpang, & lumut halus
    const texRoof = makeCanvasTex(512, 512, (g, w, h) => {
      const rnd = makeRng(501);
      g.fillStyle = '#6f240c'; g.fillRect(0, 0, w, h);
      const tileW = 48, tileH = 56;
      for (let row = 0; row * tileH < h + tileH; row++) {
        const y = row * tileH;
        const off = row % 2 === 0 ? 0 : tileW / 2;
        for (let x = -tileW; x < w + tileW; x += tileW) {
          const tone = Math.floor((rnd() - 0.5) * 26);
          const grad = g.createLinearGradient(x + off, y, x + off + tileW, y);
          grad.addColorStop(0, `rgb(${102 + tone},${36 + Math.floor(tone * 0.4)},14)`);
          grad.addColorStop(0.45, `rgb(${198 + tone},${76 + Math.floor(tone * 0.6)},24)`);
          grad.addColorStop(0.75, `rgb(${176 + tone},${62 + Math.floor(tone * 0.5)},18)`);
          grad.addColorStop(1, `rgb(${96 + tone},${32 + Math.floor(tone * 0.4)},12)`);
          g.fillStyle = grad;
          g.fillRect(x + off + 1, y, tileW - 2, tileH - 3);
          const lip = g.createLinearGradient(0, y + tileH - 11, 0, y + tileH);
          lip.addColorStop(0, 'rgba(30,10,4,0)');
          lip.addColorStop(1, 'rgba(24,8,4,0.58)');
          g.fillStyle = lip; g.fillRect(x + off, y + tileH - 11, tileW, 11);
          if (rnd() < 0.24) {
            g.fillStyle = `rgba(60,72,42,${0.10 + rnd() * 0.14})`;
            g.beginPath(); g.arc(x + off + rnd() * tileW, y + tileH - 9, 5 + rnd() * 7, 0, Math.PI * 2); g.fill();
          }
        }
      }
      for (let i = 0; i < 3000; i++) {
        g.fillStyle = `rgba(40,14,6,${rnd() * 0.12})`;
        g.fillRect(rnd() * w, rnd() * h, 1.5, 1.5);
      }
    }, 3, 2, true);
    const texRoofBump = makeCanvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#181818'; g.fillRect(0, 0, w, h);
      const tileW = 24, tileH = 28;
      for (let row = 0; row * tileH < h + tileH; row++) {
        const y = row * tileH;
        const off = row % 2 === 0 ? 0 : tileW / 2;
        for (let x = -tileW; x < w + tileW; x += tileW) {
          const grad = g.createLinearGradient(x + off, y, x + off + tileW, y);
          grad.addColorStop(0, '#2a2a2a'); grad.addColorStop(0.45, '#f2f2f2'); grad.addColorStop(1, '#262626');
          g.fillStyle = grad; g.fillRect(x + off + 1, y, tileW - 1, tileH - 2);
          g.fillStyle = '#0f0f0f'; g.fillRect(x + off, y + tileH - 2, tileW, 2);
        }
      }
    }, 3, 2, false);

    // Kayu jati berurat halus dengan mata kayu & sambungan papan
    const texWood = makeCanvasTex(256, 512, (g, w, h) => {
      const rnd = makeRng(601);
      g.fillStyle = '#7c4820'; g.fillRect(0, 0, w, h);
      const planks = 4, pw = w / planks;
      for (let p = 0; p < planks; p++) {
        const px = p * pw, shift = (rnd() - 0.5) * 18;
        g.fillStyle = `rgb(${124 + shift},${72 + Math.floor(shift * 0.6)},${32 + Math.floor(shift * 0.4)})`;
        g.fillRect(px, 0, pw - 1, h);
        for (let i = 0; i < 28; i++) {
          const bx = px + rnd() * pw;
          g.beginPath();
          for (let y = 0; y <= h; y += 24) {
            const dx = Math.sin(y * 0.016 + i * 0.7) * 4;
            if (y === 0) g.moveTo(bx + dx, y); else g.lineTo(bx + dx, y);
          }
          g.strokeStyle = `rgba(38,18,6,${0.09 + rnd() * 0.16})`;
          g.lineWidth = 0.8 + rnd() * 1.4;
          g.stroke();
        }
        const kx = px + pw * (0.3 + rnd() * 0.4), ky = rnd() * h;
        for (let r = 9; r >= 2; r -= 2) {
          g.beginPath(); g.ellipse(kx, ky, r * 0.55, r * 1.4, 0, 0, Math.PI * 2);
          g.strokeStyle = 'rgba(42,20,8,0.28)'; g.lineWidth = 1.2; g.stroke();
        }
        g.fillStyle = 'rgba(32,14,6,0.65)'; g.fillRect(px + pw - 2, 0, 2, h);
      }
    }, 1, 1, true);
    const texWoodBump = makeCanvasTex(256, 256, (g, w, h) => {
      const rnd = makeRng(602);
      g.fillStyle = '#909090'; g.fillRect(0, 0, w, h);
      for (let p = 0; p < 4; p++) {
        const px = p * (w / 4);
        for (let i = 0; i < 20; i++) {
          const bx = px + rnd() * (w / 4);
          g.strokeStyle = `rgba(${85 + Math.floor(rnd() * 65)},${85 + Math.floor(rnd() * 65)},${85 + Math.floor(rnd() * 65)},0.35)`;
          g.lineWidth = 1.2;
          g.beginPath();
          for (let y = 0; y <= h; y += 24) {
            const dx = Math.sin(y * 0.032 + i * 0.7) * 3.5;
            if (y === 0) g.moveTo(bx + dx, y); else g.lineTo(bx + dx, y);
          }
          g.stroke();
        }
        g.fillStyle = '#202020'; g.fillRect(px + w / 4 - 2, 0, 2, h);
      }
    }, 1, 1, false);

    // Paving conblock 512px dengan chamfer, pasir sela, agregat batu, dan noda pemakaian
    const texConblock = makeCanvasTex(512, 512, (g, w, h) => {
      const rnd = makeRng(701);
      g.fillStyle = '#525b68'; g.fillRect(0, 0, w, h);
      const bw = 64, bh = 32;
      for (let row = 0; row * bh < h + bh; row++) {
        const y = row * bh, off = row % 2 === 0 ? 0 : bw / 2;
        for (let x = -bw; x < w + bw; x += bw) {
          const c = 136 + Math.floor(rnd() * 34);
          const warm = Math.floor((rnd() - 0.5) * 10);
          const gr = g.createLinearGradient(x + off, y, x + off + bw, y + bh);
          gr.addColorStop(0, `rgb(${c + 12 + warm},${c + 13 + warm},${c + 16})`);
          gr.addColorStop(1, `rgb(${c - 10 + warm},${c - 8 + warm},${c - 4})`);
          g.fillStyle = gr;
          g.fillRect(x + off + 2, y + 2, bw - 4, bh - 4);
          g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 1;
          g.strokeRect(x + off + 3, y + 3, bw - 6, bh - 6);
          if (rnd() < 0.08) {
            g.fillStyle = 'rgba(72,92,52,0.18)'; g.fillRect(x + off, y + bh - 3, bw, 3);
          }
        }
      }
      for (let i = 0; i < 4500; i++) {
        const v = 90 + Math.floor(rnd() * 110);
        g.fillStyle = `rgba(${v},${v},${v + 5},${0.16 + rnd() * 0.2})`;
        g.fillRect(rnd() * w, rnd() * h, 1 + rnd(), 1 + rnd());
      }
    }, 8, 8, true);
    const texConblockBump = makeCanvasTex(256, 256, (g, w, h) => {
      const rnd = makeRng(702);
      g.fillStyle = '#262626'; g.fillRect(0, 0, w, h);
      const bw = 32, bh = 16;
      for (let row = 0; row * bh < h + bh; row++) {
        const y = row * bh, off = row % 2 === 0 ? 0 : bw / 2;
        for (let x = -bw; x < w + bw; x += bw) {
          g.fillStyle = '#bfbfbf'; g.fillRect(x + off + 1, y + 1, bw - 2, bh - 2);
          g.fillStyle = '#efefef'; g.fillRect(x + off + 2, y + 2, bw - 4, bh - 4);
        }
      }
      for (let i = 0; i < 3000; i++) {
        const v = 135 + Math.floor(rnd() * 110);
        g.fillStyle = `rgba(${v},${v},${v},0.35)`;
        g.fillRect(rnd() * w, rnd() * h, 1, 1);
      }
    }, 8, 8, false);

    // Jalan aspal kampung 512px dengan agregat batu & garis keausan ban
    const texKampungRoad = makeCanvasTex(512, 512, (g, w, h) => {
      const rnd = makeRng(801);
      g.fillStyle = '#5c6470'; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(30,36,44,0.18)';
      g.fillRect(w * 0.22, 0, w * 0.14, h);
      g.fillRect(w * 0.64, 0, w * 0.14, h);
      for (let i = 0; i < 18000; i++) {
        const v = 64 + Math.floor(rnd() * 78);
        g.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
        g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
      }
      for (let i = 0; i < 6; i++) {
        g.strokeStyle = 'rgba(28,32,38,0.45)'; g.lineWidth = 1.5;
        g.beginPath();
        let cx = rnd() * w, cy = rnd() * h;
        g.moveTo(cx, cy);
        for (let k = 0; k < 5; k++) { cx += (rnd() - 0.5) * 40; cy += 25 + rnd() * 35; g.lineTo(cx, cy); }
        g.stroke();
      }
    }, 6, 12, true);
    const texKampungRoadBump = makeCanvasTex(512, 512, (g, w, h) => {
      const rnd = makeRng(802);
      g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 20000; i++) {
        const v = 70 + Math.floor(rnd() * 115);
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(rnd() * w, rnd() * h, 2, 2);
      }
    }, 6, 12, false);

    // Lantai beton halaman kampung 512px dengan sambungan ekspansi & tekstur agregat
    const texKampungBase = makeCanvasTex(512, 512, (g, w, h) => {
      const rnd = makeRng(901);
      g.fillStyle = '#7c8591'; g.fillRect(0, 0, w, h);
      const s = 64;
      for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
        const v = 132 + Math.floor(rnd() * 28);
        g.fillStyle = `rgb(${v},${v + 3},${v + 6})`;
        g.fillRect(x + 2, y + 2, s - 4, s - 4);
        g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 1;
        g.strokeRect(x + 2, y + 2, s - 4, s - 4);
      }
      for (let i = 0; i < 4000; i++) {
        const v = 96 + Math.floor(rnd() * 88);
        g.fillStyle = `rgba(${v},${v + 2},${v + 4},0.18)`;
        g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 1.5, 1 + rnd() * 1.5);
      }
    }, 24, 16, true);

    // Beton cor struktur (sloof, kolom, plat)
    const texConcrete = makeCanvasTex(512, 512, (g, w, h) => {
      const rnd = makeRng(951);
      g.fillStyle = '#9aa1aa'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 240; i++) {
        const x = rnd() * w, y = rnd() * h, r = 18 + rnd() * 52;
        const v = 130 + Math.floor(rnd() * 48);
        const gr = g.createRadialGradient(x, y, 2, x, y, r);
        gr.addColorStop(0, `rgba(${v},${v + 1},${v + 3},0.22)`);
        gr.addColorStop(1, 'rgba(154,161,170,0)');
        g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
      }
      for (let i = 0; i < 11000; i++) {
        const v = 100 + Math.floor(rnd() * 90);
        g.fillStyle = `rgba(${v},${v},${v + 3},0.26)`;
        g.fillRect(rnd() * w, rnd() * h, 2, 2);
      }
      // Lubang tie-rod bekisting
      g.fillStyle = 'rgba(55,60,68,0.55)';
      for (let y = 128; y < h; y += 256) for (let x = 128; x < w; x += 256) {
        g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill();
      }
    }, 2, 2, true);
    const texConcreteBump = makeCanvasTex(512, 512, (g, w, h) => {
      const rnd = makeRng(952);
      g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 14000; i++) {
        const v = 86 + Math.floor(rnd() * 88);
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(rnd() * w, rnd() * h, 2, 2);
      }
    }, 2, 2, false);

    // Batu kali / batu alam pondasi
    const texStone = makeCanvasTex(512, 512, (g, w, h) => {
      const rnd = makeRng(1001);
      g.fillStyle = '#3f4148'; g.fillRect(0, 0, w, h);
      for (let row = 0; row < 6; row++) {
        const y = row * (h / 6), off = row % 2 === 0 ? 0 : 44;
        for (let x = -64; x < w + 64; x += 108) {
          const v = 78 + Math.floor(rnd() * 54);
          const sw = 98 + (rnd() - 0.5) * 14, sh = h / 6 - 10;
          const gr = g.createLinearGradient(x + off, y, x + off + sw, y + sh);
          gr.addColorStop(0, `rgb(${v + 18},${v + 16},${v + 18})`);
          gr.addColorStop(1, `rgb(${v - 16},${v - 16},${v - 12})`);
          g.fillStyle = gr;
          g.fillRect(x + off + 4, y + 5, sw, sh);
        }
      }
      for (let i = 0; i < 9000; i++) {
        const v = 60 + Math.floor(rnd() * 90);
        g.fillStyle = `rgba(${v},${v},${v + 4},0.22)`;
        g.fillRect(rnd() * w, rnd() * h, 2, 2);
      }
    }, 3, 1, true);
    const texStoneBump = makeCanvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#1f1f1f'; g.fillRect(0, 0, w, h);
      for (let row = 0; row < 6; row++) {
        const y = row * (h / 6), off = row % 2 === 0 ? 0 : 44;
        for (let x = -64; x < w + 64; x += 108) {
          g.fillStyle = '#dcdcdc'; g.fillRect(x + off + 6, y + 6, 94, h / 6 - 12);
        }
      }
    }, 3, 1, false);

    // Bata merah realistis 512px dengan variasi pembakaran & spesi pasir
    const texBrick = makeCanvasTex(512, 512, (g, w, h) => {
      const rnd = makeRng(1101);
      g.fillStyle = '#8b8f94'; g.fillRect(0, 0, w, h);
      const bw = 64, bh = 28;
      for (let row = 0; row * bh < h + bh; row++) {
        const y = row * bh, off = row % 2 === 0 ? 0 : bw / 2;
        for (let x = -bw; x < w + bw; x += bw) {
          const palette = ['#b85028', '#a33c19', '#c46032', '#953314', '#ac4922'];
          g.fillStyle = palette[Math.floor(rnd() * palette.length)];
          g.fillRect(x + off + 2, y + 2, bw - 4, bh - 4);
          g.fillStyle = 'rgba(255,215,180,0.12)'; g.fillRect(x + off + 2, y + 2, bw - 4, 2.5);
          g.fillStyle = 'rgba(40,12,4,0.25)'; g.fillRect(x + off + 2, y + bh - 5, bw - 4, 3);
        }
      }
      for (let i = 0; i < 4000; i++) {
        g.fillStyle = rnd() < 0.5 ? 'rgba(48,22,12,0.16)' : 'rgba(240,210,190,0.10)';
        g.fillRect(rnd() * w, rnd() * h, 1.5, 1.5);
      }
    }, 4, 2, true);
    const texBrickBump = makeCanvasTex(256, 256, (g, w, h) => {
      const rnd = makeRng(1102);
      g.fillStyle = '#242424'; g.fillRect(0, 0, w, h);
      const bw = 32, bh = 14;
      for (let row = 0; row * bh < h + bh; row++) {
        const y = row * bh, off = row % 2 === 0 ? 0 : bw / 2;
        for (let x = -bw; x < w + bw; x += bw) {
          g.fillStyle = '#e0e0e0'; g.fillRect(x + off + 1, y + 1, bw - 2, bh - 2);
        }
      }
      for (let i = 0; i < 2000; i++) {
        const v = 130 + Math.floor(rnd() * 90);
        g.fillStyle = `rgba(${v},${v},${v},0.3)`;
        g.fillRect(rnd() * w, rnd() * h, 1, 1);
      }
    }, 4, 2, false);

    // Bata ringan (Hebel / AAC) untuk variasi bangunan setengah jadi
    const texHebel = makeCanvasTex(512, 512, (g, w, h) => {
      const rnd = makeRng(1151);
      g.fillStyle = '#737982'; g.fillRect(0, 0, w, h);
      const bw = 170, bh = 64;
      for (let row = 0; row * bh < h + bh; row++) {
        const y = row * bh, off = row % 2 === 0 ? 0 : bw / 2;
        for (let x = -bw; x < w + bw; x += bw) {
          const v = 206 + Math.floor(rnd() * 20);
          g.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
          g.fillRect(x + off + 3, y + 3, bw - 6, bh - 6);
        }
      }
      for (let i = 0; i < 7000; i++) {
        const v = 155 + Math.floor(rnd() * 60);
        g.fillStyle = `rgba(${v},${v},${v},0.22)`;
        g.fillRect(rnd() * w, rnd() * h, 2, 2);
      }
    }, 3, 2, true);
    const texHebelBump = makeCanvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#383838'; g.fillRect(0, 0, w, h);
      const bw = 170, bh = 64;
      for (let row = 0; row * bh < h + bh; row++) {
        const y = row * bh, off = row % 2 === 0 ? 0 : bw / 2;
        for (let x = -bw; x < w + bw; x += bw) {
          g.fillStyle = '#e4e4e4'; g.fillRect(x + off + 3, y + 3, bw - 6, bh - 6);
        }
      }
    }, 3, 2, false);

    // Tanah galian & terpal anyam untuk area pondasi
    const texSoil = makeCanvasTex(512, 512, (g, w, h) => {
      const rnd = makeRng(1201);
      g.fillStyle = '#4a3827'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 280; i++) {
        const x = rnd() * w, y = rnd() * h, r = 12 + rnd() * 38;
        const dark = rnd() < 0.5 ? 'rgba(42,30,18,0.28)' : 'rgba(112,86,58,0.24)';
        g.fillStyle = dark; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      }
      for (let i = 0; i < 12000; i++) {
        const v = rnd();
        g.fillStyle = v < 0.15 ? '#8f8476' : v < 0.55 ? '#352618' : '#654c33';
        g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3);
      }
    }, 3, 3, true);
    const texSoilBump = makeCanvasTex(512, 512, (g, w, h) => {
      const rnd = makeRng(1202);
      g.fillStyle = '#707070'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 12000; i++) {
        const v = 50 + Math.floor(rnd() * 155);
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 3, 2 + rnd() * 3);
      }
    }, 3, 3, false);
    const texTarp = makeCanvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#1d4ed8'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < w; i += 8) {
        g.fillStyle = i % 16 === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.12)';
        g.fillRect(i, 0, 2, h);
        g.fillRect(0, i, w, 2);
      }
    }, 2, 2, true);

    const texKanstin = makeCanvasTex(512, 128, (g, w, h) => {
      const rnd = makeRng(1301);
      g.fillStyle = '#1f2937'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#e5e7eb'; g.fillRect(0, 0, w / 2, h);
      for (let i = 0; i < 3200; i++) {
        g.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.10)';
        g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 3, 2 + rnd() * 2);
      }
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(w / 2 - 2, 0, 4, h);
    }, 12, 1, true);

    const texThatch = makeCanvasTex(512, 512, (g, w, h) => {
      const rnd = makeRng(1401);
      g.fillStyle = '#6f5126'; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 4) {
        g.fillStyle = rnd() < 0.45 ? '#8f6c37' : rnd() < 0.78 ? '#65481f' : '#a47d43';
        g.fillRect(x, 0, 3, h);
      }
      for (let y = 0; y < h; y += 64) {
        g.fillStyle = 'rgba(28,18,6,0.28)'; g.fillRect(0, y, w, 6);
      }
    }, 3, 2, true);
    const texThatchBump = makeCanvasTex(512, 512, (g, w, h) => {
      const rnd = makeRng(1402);
      g.fillStyle = '#666'; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 4) {
        const v = 90 + Math.floor(rnd() * 140);
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(x, 0, 3, h);
      }
    }, 3, 2, false);

    const texLiteFacade = makeCanvasTex(512, 512, (g, w, h) => {
      const rnd = makeRng(1501);
      g.fillStyle = '#e8e4dc'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 4000; i++) {
        const v = 210 + Math.floor(rnd() * 30);
        g.fillStyle = `rgba(${v},${v - 4},${v - 8},0.22)`;
        g.fillRect(rnd() * w, rnd() * h, 2, 2);
      }
      // Kusen & daun pintu kayu berpanel
      g.fillStyle = '#3b200e'; g.fillRect(88, 212, 120, 292);
      g.fillStyle = '#6b3a19'; g.fillRect(98, 224, 100, 272);
      g.strokeStyle = '#3b200e'; g.lineWidth = 4;
      g.strokeRect(112, 242, 72, 104); g.strokeRect(112, 366, 72, 108);
      g.fillStyle = '#eab308'; g.beginPath(); g.arc(182, 360, 5, 0, Math.PI * 2); g.fill();
      // Jendela kaca dua daun + gorden + kisi
      g.fillStyle = '#334155'; g.fillRect(268, 190, 160, 152);
      const wg = g.createLinearGradient(276, 198, 420, 334);
      wg.addColorStop(0, '#bae6fd'); wg.addColorStop(1, '#38bdf8');
      g.fillStyle = wg; g.fillRect(278, 200, 140, 132);
      g.fillStyle = '#334155'; g.fillRect(346, 200, 6, 132);
      g.fillStyle = 'rgba(254,243,199,0.55)'; g.fillRect(278, 200, 26, 132); g.fillRect(392, 200, 26, 132);
      g.fillStyle = '#cbd5e1'; g.fillRect(260, 342, 176, 12);
    }, 1, 1, true);
    const texLiteFacadeEmissive = makeCanvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#000000'; g.fillRect(0, 0, w, h);
      const sx = w / 512, sy = h / 512;
      // Jendela menyala hangat terang saat malam
      const wg = g.createLinearGradient(278 * sx, 200 * sy, 278 * sx, 332 * sy);
      wg.addColorStop(0, '#fff7cc'); wg.addColorStop(1, '#fbbf24');
      g.fillStyle = wg; g.fillRect(278 * sx, 200 * sy, 140 * sx, 132 * sy);
      g.fillStyle = '#334155'; g.fillRect(346 * sx, 200 * sy, 6 * sx, 132 * sy);
      // Cahaya lampu teras di atas pintu rumah
      const dg = g.createRadialGradient(148 * sx, 194 * sy, 2, 148 * sx, 215 * sy, 86 * sx);
      dg.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
      dg.addColorStop(0.45, 'rgba(251, 191, 36, 0.38)');
      dg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = dg; g.fillRect(0, 0, w, h);
    }, 1, 1, true);

    const MAT = {
      wall: new THREE.MeshStandardMaterial({ map: texWallMap, bumpMap: texWallBump, bumpScale: 0.032, roughnessMap: texWallRough, roughness: 1.0, metalness: 0.02, envMapIntensity: 0.55 }),
      wallInner: new THREE.MeshStandardMaterial({ color: 0xf4f1ea, bumpMap: texWallBump, bumpScale: 0.018, roughness: 0.88, envMapIntensity: 0.45 }),
      accent: new THREE.MeshStandardMaterial({ map: texAccent, bumpMap: texAccentBump, bumpScale: 0.038, roughness: 0.64, metalness: 0.16, envMapIntensity: 1.05 }),
      trimWhite: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.52, metalness: 0.06, envMapIntensity: 0.85 }),
      tile: new THREE.MeshStandardMaterial({ map: texTile, bumpMap: texTileBump, bumpScale: 0.026, roughnessMap: texTileRough, roughness: 1.0, metalness: 0.08, envMapIntensity: 1.12 }),
      bathFloor: new THREE.MeshStandardMaterial({ map: texBathFloor, bumpMap: texBathFloorBump, bumpScale: 0.032, roughness: 0.42, metalness: 0.08, envMapIntensity: 1.1 }),
      bathWall: new THREE.MeshStandardMaterial({ map: texBathWall, bumpMap: texBathWallBump, bumpScale: 0.026, roughness: 0.18, metalness: 0.10, envMapIntensity: 1.35 }),
      roof: new THREE.MeshStandardMaterial({ map: texRoof, bumpMap: texRoofBump, bumpScale: 0.095, roughness: 0.52, metalness: 0.08, envMapIntensity: 0.92 }),
      wood: new THREE.MeshStandardMaterial({ map: texWood, bumpMap: texWoodBump, bumpScale: 0.032, roughness: 0.46, metalness: 0.06, envMapIntensity: 0.88 }),
      woodDark: new THREE.MeshStandardMaterial({ color: 0x3b2314, bumpMap: texWoodBump, bumpScale: 0.024, roughness: 0.44, metalness: 0.06, envMapIntensity: 0.82 }),
      brass: new THREE.MeshStandardMaterial({ color: 0xd4a24c, roughness: 0.20, metalness: 0.92, envMapIntensity: 1.65 }),
      conblock: new THREE.MeshStandardMaterial({ map: texConblock, bumpMap: texConblockBump, bumpScale: 0.062, roughness: 0.86, metalness: 0.03, envMapIntensity: 0.52 }),
      kampungRoad: new THREE.MeshStandardMaterial({ map: texKampungRoad, bumpMap: texKampungRoadBump, bumpScale: 0.042, roughness: 0.82, metalness: 0.05, envMapIntensity: 0.58 }),
      kampungBase: new THREE.MeshStandardMaterial({ map: texKampungBase, bumpMap: texConcreteBump, bumpScale: 0.028, roughness: 0.92, metalness: 0.02, envMapIntensity: 0.42 }),
      concrete: new THREE.MeshStandardMaterial({ map: texConcrete, bumpMap: texConcreteBump, bumpScale: 0.046, roughness: 0.86, metalness: 0.03, envMapIntensity: 0.52 }),
      stone: new THREE.MeshStandardMaterial({ map: texStone, bumpMap: texStoneBump, bumpScale: 0.068, roughness: 0.88, metalness: 0.03, envMapIntensity: 0.58 }),
      brick: new THREE.MeshStandardMaterial({ map: texBrick, bumpMap: texBrickBump, bumpScale: 0.062, roughness: 0.88, metalness: 0.02, envMapIntensity: 0.48 }),
      hebel: new THREE.MeshStandardMaterial({ map: texHebel, bumpMap: texHebelBump, bumpScale: 0.048, roughness: 0.90, metalness: 0.02, envMapIntensity: 0.45 }),
      rebar: new THREE.MeshStandardMaterial({ color: 0x5c3c28, roughness: 0.52, metalness: 0.82, envMapIntensity: 1.15 }),
      tarp: new THREE.MeshStandardMaterial({ map: texTarp, roughness: 0.42, metalness: 0.08, envMapIntensity: 0.78 }),
      steel: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.28, metalness: 0.86, envMapIntensity: 1.55 }),
      chrome: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.11, metalness: 0.98, envMapIntensity: 1.85 }),
      copper: new THREE.MeshStandardMaterial({ color: 0xb87333, roughness: 0.26, metalness: 0.90, envMapIntensity: 1.60 }),
      sidewalk: new THREE.MeshStandardMaterial({ map: texConcrete, bumpMap: texConcreteBump, bumpScale: 0.024, color: 0xc2c7ce, roughness: 0.84, metalness: 0.02, envMapIntensity: 0.55 }),
      kanstin: new THREE.MeshStandardMaterial({ map: texKanstin, bumpMap: texConcreteBump, bumpScale: 0.022, roughness: 0.78, envMapIntensity: 0.58 }),
      tactile: new THREE.MeshStandardMaterial({ color: 0xeab308, bumpMap: texConblockBump, bumpScale: 0.024, roughness: 0.50, envMapIntensity: 0.75 }),
      soil: new THREE.MeshStandardMaterial({ map: texSoil, bumpMap: texSoilBump, bumpScale: 0.072, roughness: 0.96, envMapIntensity: 0.35 }),
      bund: new THREE.MeshStandardMaterial({ map: texSoil, bumpMap: texSoilBump, bumpScale: 0.056, color: 0x8f7a55, roughness: 0.96, envMapIntensity: 0.35 }),
      thatch: new THREE.MeshStandardMaterial({ map: texThatch, bumpMap: texThatchBump, bumpScale: 0.055, roughness: 0.94, envMapIntensity: 0.38 }),
      bamboo: new THREE.MeshStandardMaterial({ color: 0xb59150, bumpMap: texWoodBump, bumpScale: 0.022, roughness: 0.60, envMapIntensity: 0.65 }),
      ceramicWhite: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.10, metalness: 0.10, envMapIntensity: 1.45 })
    };

    // Custom GLSL: Langit dinamis + awan + bintang
    const skyUniforms = {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.4, 0.7, 0.5).normalize() },
      uSunVis: { value: 1.0 },
      uZenith: { value: new THREE.Color(0x1f6fb2) },
      uHorizon: { value: new THREE.Color(0xcce4f7) },
      uNight: { value: 0.0 }
    };
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime, uNight, uSunVis;
        uniform vec3 uSunDir, uZenith, uHorizon;
        varying vec3 vWorldDir;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
        float noise(vec2 p){
          vec2 i=floor(p), f=fract(p);
          f = f*f*(3.0-2.0*f);
          return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
        }
        float fbm(vec2 p){
          float v=0.0, a=0.5;
          for(int i=0;i<4;i++){ v+=a*noise(p); p*=2.05; a*=0.5; }
          return v;
        }
        void main(){
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 col = mix(uHorizon, uZenith, pow(h, 0.58));

          // Pendar & piringan matahari memudar halus menggunakan uSunVis
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          float sunGlowMask = smoothstep(0.0, 1.0, uSunVis) * smoothstep(-0.04, 0.14, dir.y);
          float sunHalo = pow(sunDot, 10.0) * 0.42 * sunGlowMask;
          float sunDisk = smoothstep(0.9960, 0.9990, sunDot) * sunGlowMask;
          vec3 haloCol = mix(vec3(1.0, 0.60, 0.34), vec3(1.0, 0.88, 0.62), smoothstep(0.15, 0.75, uSunDir.y));
          col += haloCol * sunHalo + vec3(1.0, 0.96, 0.88) * sunDisk * 1.4;

          // Awan prosedural lembut bergerak pelan
          if (dir.y > 0.02) {
            vec2 cloudUv = dir.xz / (dir.y + 0.18) * 1.6 + vec2(uTime * 0.015, uTime * 0.006);
            float cl = smoothstep(0.48, 0.78, fbm(cloudUv));
            vec3 cloudCol = mix(vec3(0.97, 0.98, 1.0), vec3(0.18, 0.24, 0.36), uNight);
            cloudCol = mix(cloudCol, vec3(1.0, 0.72, 0.52), smoothstep(0.15, 0.55, uNight) * (1.0 - smoothstep(0.55, 0.92, uNight)) * 0.55);
            col = mix(col, cloudCol, cl * smoothstep(0.02, 0.22, dir.y) * 0.72);
          }

          // Bintang muncul halus saat malam (tanpa batas if patah)
          float starFade = smoothstep(0.20, 0.92, uNight) * smoothstep(0.05, 0.35, dir.y);
          if (starFade > 0.001) {
            vec2 stUv = floor(dir.xz / (dir.y + 0.15) * 120.0);
            float st = hash(stUv);
            if (st > 0.994) {
              float twinkle = 0.65 + 0.35 * sin(uTime * 3.0 + st * 90.0);
              col += vec3(0.9, 0.95, 1.0) * twinkle * starFade;
            }
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(260, 48, 28), skyMat);
    scene.add(skyDome);

    // Custom GLSL: Aspal jalan raya realistis + marka tengah kuning & tepi putih
    const roadUniforms = {
      uNight: { value: 0.0 }
    };
    const roadMat = new THREE.ShaderMaterial({
      uniforms: roadUniforms,
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `
        uniform float uNight;
        varying vec2 vUv;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        void main(){
          float grain = hash(floor(vUv * vec2(2400.0, 180.0))) * 0.055;
          float micro = hash(floor(vUv * vec2(4800.0, 360.0))) * 0.025;
          float tireL = smoothstep(0.16, 0.24, vUv.y) * (1.0 - smoothstep(0.28, 0.36, vUv.y));
          float tireR = smoothstep(0.64, 0.72, vUv.y) * (1.0 - smoothstep(0.76, 0.84, vUv.y));
          vec3 col = vec3(0.135, 0.155, 0.185) + vec3(grain + micro) - vec3(0.022) * (tireL + tireR);
          float edgeL = step(0.03, vUv.y) * (1.0 - step(0.055, vUv.y));
          float edgeR = step(0.945, vUv.y) * (1.0 - step(0.97, vUv.y));
          float centerBand = step(0.486, vUv.y) * (1.0 - step(0.514, vUv.y));
          float dash = step(0.35, fract(vUv.x * 38.0));
          float sheen = (1.0 - abs(vUv.y - 0.5) * 1.45) * (0.045 + micro * 1.4);
          col += mix(vec3(0.06, 0.075, 0.095), vec3(0.025, 0.045, 0.08), uNight) * max(0.0, sheen);
          col = mix(col, vec3(0.88, 0.90, 0.94), max(edgeL, edgeR) * 0.85);
          col = mix(col, vec3(0.96, 0.78, 0.16), centerBand * dash * 0.92);
          col *= mix(1.0, 0.48, uNight);
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });

    // Custom GLSL: Air irigasi & petakan sawah berair (sawah tenang)
    const waterUniforms = {
      uTime: { value: 0 },
      uSkyColor: { value: new THREE.Color(0x93c5fd) },
      uNight: { value: 0.0 }
    };
    const waterMat = new THREE.ShaderMaterial({
      uniforms: waterUniforms,
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `
        uniform float uTime, uNight;
        uniform vec3 uSkyColor;
        varying vec2 vUv;
        float wave(vec2 p){
          return sin(p.x * 16.0 + uTime * 1.4) * 0.5
               + cos(p.y * 12.0 - uTime * 1.0) * 0.5;
        }
        void main(){
          float w = wave(vUv) * 0.5 + 0.5;
          vec3 deepWater = vec3(0.08, 0.24, 0.28);
          vec3 baseCol = mix(deepWater, uSkyColor * 0.78, 0.34 + w * 0.18);
          float spec = pow(w, 7.0) * 0.34 * (1.0 - uNight * 0.65);
          float shimmer = pow(max(0.0, sin(vUv.x * 42.0 + uTime * 2.3) * cos(vUv.y * 28.0 - uTime * 1.7)), 6.0) * 0.14 * (1.0 - uNight * 0.7);
          vec3 col = (baseCol + vec3(spec + shimmer)) * mix(1.0, 0.42, uNight);
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });

    // Custom GLSL: Arus sungai/saluran irigasi STRICTLY searah garis kanal (vUv.x)
    const riverUniforms = {
      uTime: { value: 0 },
      uSkyColor: { value: new THREE.Color(0x93c5fd) },
      uNight: { value: 0.0 }
    };
    const riverMat = new THREE.ShaderMaterial({
      uniforms: riverUniforms,
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `
        uniform float uTime, uNight;
        uniform vec3 uSkyColor;
        varying vec2 vUv;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise1D(vec2 p){
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }
        void main(){
          // Arus mengalir lurus ke kanan sepanjang sumbu panjang kanal (vUv.x) tanpa gerak diagonal
          float speed = uTime * 2.1;
          float sx1 = vUv.x * 58.0 - speed;
          float sx2 = vUv.x * 96.0 - speed * 1.45;
          float sy  = vUv.y * 8.0;

          float streak1 = noise1D(vec2(sx1, sy));
          float streak2 = noise1D(vec2(sx2, vUv.y * 14.0 + 3.7));
          float lineFlow = smoothstep(0.60, 0.90, streak1 * 0.65 + streak2 * 0.35);

          // Garis arus tipis sejajar tepi sungai
          float rib = pow(0.5 + 0.5 * sin(vUv.x * 26.0 - speed * 3.0 + floor(vUv.y * 5.0) * 1.8), 6.0);
          float bankDist = min(vUv.y, 1.0 - vUv.y);
          float bankShade = smoothstep(0.0, 0.16, bankDist);
          float edgeFoam = (1.0 - smoothstep(0.02, 0.11, bankDist)) * (0.45 + 0.55 * noise1D(vec2(vUv.x * 75.0 - speed * 0.8, 1.2)));

          vec3 deepCol = vec3(0.05, 0.22, 0.29);
          vec3 shallowCol = vec3(0.11, 0.36, 0.44);
          vec3 col = mix(deepCol, shallowCol, bankShade);
          col = mix(col, uSkyColor * 0.82, 0.24 * bankShade);
          col += vec3(0.75, 0.92, 1.0) * (lineFlow * 0.24 + rib * 0.12) * bankShade;
          col = mix(col, vec3(0.86, 0.95, 1.0), clamp(edgeFoam * 0.38, 0.0, 0.45));
          col *= mix(1.0, 0.40, uNight);
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });

    // Custom GLSL: Rumpun padi realistis InstancedMesh (aman Three.js r180)
    const riceUniforms = { uTime: { value: 0 }, uNight: { value: 0.0 } };
    const riceMat = new THREE.ShaderMaterial({
      uniforms: riceUniforms,
      side: THREE.DoubleSide,
      vertexShader: `
        attribute float aTip;
        uniform float uTime;
        varying vec3 vColor;
        varying float vTip;
        void main(){
          vec3 pos = position;
          vec4 wp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          float sway = sin(uTime * 2.2 + wp.x * 0.38 + wp.z * 0.32) * 0.19 * aTip * aTip;
          pos.x += sway;
          pos.z += sway * 0.52;
          vTip = aTip;
          #ifdef USE_INSTANCING_COLOR
            vColor = instanceColor;
          #else
            vColor = vec3(0.32, 0.62, 0.20);
          #endif
          gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uNight;
        varying vec3 vColor;
        varying float vTip;
        void main(){
          vec3 baseCol = vColor * 0.48;
          vec3 midCol = vColor * 1.08;
          vec3 tipCol = mix(vColor * 1.32, vec3(0.88, 0.78, 0.28), 0.32);
          vec3 c = vTip < 0.55 ? mix(baseCol, midCol, vTip / 0.55) : mix(midCol, tipCol, (vTip - 0.55) / 0.45);
          c *= mix(1.0, 0.36, uNight);
          gl_FragColor = vec4(c, 1.0);
        }
      `
    });

    // Custom GLSL: Pegunungan vulkanik & atmosfer
    const mountainUniforms = {
      uNight: { value: 0.0 },
      uFogColor: { value: new THREE.Color(0xcce4f7) }
    };
    const mountainMat = new THREE.ShaderMaterial({
      uniforms: mountainUniforms,
      vertexShader: `
        varying float vHeight;
        varying vec3 vNormal;
        void main(){
          vHeight = position.y;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uNight;
        uniform vec3 uFogColor;
        varying float vHeight;
        varying vec3 vNormal;
        void main(){
          float h = clamp(vHeight / 58.0, 0.0, 1.0);
          vec3 forest = vec3(0.16, 0.32, 0.20);
          vec3 ridge = vec3(0.28, 0.34, 0.36);
          vec3 rock = vec3(0.42, 0.40, 0.42);
          vec3 col = mix(forest, ridge, smoothstep(0.30, 0.65, h));
          col = mix(col, rock, smoothstep(0.65, 0.92, h));
          float lit = 0.58 + 0.42 * max(dot(vNormal, normalize(vec3(0.5, 0.7, 0.4))), 0.0);
          col *= lit * mix(1.0, 0.32, uNight);
          col = mix(col, uFogColor, 0.46 - h * 0.12);
          gl_FragColor = vec4(col, 1.0);
        }
      `
    });

    // Kaca jendela kos bening transparan agar interior kamar & aktivitas terlihat jelas
    function makeWindowGlassMat() {
      return new THREE.MeshStandardMaterial({
        color: 0xa5d8ff,
        roughness: 0.06,
        metalness: 0.25,
        envMapIntensity: 1.65,
        emissive: 0xffe4b5,
        emissiveIntensity: 0.0,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        side: THREE.DoubleSide
      });
    }

    function makeKampungWindowMat() {
      return new THREE.MeshStandardMaterial({
        color: 0x3b6990,
        roughness: 0.09,
        metalness: 0.82,
        envMapIntensity: 1.75,
        emissive: 0xffd27d,
        emissiveIntensity: 0.0,
        transparent: true,
        opacity: 0.78
      });
    }
