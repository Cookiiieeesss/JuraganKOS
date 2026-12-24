    /* =====================================================================
     * 6. INISIALISASI SCENE, KAMERA, RENDERER, ORBITCONTROLS
     * ===================================================================== */
    setStatus('Menyiapkan fitur game...', 22);
    const canvas = document.getElementById('game-canvas');
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xc7dff2, 0.0042);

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
    controls.dampingFactor = 0.08;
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

    let cameraGestureActive = false;
    let cameraDragQualityActive = false;
    let cameraDragRestoreTimer = null;

    function scheduleCameraDragQualityRestore() {
      if (!cameraDragQualityActive) return;
      if (cameraDragRestoreTimer !== null) clearTimeout(cameraDragRestoreTimer);
      cameraDragRestoreTimer = window.setTimeout(() => {
        cameraDragRestoreTimer = null;
        if (cameraGestureActive) return;
        cameraDragQualityActive = false;
        renderer.shadowMap.autoUpdate = true;
        renderer.shadowMap.needsUpdate = true;
        applyGraphicsQuality(state.settings.graphicsQuality);
      }, 500);
    }

    function enableCameraDragQuality() {
      if (!cameraDragQualityActive) {
        cameraDragQualityActive = true;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 0.85));
        renderer.shadowMap.autoUpdate = false;
      }
    }

    controls.addEventListener('start', () => {
      state.camGoalPos = null;
      state.camGoalTarget = null;
      cameraGestureActive = true;
    });
    controls.addEventListener('change', () => {
      if (cameraGestureActive) enableCameraDragQuality();
    });
    controls.addEventListener('end', () => {
      cameraGestureActive = false;
      scheduleCameraDragQualityRestore();
    });

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
      camera.updateProjectionMatrix();
      controls.minDistance = getPinnedCameraDistance();
      controls.maxDistance = getPinnedCameraDistance();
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
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 165;
    sunLight.shadow.camera.left = -52;
    sunLight.shadow.camera.right = 52;
    sunLight.shadow.camera.top = 52;
    sunLight.shadow.camera.bottom = -52;
    sunLight.shadow.bias = -0.0005;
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
     * 8. TEKSTUR PROSEDURAL PBR & SHADER GLSL
     * ===================================================================== */
    setStatus('Membuat Tekstur PBR & Shader GLSL...', 36);
    function makeCanvasTex(w, h, drawFn, rx = 1, ry = 1, isColor = true) {
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d');
      drawFn(g, w, h);
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(rx, ry);
      if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      return tex;
    }

    const texWallMap = makeCanvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#efe9dd'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 1800; i++) {
        const v = 222 + Math.floor(Math.random() * 24);
        g.fillStyle = `rgb(${v},${v - 5},${v - 14})`;
        g.fillRect(Math.random() * w, Math.random() * h, 3, 3);
      }
    }, 2, 2, true);
    const texWallBump = makeCanvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 2200; i++) {
        const v = 100 + Math.floor(Math.random() * 55);
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
    }, 2, 2, false);

    const texAccent = makeCanvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#475569'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 8) {
        g.fillStyle = y % 16 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
        g.fillRect(0, y, w, 4);
      }
    }, 2, 2, true);

    const texTile = makeCanvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#cbd5e1'; g.fillRect(0, 0, w, h);
      const s = 64;
      for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) {
        g.fillStyle = ((x + y) / s) % 2 === 0 ? '#f1f5f9' : '#e8edf3';
        g.fillRect(x + 2, y + 2, s - 4, s - 4);
      }
    }, 4, 4, true);
    const texTileBump = makeCanvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#404040'; g.fillRect(0, 0, w, h);
      const s = 64;
      g.fillStyle = '#e0e0e0';
      for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) g.fillRect(x + 2, y + 2, s - 4, s - 4);
    }, 4, 4, false);

    const texBathFloor = makeCanvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#64748b'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) {
        g.fillStyle = ((x + y) / 32) % 2 === 0 ? '#94a3b8' : '#7f93a8';
        g.fillRect(x + 2, y + 2, 28, 28);
      }
    }, 2, 2, true);
    const texBathWall = makeCanvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#cbd5e1'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 64) {
        g.fillStyle = '#e0f2fe'; g.fillRect(x + 1, y + 1, 62, 30);
      }
    }, 2, 2, true);

    const texRoof = makeCanvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#9a3412'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) {
        const off = (y / 32) % 2 === 0 ? 0 : 16;
        for (let x = -16; x < w + 16; x += 32) {
          const grad = g.createLinearGradient(x + off, y, x + off + 32, y);
          grad.addColorStop(0, '#7c2d12');
          grad.addColorStop(0.5, '#c2410c');
          grad.addColorStop(1, '#7c2d12');
          g.fillStyle = grad;
          g.fillRect(x + off, y, 31, 30);
        }
      }
    }, 3, 2, true);
    const texRoofBump = makeCanvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#303030'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) {
        const off = (y / 32) % 2 === 0 ? 0 : 16;
        for (let x = -16; x < w + 16; x += 32) {
          const grad = g.createLinearGradient(x + off, y, x + off + 32, y);
          grad.addColorStop(0, '#404040'); grad.addColorStop(0.5, '#f0f0f0'); grad.addColorStop(1, '#404040');
          g.fillStyle = grad; g.fillRect(x + off, y, 31, 29);
        }
      }
    }, 3, 2, false);

    const texWood = makeCanvasTex(128, 256, (g, w, h) => {
      g.fillStyle = '#7c4a21'; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 3) {
        g.fillStyle = `rgba(40,20,8,${0.08 + Math.random() * 0.14})`;
        g.fillRect(x, 0, 2, h);
      }
    }, 1, 1, true);

    const texConblock = makeCanvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#64748b'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) {
        const off = (y / 16) % 2 === 0 ? 0 : 16;
        for (let x = -16; x < w + 16; x += 32) {
          const c = 148 + Math.floor(Math.random() * 24);
          g.fillStyle = `rgb(${c},${c + 2},${c + 6})`;
          g.fillRect(x + off + 1, y + 1, 30, 14);
        }
      }
    }, 8, 8, true);
    const texConblockBump = makeCanvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#404040'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) {
        const off = (y / 16) % 2 === 0 ? 0 : 16;
        g.fillStyle = '#d8d8d8';
        for (let x = -16; x < w + 16; x += 32) g.fillRect(x + off + 1, y + 1, 30, 14);
      }
    }, 8, 8, false);

    const texKampungRoad = makeCanvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#6b7280'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) {
        const v = 90 + Math.floor(Math.random() * 40);
        g.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
        g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
    }, 6, 12, true);

    const texKampungBase = makeCanvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#949ca8'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 32) {
        const v = 132 + Math.floor(Math.random() * 24);
        g.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
        g.fillRect(x + 1, y + 1, 30, 30);
      }
    }, 24, 16, true);

    const texStone = makeCanvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#52525b'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 22) for (let x = 0; x < w; x += 30) {
        const v = 88 + Math.floor(Math.random() * 38);
        g.fillStyle = `rgb(${v},${v},${v + 4})`;
        g.fillRect(x + 2, y + 2, 26, 18);
      }
    }, 3, 1, true);

    const texBrick = makeCanvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#9ca3af'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) {
        const off = (y / 16) % 2 === 0 ? 0 : 16;
        for (let x = -16; x < w + 16; x += 32) {
          g.fillStyle = Math.random() < 0.5 ? '#b4532a' : '#9a3412';
          g.fillRect(x + off + 1, y + 1, 30, 14);
        }
      }
    }, 4, 1, true);

    const texKanstin = makeCanvasTex(128, 32, (g, w, h) => {
      g.fillStyle = '#1f2937'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#e5e7eb'; g.fillRect(0, 0, w / 2, h);
    }, 12, 1, true);

    const texThatch = makeCanvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#785a2d'; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 4) {
        g.fillStyle = Math.random() < 0.5 ? '#8b6a35' : '#614620';
        g.fillRect(x, 0, 3, h);
      }
    }, 3, 2, true);

    const texLiteFacade = makeCanvasTex(128, 128, (g, w, h) => {
      g.fillStyle = '#e5e7eb'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#5c3419'; g.fillRect(24, 56, 26, 68);
      g.fillStyle = '#334155'; g.fillRect(68, 48, 36, 36);
      g.fillStyle = '#7dd3fc'; g.fillRect(72, 52, 28, 28);
    }, 1, 1, true);

    const MAT = {
      wall: new THREE.MeshStandardMaterial({ map: texWallMap, bumpMap: texWallBump, bumpScale: 0.02, roughness: 0.86, metalness: 0.02 }),
      wallInner: new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.88 }),
      accent: new THREE.MeshStandardMaterial({ map: texAccent, roughness: 0.8, metalness: 0.06 }),
      trimWhite: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65, metalness: 0.04 }),
      tile: new THREE.MeshStandardMaterial({ map: texTile, bumpMap: texTileBump, bumpScale: 0.015, roughness: 0.34, metalness: 0.05 }),
      bathFloor: new THREE.MeshStandardMaterial({ map: texBathFloor, roughness: 0.52, metalness: 0.06 }),
      bathWall: new THREE.MeshStandardMaterial({ map: texBathWall, roughness: 0.25, metalness: 0.08 }),
      roof: new THREE.MeshStandardMaterial({ map: texRoof, bumpMap: texRoofBump, bumpScale: 0.06, roughness: 0.62, metalness: 0.04 }),
      wood: new THREE.MeshStandardMaterial({ map: texWood, roughness: 0.56, metalness: 0.06 }),
      woodDark: new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.5, metalness: 0.05 }),
      brass: new THREE.MeshStandardMaterial({ color: 0xd4a24c, roughness: 0.28, metalness: 0.86 }),
      conblock: new THREE.MeshStandardMaterial({ map: texConblock, bumpMap: texConblockBump, bumpScale: 0.035, roughness: 0.9, metalness: 0.02 }),
      kampungRoad: new THREE.MeshStandardMaterial({ map: texKampungRoad, roughness: 0.88, metalness: 0.04 }),
      kampungBase: new THREE.MeshStandardMaterial({ map: texKampungBase, roughness: 0.94, metalness: 0.02 }),
      concrete: new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.9, metalness: 0.03 }),
      stone: new THREE.MeshStandardMaterial({ map: texStone, roughness: 0.92, metalness: 0.02 }),
      brick: new THREE.MeshStandardMaterial({ map: texBrick, roughness: 0.88, metalness: 0.02 }),
      rebar: new THREE.MeshStandardMaterial({ color: 0x5c3c28, roughness: 0.65, metalness: 0.72 }),
      tarp: new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.5, metalness: 0.08 }),
      steel: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.38, metalness: 0.78 }),
      chrome: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.95 }),
      copper: new THREE.MeshStandardMaterial({ color: 0xb87333, roughness: 0.35, metalness: 0.85 }),
      sidewalk: new THREE.MeshStandardMaterial({ color: 0xb0b5bc, roughness: 0.88, metalness: 0.02 }),
      kanstin: new THREE.MeshStandardMaterial({ map: texKanstin, roughness: 0.82 }),
      tactile: new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.6 }),
      soil: new THREE.MeshStandardMaterial({ color: 0x4b3b2b, roughness: 0.95 }),
      bund: new THREE.MeshStandardMaterial({ color: 0x6b5b3e, roughness: 0.96 }),
      thatch: new THREE.MeshStandardMaterial({ map: texThatch, roughness: 0.95 }),
      bamboo: new THREE.MeshStandardMaterial({ color: 0xb59150, roughness: 0.68 }),
      ceramicWhite: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.16, metalness: 0.08 })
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
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(260, 32, 20), skyMat);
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
          float grain = hash(floor(vUv * vec2(1200.0, 90.0))) * 0.05;
          vec3 col = vec3(0.14, 0.16, 0.19) + vec3(grain);
          float edgeL = step(0.03, vUv.y) * (1.0 - step(0.055, vUv.y));
          float edgeR = step(0.945, vUv.y) * (1.0 - step(0.97, vUv.y));
          float centerBand = step(0.486, vUv.y) * (1.0 - step(0.514, vUv.y));
          float dash = step(0.35, fract(vUv.x * 38.0));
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
          float spec = pow(w, 6.0) * 0.22 * (1.0 - uNight * 0.7);
          vec3 col = (baseCol + vec3(spec)) * mix(1.0, 0.42, uNight);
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
        roughness: 0.08,
        metalness: 0.15,
        emissive: 0xffe4b5,
        emissiveIntensity: 0.0,
        transparent: true,
        opacity: 0.20,
        depthWrite: false,
        side: THREE.DoubleSide
      });
    }

    function makeKampungWindowMat() {
      return new THREE.MeshStandardMaterial({
        color: 0x3b6990,
        roughness: 0.12,
        metalness: 0.75,
        emissive: 0xffd27d,
        emissiveIntensity: 0.0,
        transparent: true,
        opacity: 0.75
      });
    }
