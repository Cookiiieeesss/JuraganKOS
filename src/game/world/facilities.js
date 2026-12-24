import * as THREE from 'three';

export function createBuiltFacilityMeshFactory({ MAT, buildMotorcycleMesh, createHipRoofMesh, streetLampBulbs }) {
  return function createBuiltFacilityMesh(type, spanW, spanD) {
  const g = new THREE.Group();
  const slab = new THREE.Mesh(new THREE.BoxGeometry(spanW, 0.22, spanD), MAT.conblock);
  slab.position.y = 0.11; slab.receiveShadow = true; g.add(slab);
  const shopGlass = new THREE.MeshStandardMaterial({ color: 0xbfdbfe, transparent: true, opacity: 0.72, roughness: 0.12, metalness: 0.22 });
  const makeOpeningBody = (width, height, depth, wallMat, openSides = []) => {
    // BoxGeometry material slots: +X, -X, +Y, -Y, +Z (shop front), -Z.
    // Leave the facade face open so the added door and glass are real openings,
    // instead of decorative meshes rendered over a solid wall.
    const openMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
    const materials = Array.from({ length: 6 }, () => wallMat);
    [4, ...openSides].forEach((faceIndex) => { materials[faceIndex] = openMat; });
    return new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), materials);
  };
  const addFrontWindow = (x, y, z, width, height, frameMat = MAT.steel) => {
    const pane = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.07), shopGlass);
    pane.position.set(x, y, z); g.add(pane);
    const frameWidth = 0.075;
    [[x - width / 2, y, frameWidth, height], [x + width / 2, y, frameWidth, height],
      [x, y - height / 2, width + frameWidth, frameWidth], [x, y + height / 2, width + frameWidth, frameWidth],
      [x, y, frameWidth * 0.72, height]].forEach(([fx, fy, fw, fh]) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(fw, fh, 0.10), frameMat);
      frame.position.set(fx, fy, z + 0.045); g.add(frame);
    });
  };
  const addFrontDoor = (x, y, z, width, height, doorMat = MAT.woodDark, frameMat = MAT.steel) => {
    const door = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.10), doorMat);
    const hinge = new THREE.Group();
    hinge.position.set(x - width / 2, y, z);
    hinge.rotation.y = 0.68;
    door.position.set(width / 2, 0, 0); door.castShadow = true; hinge.add(door); g.add(hinge);
    const handle = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), MAT.brass);
    handle.position.set(width * 0.31, 0, 0.09); door.add(handle);
    [-1, 1].forEach((side) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.10, height + 0.12, 0.14), frameMat);
      post.position.set(x + side * (width / 2 + 0.05), y, z + 0.02); g.add(post);
    });
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(width + 0.20, 0.12, 0.14), frameMat);
    lintel.position.set(x, y + height / 2 + 0.02, z + 0.02); g.add(lintel);
    return door;
  };

  if (type === 'warung') {
    const bw = Math.min(7.2, spanW - 0.4), bd = Math.min(5.6, spanD - 0.8);
    const body = makeOpeningBody(bw, 3.0, bd, new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.75 }));
    body.position.set(0, 1.72, -0.35); body.castShadow = true; body.receiveShadow = true; g.add(body);
    const roof = createHipRoofMesh(bw / 2 + 0.45, bd / 2 + 0.45, 1.4, 1.55, new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.55 }));
    roof.position.set(0, 3.22, -0.35); g.add(roof);
    const aw = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.4, 0.12, 1.8), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 }));
    aw.position.set(0, 2.75, bd / 2 + 0.35); aw.rotation.x = 0.25; aw.castShadow = true; g.add(aw);
    const showcase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.15, 0.6), new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.15, metalness: 0.35 }));
    showcase.position.set(-1.1, 0.82, bd / 2 - 0.1); g.add(showcase);
    const chiller = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.85, 0.65), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3 }));
    chiller.position.set(1.8, 1.15, bd / 2 - 0.25); g.add(chiller);
    const frontZ = bd / 2 - 0.35 + 0.06;
    addFrontWindow(-2.15, 1.76, frontZ, 1.45, 1.25, MAT.woodDark);
    addFrontDoor(2.55, 1.25, frontZ, 0.86, 2.08, MAT.wood, MAT.woodDark);
    const sc = document.createElement('canvas'); sc.width = 256; sc.height = 64;
    const sg = sc.getContext('2d');
    sg.fillStyle = '#064e3b'; sg.fillRect(0, 0, 256, 64);
    sg.fillStyle = '#fde047'; sg.font = 'bold 26px Inter, sans-serif'; sg.textAlign = 'center';
    sg.fillText('WARUNG SEJAHTERA', 128, 42);
    const sTex = new THREE.CanvasTexture(sc); sTex.colorSpace = THREE.SRGBColorSpace;
    const banner = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.72, 0.1), new THREE.MeshStandardMaterial({ map: sTex }));
    banner.position.set(0, 3.02, bd / 2 + 0.72); g.add(banner);
    return g;
  }

  if (type === 'indomart' || type === 'alfa') {
    const isIndo = type === 'indomart';
    const bw = Math.max(12.2, spanW - 1.2);
    const bd = Math.max(4.4, spanD - 2.0);
    const bodyZ = -0.65;
    const mainColor = isIndo ? 0x1d4ed8 : 0xdc2626;
    const midColor = 0xfacc15;
    const botColor = isIndo ? 0xdc2626 : 0x1d4ed8;
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0xffe4b5, emissiveIntensity: 0.25, roughness: 0.1, metalness: 0.35 });
    const body = makeOpeningBody(bw, 3.65, bd, wallMat, [0, 1]);
    body.position.set(0, 2.04, bodyZ); body.castShadow = true; body.receiveShadow = true; g.add(body);
    // Atap dak datar + parapet tiga garis warna khas Indomart / Alfa
    const parapet1 = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.36, 0.42, bd + 0.36), new THREE.MeshStandardMaterial({ color: mainColor, roughness: 0.4 }));
    parapet1.position.set(0, 4.55, bodyZ); parapet1.castShadow = true; g.add(parapet1);
    const parapet2 = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.38, 0.26, bd + 0.38), new THREE.MeshStandardMaterial({ color: midColor, roughness: 0.4 }));
    parapet2.position.set(0, 4.21, bodyZ); g.add(parapet2);
    const parapet3 = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.36, 0.28, bd + 0.36), new THREE.MeshStandardMaterial({ color: botColor, roughness: 0.4 }));
    parapet3.position.set(0, 3.94, bodyZ); g.add(parapet3);
    // Kanopi & fascia depan
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.2, 0.14, 1.85), new THREE.MeshStandardMaterial({ color: mainColor, roughness: 0.42 }));
    canopy.position.set(0, 3.12, bodyZ + bd / 2 + 0.85); canopy.castShadow = true; g.add(canopy);
    // Pintu kaca & etalase lebar
    const glassWidth = bw * 0.68;
    const glassCenterX = -bw * 0.08;
    const doorWidth = 2.1;
    const sideGlassWidth = Math.max(0.6, (glassWidth - doorWidth) / 2);
    [-1, 1].forEach((side) => {
      const glassFront = new THREE.Mesh(new THREE.BoxGeometry(sideGlassWidth, 2.25, 0.10), glassMat);
      glassFront.position.set(glassCenterX + side * (doorWidth / 2 + sideGlassWidth / 2), 1.38, bodyZ + bd / 2 + 0.04); g.add(glassFront);
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.32, 0.14), MAT.steel);
      jamb.position.set(glassCenterX + side * doorWidth / 2, 1.38, bodyZ + bd / 2 + 0.06); g.add(jamb);
    });
    const doorLintel = new THREE.Mesh(new THREE.BoxGeometry(doorWidth, 0.14, 0.14), MAT.steel);
    doorLintel.position.set(glassCenterX, 2.54, bodyZ + bd / 2 + 0.06); g.add(doorLintel);
    const slideZ = bodyZ + bd / 2 + 0.15;
    [glassCenterX - 1.05, glassCenterX + 1.05].forEach((offset) => {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.04, 0.06), glassMat);
      panel.position.set(offset, 1.34, slideZ); g.add(panel);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.42, 0.06), MAT.steel);
      handle.position.set(offset + (offset < 0 ? 0.34 : -0.34), 1.32, slideZ + 0.05); g.add(handle);
    });
    const sideWindowGeo = new THREE.BoxGeometry(0.08, 1.18, 1.65);
    [-1, 1].forEach((side) => {
      const sideWindow = new THREE.Mesh(sideWindowGeo, glassMat);
      sideWindow.position.set(side * (bw / 2 + 0.045), 2.12, bodyZ - 0.15); g.add(sideWindow);
      const sideMullion = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.18, 0.075), MAT.steel);
      sideMullion.position.set(side * (bw / 2 + 0.095), 2.12, bodyZ - 0.15); g.add(sideMullion);
    });
    // Booth ATM & Chiller di kanan
    const atm = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.05, 0.72), new THREE.MeshStandardMaterial({ color: isIndo ? 0x0284c7 : 0x0369a1, roughness: 0.32 }));
    atm.position.set(bw * 0.38, 1.25, bodyZ + bd / 2 + 0.32); atm.castShadow = true; g.add(atm);
    // Papan nama bercahaya
    const mc = document.createElement('canvas'); mc.width = 512; mc.height = 112;
    const mg = mc.getContext('2d');
    mg.fillStyle = isIndo ? '#1e3a8a' : '#b91c1c'; mg.fillRect(0, 0, 512, 112);
    mg.fillStyle = '#facc15'; mg.fillRect(0, 74, 512, 16);
    mg.fillStyle = isIndo ? '#dc2626' : '#1d4ed8'; mg.fillRect(0, 90, 512, 22);
    mg.fillStyle = '#ffffff'; mg.font = '900 54px Inter, sans-serif'; mg.textAlign = 'center';
    mg.fillText(isIndo ? 'INDOMART 24J' : 'ALFA MART', 256, 62);
    const mTex = new THREE.CanvasTexture(mc); mTex.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(Math.min(bw * 0.78, 8.6), 1.12, 0.18),
      new THREE.MeshStandardMaterial({ map: mTex, emissive: 0x333333, emissiveIntensity: 0.38 })
    );
    sign.position.set(0, 4.35, bodyZ + bd / 2 + 0.30); g.add(sign);
    // Marka parkir depan + lampu teras + 2 motor pembeli
    const pLineM = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.85 });
    for (let px = -bw * 0.36; px <= bw * 0.36; px += 2.2) {
      const ln = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 1.45), pLineM);
      ln.rotation.x = -Math.PI / 2; ln.position.set(px, 0.23, spanD / 2 - 0.85); g.add(ln);
    }
    const m1 = buildMotorcycleMesh(isIndo ? 0x0284c7 : 0xdc2626);
    m1.position.set(-2.6, 0.22, spanD / 2 - 0.85); m1.rotation.y = Math.PI; g.add(m1);
    const m2 = buildMotorcycleMesh(0x0f172a);
    m2.position.set(1.8, 0.22, spanD / 2 - 0.85); m2.rotation.y = Math.PI; g.add(m2);
    const mLamp = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff8dc, emissiveIntensity: 0.55 });
    [-bw * 0.3, 0, bw * 0.3].forEach((lx) => {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.08, 0.25), mLamp);
      l.position.set(lx, 3.04, bodyZ + bd / 2 + 1.15); g.add(l);
    });
    streetLampBulbs.push(mLamp);
    return g;
  }

  if (type === 'mushola') {
    const bw = Math.min(6.8, spanW - 0.8), bd = Math.min(5.8, spanD - 0.8);
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
    const emMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.35, metalness: 0.15 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(bw + 1.0, 0.34, bd + 1.2), MAT.tile);
    base.position.set(0, 0.30, 0); base.receiveShadow = true; g.add(base);
    const body = makeOpeningBody(bw, 3.4, bd, wallMat);
    body.position.set(0, 2.15, -0.25); body.castShadow = true; g.add(body);
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.5, 0.25, bd + 0.5), emMat);
    cornice.position.set(0, 3.92, -0.25); g.add(cornice);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(Math.min(bw, bd) * 0.34, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), emMat);
    dome.position.set(0, 4.0, -0.25); dome.castShadow = true; g.add(dome);
    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.1, 8), MAT.brass);
    finial.position.set(0, 4.0 + Math.min(bw, bd) * 0.34 + 0.3, -0.25); g.add(finial);
    const minPole = new THREE.Mesh(new THREE.BoxGeometry(0.85, 5.2, 0.85), wallMat);
    minPole.position.set(bw / 2 + 0.1, 2.8, bd / 2 - 0.1); minPole.castShadow = true; g.add(minPole);
    const minCap = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.1, 8), emMat);
    minCap.position.set(bw / 2 + 0.1, 5.95, bd / 2 - 0.1); g.add(minCap);
    const winMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xf59e0b, emissiveIntensity: 0.45 });
    [-1.7, 1.7].forEach((wx) => {
      const wMesh = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.55, 0.08), winMat);
      wMesh.position.set(wx, 2.1, bd / 2 - 0.14); g.add(wMesh);
    });
    addFrontDoor(0, 1.25, bd / 2 - 0.10, 1.42, 2.1, MAT.woodDark, emMat);
    const doorBand = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.16, 0.08), MAT.brass);
    doorBand.position.set(0, 2.16, bd / 2 - 0.035); g.add(doorBand);
    const wudhu = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 2.6), MAT.bathWall);
    wudhu.position.set(-bw / 2 - 0.45, 0.65, 0); g.add(wudhu);
    return g;
  }

  // Lapangan Olahraga: Padel / Futsal / Mini Soccer
  const cw = Math.max(6.8, spanW - 0.8);
  const cd = Math.max(7.6, spanD - 0.8);
  const turfColor = type === 'padel' ? 0x0284c7 : type === 'futsal' ? 0x0d9488 : 0x16a34a;
  const turf = new THREE.Mesh(new THREE.BoxGeometry(cw, 0.08, cd), new THREE.MeshStandardMaterial({ color: turfColor, roughness: 0.85 }));
  turf.position.y = 0.26; turf.receiveShadow = true; g.add(turf);

  // Garis putih lapangan
  const lineM = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const borderN = new THREE.Mesh(new THREE.PlaneGeometry(cw - 0.4, 0.10), lineM); borderN.rotation.x = -Math.PI / 2; borderN.position.set(0, 0.306, -cd / 2 + 0.3); g.add(borderN);
  const borderS = new THREE.Mesh(new THREE.PlaneGeometry(cw - 0.4, 0.10), lineM); borderS.rotation.x = -Math.PI / 2; borderS.position.set(0, 0.306, cd / 2 - 0.3); g.add(borderS);
  const borderW = new THREE.Mesh(new THREE.PlaneGeometry(0.10, cd - 0.4), lineM); borderW.rotation.x = -Math.PI / 2; borderW.position.set(-cw / 2 + 0.3, 0.306, 0); g.add(borderW);
  const borderE = new THREE.Mesh(new THREE.PlaneGeometry(0.10, cd - 0.4), lineM); borderE.rotation.x = -Math.PI / 2; borderE.position.set(cw / 2 - 0.3, 0.306, 0); g.add(borderE);
  const midLine = new THREE.Mesh(new THREE.PlaneGeometry(cw - 0.6, 0.10), lineM); midLine.rotation.x = -Math.PI / 2; midLine.position.set(0, 0.306, 0); g.add(midLine);

  if (type === 'padel') {
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.32, roughness: 0.08, metalness: 0.45, side: THREE.DoubleSide });
    const gh = 2.6;
    const gN = new THREE.Mesh(new THREE.BoxGeometry(cw, gh, 0.06), glassMat); gN.position.set(0, 0.26 + gh / 2, -cd / 2); g.add(gN);
    const padelDoorWidth = 1.55;
    const sideGlassWidth = (cw - padelDoorWidth) / 2;
    [-1, 1].forEach((side) => {
      const gS = new THREE.Mesh(new THREE.BoxGeometry(sideGlassWidth, gh, 0.06), glassMat);
      gS.position.set(side * (padelDoorWidth / 2 + sideGlassWidth / 2), 0.26 + gh / 2, cd / 2); g.add(gS);
    });
    const padelDoorMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.55, roughness: 0.1, metalness: 0.35 });
    [-1, 1].forEach((side) => {
      const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(padelDoorWidth / 2 - 0.05, 2.15, 0.055), padelDoorMat);
      doorLeaf.position.set(side * (padelDoorWidth / 4), 1.34, cd / 2 + 0.025); g.add(doorLeaf);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.36, 0.055), MAT.steel);
      handle.position.set(side * 0.12, 1.3, cd / 2 + 0.07); g.add(handle);
    });
    const padelDoorTop = new THREE.Mesh(new THREE.BoxGeometry(padelDoorWidth, 0.12, 0.09), MAT.steel);
    padelDoorTop.position.set(0, 2.54, cd / 2 + 0.02); g.add(padelDoorTop);
    const gW = new THREE.Mesh(new THREE.BoxGeometry(0.06, gh, cd), glassMat); gW.position.set(-cw / 2, 0.26 + gh / 2, 0); g.add(gW);
    const gE = new THREE.Mesh(new THREE.BoxGeometry(0.06, gh, cd), glassMat); gE.position.set(cw / 2, 0.26 + gh / 2, 0); g.add(gE);
    const net = new THREE.Mesh(new THREE.BoxGeometry(cw - 0.2, 0.88, 0.05), new THREE.MeshStandardMaterial({ color: 0x1e293b, wireframe: false, transparent: true, opacity: 0.72 }));
    net.position.set(0, 0.74, 0); g.add(net);
  } else {
    // Garis lingkar tengah, dua gawang, dan jaring keliling tinggi
    const circ = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.02, 24), lineM);
    circ.rotation.x = -Math.PI / 2; circ.position.y = 0.308; g.add(circ);
    if (type === 'minisoccer') {
      for (let s = -2; s <= 2; s += 2) {
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(cw - 0.2, cd / 6), new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.28 }));
        stripe.rotation.x = -Math.PI / 2; stripe.position.set(0, 0.304, s * (cd / 6)); g.add(stripe);
      }
    }
    const goalW = Math.min(cw * 0.42, 3.2), goalH = 1.45;
    [-cd / 2 + 0.35, cd / 2 - 0.35].forEach((gz) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(goalW, 0.08, 0.08), MAT.ceramicWhite);
      bar.position.set(0, 0.28 + goalH, gz); g.add(bar);
      [-goalW / 2, goalW / 2].forEach((gx) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, goalH, 6), MAT.ceramicWhite);
        post.position.set(gx, 0.28 + goalH / 2, gz); g.add(post);
      });
    });
    const fenceMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, wireframe: true, transparent: true, opacity: 0.55 });
    const fh = type === 'minisoccer' ? 3.4 : 3.0;
    const fN = new THREE.Mesh(new THREE.PlaneGeometry(cw, fh, 10, 4), fenceMat); fN.position.set(0, 0.26 + fh / 2, -cd / 2); g.add(fN);
    const fieldGateWidth = 2.1;
    const sideFenceWidth = (cw - fieldGateWidth) / 2;
    [-1, 1].forEach((side) => {
      const fS = new THREE.Mesh(new THREE.PlaneGeometry(sideFenceWidth, fh, 6, 4), fenceMat);
      fS.position.set(side * (fieldGateWidth / 2 + sideFenceWidth / 2), 0.26 + fh / 2, cd / 2); g.add(fS);
    });
    const fW = new THREE.Mesh(new THREE.PlaneGeometry(cd, fh, 10, 4), fenceMat); fW.rotation.y = Math.PI / 2; fW.position.set(-cw / 2, 0.26 + fh / 2, 0); g.add(fW);
    const fE = new THREE.Mesh(new THREE.PlaneGeometry(cd, fh, 10, 4), fenceMat); fE.rotation.y = Math.PI / 2; fE.position.set(cw / 2, 0.26 + fh / 2, 0); g.add(fE);
    const gateY = 0.26 + fh / 2;
    const gateMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.72, roughness: 0.42 });
    [-1, 1].forEach((side) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, fh, 0.14), MAT.steel);
      post.position.set(side * fieldGateWidth / 2, gateY, cd / 2); g.add(post);
      const leaf = new THREE.Group();
      leaf.position.set(side * (fieldGateWidth / 2 - 0.06), 0.26, cd / 2 + 0.03);
      leaf.rotation.y = side * 0.58;
      const leafWidth = fieldGateWidth / 2 - 0.08;
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(leafWidth, 0.09, 0.08), gateMat);
      railTop.position.set(-side * leafWidth / 2, Math.min(2.75, fh - 0.2), 0); leaf.add(railTop);
      const railBottom = new THREE.Mesh(new THREE.BoxGeometry(leafWidth, 0.09, 0.08), gateMat);
      railBottom.position.set(-side * leafWidth / 2, 0.14, 0); leaf.add(railBottom);
      for (let barIndex = 0; barIndex <= 4; barIndex++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.045, Math.min(2.6, fh - 0.35), 0.06), gateMat);
        bar.position.set(-side * (0.08 + barIndex * leafWidth / 4), Math.min(1.42, gateY - 0.45), 0); leaf.add(bar);
      }
      g.add(leaf);
    });
  }

  // 4 Menara lampu sorot LED lapangan
  const lH = type === 'minisoccer' ? 5.6 : 4.4;
  const bulbM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff8dc, emissiveIntensity: 0.65 });
  [[-cw / 2, -cd / 2], [cw / 2, -cd / 2], [-cw / 2, cd / 2], [cw / 2, cd / 2]].forEach(([lx, lz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, lH, 6), MAT.steel);
    pole.position.set(lx, 0.26 + lH / 2, lz); pole.castShadow = true; g.add(pole);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.25), bulbM);
    head.position.set(lx, 0.26 + lH, lz); g.add(head);
  });
  streetLampBulbs.push(bulbM);
  return g;
}
}
