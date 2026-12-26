    /* =====================================================================
     * 11. KENDARAAN, TAS/KOPER & SAMPAH 3D NYATA (SHARED GPU CACHE ULTRA DETAIL)
     * ===================================================================== */
    const _vehiclePlateTex = (() => {
      const c = document.createElement('canvas'); c.width = 128; c.height = 40;
      const g = c.getContext('2d');
      g.fillStyle = '#f8fafc'; g.fillRect(0, 0, 128, 40);
      g.strokeStyle = '#0f172a'; g.lineWidth = 4; g.strokeRect(2, 2, 124, 36);
      g.fillStyle = '#0f172a'; g.font = '900 20px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('B 1928 KOS', 64, 21);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })();
    const _vehSharedMat = {
      glass: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.07, metalness: 0.90, envMapIntensity: 1.85 }),
      tire: new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.92, envMapIntensity: 0.35 }),
      rim: new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.18, metalness: 0.94, envMapIntensity: 1.75 }),
      bumper: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.46, metalness: 0.42, envMapIntensity: 1.05 }),
      amber: new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.28, roughness: 0.25, envMapIntensity: 1.1 }),
      taillight: new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.38 }),
      plate: new THREE.MeshStandardMaterial({ map: _vehiclePlateTex, roughness: 0.40, envMapIntensity: 0.72 }),
      cargo: new THREE.MeshStandardMaterial({ color: 0xd6c7a9, roughness: 0.95, envMapIntensity: 0.35 })
    };
    const _vehSharedGeo = {
      tireCar: new THREE.CylinderGeometry(0.32, 0.32, 0.22, 14),
      rimCar: new THREE.CylinderGeometry(0.18, 0.18, 0.24, 8),
      headlight: new THREE.BoxGeometry(0.08, 0.16, 0.30),
      blinker: new THREE.BoxGeometry(0.06, 0.08, 0.12),
      mirror: new THREE.BoxGeometry(0.14, 0.10, 0.18),
      handle: new THREE.BoxGeometry(0.16, 0.035, 0.04),
      plateCar: new THREE.BoxGeometry(0.03, 0.16, 0.52),
      bumperCar: new THREE.BoxGeometry(0.18, 0.22, 1.78),
      grille: new THREE.BoxGeometry(0.06, 0.22, 0.78),
      motoBody: new THREE.BoxGeometry(0.42, 0.42, 1.35),
      motoFloor: new THREE.BoxGeometry(0.38, 0.06, 0.48),
      motoSeat: new THREE.BoxGeometry(0.34, 0.14, 0.72),
      motoStem: new THREE.BoxGeometry(0.14, 0.66, 0.16),
      motoBar: new THREE.CylinderGeometry(0.02, 0.02, 0.62, 6),
      motoWheel: new THREE.TorusGeometry(0.24, 0.065, 8, 14),
      motoFender: new THREE.BoxGeometry(0.20, 0.06, 0.42),
      motoExhaust: new THREE.CylinderGeometry(0.04, 0.045, 0.72, 8),
      motoMirrorStem: new THREE.CylinderGeometry(0.01, 0.01, 0.18, 5),
      motoMirrorHead: new THREE.BoxGeometry(0.10, 0.07, 0.025),
      motoLamp: new THREE.BoxGeometry(0.18, 0.10, 0.08),
      motoTail: new THREE.BoxGeometry(0.18, 0.08, 0.05),
      motoPlate: new THREE.BoxGeometry(0.22, 0.10, 0.02)
    };
    _vehSharedGeo.tireCar.rotateX(Math.PI / 2);
    _vehSharedGeo.rimCar.rotateX(Math.PI / 2);
    _vehSharedGeo.motoBar.rotateZ(Math.PI / 2);
    _vehSharedGeo.motoWheel.rotateY(Math.PI / 2);
    _vehSharedGeo.motoExhaust.rotateX(Math.PI / 2);

    function buildCarMesh(colorHex = 0x1e3a8a, variant = 'mpv') {
      const g = new THREE.Group();
      const bMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.20, metalness: 0.68, envMapIntensity: 1.55 });
      const len = variant === 'hatch' ? 3.6 : 4.25;
      const body = new THREE.Mesh(new THREE.BoxGeometry(len, 0.62, 1.72), bMat); body.position.y = 0.60; body.castShadow = true; g.add(body);
      const cabLen = variant === 'pickup' ? 1.65 : variant === 'sedan' ? 2.1 : 2.65;
      const cabX = variant === 'pickup' ? 0.45 : -0.15;
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(cabLen, 0.56, 1.54), bMat); cabin.position.set(cabX, 1.15, 0); cabin.castShadow = true; g.add(cabin);
      const winBand = new THREE.Mesh(new THREE.BoxGeometry(cabLen + 0.04, 0.36, 1.58), _vehSharedMat.glass); winBand.position.set(cabX, 1.12, 0); g.add(winBand);
      // Bumper depan & belakang, grille krom, plat nomor, spion & gagang pintu
      const fBumper = new THREE.Mesh(_vehSharedGeo.bumperCar, _vehSharedMat.bumper); fBumper.position.set(len / 2 + 0.02, 0.38, 0); g.add(fBumper);
      const rBumper = new THREE.Mesh(_vehSharedGeo.bumperCar, _vehSharedMat.bumper); rBumper.position.set(-len / 2 - 0.02, 0.38, 0); g.add(rBumper);
      const grille = new THREE.Mesh(_vehSharedGeo.grille, _vehSharedMat.rim); grille.position.set(len / 2 + 0.03, 0.56, 0); g.add(grille);
      const fPlate = new THREE.Mesh(_vehSharedGeo.plateCar, _vehSharedMat.plate); fPlate.position.set(len / 2 + 0.115, 0.39, 0); g.add(fPlate);
      const rPlate = new THREE.Mesh(_vehSharedGeo.plateCar, _vehSharedMat.plate); rPlate.position.set(-len / 2 - 0.115, 0.39, 0); g.add(rPlate);
      [-0.86, 0.86].forEach((sz) => {
        const mir = new THREE.Mesh(_vehSharedGeo.mirror, bMat); mir.position.set(cabX + cabLen * 0.42, 1.02, sz); g.add(mir);
        const h1 = new THREE.Mesh(_vehSharedGeo.handle, _vehSharedMat.rim); h1.position.set(cabX + 0.25, 0.78, sz * 1.01); g.add(h1);
        if (variant !== 'pickup') {
          const h2 = new THREE.Mesh(_vehSharedGeo.handle, _vehSharedMat.rim); h2.position.set(cabX - 0.48, 0.78, sz * 1.01); g.add(h2);
        }
      });
      if (variant === 'mpv') {
        [-0.58, 0.58].forEach((rz) => {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(cabLen * 0.78, 0.045, 0.05), _vehSharedMat.rim);
          rail.position.set(cabX, 1.46, rz); g.add(rail);
        });
      }
      if (variant === 'pickup') {
        const cargo = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.42, 1.32), _vehSharedMat.cargo);
        cargo.position.set(-1.1, 1.05, 0); g.add(cargo);
      }
      const hlMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4c2, emissiveIntensity: 0.02 });
      const tlMat = _vehSharedMat.taillight;
      [-0.58, 0.58].forEach((lz) => {
        const hl = new THREE.Mesh(_vehSharedGeo.headlight, hlMat); hl.position.set(len / 2 + 0.01, 0.65, lz); g.add(hl);
        const tl = new THREE.Mesh(_vehSharedGeo.headlight, tlMat); tl.position.set(-len / 2 - 0.01, 0.68, lz); g.add(tl);
        const bl = new THREE.Mesh(_vehSharedGeo.blinker, _vehSharedMat.amber); bl.position.set(len / 2 + 0.015, 0.50, lz * 1.15); g.add(bl);
      });
      const wheels = [];
      const wx = len * 0.31;
      [[wx, 0.86], [wx, -0.86], [-wx, 0.86], [-wx, -0.86]].forEach(([px, pz]) => {
        const wg = new THREE.Group(); wg.position.set(px, 0.32, pz);
        const tire = new THREE.Mesh(_vehSharedGeo.tireCar, _vehSharedMat.tire); wg.add(tire);
        const rim = new THREE.Mesh(_vehSharedGeo.rimCar, _vehSharedMat.rim); wg.add(rim);
        g.add(wg); wheels.push(wg);
      });
      g.userData = { wheels, hlMat, tlMat, headlightMaterial: hlMat, npcCollisionIgnore: true };
      return g;
    }

    function createVideotronTexture(mirrored = false) {
      const canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 480;
      const ctx = canvas.getContext('2d');
      if (mirrored) {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.fillStyle = '#050d1a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#0d2238';
      ctx.fillRect(22, 22, canvas.width - 44, canvas.height - 44);
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 16;
      ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 5;
      ctx.strokeRect(38, 38, canvas.width - 76, canvas.height - 76);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = 22;
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 84px Arial, sans-serif';
      ctx.fillText('Pasang Iklan Disini', canvas.width / 2, canvas.height / 2 + 4, canvas.width - 104);
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#facc15';
      ctx.fillRect(312, 376, 400, 12);
      const texture = new THREE.CanvasTexture(canvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      return texture;
    }

    function attachMobileVideotronTrailer(carMesh) {
      // Truk Videotron seukuran truk sampah (panjang 5.15m, lebar 2.06m, bodi box 3.45×1.88×2.06m, roda Ø0.84m)
      carMesh.userData.npcCollisionIgnore = true;
      const cabMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.30, metalness: 0.38 });
      const housingMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.42, metalness: 0.56 });
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.28, metalness: 0.82 });
      const hazardMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.48, metalness: 0.15 });
      const glassMat = _vehSharedMat.glass;
      const truckTireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 14);
      truckTireGeo.rotateX(Math.PI / 2);
      const truckRimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.30, 8);
      truckRimGeo.rotateX(Math.PI / 2);

      // Sasis baja penuh seukuran truk sampah (+X = depan)
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(5.15, 0.32, 2.05), MAT.steel);
      chassis.position.set(0, 0.52, 0);
      chassis.castShadow = true;
      chassis.receiveShadow = true;
      carMesh.add(chassis);

      // Kabin depan truk videotron
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.54, 1.98), cabMat);
      cab.position.set(1.74, 1.41, 0);
      cab.castShadow = true;
      cab.receiveShadow = true;
      carMesh.add(cab);

      const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.58, 1.76), glassMat);
      windshield.position.set(2.52, 1.70, 0);
      carMesh.add(windshield);
      [-1.0, 1.0].forEach((sz) => {
        const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.52, 0.06), glassMat);
        sideWin.position.set(1.88, 1.68, sz);
        carMesh.add(sideWin);
      });
      const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 2.06), _vehSharedMat.bumper);
      frontBumper.position.set(2.58, 0.46, 0);
      carMesh.add(frontBumper);
      const grille = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.30, 1.12), frameMat);
      grille.position.set(2.56, 0.90, 0);
      carMesh.add(grille);

      // Lampu depan & belakang truk
      const hlMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4c2, emissiveIntensity: 0.08 });
      [-0.68, 0.68].forEach((lz) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.20, 0.34), hlMat);
        hl.position.set(2.56, 0.84, lz);
        carMesh.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.20, 0.34), _vehSharedMat.taillight);
        tl.position.set(-2.59, 0.72, lz);
        carMesh.add(tl);
      });

      // Kotak bodi videotron raksasa tertutup seukuran bak truk sampah
      const boxBody = new THREE.Mesh(new THREE.BoxGeometry(3.45, 1.88, 2.06), housingMat);
      boxBody.position.set(-0.84, 1.62, 0);
      boxBody.castShadow = true;
      boxBody.receiveShadow = true;
      carMesh.add(boxBody);

      const roofCap = new THREE.Mesh(new THREE.BoxGeometry(3.56, 0.10, 2.16), frameMat);
      roofCap.position.set(-0.84, 2.60, 0);
      roofCap.castShadow = true;
      carMesh.add(roofCap);

      // Lis sudut aluminium & bumper hazard belakang
      [-2.57, 0.89].forEach((cx) => {
        [-1.04, 1.04].forEach((cz) => {
          const corner = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.96, 0.10), frameMat);
          corner.position.set(cx, 1.62, cz);
          carMesh.add(corner);
        });
      });
      const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 2.08), hazardMat);
      rearBumper.position.set(-2.62, 0.48, 0);
      carMesh.add(rearBumper);

      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.13, 0.16, 10),
        new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf97316, emissiveIntensity: 1.5 })
      );
      beacon.position.set(1.70, 2.26, 0);
      carMesh.add(beacon);

      // Layar LED besar kiri & kanan agar teks sangat jelas terbaca
      const plainTexture = createVideotronTexture(false);
      const mirroredTexture = createVideotronTexture(true);
      const sideScreens = [
        { z: 1.045, rotation: 0, texture: plainTexture },
        { z: -1.045, rotation: Math.PI, texture: mirroredTexture }
      ];
      for (const side of sideScreens) {
        const screen = new THREE.Mesh(
          new THREE.PlaneGeometry(3.26, 1.64),
          new THREE.MeshStandardMaterial({
            map: side.texture,
            emissiveMap: side.texture,
            emissive: 0xffffff,
            emissiveIntensity: 1.28,
            roughness: 0.42
          })
        );
        screen.position.set(-0.84, 1.62, side.z);
        screen.rotation.y = side.rotation;
        screen.userData.npcCollisionIgnore = true;
        carMesh.add(screen);

        const topFrame = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.09, 0.08), frameMat);
        topFrame.position.set(-0.84, 2.48, side.z);
        carMesh.add(topFrame);
        const bottomFrame = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.09, 0.08), frameMat);
        bottomFrame.position.set(-0.84, 0.76, side.z);
        carMesh.add(bottomFrame);
      }

      // Panel LED belakang kotak videotron
      const rearScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(1.78, 1.28),
        new THREE.MeshStandardMaterial({
          map: plainTexture,
          emissiveMap: plainTexture,
          emissive: 0xffffff,
          emissiveIntensity: 1.22,
          roughness: 0.42
        })
      );
      rearScreen.position.set(-2.58, 1.66, 0);
      rearScreen.rotation.y = -Math.PI / 2;
      rearScreen.userData.npcCollisionIgnore = true;
      carMesh.add(rearScreen);

      const wheels = [];
      [[1.55, 0.98], [1.55, -0.98], [-1.35, 0.98], [-1.35, -0.98]].forEach(([wx, wz]) => {
        const wg = new THREE.Group();
        wg.position.set(wx, 0.42, wz);
        wg.add(new THREE.Mesh(truckTireGeo, _vehSharedMat.tire));
        wg.add(new THREE.Mesh(truckRimGeo, _vehSharedMat.rim));
        carMesh.add(wg);
        wheels.push(wg);
      });
      carMesh.userData = {
        ...carMesh.userData,
        wheels,
        hlMat,
        tlMat: _vehSharedMat.taillight,
        headlightMaterial: hlMat,
        npcCollisionIgnore: true
      };
      return carMesh;
    }

    function addVehicleHeadlight(mesh, isCar) {
      const light = new THREE.SpotLight(0xffedc4, 0, isCar ? 32 : 22, isCar ? 0.32 : 0.42, 0.72, 1.8);
      light.position.set(isCar ? 1.95 : 0, isCar ? 0.66 : 0.98, isCar ? 0 : 0.54);
      light.target.position.set(isCar ? 14 : 0, 0.12, isCar ? 0 : 10);
      light.castShadow = false;
      light.visible = false;
      mesh.add(light, light.target);
      light.userData.nightIntensity = isCar ? 600 : 220;
      return light;
    }

    function buildMotorcycleMesh(colorHex = 0xdc2626) {
      const g = new THREE.Group();
      g.userData.colorHex = colorHex;
      g.userData.npcCollisionIgnore = true;
      const bMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.26, metalness: 0.55, envMapIntensity: 1.45 });
      const body = new THREE.Mesh(_vehSharedGeo.motoBody, bMat); body.position.set(0, 0.62, -0.05); body.castShadow = true; g.add(body);
      const deck = new THREE.Mesh(_vehSharedGeo.motoFloor, _vehSharedMat.bumper); deck.position.set(0, 0.42, 0.24); g.add(deck);
      const seat = new THREE.Mesh(_vehSharedGeo.motoSeat, _vehSharedMat.tire); seat.position.set(0, 0.82, -0.18); g.add(seat);
      const stem = new THREE.Mesh(_vehSharedGeo.motoStem, bMat); stem.position.set(0, 0.85, 0.46); stem.rotation.x = -0.22; g.add(stem);
      const bar = new THREE.Mesh(_vehSharedGeo.motoBar, MAT.steel); bar.position.set(0, 1.15, 0.42); g.add(bar);
      const fFender = new THREE.Mesh(_vehSharedGeo.motoFender, bMat); fFender.position.set(0, 0.56, 0.58); g.add(fFender);
      const rFender = new THREE.Mesh(_vehSharedGeo.motoFender, _vehSharedMat.bumper); rFender.position.set(0, 0.56, -0.58); rFender.rotation.x = 0.28; g.add(rFender);
      const exhaust = new THREE.Mesh(_vehSharedGeo.motoExhaust, _vehSharedMat.rim); exhaust.position.set(0.24, 0.34, -0.36); exhaust.rotation.x = -0.10; g.add(exhaust);
      [-0.26, 0.26].forEach((mx) => {
        const mStem = new THREE.Mesh(_vehSharedGeo.motoMirrorStem, MAT.steel); mStem.position.set(mx, 1.24, 0.42); mStem.rotation.z = mx > 0 ? -0.28 : 0.28; g.add(mStem);
        const mHead = new THREE.Mesh(_vehSharedGeo.motoMirrorHead, _vehSharedMat.bumper); mHead.position.set(mx * 1.18, 1.32, 0.42); g.add(mHead);
      });
      [0.58, -0.58].forEach((wz) => {
        const w = new THREE.Mesh(_vehSharedGeo.motoWheel, _vehSharedMat.tire); w.position.set(0, 0.28, wz); w.castShadow = true; g.add(w);
      });
      const lampMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff5c0, emissiveIntensity: 0.02 });
      const lamp = new THREE.Mesh(_vehSharedGeo.motoLamp, lampMat); lamp.position.set(0, 0.98, 0.56); g.add(lamp);
      const tail = new THREE.Mesh(_vehSharedGeo.motoTail, _vehSharedMat.taillight); tail.position.set(0, 0.78, -0.74); g.add(tail);
      const plate = new THREE.Mesh(_vehSharedGeo.motoPlate, _vehSharedMat.plate); plate.position.set(0, 0.62, -0.78); g.add(plate);
      g.userData.headlightMaterial = lampMat;
      return g;
    }

    function buildLuggageGroup() {
      const g = new THREE.Group();
      // Ransel di punggung
      const pack = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.38, 0.18), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.78 }));
      pack.position.set(0, 1.02, -0.20); pack.castShadow = true; g.add(pack);
      // Koper beroda di sisi kanan
      const suitColor = pick([0xbe123c, 0x0f766e, 0x334155, 0xb45309]);
      const suit = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.46, 0.34), new THREE.MeshStandardMaterial({ color: suitColor, roughness: 0.4 }));
      suit.position.set(0.36, 0.29, 0.04); suit.castShadow = true; g.add(suit);
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 5), MAT.chrome);
      handle.position.set(0.36, 0.68, 0.04); g.add(handle);
      // Tas jinjing di sisi kiri
      const tote = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.30), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.85 }));
      tote.position.set(-0.34, 0.56, 0.06); g.add(tote);
      return g;
    }

    function buildBlockTrashCenterMesh(blockId) {
      const center = new THREE.Group();
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.10, 1.55), MAT.conblock);
      base.position.y = 0.05; base.receiveShadow = true; center.add(base);
      const bodyMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.72, metalness: 0.18 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.10, 1.18), bodyMat);
      body.position.set(0, 0.64, 0); body.castShadow = true; body.receiveShadow = true; center.add(body);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.12, 1.28), new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.58, metalness: 0.2 }));
      lid.position.set(0, 1.24, 0); lid.castShadow = true; center.add(lid);
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.30, 0.035), new THREE.MeshStandardMaterial({ color: 0x052e16, roughness: 1 }));
      mouth.position.set(0, 0.79, 0.61); center.add(mouth);
      const signCanvas = document.createElement('canvas');
      signCanvas.width = 320; signCanvas.height = 80;
      const signCtx = signCanvas.getContext('2d');
      signCtx.fillStyle = '#052e16'; signCtx.fillRect(0, 0, signCanvas.width, signCanvas.height);
      signCtx.fillStyle = '#bbf7d0'; signCtx.font = '800 26px Inter, Arial, sans-serif';
      signCtx.textAlign = 'center'; signCtx.textBaseline = 'middle';
      signCtx.fillText(`TRASH CENTER • BLOK ${blockId}`, 160, 40);
      const signTexture = new THREE.CanvasTexture(signCanvas);
      signTexture.colorSpace = THREE.SRGBColorSpace;
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.36), new THREE.MeshStandardMaterial({ map: signTexture, roughness: 0.9 }));
      sign.position.set(0, 1.43, 0.615); center.add(sign);
      const countCanvas = document.createElement('canvas');
      countCanvas.width = 240; countCanvas.height = 56;
      const countCtx = countCanvas.getContext('2d');
      countCtx.fillStyle = '#0f172a'; countCtx.fillRect(0, 0, countCanvas.width, countCanvas.height);
      countCtx.fillStyle = '#86efac'; countCtx.font = '800 22px Inter, Arial, sans-serif';
      countCtx.textAlign = 'center'; countCtx.textBaseline = 'middle';
      countCtx.fillText('0 KANTONG', 120, 28);
      const countTexture = new THREE.CanvasTexture(countCanvas);
      countTexture.colorSpace = THREE.SRGBColorSpace;
      const countPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.20), new THREE.MeshStandardMaterial({ map: countTexture, roughness: 0.95 }));
      countPlate.position.set(0, 0.41, 0.616); center.add(countPlate);
      const sideRim = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.10, 0.10), MAT.steel);
      sideRim.position.set(0, 1.31, 0.62); center.add(sideRim);
      [[-0.64, -0.44], [0.64, -0.44], [-0.64, 0.44], [0.64, 0.44]].forEach(([wx, wz]) => {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.06, 8), _vehSharedMat.tire);
        wheel.rotation.z = Math.PI / 2; wheel.position.set(wx, 0.11, wz); center.add(wheel);
      });
      [-0.48, 0.48].forEach((hx) => {
        const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.09), MAT.steel);
        hinge.position.set(hx, 1.24, -0.61); center.add(hinge);
      });
      const handleBar = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.05, 0.05), MAT.chrome);
      handleBar.position.set(0, 1.06, -0.66); center.add(handleBar);
      const fullBadge = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.4, roughness: 0.25 })
      );
      fullBadge.position.set(0, 1.72, 0.56);
      fullBadge.visible = false;
      center.add(fullBadge);
      center.userData.fullBadge = fullBadge;
      center.userData.blockId = blockId;
      center.userData.bodyMat = bodyMat;
      center.userData.signCtx = signCtx;
      center.userData.signTexture = signTexture;
      center.userData.countCtx = countCtx;
      center.userData.countTexture = countTexture;
      center.userData.trashItems = [];
      return center;
    }

    function updateBlockTrashCenter(block) {
      if (!block?.trashCenter) return;
      const isFull = Boolean(block.trashCenterFull);
      const count = Math.max(0, Number(block.trashCenterCount) || 0);
      const tcLv = getTrashCenterLevel(block);
      const tcCap = getTrashCenterCapacity(block);
      const scaleFactor = tcLv >= 3 ? 1.18 : tcLv === 2 ? 1.09 : 1.0;
      block.trashCenter.scale.set(scaleFactor, tcLv >= 3 ? 1.12 : tcLv === 2 ? 1.06 : 1.0, scaleFactor);
      if (block.trashCenter.userData.bodyMat) {
        block.trashCenter.userData.bodyMat.color.setHex(tcLv >= 3 ? 0x0f766e : tcLv === 2 ? 0x15803d : 0x166534);
      }
      const signCtx = block.trashCenter.userData.signCtx;
      if (signCtx) {
        signCtx.clearRect(0, 0, 320, 80);
        signCtx.fillStyle = tcLv >= 3 ? '#042f2e' : '#052e16';
        signCtx.fillRect(0, 0, 320, 80);
        signCtx.fillStyle = tcLv >= 2 ? '#fde047' : '#bbf7d0';
        signCtx.font = '800 22px Inter, Arial, sans-serif';
        signCtx.textAlign = 'center'; signCtx.textBaseline = 'middle';
        signCtx.fillText(`TC BLOK ${block.id} • LV ${tcLv} (${tcCap})`, 160, 40);
        if (block.trashCenter.userData.signTexture) block.trashCenter.userData.signTexture.needsUpdate = true;
      }
      const countCtx = block.trashCenter.userData.countCtx;
      if (countCtx) {
        countCtx.clearRect(0, 0, 240, 56);
        countCtx.fillStyle = isFull ? '#450a0a' : '#0f172a';
        countCtx.fillRect(0, 0, 240, 56);
        countCtx.fillStyle = isFull ? '#f87171' : '#86efac';
        countCtx.font = '800 22px Inter, Arial, sans-serif';
        countCtx.textAlign = 'center'; countCtx.textBaseline = 'middle';
        countCtx.fillText(isFull ? 'PENUH!' : `${count} KANTONG`, 120, 28);
        if (block.trashCenter.userData.countTexture) block.trashCenter.userData.countTexture.needsUpdate = true;
      }
      if (block.trashCenter.userData.fullBadge) {
        block.trashCenter.userData.fullBadge.visible = isFull;
      }
      const items = block.trashCenter.userData.trashItems || [];
      const targetBags = isFull ? 8 : Math.min(5, count);
      while (items.length > targetBags) {
        const oldBag = items.pop();
        block.trashCenter.remove(oldBag);
        oldBag.traverse?.((o) => {
          o.geometry?.dispose?.();
          const mats = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
          mats.forEach((m) => { if (!NPC_SHARED_MATERIALS.has(m)) m?.dispose?.(); });
        });
      }
      while (items.length < targetBags) {
        const bag = buildTrashPileMesh();
        const index = items.length;
        bag.scale.setScalar(index >= 5 ? 0.42 : 0.36);
        if (index < 5) {
          bag.position.set(((index % 3) - 1) * 0.38, 1.29 + Math.floor(index / 3) * 0.14, (index % 2) * 0.12 - 0.08);
        } else {
          // Kantong sampah meluap di samping saat penuh
          bag.position.set((index - 6) * 0.56, 0.10, 0.86);
        }
        block.trashCenter.add(bag);
        items.push(bag);
      }
      block.trashCenter.userData.trashItems = items;
    }

    function depositTrashAtBlockCenter(block) {
      if (!block?.trashCenter) return;
      block.trashCenterCount = (Number(block.trashCenterCount) || 0) + 1;
      const cap = getTrashCenterCapacity(block);
      if (block.trashCenterCount >= cap && !block.trashCenterFull) {
        markTrashCenterFull(block);
      } else {
        updateBlockTrashCenter(block);
      }
    }

    function getFullTrashCenterBlocks() {
      return state.blocks.filter((block) => block.trashCenterPurchased && block.trashCenterFull);
    }

    function formatBlockIdList(ids = []) {
      const names = ids.map((id) => `Blok ${id}`);
      if (names.length <= 1) return names[0] || '';
      if (names.length === 2) return `${names[0]} dan ${names[1]}`;
      return `${names.slice(0, -1).join(', ')}, dan ${names[names.length - 1]}`;
    }

    function ensureTrashCollectorChat() {
      let chat = state.chats.find((item) => item.id === TRASH_COLLECTOR_CHAT_ID);
      if (!chat) {
        chat = {
          id: TRASH_COLLECTOR_CHAT_ID,
          contactId: TRASH_COLLECTOR_CHAT_ID,
          category: 'operations',
          name: 'Pak Darto · Tukang Sampah',
          isGroup: false,
          unread: 0,
          avatar: '',
          messages: [{
            from: 'them', sender: 'Pak Darto · Tukang Sampah',
            text: `Halo Pak Juragan! Kalau Trash Center di blok kos sudah penuh, klik tombol Ambil Sampah di chat ini ya (biaya Rp ${fmtRp(TRASH_PICKUP_COST_PER_BLOCK)} per TC, diakumulasi sesuai jumlah TC penuh). Nanti tim saya jadwalkan dan angkut sesuai blok yang penuh.`,
            time: fmtChatStamp(),
            gameMinutes: Number(state.gameMinutes) || 0,
            timestamp: Number(state.gameMinutes) || 0
          }]
        };
        state.chats.push(chat);
      } else {
        chat.category = 'operations';
        chat.contactId = TRASH_COLLECTOR_CHAT_ID;
      }
      return chat;
    }

    function sendTrashFullComplaint(block, { isFirstNotice = false } = {}) {
      if (!block || !block.trashCenterFull) return;
      if (block.trashCenterLastComplaintDay === state.day) return;
      const pickup = state.randomEvents?.trashPickup;
      if (!isFirstNotice && pickup && pickup.status !== 'idle' && (pickup.targetBlockIds || []).includes(block.id)) return;
      const residents = state.rooms.filter((r) => r.blockId === block.id && r.tenant);
      if (!residents.length) return;
      block.trashCenterLastComplaintDay = state.day;
      const reporter = pick(residents).tenant;
      const msg = pick([
        `Pak/Bu Juragan, Trash Center Blok ${block.id} sudah penuh dan mulai bau nih. Tolong hubungi Tukang Sampah di Wassap ya 🙏`,
        `Permisi Juragan, tempat sampah besar di Blok ${block.id} sudah meluap. Mohon segera dijadwalkan mobil sampah biar halaman bersih lagi.`,
        `Info Juragan, sampah di Trash Center Blok ${block.id} sudah penuh banget. Penghuni jadi kurang nyaman, bisa minta tolong angkut?`
      ]);
      addPrivateMessage(reporter, msg, 'them', `trash-full:${block.id}:d${state.day}`);
      if (isFirstNotice) {
        addGroupMessage(`${reporter.name} (${reporter.roomLabel})`, `🗑️ Trash Center Blok ${block.id} sudah penuh, Pak Juragan! Mohon panggil Tukang Sampah.`, 'them', `trash-full-grp:${block.id}:d${state.day}`);
        showToast(`🗑️ Trash Center Blok ${block.id} penuh! Penghuni komplain — hubungi Tukang Sampah di Wassap.`, 'warn');
      }
    }

    function markTrashCenterFull(block) {
      if (!block || !block.trashCenterPurchased || block.trashCenterFull) return;
      block.trashCenterFull = true;
      block.trashCenterCount = Math.max(getTrashCenterCapacity(block), Number(block.trashCenterCount) || 0);
      ensureTrashCollectorChat();
      updateBlockTrashCenter(block);
      sendTrashFullComplaint(block, { isFirstNotice: true });
      updateHUD();
      renderPhoneIfOpen(true);
      scheduleAutoSave();
    }

    function requestTrashPickup() {
      const fullBlocks = getFullTrashCenterBlocks();
      if (!fullBlocks.length) {
        showToast('Belum ada Trash Center yang penuh.', 'info');
        return false;
      }
      const pickup = state.randomEvents.trashPickup;
      if (pickup && pickup.status !== 'idle') {
        showToast('Tim sampah sudah dijadwalkan atau sedang bertugas.', 'warn');
        return false;
      }
      const targetBlockIds = fullBlocks.map((b) => b.id);
      const pickupCost = calculateTrashPickupCost(fullBlocks.length);
      if (state.money < pickupCost) {
        showToast(`Saldo Kas tidak cukup! Butuh Rp ${fmtRp(pickupCost)} untuk memanggil Tukang Sampah (${fullBlocks.length} TC × Rp ${fmtRp(TRASH_PICKUP_COST_PER_BLOCK)}).`, 'danger');
        return false;
      }
      const blockText = formatBlockIdList(targetBlockIds);
      const nowMins = Math.max(0, Number(state.gameMinutes) || START_MINUTES);
      const hourNow = getDayMinutes(nowMins) / 60;
      let schedMins;
      if (hourNow >= 16 || hourNow < 5) {
        const nextDay = getGameDay(nowMins) + (hourNow >= 16 ? 1 : 0);
        const slotHour = 7 + Math.floor(Math.random() * 3);
        schedMins = (nextDay - 1) * MINUTES_PER_DAY + slotHour * 60;
      } else {
        schedMins = Math.ceil((nowMins + rand(120, 210)) / 60) * 60;
      }
      const schedDay = getGameDay(schedMins);
      const schedMonth = Math.floor((schedDay - 1) / DAYS_PER_MONTH) + 1;
      const schedDom = ((schedDay - 1) % DAYS_PER_MONTH) + 1;
      const schedDateText = fmtShortDate(schedMonth, schedDom);
      const schedClockText = fmtDayClock(schedMins);

      recordTransaction(-pickupCost, `Jasa angkut sampah Trash Center ${blockText} (${fullBlocks.length} TC)`, 'expense', 'opex');
      const chat = ensureTrashCollectorChat();
      addChatMessage(
        chat,
        'Juragan',
        `Pak Darto, tolong ambil sampah di Trash Center ${blockText} ya, sudah penuh (${fullBlocks.length} TC). Biaya Rp ${fmtRp(pickupCost)} sudah saya siapkan.`,
        'me',
        `trash-req:${state.day}:${Math.floor(nowMins)}`
      );
      addChatMessage(
        chat,
        'Pak Darto · Tukang Sampah',
        `Siap Pak Juragan! Tim sampah akan datang pada ${schedDateText} jam ${schedClockText} untuk mengambil sampah Trash Center ${blockText}. Mobil sampah akan berhenti di area sewa lahan/parkir. Biaya Rp ${fmtRp(pickupCost)} (${fullBlocks.length} TC) sudah diterima.`,
        'them',
        `trash-reply:${state.day}:${Math.floor(nowMins)}`
      );
      state.randomEvents.trashPickup = {
        status: 'scheduled',
        targetBlockIds,
        scheduledGameMinutes: Math.round(schedMins),
        requestedDay: state.day,
        emptiedBlockIds: [],
        crewPhase: 'to-bin',
        crewTimer: 0
      };
      showToast(`🚛 Jadwal angkut sampah ${blockText}: ${schedDateText} jam ${schedClockText} (-Rp ${fmtRp(pickupCost)}).`, 'success');
      updateHUD();
      renderPhoneIfOpen();
      scheduleAutoSave();
      return true;
    }

    function buildTrashTruckMesh() {
      const g = new THREE.Group();
      const cabMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.3 });
      const binMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.55, metalness: 0.2 });
      const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.5 });
      const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.8 });
      const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.92 });
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.32, 5.15), MAT.steel);
      chassis.position.set(0, 0.52, 0); chassis.castShadow = true; g.add(chassis);
      // Kabin depan (+Z = depan)
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.96, 1.48, 1.62), cabMat);
      cab.position.set(0, 1.38, 1.68); cab.castShadow = true; g.add(cab);
      const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.56, 0.12), glassMat);
      windshield.position.set(0, 1.66, 2.46); g.add(windshield);
      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.13, 0.16, 10),
        new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf97316, emissiveIntensity: 1.5 })
      );
      beacon.position.set(0, 2.20, 1.65); g.add(beacon);
      // Bak kompaktor sampah belakang
      const body = new THREE.Mesh(new THREE.BoxGeometry(2.06, 1.72, 3.35), binMat);
      body.position.set(0, 1.54, -0.82); body.castShadow = true; g.add(body);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.10, 0.22, 2.85), stripeMat);
      stripe.position.set(0, 1.46, -0.82); g.add(stripe);
      const wheels = [];
      [[-0.98, 1.55], [0.98, 1.55], [-0.98, -1.35], [0.98, -1.35]].forEach(([wx, wz]) => {
        const wg = new THREE.Group(); wg.position.set(wx, 0.42, wz);
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 14), tireMat);
        tire.rotation.z = Math.PI / 2; wg.add(tire);
        g.add(wg); wheels.push(wg);
      });
      g.userData = { wheels, beacon, npcCollisionIgnore: true };
      return g;
    }

    function removeTrashCrew() {
      state.npcs.filter((npc) => npc.isTrashCrew).forEach(removeNpcCleanly);
    }

    function removeTrashTruckMesh() {
      if (!state.trashTruckMesh) return;
      scene.remove(state.trashTruckMesh);
      state.trashTruckMesh.traverse((o) => {
        o.geometry?.dispose?.();
        const mats = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
        mats.forEach((m) => { if (!NPC_SHARED_MATERIALS.has(m)) m?.dispose?.(); });
      });
      state.trashTruckMesh = null;
    }

    function getTrashTruckParkingSpot() {
      if (state.weddingTentMesh) return { x: 15.0, z: 3.9 };
      return { x: WEDDING_PARKING_CENTER.x, z: WEDDING_PARKING_CENTER.z };
    }

    function spawnTrashCrew(truckPos) {
      removeTrashCrew();
      [-1.35, 1.35].forEach((ox, idx) => {
        const crew = createRealisticHuman({
          name: idx === 0 ? 'Pak Darto' : 'Tim Sampah',
          role: 'Petugas Kebersihan',
          room: 'Area Sampah',
          job: 'Angkut Sampah Kos',
          gender: 'M',
          shirt: idx === 0 ? '#15803d' : '#ea580c',
          skin: '#c98f68',
          cap: true,
          capColor: 0x065f46,
          activity: 'walk',
          isTenant: false
        });
        crew.isTrashCrew = true;
        crew.speed = 2.9;
        crew.mesh.position.set(truckPos.x + ox, 0.08, truckPos.z - 0.6);
        const carryBag = buildTrashPileMesh();
        carryBag.scale.setScalar(0.45);
        carryBag.position.set(0.28, 0.72, 0.25);
        carryBag.visible = false;
        crew.mesh.add(carryBag);
        crew.carryBag = carryBag;
        scene.add(crew.mesh);
        state.npcs.push(crew);
      });
    }

    function updateTrashPickupEvent(realDt) {
      const pickup = state.randomEvents?.trashPickup;
      if (!pickup || pickup.status === 'idle') return;
      if (pickup.status === 'scheduled') {
        if (state.gameMinutes < Number(pickup.scheduledGameMinutes || 0)) return;
        const alreadyEmptied = Array.isArray(pickup.emptiedBlockIds) ? pickup.emptiedBlockIds : [];
        const targets = (pickup.targetBlockIds || []).filter((id) => !alreadyEmptied.includes(id) && state.blocks.some((b) => b.id === id && b.trashCenterPurchased));
        if (!targets.length) {
          pickup.status = 'idle';
          pickup.targetBlockIds = [];
          pickup.emptiedBlockIds = [];
          return;
        }
        pickup.targetBlockIds = targets;
        pickup.emptiedBlockIds = [];
        pickup.status = 'arriving';
        pickup.crewPhase = 'to-bin';
        pickup.crewTimer = 0;
        removeTrashTruckMesh();
        const truck = buildTrashTruckMesh();
        truck.position.set(-46, 0.04, 18.25);
        truck.rotation.y = Math.PI / 2;
        scene.add(truck);
        state.trashTruckMesh = truck;
        const park = getTrashTruckParkingSpot();
        truck.userData.route = [
          { x: GATE_CENTER_X, z: 18.25 },
          { x: GATE_CENTER_X, z: 11.40 },
          { x: GATE_CENTER_X, z: Math.max(park.z, 3.6) },
          { x: park.x, z: park.z }
        ];
        truck.userData.routeIdx = 0;
        showToast(`🚛 Mobil sampah tiba menuju area sewa lahan untuk ${formatBlockIdList(targets)}!`, 'info');
        scheduleAutoSave();
      }

      const truck = state.trashTruckMesh;
      if (!truck) {
        // Pulihkan truk jika reload terjadi saat fase aktif
        pickup.status = 'scheduled';
        pickup.scheduledGameMinutes = state.gameMinutes;
        return;
      }

      const driveTruckRoute = (speed) => {
        const route = truck.userData.route || [];
        const idx = truck.userData.routeIdx || 0;
        if (idx >= route.length) return true;
        const tgt = route[idx];
        const dx = tgt.x - truck.position.x;
        const dz = tgt.z - truck.position.z;
        const dist = Math.hypot(dx, dz);
        // Berhenti sebentar di depan gerbang kalau palang belum terbuka
        const waitingAtGate = state.portalLevel > 0 && state.portalCurrentAngle < 0.85 && truck.position.z > 7.5 && truck.position.z < 12.6
          && Math.abs(truck.position.x - GATE_CENTER_X) < 3.5 && ((pickup.status === 'arriving' && tgt.z < PORTAL_Z) || (pickup.status === 'leaving' && tgt.z > PORTAL_Z));
        if (waitingAtGate) {
          const manualGateClosed = state.portalLevel === 1 && !state.securityHired && !state.portalManualForceOpen;
          if (manualGateClosed) {
            issueMovementToken(truck.userData, { kind: 'vehicle', actorKey: 'truck', nowSec: movementTokenClockSec, pos: truck.position });
          } else {
            syncMovementTokenProgress(truck.userData, {
              kind: 'vehicle',
              actorKey: 'truck',
              nowSec: movementTokenClockSec,
              pos: truck.position,
              minProgress: 0.2,
              onExpire: () => { truck.userData.tokenBypassUntil = movementTokenClockSec + 1.5; }
            });
          }
          if (movementTokenClockSec >= (truck.userData.tokenBypassUntil || 0)) return false;
        }
        syncMovementTokenProgress(truck.userData, {
          kind: 'vehicle',
          actorKey: 'truck',
          nowSec: movementTokenClockSec,
          pos: truck.position,
          minProgress: 0.2,
          onExpire: () => {
            truck.userData.tokenBypassUntil = movementTokenClockSec + 1.5;
            if (dist < 1.2) truck.userData.routeIdx = idx + 1;
          }
        });
        if (dist < 0.25) {
          truck.userData.routeIdx = idx + 1;
          return truck.userData.routeIdx >= route.length;
        }
        const step = Math.min(dist, speed * realDt);
        truck.position.x += (dx / dist) * step;
        truck.position.z += (dz / dist) * step;
        const yaw = Math.atan2(dx, dz);
        truck.rotation.y = yaw;
        (truck.userData.wheels || []).forEach((w) => { w.rotation.x += step * 2.2; });
        return false;
      };

      if (pickup.status === 'arriving') {
        if (driveTruckRoute(4.8)) {
          pickup.status = 'collecting';
          pickup.crewPhase = 'to-bin';
          pickup.crewTimer = 0;
          spawnTrashCrew(truck.position);
          const blockText = formatBlockIdList(pickup.targetBlockIds);
          showToast(`👷 Tim sampah mulai mengangkut ${blockText}.`, 'info');
        }
      } else if (pickup.status === 'collecting') {
        const crew = state.npcs.filter((n) => n.isTrashCrew);
        if (!crew.length) spawnTrashCrew(truck.position);
        const activeCrew = state.npcs.filter((n) => n.isTrashCrew);
        const pendingId = (pickup.targetBlockIds || []).find((id) => !(pickup.emptiedBlockIds || []).includes(id));
        if (!pendingId) {
          removeTrashCrew();
          const emptiedText = formatBlockIdList(pickup.emptiedBlockIds || []);
          const chat = ensureTrashCollectorChat();
          addChatMessage(
            chat,
            'Pak Darto · Tukang Sampah',
            `Sudah selesai diangkut semua Pak (${emptiedText}). Trash Center bersih kembali!`,
            'them',
            `trash-done:${state.day}:${Math.floor(state.gameMinutes)}`
          );
          showToast(`✅ Sampah ${emptiedText} selesai diangkut!`, 'success');
          pickup.status = 'leaving';
          truck.userData.route = [
            { x: GATE_CENTER_X, z: 3.8 },
            { x: GATE_CENTER_X, z: 11.6 },
            { x: GATE_CENTER_X, z: 18.25 },
            { x: -50, z: 18.25 }
          ];
          truck.userData.routeIdx = 0;
          scheduleAutoSave();
          return;
        }
        const block = state.blocks.find((b) => b.id === pendingId);
        const binPt = block?.trashCenterPoint
          ? { x: block.trashCenterPoint.x, z: block.trashCenterPoint.z }
          : { x: truck.position.x, z: truck.position.z - 2.0 };
        pickup.crewTimer = (pickup.crewTimer || 0) + realDt;

        if (pickup.crewPhase === 'to-bin') {
          let allArrived = true;
          activeCrew.forEach((worker, idx) => {
            const tgt = new THREE.Vector3(binPt.x + (idx === 0 ? -0.35 : 0.35), 0.08, binPt.z);
            if (!moveFacilityVisitor(worker, tgt, realDt, 3.2)) allArrived = false;
            worker.activity = 'walk';
            if (worker.carryBag) worker.carryBag.visible = false;
            animateHuman(worker, realDt);
          });
          if (allArrived || pickup.crewTimer >= 9) {
            pickup.crewPhase = 'loading';
            pickup.crewTimer = 0;
          }
        } else if (pickup.crewPhase === 'loading') {
          activeCrew.forEach((worker) => {
            worker.activity = 'sweep';
            if (worker.carryBag) worker.carryBag.visible = true;
            animateHuman(worker, realDt);
          });
          if (pickup.crewTimer >= 1.8) {
            pickup.crewPhase = 'to-truck';
            pickup.crewTimer = 0;
          }
        } else {
          let allBack = true;
          activeCrew.forEach((worker, idx) => {
            const tgt = new THREE.Vector3(truck.position.x + (idx === 0 ? -1.2 : 1.2), 0.08, truck.position.z - 0.8);
            if (!moveFacilityVisitor(worker, tgt, realDt, 3.2)) allBack = false;
            worker.activity = 'walk';
            if (worker.carryBag) worker.carryBag.visible = true;
            animateHuman(worker, realDt);
          });
          if (allBack || pickup.crewTimer >= 9) {
            if (block) {
              const tcTier = getTrashCenterTier(getTrashCenterLevel(block));
              block.trashCenterCount = 0;
              block.trashCenterFull = false;
              block.trashCenterNextFullDay = state.day + Math.floor(rand(tcTier.refillMinDays, tcTier.refillMaxDays));
              block.trashCenterLastComplaintDay = 0;
              updateBlockTrashCenter(block);
            }
            if (!Array.isArray(pickup.emptiedBlockIds)) pickup.emptiedBlockIds = [];
            pickup.emptiedBlockIds.push(pendingId);
            pickup.crewPhase = 'to-bin';
            pickup.crewTimer = 0;
            showToast(`🗑️ Trash Center Blok ${pendingId} telah dikosongkan.`, 'success');
            updateHUD();
            renderPhoneIfOpen(true);
            scheduleAutoSave();
          }
        }
      } else if (pickup.status === 'leaving') {
        if (driveTruckRoute(5.4)) {
          removeTrashCrew();
          removeTrashTruckMesh();
          state.randomEvents.trashPickup = {
            status: 'idle',
            targetBlockIds: [],
            scheduledGameMinutes: 0,
            requestedDay: 0,
            emptiedBlockIds: [],
            crewPhase: 'to-bin',
            crewTimer: 0
          };
          scheduleAutoSave();
        }
      }
    }

    function buildTrashPileMesh() {
      const g = new THREE.Group();
      // Kantong plastik hitam sampah
      const bag = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.35 }));
      bag.scale.set(1.1, 0.9, 1.0); bag.position.set(0, 0.13, 0); bag.castShadow = true; g.add(bag);
      // Kardus makanan
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.14), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.9 }));
      box.position.set(0.16, 0.045, 0.08); box.rotation.y = 0.4; g.add(box);
      // Botol plastik biru
      const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 0.15, 7), new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78 }));
      bot.rotation.z = 1.25; bot.position.set(-0.14, 0.035, 0.11); g.add(bot);
      // Kertas remas & bungkus snack
      const paper = new THREE.Mesh(new THREE.IcosahedronGeometry(0.048, 0), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 }));
      paper.position.set(0.04, 0.045, -0.15); g.add(paper);
      const snack = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.03, 0.07), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 }));
      snack.position.set(-0.12, 0.015, -0.10); g.add(snack);
      return g;
    }

    /* =====================================================================
     * 12. MANUSIA 3D ARTIKULASI, PENCAHAYAAN, & RUTINITAS (ULTRA DETAIL SHARED)
     * ===================================================================== */
    const _npcSharedGeo = {
      thigh: new THREE.BoxGeometry(0.14, 0.38, 0.16),
      shin: new THREE.BoxGeometry(0.13, 0.33, 0.14),
      shoe: new THREE.BoxGeometry(0.17, 0.08, 0.30),
      sole: new THREE.BoxGeometry(0.175, 0.028, 0.31),
      torso: new THREE.BoxGeometry(0.38, 0.54, 0.22),
      belt: new THREE.BoxGeometry(0.39, 0.055, 0.235),
      collar: new THREE.BoxGeometry(0.22, 0.055, 0.19),
      vestStripe: new THREE.BoxGeometry(0.395, 0.045, 0.232),
      neck: new THREE.CylinderGeometry(0.058, 0.065, 0.11, 8),
      armUpper: new THREE.BoxGeometry(0.11, 0.27, 0.11),
      armLower: new THREE.BoxGeometry(0.095, 0.20, 0.095),
      hand: new THREE.BoxGeometry(0.09, 0.085, 0.09),
      head: new THREE.SphereGeometry(0.17, 14, 12),
      ear: new THREE.SphereGeometry(0.032, 6, 6),
      nose: new THREE.BoxGeometry(0.03, 0.045, 0.038),
      eye: new THREE.SphereGeometry(0.022, 6, 6),
      brow: new THREE.BoxGeometry(0.055, 0.012, 0.015),
      helmet: new THREE.SphereGeometry(0.20, 12, 10),
      visor: new THREE.BoxGeometry(0.26, 0.095, 0.10),
      capTop: new THREE.SphereGeometry(0.185, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
      capBrim: new THREE.BoxGeometry(0.24, 0.028, 0.16),
      hijab: new THREE.SphereGeometry(0.195, 10, 10),
      hijabDrape: new THREE.BoxGeometry(0.30, 0.18, 0.16),
      hair: new THREE.SphereGeometry(0.18, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hairBack: new THREE.BoxGeometry(0.28, 0.16, 0.12),
      mask: new THREE.BoxGeometry(0.24, 0.10, 0.08),
      broom: new THREE.CylinderGeometry(0.018, 0.018, 1.25, 5),
      bowl: new THREE.CylinderGeometry(0.11, 0.075, 0.08, 10),
      food: new THREE.CylinderGeometry(0.095, 0.095, 0.02, 10),
      gameProp: new THREE.BoxGeometry(0.15, 0.035, 0.09),
      bagBody: new THREE.BoxGeometry(0.17, 0.20, 0.12),
      bagHandle: new THREE.TorusGeometry(0.052, 0.012, 5, 10, Math.PI),
      hit: new THREE.BoxGeometry(0.68, 1.85, 0.68)
    };
    const _npcSharedMat = {
      eye: new THREE.MeshBasicMaterial({ color: 0x1c1917 }),
      sole: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72 }),
      belt: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.15 }),
      hair: new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.9 }),
      visor: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.85, transparent: true, opacity: 0.78 }),
      reflect: new THREE.MeshStandardMaterial({ color: 0xd9f99d, emissive: 0x84cc16, emissiveIntensity: 0.25, roughness: 0.4 }),
      mask: new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.9 }),
      food: new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.7 }),
      game: new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 0.85 }),
      bag: new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.8 }),
      bagHandle: new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 }),
      hit: new THREE.MeshBasicMaterial({ visible: false })
    };
    const NPC_SHARED_GEOMETRIES = new Set([
      ...Object.values(_vehSharedGeo),
      ...Object.values(_npcSharedGeo)
    ]);

    function createRealisticHuman(opts = {}) {
      const {
        name = 'Warga', role = 'Warga', room = '-', job = '-',
        gender = 'M', shirt = '#0284c7', skin = '#e7b892', hijab = false,
        helmet = false, cap = false, capColor = 0x0f172a,
        activity = 'idle', roomLabel = null, isTenant = false, isStaff = false, isThief = false,
        mood = 88, habit = null, isGuest = false, dayOff = Math.floor(Math.random() * 7)
      } = opts;
      const root = new THREE.Group();
      root.userData.npcCollisionIgnore = true;
      const sMat = new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.72 });
      const skMat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.65 });
      const pantMat = new THREE.MeshStandardMaterial({ color: isStaff ? 0x0f172a : (gender === 'F' && hijab ? 0x1e293b : 0x334155), roughness: 0.8 });

      const legL = new THREE.Group(); legL.position.set(-0.10, 0.72, 0);
      const kneeL = new THREE.Group(); kneeL.position.y = -0.38;
      const legLM = new THREE.Mesh(_npcSharedGeo.thigh, pantMat); legLM.position.y = -0.19; legLM.castShadow = true; legL.add(legLM);
      const shinLM = new THREE.Mesh(_npcSharedGeo.shin, pantMat); shinLM.position.y = -0.16; shinLM.castShadow = true; kneeL.add(shinLM);
      const shoeL = new THREE.Mesh(_npcSharedGeo.shoe, MAT.woodDark); shoeL.position.set(0, -0.33, 0.055); shoeL.castShadow = true; kneeL.add(shoeL);
      const soleL = new THREE.Mesh(_npcSharedGeo.sole, _npcSharedMat.sole); soleL.position.set(0, -0.375, 0.055); kneeL.add(soleL);
      legL.add(kneeL);
      const legR = new THREE.Group(); legR.position.set(0.10, 0.72, 0);
      const kneeR = new THREE.Group(); kneeR.position.y = -0.38;
      const legRM = new THREE.Mesh(_npcSharedGeo.thigh, pantMat); legRM.position.y = -0.19; legRM.castShadow = true; legR.add(legRM);
      const shinRM = new THREE.Mesh(_npcSharedGeo.shin, pantMat); shinRM.position.y = -0.16; shinRM.castShadow = true; kneeR.add(shinRM);
      const shoeR = new THREE.Mesh(_npcSharedGeo.shoe, MAT.woodDark); shoeR.position.set(0, -0.33, 0.055); shoeR.castShadow = true; kneeR.add(shoeR);
      const soleR = new THREE.Mesh(_npcSharedGeo.sole, _npcSharedMat.sole); soleR.position.set(0, -0.375, 0.055); kneeR.add(soleR);
      legR.add(kneeR);
      root.add(legL, legR);

      const bodyRig = new THREE.Group(); root.add(bodyRig);
      const torso = new THREE.Mesh(_npcSharedGeo.torso, sMat); torso.position.y = 0.99; torso.castShadow = true; bodyRig.add(torso);
      const belt = new THREE.Mesh(_npcSharedGeo.belt, _npcSharedMat.belt); belt.position.y = 0.74; bodyRig.add(belt);
      const collar = new THREE.Mesh(_npcSharedGeo.collar, isStaff ? MAT.steel : MAT.trimWhite); collar.position.y = 1.26; bodyRig.add(collar);
      const neck = new THREE.Mesh(_npcSharedGeo.neck, skMat); neck.position.y = 1.31; bodyRig.add(neck);
      if (isStaff) {
        const stripe = new THREE.Mesh(_npcSharedGeo.vestStripe, _npcSharedMat.reflect); stripe.position.y = 1.00; bodyRig.add(stripe);
      }

      const armL = new THREE.Group(); armL.position.set(-0.26, 1.22, 0);
      const armLUp = new THREE.Mesh(_npcSharedGeo.armUpper, sMat); armLUp.position.y = -0.13; armLUp.castShadow = true; armL.add(armLUp);
      const armLLo = new THREE.Mesh(_npcSharedGeo.armLower, hijab || isStaff ? sMat : skMat); armLLo.position.y = -0.34; armL.add(armLLo);
      const handL = new THREE.Mesh(_npcSharedGeo.hand, skMat); handL.position.y = -0.455; armL.add(handL);
      const armR = new THREE.Group(); armR.position.set(0.26, 1.22, 0);
      const armRUp = new THREE.Mesh(_npcSharedGeo.armUpper, sMat); armRUp.position.y = -0.13; armRUp.castShadow = true; armR.add(armRUp);
      const armRLo = new THREE.Mesh(_npcSharedGeo.armLower, hijab || isStaff ? sMat : skMat); armRLo.position.y = -0.34; armR.add(armRLo);
      const handR = new THREE.Mesh(_npcSharedGeo.hand, skMat); handR.position.y = -0.455; armR.add(handR);
      bodyRig.add(armL, armR);

      const head = new THREE.Mesh(_npcSharedGeo.head, skMat); head.position.y = 1.45; head.castShadow = true; bodyRig.add(head);
      const nose = new THREE.Mesh(_npcSharedGeo.nose, skMat); nose.position.set(0, 1.43, 0.165); bodyRig.add(nose);
      [-0.06, 0.06].forEach((ex) => {
        const e = new THREE.Mesh(_npcSharedGeo.eye, _npcSharedMat.eye); e.position.set(ex, 1.46, 0.15); bodyRig.add(e);
        const brow = new THREE.Mesh(_npcSharedGeo.brow, _npcSharedMat.hair); brow.position.set(ex, 1.505, 0.145); bodyRig.add(brow);
      });
      if (!helmet && !hijab) {
        [-0.17, 0.17].forEach((erx) => {
          const ear = new THREE.Mesh(_npcSharedGeo.ear, skMat); ear.position.set(erx, 1.44, 0.0); bodyRig.add(ear);
        });
      }

      if (helmet) {
        const hMesh = new THREE.Mesh(_npcSharedGeo.helmet, new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.25 }));
        hMesh.position.y = 1.48; bodyRig.add(hMesh);
        const visor = new THREE.Mesh(_npcSharedGeo.visor, _npcSharedMat.visor); visor.position.set(0, 1.45, 0.155); bodyRig.add(visor);
      } else if (cap) {
        const capMat = new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.7 });
        const cTop = new THREE.Mesh(_npcSharedGeo.capTop, capMat); cTop.position.y = 1.48; bodyRig.add(cTop);
        const cBrim = new THREE.Mesh(_npcSharedGeo.capBrim, capMat); cBrim.position.set(0, 1.50, 0.16); bodyRig.add(cBrim);
      } else if (hijab) {
        const hj = new THREE.Mesh(_npcSharedGeo.hijab, sMat); hj.position.set(0, 1.45, -0.02); bodyRig.add(hj);
        const hjDrape = new THREE.Mesh(_npcSharedGeo.hijabDrape, sMat); hjDrape.position.set(0, 1.28, 0.04); bodyRig.add(hjDrape);
      } else {
        const hair = new THREE.Mesh(_npcSharedGeo.hair, _npcSharedMat.hair); hair.position.y = 1.47; bodyRig.add(hair);
        if (gender === 'F') {
          const hairBack = new THREE.Mesh(_npcSharedGeo.hairBack, _npcSharedMat.hair); hairBack.position.set(0, 1.36, -0.11); bodyRig.add(hairBack);
        }
      }

      if (isThief) {
        const mask = new THREE.Mesh(_npcSharedGeo.mask, _npcSharedMat.mask);
        mask.position.set(0, 1.40, 0.14); bodyRig.add(mask);
      }

      const broom = new THREE.Mesh(_npcSharedGeo.broom, MAT.bamboo);
      broom.position.set(0.08, -0.35, 0.22); broom.rotation.x = 0.5; broom.visible = (activity === 'sweep');
      armR.add(broom);

      const eatProp = new THREE.Group();
      const bowl = new THREE.Mesh(_npcSharedGeo.bowl, MAT.ceramicWhite);
      eatProp.add(bowl);
      const food = new THREE.Mesh(_npcSharedGeo.food, _npcSharedMat.food);
      food.position.y = 0.036; eatProp.add(food);
      eatProp.position.set(0, -0.44, 0.12);
      eatProp.visible = false;
      armL.add(eatProp);

      const gameProp = new THREE.Mesh(_npcSharedGeo.gameProp, _npcSharedMat.game);
      gameProp.position.set(0, -0.40, 0.16);
      gameProp.visible = false;
      armR.add(gameProp);

      const shoppingBag = new THREE.Group();
      const bagBody = new THREE.Mesh(_npcSharedGeo.bagBody, _npcSharedMat.bag);
      bagBody.position.y = -0.39;
      const bagHandle = new THREE.Mesh(_npcSharedGeo.bagHandle, _npcSharedMat.bagHandle);
      bagHandle.position.set(0, -0.27, 0.012);
      shoppingBag.add(bagBody, bagHandle);
      shoppingBag.visible = false;
      armL.add(shoppingBag);

      // Pentungan satpam tidak lagi dipakai untuk patroli malam.
      const flashlight = null;

      const hit = new THREE.Mesh(_npcSharedGeo.hit, _npcSharedMat.hit);
      hit.position.y = 0.92; root.add(hit);

      const npc = {
        id: uid('npc'), name, role, room, job, gender, shirt, skin, hijab,
        activity, roomLabel, isTenant, isStaff, isThief, isGuest, mood, habit, dayOff,
        lastChoreDay: -99, choreCooldownUntil: 0,
        rentArrears: 0, rentArrearsCount: 0, rentDecisionPending: false,
        currentActivityLabel: activity === 'sweep' ? 'Menyapu 🧹' : activity === 'ride' ? 'Naik Motor 🛵' : 'Santai',
        mesh: root, hitMesh: hit, legL, legR, kneeL, kneeR, armL, armR, bodyRig, broom, eatProp, gameProp, shoppingBag, flashlight,
        luggageGroup: null,
        animPhase: Math.random() * 6.28,
        walkQueue: [],
        speed: 2.3,
        stuckTimer: 0,
        lastPos: new THREE.Vector3(),
        routineTimer: rand(4, 9),
        routineState: 'idle',
        lastBehaviorMin: -1,
        evicting: false,
        leaving: false,
        motoState: 'resident',
        motoGroup: null,
        motoMesh: null,
        motoSlotIdx: -1
      };
      hit.userData.npc = npc;
      clickables.push(hit);
      return npc;
    }

    const NPC_SHARED_MATERIALS = new Set([
      ...Object.values(MAT).filter((value) => value?.isMaterial),
      ...Object.values(_vehSharedMat).filter((value) => value?.isMaterial),
      ...Object.values(_npcSharedMat).filter((value) => value?.isMaterial)
    ]);

    function removeNpcCleanly(npc) {
      if (!npc) return;
      if (!npc.resourcesDisposed) {
        disposeOwnedSceneResources([npc.motoGroup, npc.mesh], NPC_SHARED_MATERIALS, NPC_SHARED_GEOMETRIES);
        npc.resourcesDisposed = true;
      }
      if (npc.motoGroup && npc.motoGroup.parent) npc.motoGroup.parent.remove(npc.motoGroup);
      if (npc.mesh && npc.mesh.parent) npc.mesh.parent.remove(npc.mesh);
      if (npc.hitMesh) {
        const idx = clickables.indexOf(npc.hitMesh);
        if (idx !== -1) clickables.splice(idx, 1);
        npc.hitMesh.userData.npc = null;
      }
      state.npcs = state.npcs.filter((n) => n !== npc);
      state.villagers = state.villagers.filter((n) => n !== npc);
      state.evictingNPCs = state.evictingNPCs.filter((n) => n !== npc);
      if (state.selectedNpc === npc) {
        state.selectedNpc = null;
        document.getElementById('npc-card')?.classList.add('hidden');
      }
      if (state.followNpc === npc) state.followNpc = null;
    }

    const LIGHTING_KEYS = [
      { hour: 0.0,  zenith: new THREE.Color(0x060b19), horizon: new THREE.Color(0x162238), hemiSky: new THREE.Color(0x283a5e), hemiGround: new THREE.Color(0x0f172a), sun: new THREE.Color(0x93c5fd), sunIntensity: 0.36, hemi: 0.34, night: 1.00, sunVis: 0.00, exposure: 0.96 },
      { hour: 4.5,  zenith: new THREE.Color(0x0b152c), horizon: new THREE.Color(0x273554), hemiSky: new THREE.Color(0x3a4f7a), hemiGround: new THREE.Color(0x1e293b), sun: new THREE.Color(0xa5b4fc), sunIntensity: 0.44, hemi: 0.38, night: 0.92, sunVis: 0.00, exposure: 0.98 },
      { hour: 5.4,  zenith: new THREE.Color(0x1f3564), horizon: new THREE.Color(0x8a5a6e), hemiSky: new THREE.Color(0x7c749e), hemiGround: new THREE.Color(0x33394a), sun: new THREE.Color(0xfca580), sunIntensity: 0.72, hemi: 0.50, night: 0.62, sunVis: 0.18, exposure: 1.00 },
      { hour: 6.2,  zenith: new THREE.Color(0x345e96), horizon: new THREE.Color(0xf6a470), hemiSky: new THREE.Color(0xd8c3b8), hemiGround: new THREE.Color(0x4a4d54), sun: new THREE.Color(0xffb570), sunIntensity: 1.25, hemi: 0.64, night: 0.25, sunVis: 0.62, exposure: 1.04 },
      { hour: 7.0,  zenith: new THREE.Color(0x3b6ea5), horizon: new THREE.Color(0xfdba74), hemiSky: new THREE.Color(0xf1dfc8), hemiGround: new THREE.Color(0x525a64), sun: new THREE.Color(0xffc98b), sunIntensity: 1.65, hemi: 0.74, night: 0.05, sunVis: 0.90, exposure: 1.06 },
      { hour: 8.5,  zenith: new THREE.Color(0x1f6fb2), horizon: new THREE.Color(0xcce4f7), hemiSky: new THREE.Color(0xdbeafe), hemiGround: new THREE.Color(0x4f5e6e), sun: new THREE.Color(0xfff5e0), sunIntensity: 2.15, hemi: 0.86, night: 0.00, sunVis: 1.00, exposure: 1.08 },
      { hour: 12.2, zenith: new THREE.Color(0x1a66ad), horizon: new THREE.Color(0xd2e8f8), hemiSky: new THREE.Color(0xe0f2fe), hemiGround: new THREE.Color(0x556474), sun: new THREE.Color(0xfff8e7), sunIntensity: 2.35, hemi: 0.92, night: 0.00, sunVis: 1.00, exposure: 1.08 },
      { hour: 15.2, zenith: new THREE.Color(0x286fae), horizon: new THREE.Color(0xdbe4ef), hemiSky: new THREE.Color(0xe6ecf5), hemiGround: new THREE.Color(0x525d68), sun: new THREE.Color(0xffe8c6), sunIntensity: 2.08, hemi: 0.84, night: 0.00, sunVis: 1.00, exposure: 1.07 },
      { hour: 16.6, zenith: new THREE.Color(0x39689d), horizon: new THREE.Color(0xf6c29a), hemiSky: new THREE.Color(0xf3d4bc), hemiGround: new THREE.Color(0x4f5058), sun: new THREE.Color(0xffcf99), sunIntensity: 1.72, hemi: 0.74, night: 0.06, sunVis: 0.88, exposure: 1.05 },
      { hour: 17.5, zenith: new THREE.Color(0x3a4d89), horizon: new THREE.Color(0xfb9248), hemiSky: new THREE.Color(0xdc9f8b), hemiGround: new THREE.Color(0x3f3e4d), sun: new THREE.Color(0xfb9a4b), sunIntensity: 1.25, hemi: 0.62, night: 0.28, sunVis: 0.56, exposure: 1.02 },
      { hour: 18.4, zenith: new THREE.Color(0x282766), horizon: new THREE.Color(0xcf6346), hemiSky: new THREE.Color(0x7c5c7f), hemiGround: new THREE.Color(0x292d3e), sun: new THREE.Color(0xf58453), sunIntensity: 0.78, hemi: 0.48, night: 0.60, sunVis: 0.16, exposure: 0.99 },
      { hour: 19.4, zenith: new THREE.Color(0x131d3b), horizon: new THREE.Color(0x353b5a), hemiSky: new THREE.Color(0x3e4c73), hemiGround: new THREE.Color(0x1a2235), sun: new THREE.Color(0xaabce6), sunIntensity: 0.46, hemi: 0.39, night: 0.90, sunVis: 0.00, exposure: 0.97 },
      { hour: 21.0, zenith: new THREE.Color(0x0b142b), horizon: new THREE.Color(0x1d2a45), hemiSky: new THREE.Color(0x2d4066), hemiGround: new THREE.Color(0x111a2c), sun: new THREE.Color(0x93c5fd), sunIntensity: 0.38, hemi: 0.35, night: 1.00, sunVis: 0.00, exposure: 0.96 },
      { hour: 24.0, zenith: new THREE.Color(0x060b19), horizon: new THREE.Color(0x162238), hemiSky: new THREE.Color(0x283a5e), hemiGround: new THREE.Color(0x0f172a), sun: new THREE.Color(0x93c5fd), sunIntensity: 0.36, hemi: 0.34, night: 1.00, sunVis: 0.00, exposure: 0.96 }
    ];
    const LIGHTING_COLOR_SCRATCH = {
      zenith: new THREE.Color(),
      horizon: new THREE.Color(),
      hemiSky: new THREE.Color(),
      hemiGround: new THREE.Color(),
      sun: new THREE.Color(),
      sunDir: new THREE.Vector3(),
      moonDir: new THREE.Vector3(0.32, 0.72, -0.52).normalize(),
      finalDir: new THREE.Vector3()
    };
    const _curLight = {
      initialized: false,
      zenith: new THREE.Color(0x3b6ea5),
      horizon: new THREE.Color(0xfdba74),
      hemiSky: new THREE.Color(0xf1dfc8),
      hemiGround: new THREE.Color(0x525a64),
      sun: new THREE.Color(0xffc98b),
      sunDir: new THREE.Vector3(0.8, 0.35, 0.45).normalize(),
      sunIntensity: 1.65,
      hemi: 0.74,
      night: 0.05,
      sunVis: 0.9,
      exposure: 1.06
    };

    const _nightLightWorldPosition = new THREE.Vector3();
    const _nightLightLastCamPos = new THREE.Vector3(Infinity, Infinity, Infinity);
    const _nightPointLightCandidates = [];
    const _nightPointLightCandidateScores = [];
    const _nightSpotLightCandidates = [];
    const _nightSpotLightCandidateScores = [];
    const NIGHT_POINT_LIGHT_BUDGET = 8;
    const NIGHT_SPOT_LIGHT_BUDGET = 2;
    let _nightLightsDirty = true;
    let _nightLightLastEvalMs = 0;

    function collectNightLightCandidate(light, camera) {
      if (!light) return;
      light.visible = false;
      if (!light.userData.nightEnabled) {
        return;
      }
      if (!(light.distance > 0)) {
        return;
      }
      const mw = light.matrixWorld?.elements;
      if (mw) {
        _nightLightWorldPosition.set(mw[12], mw[13], mw[14]);
      } else {
        light.getWorldPosition(_nightLightWorldPosition);
      }
      const cameraDistance = camera.position.distanceTo(_nightLightWorldPosition);
      if (cameraDistance > 78 + light.distance) return;
      const candidates = light.isSpotLight ? _nightSpotLightCandidates : _nightPointLightCandidates;
      const scores = light.isSpotLight ? _nightSpotLightCandidateScores : _nightPointLightCandidateScores;
      candidates.push(light);
      scores.push(Math.max(0, cameraDistance - light.distance) + cameraDistance * 0.001);
    }

    function selectNearestNightLights(candidates, scores, maxLights) {
      const selectedCount = Math.min(maxLights, candidates.length);
      for (let slot = 0; slot < selectedCount; slot++) {
        let bestIndex = slot;
        for (let i = slot + 1; i < candidates.length; i++) {
          if (scores[i] < scores[bestIndex]) bestIndex = i;
        }
        if (bestIndex !== slot) {
          const light = candidates[slot];
          candidates[slot] = candidates[bestIndex];
          candidates[bestIndex] = light;
          const score = scores[slot];
          scores[slot] = scores[bestIndex];
          scores[bestIndex] = score;
        }
        candidates[slot].visible = true;
      }
    }

    function updateNightLightVisibility(camera, force = false) {
      if (!camera) return;
      const nightActive = _curLight.night > 0.05;
      const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const camMovedSq = _nightLightLastCamPos.distanceToSquared(camera.position);
      if (!force && !_nightLightsDirty) {
        if (!nightActive) return;
        if (camMovedSq < 1.44 && nowMs - _nightLightLastEvalMs < 180) return;
      }
      _nightLightsDirty = false;
      _nightLightLastEvalMs = nowMs;
      _nightLightLastCamPos.copy(camera.position);
      _nightPointLightCandidates.length = 0;
      _nightPointLightCandidateScores.length = 0;
      _nightSpotLightCandidates.length = 0;
      _nightSpotLightCandidateScores.length = 0;

      for (let i = 0; i < streetLampLights.length; i++) collectNightLightCandidate(streetLampLights[i], camera);
      for (let i = 0; i < blockAreaLights.length; i++) collectNightLightCandidate(blockAreaLights[i], camera);
      for (let i = 0; i < kampungRoadLights.length; i++) collectNightLightCandidate(kampungRoadLights[i], camera);
      for (let i = 0; i < kampungHouseLights.length; i++) collectNightLightCandidate(kampungHouseLights[i], camera);
      for (let i = 0; i < state.vehicles.length; i++) collectNightLightCandidate(state.vehicles[i].headlight, camera);
      for (let i = 0; i < (state.streetVendors?.length || 0); i++) {
        const stall = state.streetVendors[i];
        if (stall.light) {
          stall.light.userData.nightEnabled = Boolean(stall.open);
          collectNightLightCandidate(stall.light, camera);
        }
      }
      const weddingStageLight = state.weddingTentMesh?.userData?.stageRefs?.stageLight;
      if (weddingStageLight) collectNightLightCandidate(weddingStageLight, camera);

      selectNearestNightLights(_nightPointLightCandidates, _nightPointLightCandidateScores, NIGHT_POINT_LIGHT_BUDGET);
      selectNearestNightLights(_nightSpotLightCandidates, _nightSpotLightCandidateScores, NIGHT_SPOT_LIGHT_BUDGET);
    }

    const OVERCAST_LIGHT_COLORS = {
      zenith: new THREE.Color(0x596a79),
      horizon: new THREE.Color(0x929da6),
      hemiSky: new THREE.Color(0x87939b),
      hemiGround: new THREE.Color(0x50585e)
    };

    function updateWeather(realDt) {
      const weather = state.weather;
      if (weather.raining) {
        if (state.gameMinutes >= weather.rainEndsAt) {
          weather.raining = false;
          weather.rainType = '';
          weather.rainStrength = 0;
          weather.rainEndsAt = 0;
          weather.nextChangeAt = state.gameMinutes + rand(MIN_DRY_WEATHER_MINUTES, MAX_DRY_WEATHER_MINUTES);
        }
      } else if (state.gameMinutes >= weather.nextChangeAt) {
        if (Math.random() < 0.72) {
          const profile = pick(RAIN_WEATHER_PROFILES);
          weather.raining = true;
          weather.rainType = profile.id;
          weather.rainStrength = profile.strength;
          weather.rainEndsAt = state.gameMinutes + rand(profile.minDuration, profile.maxDuration);
        } else {
          weather.nextChangeAt = state.gameMinutes + rand(MIN_DRY_WEATHER_MINUTES, MAX_DRY_WEATHER_MINUTES);
        }
      }

      const targetIntensity = weather.raining ? weather.rainStrength : 0;
      weather.intensity += (targetIntensity - weather.intensity) * Math.min(1, realDt * 0.8);
      if (Math.abs(targetIntensity - weather.intensity) < 0.005) weather.intensity = targetIntensity;
    }

    function updateLighting(hour = state.lightingTime, dt = 0) {
      const h = ((Number(hour) % 24) + 24) % 24;
      let lower = LIGHTING_KEYS[0];
      let upper = LIGHTING_KEYS[LIGHTING_KEYS.length - 1];
      for (let i = 1; i < LIGHTING_KEYS.length; i++) {
        if (h <= LIGHTING_KEYS[i].hour) {
          lower = LIGHTING_KEYS[i - 1];
          upper = LIGHTING_KEYS[i];
          break;
        }
      }
      const rawT = Math.max(0, Math.min(1, (h - lower.hour) / Math.max(0.001, upper.hour - lower.hour)));
      // Quintic smootherstep (C2 continuous: tidak ada lonjakan kemiringan saat ganti fase)
      const t = rawT * rawT * rawT * (rawT * (rawT * 6 - 15) + 10);
      const lerp = (a, b) => a + (b - a) * t;

      const tgtZenith = LIGHTING_COLOR_SCRATCH.zenith.copy(lower.zenith).lerp(upper.zenith, t);
      const tgtHorizon = LIGHTING_COLOR_SCRATCH.horizon.copy(lower.horizon).lerp(upper.horizon, t);
      const tgtHemiSky = LIGHTING_COLOR_SCRATCH.hemiSky.copy(lower.hemiSky).lerp(upper.hemiSky, t);
      const tgtHemiGround = LIGHTING_COLOR_SCRATCH.hemiGround.copy(lower.hemiGround).lerp(upper.hemiGround, t);
      const tgtSunColor = LIGHTING_COLOR_SCRATCH.sun.copy(lower.sun).lerp(upper.sun, t);
      const tgtNight = lerp(lower.night, upper.night);
      const rainBlend = state.weather.intensity * (1 - tgtNight * 0.55);
      tgtZenith.lerp(OVERCAST_LIGHT_COLORS.zenith, rainBlend * 0.42);
      tgtHorizon.lerp(OVERCAST_LIGHT_COLORS.horizon, rainBlend * 0.38);
      tgtHemiSky.lerp(OVERCAST_LIGHT_COLORS.hemiSky, rainBlend * 0.34);
      tgtHemiGround.lerp(OVERCAST_LIGHT_COLORS.hemiGround, rainBlend * 0.24);
      const tgtSunVis = lerp(lower.sunVis, upper.sunVis) * (1 - rainBlend * 0.65);
      const tgtSunInt = lerp(lower.sunIntensity, upper.sunIntensity) * (1 - rainBlend * 0.42);
      const tgtHemiInt = lerp(lower.hemi, upper.hemi) * (1 - rainBlend * 0.14);
      const tgtExposure = lerp(lower.exposure, upper.exposure) * (1 - rainBlend * 0.035);

      // Blend halus arah matahari siang & arah bulan malam sehingga bayangan tidak lompat di tengah malam/subuh
      const sunAngle = ((h - 6) / 12) * Math.PI;
      const dayDir = LIGHTING_COLOR_SCRATCH.sunDir.set(Math.cos(sunAngle) * 0.85, Math.max(0.10, Math.sin(sunAngle) * 0.92), 0.45).normalize();
      const moonMix = Math.min(1, Math.max(0, (tgtNight - 0.35) / 0.65));
      const moonSmooth = moonMix * moonMix * (3 - 2 * moonMix);
      const tgtDir = LIGHTING_COLOR_SCRATCH.finalDir.copy(dayDir).lerp(LIGHTING_COLOR_SCRATCH.moonDir, moonSmooth).normalize();

      // Exponential smoothing tambahan pada nilai visual agar transisi 100% bebas patah
      const damp = (!_curLight.initialized || dt <= 0) ? 1.0 : (1.0 - Math.exp(-dt * 4.2));
      _curLight.initialized = true;
      _curLight.zenith.lerp(tgtZenith, damp);
      _curLight.horizon.lerp(tgtHorizon, damp);
      _curLight.hemiSky.lerp(tgtHemiSky, damp);
      _curLight.hemiGround.lerp(tgtHemiGround, damp);
      _curLight.sun.lerp(tgtSunColor, damp);
      _curLight.sunDir.lerp(tgtDir, damp).normalize();
      _curLight.sunIntensity += (tgtSunInt - _curLight.sunIntensity) * damp;
      _curLight.hemi += (tgtHemiInt - _curLight.hemi) * damp;
      _curLight.night += (tgtNight - _curLight.night) * damp;
      _curLight.sunVis += (tgtSunVis - _curLight.sunVis) * damp;
      _curLight.exposure += (tgtExposure - _curLight.exposure) * damp;

      sunLight.position.copy(_curLight.sunDir).multiplyScalar(68);
      skyUniforms.uSunDir.value.copy(_curLight.sunDir);
      skyUniforms.uSunVis.value = _curLight.sunVis;
      skyUniforms.uNight.value = _curLight.night;
      skyUniforms.uZenith.value.copy(_curLight.zenith);
      skyUniforms.uHorizon.value.copy(_curLight.horizon);
      waterUniforms.uSkyColor.value.copy(_curLight.horizon);
      waterUniforms.uNight.value = _curLight.night;
      riverUniforms.uSkyColor.value.copy(_curLight.horizon);
      riverUniforms.uNight.value = _curLight.night;
      riceUniforms.uNight.value = _curLight.night;
      roadUniforms.uNight.value = _curLight.night;
      mountainUniforms.uNight.value = _curLight.night;
      mountainUniforms.uFogColor.value.copy(_curLight.horizon);

      sunLight.color.copy(_curLight.sun);
      sunLight.intensity = _curLight.sunIntensity;
      hemiLight.color.copy(_curLight.hemiSky);
      hemiLight.groundColor.copy(_curLight.hemiGround);
      hemiLight.intensity = _curLight.hemi;
      renderer.toneMappingExposure = _curLight.exposure;
      if (scene.environment && 'environmentIntensity' in scene) {
        scene.environmentIntensity = Math.max(0.24, Math.min(0.85, 0.78 - _curLight.night * 0.44 - rainBlend * 0.16));
      }
      if (scene.fog) scene.fog.color.copy(_curLight.horizon);

      const lampGlow = _curLight.night * 1.85;
      const winGlow = _curLight.night * 2.45;
      const porchBulbGlow = _curLight.night * 2.6;
      const porchGlowOpacity = _curLight.night * 0.48;
      const nightRamp = Math.max(0, Math.min(1, (_curLight.night - 0.08) / 0.78));
      const nightLight = nightRamp * nightRamp * (3 - 2 * nightRamp);
      const lampGlowChanged = Math.abs(lampGlow - (_curLight.lastLampGlow ?? -1)) > 0.015
        || (lampGlow <= 0.002 && (_curLight.lastLampGlow ?? 0) > 0.002)
        || (lampGlow >= 1.84 && (_curLight.lastLampGlow ?? 0) < 1.84);
      if (lampGlowChanged) {
        _curLight.lastLampGlow = lampGlow;
        for (let i = 0; i < streetLampBulbs.length; i++) streetLampBulbs[i].emissiveIntensity = lampGlow;
        for (let i = 0; i < blockLamps.length; i++) blockLamps[i].emissiveIntensity = Math.max(0.22, lampGlow * 1.15);
        for (let i = 0; i < roomLights.length; i++) roomLights[i].emissiveIntensity = Math.max(0.28, _curLight.night * 1.65);
        // Rumah kavling tidak menyalakan glow pada jendela; jalan, teras, dan kos tetap diterangi.
        for (let i = 0; i < kampungWindowMats.length; i++) kampungWindowMats[i].emissiveIntensity = 0;
        for (let i = 0; i < houseLampMats.length; i++) houseLampMats[i].emissiveIntensity = porchBulbGlow;
        for (let i = 0; i < houseGlowMats.length; i++) houseGlowMats[i].opacity = porchGlowOpacity;
        if (typeof _housePorchBulbsInst !== 'undefined' && _housePorchBulbsInst) _housePorchBulbsInst.visible = porchBulbGlow > 0.01;
        if (typeof _housePorchGlowsInst !== 'undefined' && _housePorchGlowsInst) _housePorchGlowsInst.visible = porchGlowOpacity > 0.01;
        for (let i = 0; i < state.rooms.length; i++) {
          const rm = state.rooms[i];
          if (rm.glassMat) rm.glassMat.emissiveIntensity = rm.tenant ? Math.max(0.08, winGlow * 0.42) : winGlow * 0.14;
        }
      }
      const nightLightChanged = Math.abs(nightLight - (_curLight.lastNightLight ?? -1)) > 0.015
        || (nightLight <= 0.002 && (_curLight.lastNightLight ?? 0) > 0.002)
        || (nightLight >= 0.998 && (_curLight.lastNightLight ?? 0) < 0.998);
      if (nightLightChanged) {
        _curLight.lastNightLight = nightLight;
        _nightLightsDirty = true;
        const lampInt = 125 * nightLight;
        const lampOn = lampInt > 0.05;
        for (let i = 0; i < streetLampLights.length; i++) {
          streetLampLights[i].intensity = lampInt;
          streetLampLights[i].userData.nightEnabled = lampOn;
          streetLampLights[i].visible = lampOn;
        }
        const blockInt = 58 * nightLight;
        const blockOn = blockInt > 0.05;
        for (let i = 0; i < blockAreaLights.length; i++) {
          blockAreaLights[i].intensity = blockInt;
          blockAreaLights[i].userData.nightEnabled = blockOn;
          blockAreaLights[i].visible = blockOn;
        }
        const kInt = 52 * nightLight;
        const kOn = kInt > 0.05;
        for (let i = 0; i < kampungRoadLights.length; i++) {
          kampungRoadLights[i].intensity = kInt;
          kampungRoadLights[i].userData.nightEnabled = kOn;
          kampungRoadLights[i].visible = kOn;
        }
        const hInt = 68 * nightLight;
        const hOn = hInt > 0.05;
        for (let i = 0; i < kampungHouseLights.length; i++) {
          kampungHouseLights[i].intensity = hInt;
          kampungHouseLights[i].userData.nightEnabled = hOn;
          kampungHouseLights[i].visible = hOn;
        }
        for (let i = 0; i < state.vehicles.length; i++) {
          const vehicle = state.vehicles[i];
          if (vehicle.headlight) {
            const hi = vehicle.headlight.userData.nightIntensity * nightLight;
            vehicle.headlight.intensity = hi;
            vehicle.headlight.userData.nightEnabled = hi > 0.05;
            vehicle.headlight.visible = hi > 0.05;
          }
          if (vehicle.mesh.userData.headlightMaterial) vehicle.mesh.userData.headlightMaterial.emissiveIntensity = 0.02 + 1.35 * nightLight;
        }
        for (let i = 0; i < state.kampungRiders.length; i++) {
          const lampMat = state.kampungRiders[i].mesh.userData.headlightMaterial;
          if (lampMat) lampMat.emissiveIntensity = 0.02 + 1.7 * nightLight;
        }
      }
    }

    function animateHuman(n, dt) {
      if (!n || !n.legL || !n.legR || !n.armL || !n.armR) return;
      const lerpAmt = Math.min(1, dt * 10);
      if (n.broom) n.broom.visible = (n.activity === 'sweep');
      if (n.eatProp) n.eatProp.visible = (n.activity === 'eat');
      if (n.gameProp) n.gameProp.visible = (n.activity === 'game' && !n.hideGameProp);
      if (n.shoppingBag) n.shoppingBag.visible = (n.activity === 'shop');
      if (n.activity === 'lie') {
        n.mesh.rotation.x = -Math.PI / 2;
        n.legL.rotation.x = 0.05; n.legR.rotation.x = -0.05;
        if (n.kneeL) n.kneeL.rotation.x = 0;
        if (n.kneeR) n.kneeR.rotation.x = 0;
        n.armL.rotation.x = 0.0; n.armR.rotation.x = 0.15;
        return;
      } else if (Math.abs(n.mesh.rotation.x) > 0.001) {
        n.mesh.rotation.x = 0;
      }

      if (n.activity === 'walk' || n.activity === 'jog') {
        const strideSpeed = Math.max(1.35, Math.min(4.0, Number(n.speed) || 2.0));
        const rate = 2.8 + strideSpeed * 2.1;
        const amp = Math.min(n.activity === 'jog' ? 0.72 : 0.48, strideSpeed * 0.17);
        n.animPhase += dt * rate;
        const s = Math.sin(n.animPhase) * amp;
        n.legL.rotation.x = s; n.legR.rotation.x = -s;
        if (n.kneeL) n.kneeL.rotation.x = Math.max(0, -s) * 1.15;
        if (n.kneeR) n.kneeR.rotation.x = Math.max(0, s) * 1.15;
        n.armL.rotation.x = -s * 0.8;
        n.armR.rotation.x = s * 0.8;
        if (n.bodyRig) n.bodyRig.position.y = Math.abs(Math.sin(n.animPhase * 2)) * 0.025;
      } else if (n.activity === 'angry') {
        n.animPhase += dt * 7.5;
        n.legL.rotation.x += (0 - n.legL.rotation.x) * lerpAmt;
        n.legR.rotation.x += (0 - n.legR.rotation.x) * lerpAmt;
        n.armL.rotation.x = -0.92 + Math.sin(n.animPhase) * 0.18;
        n.armR.rotation.x = -0.92 + Math.cos(n.animPhase * 1.1) * 0.18;
        if (n.bodyRig) n.bodyRig.position.y = Math.abs(Math.sin(n.animPhase * 1.5)) * 0.018;
      } else if (n.activity === 'sweep') {
        n.animPhase += dt * 5.2;
        n.legL.rotation.x += (0 - n.legL.rotation.x) * lerpAmt;
        n.legR.rotation.x += (0 - n.legR.rotation.x) * lerpAmt;
        n.armL.rotation.x += (-0.25 - n.armL.rotation.x) * lerpAmt;
        n.armR.rotation.x = -0.45 + Math.sin(n.animPhase) * 0.38;
      } else if (n.activity === 'work' || n.activity === 'work_hammer') {
        n.animPhase += dt * 8.4;
        n.legL.rotation.x += (0 - n.legL.rotation.x) * lerpAmt;
        n.legR.rotation.x += (0 - n.legR.rotation.x) * lerpAmt;
        n.armL.rotation.x += (-0.42 - n.armL.rotation.x) * lerpAmt;
        n.armR.rotation.x = -0.78 + Math.sin(n.animPhase) * 0.62;
        if (n.bodyRig) n.bodyRig.rotation.x += (0.08 - n.bodyRig.rotation.x) * lerpAmt;
      } else if (n.activity === 'eat') {
        n.animPhase += dt * 4.2;
        n.legL.rotation.x += (0 - n.legL.rotation.x) * lerpAmt;
        n.legR.rotation.x += (0 - n.legR.rotation.x) * lerpAmt;
        n.armL.rotation.x = -0.78;
        n.armR.rotation.x = -0.92 + Math.sin(n.animPhase) * 0.28;
      } else if (n.activity === 'shop') {
        n.animPhase += dt * 4.8;
        n.legL.rotation.x += (0 - n.legL.rotation.x) * lerpAmt;
        n.legR.rotation.x += (0 - n.legR.rotation.x) * lerpAmt;
        n.armL.rotation.x = -0.32 + Math.sin(n.animPhase) * 0.14;
        n.armR.rotation.x = -0.45 + Math.cos(n.animPhase * 1.1) * 0.16;
      } else if (n.activity === 'pray') {
        n.animPhase += dt * 1.6;
        const phase = (n.animPhase % 8.0) / 8.0;
        const bow = phase > 0.33 && phase < 0.58 ? Math.sin(((phase - 0.33) / 0.25) * Math.PI) * 0.55 : 0;
        n.legL.rotation.x += (0 - n.legL.rotation.x) * lerpAmt;
        n.legR.rotation.x += (0 - n.legR.rotation.x) * lerpAmt;
        n.bodyRig.rotation.x += (bow - n.bodyRig.rotation.x) * lerpAmt;
        n.armL.rotation.x += (-0.55 - n.armL.rotation.x) * lerpAmt;
        n.armR.rotation.x += (-0.55 - n.armR.rotation.x) * lerpAmt;
      } else if (n.activity === 'desk') {
        n.animPhase += dt * 5.0;
        n.legL.rotation.x += (0 - n.legL.rotation.x) * lerpAmt;
        n.legR.rotation.x += (0 - n.legR.rotation.x) * lerpAmt;
        n.bodyRig.rotation.x += (-0.08 - n.bodyRig.rotation.x) * lerpAmt;
        n.armL.rotation.x = -1.06 + Math.sin(n.animPhase) * 0.035;
        n.armR.rotation.x = -1.04 + Math.cos(n.animPhase * 1.12) * 0.035;
      } else if (n.activity === 'tv') {
        n.animPhase += dt * 1.1;
        n.legL.rotation.x += (0 - n.legL.rotation.x) * lerpAmt;
        n.legR.rotation.x += (0 - n.legR.rotation.x) * lerpAmt;
        n.bodyRig.rotation.x += (0 - n.bodyRig.rotation.x) * lerpAmt;
        n.armL.rotation.x += (-0.08 - n.armL.rotation.x) * lerpAmt;
        n.armR.rotation.x += (-0.08 - n.armR.rotation.x) * lerpAmt;
      } else if (n.activity === 'game') {
        n.animPhase += dt * 11.0;
        n.legL.rotation.x += (0 - n.legL.rotation.x) * lerpAmt;
        n.legR.rotation.x += (0 - n.legR.rotation.x) * lerpAmt;
        n.armL.rotation.x = -0.72 + Math.sin(n.animPhase) * 0.05;
        n.armR.rotation.x = -0.72 + Math.cos(n.animPhase * 1.3) * 0.06;
      } else if (n.activity === 'shower') {
        n.animPhase += dt * 5.8;
        n.legL.rotation.x += (0 - n.legL.rotation.x) * lerpAmt;
        n.legR.rotation.x += (0 - n.legR.rotation.x) * lerpAmt;
        n.armL.rotation.x = -1.6 + Math.sin(n.animPhase) * 0.22;
        n.armR.rotation.x = -1.6 + Math.cos(n.animPhase) * 0.22;
      } else if (n.activity === 'laundry') {
        n.animPhase += dt * 3.8;
        n.legL.rotation.x += (0 - n.legL.rotation.x) * lerpAmt;
        n.legR.rotation.x += (0 - n.legR.rotation.x) * lerpAmt;
        n.armL.rotation.x = -1.15 + Math.sin(n.animPhase) * 0.22;
        n.armR.rotation.x = -1.15 + Math.cos(n.animPhase) * 0.22;
      } else if (n.activity === 'cook') {
        n.animPhase += dt * 4.5;
        n.legL.rotation.x += (0 - n.legL.rotation.x) * lerpAmt;
        n.legR.rotation.x += (0 - n.legR.rotation.x) * lerpAmt;
        n.armL.rotation.x = -0.45;
        n.armR.rotation.x = -0.68 + Math.sin(n.animPhase) * 0.22;
      } else if (n.activity === 'operate_portal') {
        // Animasi satpam mengangkat / menahan / menurunkan tuas palang pintu manual
        const lift = Math.max(0, Math.min(1, state.portalCurrentAngle / 1.28));
        const swing = -0.85 - lift * 1.45;
        n.legL.rotation.x += (0 - n.legL.rotation.x) * lerpAmt;
        n.legR.rotation.x += (0 - n.legR.rotation.x) * lerpAmt;
        n.armL.rotation.x += (swing * 0.85 - n.armL.rotation.x) * lerpAmt;
        n.armR.rotation.x += (swing - n.armR.rotation.x) * lerpAmt;
      } else if (n.activity === 'chat') {
        n.animPhase += dt * 4.0;
        n.legL.rotation.x += (0 - n.legL.rotation.x) * lerpAmt;
        n.legR.rotation.x += (0 - n.legR.rotation.x) * lerpAmt;
        n.armL.rotation.x = -0.2 + Math.sin(n.animPhase) * 0.22;
        n.armR.rotation.x = -0.2 + Math.cos(n.animPhase * 1.1) * 0.22;
      } else if (n.activity === 'ride') {
        n.legL.rotation.x = -1.05; n.legR.rotation.x = -1.05;
        if (n.kneeL) n.kneeL.rotation.x = 0.8;
        if (n.kneeR) n.kneeR.rotation.x = 0.8;
        n.armL.rotation.x = -0.82; n.armR.rotation.x = -0.82;
      } else {
        n.animPhase += dt * 1.6;
        const sway = Math.sin(n.animPhase) * 0.04;
        n.legL.rotation.x += (0 - n.legL.rotation.x) * lerpAmt;
        n.legR.rotation.x += (0 - n.legR.rotation.x) * lerpAmt;
        n.armL.rotation.x += (sway - n.armL.rotation.x) * lerpAmt;
        n.armR.rotation.x += (-sway - n.armR.rotation.x) * lerpAmt;
      }
      if (n.activity !== 'walk' && n.activity !== 'jog') {
        if (n.kneeL) n.kneeL.rotation.x += (0 - n.kneeL.rotation.x) * lerpAmt;
        if (n.kneeR) n.kneeR.rotation.x += (0 - n.kneeR.rotation.x) * lerpAmt;
        if (n.bodyRig) n.bodyRig.position.y += (0 - n.bodyRig.position.y) * lerpAmt;
      }
    }

    // Rutinitas warga kampung berubah berkala dan sesekali berbelanja di usaha yang buka.
    const getKampungBusinessWalkway = createKampungBusinessWalkway({
      THREE, KAMPUNG_V_ROADS, KAMPUNG_H_ROADS, KAMPUNG_CENTER_V_ROAD, KAMPUNG_ROAD_W,
      KAMPUNG_MAP_BOUNDS, KOS_FRONTAGE_WALKWAY_Z, isInsideKosExclusion, isNpcGroundStepBlocked
    });

    function pickKampungRoadTarget() {
      const sidewalkOffset = KAMPUNG_ROAD_W / 2 + 0.6;
      if (Math.random() < 0.62) {
        const roadX = pick(KAMPUNG_V_ROADS);
        const sideOffset = roadX === -23.2 ? -sidewalkOffset : roadX === 25.2 ? sidewalkOffset : pick([-sidewalkOffset, sidewalkOffset]);
        const target = new THREE.Vector3(roadX + sideOffset, 0.08, rand(KAMPUNG_MAP_BOUNDS.minZ + 3, 11.9));
        if (isInsideKosExclusion(target, 0.38)) target.x = target.x < GANG_CENTER_X ? KOS_COMPLEX_BOUNDS.minX - 0.85 : KOS_COMPLEX_BOUNDS.maxX + 0.85;
        return target;
      }
      const roadZ = pick(KAMPUNG_H_ROADS);
      const sideOffset = roadZ - sidewalkOffset < KAMPUNG_MAP_BOUNDS.minZ ? sidewalkOffset : pick([-sidewalkOffset, sidewalkOffset]);
      const target = new THREE.Vector3(rand(KAMPUNG_MAP_BOUNDS.minX + 3, KAMPUNG_MAP_BOUNDS.maxX - 3), 0.08, roadZ + sideOffset);
      if (isInsideKosExclusion(target, 0.38)) target.z = KOS_COMPLEX_BOUNDS.minZ - 0.85;
      return target;
    }

    function pickVillagerBehavior(v) {
      const hour = (getDayMinutes(state.gameMinutes) / 60);
      const daySeed = state.day * 7 + Math.floor(state.gameMinutes) % 13;
      const shoppingHour = hour >= 6 && hour < 23;
      const openShops = shoppingHour ? state.kavlingPlots.filter((plot) =>
        plot.status === 'built' && plot.staffHired && ['warung', 'indomart', 'alfa'].includes(plot.builtType) &&
        (plot.activeCustomerSlots?.filter(Boolean).length || 0) < 5 &&
        state.simSeconds - (v.lastBusinessVisitAt?.[plot.id] ?? -Infinity) >= 240
      ) : [];
      if (openShops.length && Math.random() < 0.38) {
        const nearestShops = openShops.slice().sort((a, b) =>
          Math.hypot(a.x - v.mesh.position.x, a.z - v.mesh.position.z) - Math.hypot(b.x - v.mesh.position.x, b.z - v.mesh.position.z)
        ).slice(0, Math.min(4, openShops.length));
        const plot = pick(nearestShops);
        if (reserveBusinessCustomerSlot(plot, v)) {
          const target = getBusinessCustomerPoint(plot, v);
          const route = getKampungBusinessWalkway(v.mesh.position, target, v);
          if (route.length) {
            v.walkQueue = route;
            v.businessVisit = { plotId: plot.id, phase: 'approach', wait: 0 };
            v.activity = 'walk';
            v.role = 'Belanja Warung';
            v.speed = rand(1.8, 2.5);
            v.routineTimer = 120;
            return;
          }
          releaseBusinessCustomerSlot(v);
        }
      }
      if (v.businessVisit) releaseBusinessCustomerSlot(v);
      v.businessVisit = null;
      const targets = [
        new THREE.Vector3(PERIM_W, 0.08, rand(-30, 10)),
        new THREE.Vector3(PERIM_E, 0.08, rand(-30, 10)),
        new THREE.Vector3(rand(-22, 24), 0.04, PERIM_N),
        new THREE.Vector3(rand(-26, 8), 0.08, PERIM_S),
        new THREE.Vector3(rand(22, 34), 0.08, PERIM_S),
        new THREE.Vector3(32.5, 0.08, KOS_FRONTAGE_WALKWAY_Z),
        new THREE.Vector3(-30.5, 0.08, KOS_FRONTAGE_WALKWAY_Z),
        pickKampungRoadTarget(),
        pickKampungRoadTarget(),
        pickKampungRoadTarget()
      ];
      const tgt = targets[(daySeed + Math.floor(Math.random() * targets.length)) % targets.length];
      v.walkQueue = getKampungBusinessWalkway(v.mesh.position, tgt, v);
      if (hour >= 5.5 && hour < 8.5 && Math.random() < 0.45) {
        v.activity = 'jog'; v.role = 'Jogging Pagi'; v.speed = 3.5;
      } else if (hour >= 18.5 || hour < 5.0) {
        v.activity = Math.random() < 0.5 ? 'walk' : 'chat';
        v.role = Math.random() < 0.5 ? 'Ronda Malam' : 'Ngobrol Pos';
        v.speed = v.activity === 'chat' ? 0 : 1.9;
        if (v.activity === 'chat') v.walkQueue = [];
      } else if (Math.random() < 0.25) {
        v.activity = 'sweep'; v.role = 'Menyapu Halaman Luar'; v.speed = 0; v.routineTimer = rand(6, 12);
        v.walkQueue = [];
        return;
      } else if (Math.random() < 0.25) {
        v.activity = 'chat'; v.role = 'Ngobrol Tetangga'; v.speed = 0; v.routineTimer = rand(5, 10);
        v.walkQueue = [];
        return;
      } else {
        v.activity = 'walk'; v.role = Math.random() < 0.5 ? 'Belanja Warung' : 'Jalan Kampung'; v.speed = rand(1.8, 2.5);
      }
      if (!v.walkQueue.length && v.speed > 0) v.routineTimer = rand(4, 7);
      else v.routineTimer = rand(9, 18);
    }

    function updateVillagerBehavior(v, dt) {
      const curMin = Math.floor(state.gameMinutes);
      v.routineTimer -= dt;
      if (v.businessVisit?.phase === 'buying') {
        v.businessVisit.wait -= dt;
        v.activity = 'shop';
        animateHuman(v, dt);
        if (v.businessVisit.wait <= 0) {
          v.lastBusinessVisitAt ||= {};
          v.lastBusinessVisitAt[v.businessVisit.plotId] = state.simSeconds;
          releaseBusinessCustomerSlot(v);
          v.businessVisit = null;
          v.routineTimer = 0;
        }
        return;
      }
      if (v.walkQueue.length > 0 && v.speed > 0) {
        const tgt = v.walkQueue[0];
        const dist = Math.hypot(tgt.x - v.mesh.position.x, tgt.z - v.mesh.position.z);
        const prevTokenRegens = v.movementToken?.regenerations || 0;
        if (dist < 0.35 || moveNpcTowardPoint(v, tgt, dt, v.speed)) {
          v.walkQueue.shift();
          v.stuckTimer = 0;
        } else {
          if (isNonTenantNpc(v)) clampNonTenantOutsideKos(v.mesh.position, 0.72);
          const tokenRegenerated = (v.movementToken?.regenerations || 0) > prevTokenRegens;
          const moved = v.mesh.position.distanceTo(v.lastPos);
          const moveSpeed = moved / Math.max(dt, 0.001);
          if (tokenRegenerated || moveSpeed < Math.max(0.22, v.speed * 0.22)) {
            v.stuckTimer += dt;
            if (tokenRegenerated || v.stuckTimer > 2.2) {
              const destination = v.walkQueue[v.walkQueue.length - 1];
              const reroute = getKampungBusinessWalkway(v.mesh.position, destination, v);
              if (reroute.length) v.walkQueue = reroute;
              else { v.walkQueue = []; releaseBusinessCustomerSlot(v); v.businessVisit = null; v.routineTimer = 0; }
              v.stuckTimer = 0;
            }
          } else v.stuckTimer = 0;
          v.lastPos.copy(v.mesh.position);
        }
      }
      if (isNonTenantNpc(v)) clampNonTenantOutsideKos(v.mesh.position, 0.72);
      if (v.walkQueue.length === 0 && v.speed > 0 && v.lastBehaviorMin !== curMin && v.routineTimer > 0 && !v.businessVisit) {
        v.lastBehaviorMin = curMin;
      }
      if (v.businessVisit?.phase === 'approach' && v.walkQueue.length === 0) {
        const plot = state.kavlingPlots.find((item) => item.id === v.businessVisit.plotId);
        const hour = getDayMinutes(state.gameMinutes) / 60;
        const shopOpen = plot?.builtType === 'warung' ? hour >= 6 && hour < 22 : hour >= 6 && hour < 23;
        if (plot?.status === 'built' && plot.staffHired && shopOpen) {
          const shopName = KAVLING_UPGRADES[plot.builtType]?.name || 'Warung';
          v.businessVisit.phase = 'buying';
          v.businessVisit.wait = rand(2.2, 5.0);
          v.activity = 'shop';
          v.currentActivityLabel = `Belanja di ${shopName}`;
          v.speed = 0;
          const action = plot.builtType === 'warung' ? 'Pembelian kebutuhan warga kampung' : 'Transaksi belanja warga kampung';
          recordKavlingBusinessTransaction(plot, getKavlingBusinessTransactionAmount(plot.builtType), action);
        } else {
          releaseBusinessCustomerSlot(v);
          v.businessVisit = null;
          v.routineTimer = 0;
        }
        animateHuman(v, dt);
        return;
      }
      if (v.walkQueue.length === 0 && (v.routineTimer <= 0 || v.lastBehaviorMin !== curMin)) {
        v.lastBehaviorMin = curMin;
        pickVillagerBehavior(v);
      }
      animateHuman(v, dt);
    }

    function getPakSlametHomePosition() {
      const homePlot = state.kavlingPlots
        .filter((plot) => plot.zoneKey === 'strip_37.7' && plot.status === 'owned_npc' && !plot.mergedInto)
        .sort((a, b) => Math.hypot(a.x - 42.8, a.z - 3.6) - Math.hypot(b.x - 42.8, b.z - 3.6))[0];
      if (homePlot) return getFacilityWorldPoint(homePlot, 0, homePlot.d / 2 + 1.3, 0.08);
      return new THREE.Vector3(42.8, 0.08, 8.1);
    }

    const PAK_SLAMET_POST_POSITION = new THREE.Vector3(10.2, 0.14, 11.2);

    function updatePakSlamet(npc, dt) {
      const hour = getDayMinutes(state.gameMinutes) / 60;
      const isWorkingHours = hour >= 6 && hour < 18;
      const goingHome = !isWorkingHours;
      if (npc.slametGoingHome !== goingHome) {
        if (state.simSeconds >= (npc.slametRouteRetryAt || 0)) {
          const target = goingHome ? getPakSlametHomePosition() : PAK_SLAMET_POST_POSITION;
          const alreadyAtPost = npc.slametGoingHome === null &&
            Math.hypot(npc.mesh.position.x - PAK_SLAMET_POST_POSITION.x, npc.mesh.position.z - PAK_SLAMET_POST_POSITION.z) < 0.2;
          const route = alreadyAtPost && !goingHome
            ? []
            : getKampungBusinessWalkway(npc.mesh.position, target, npc);
          if (route.length || (alreadyAtPost && !goingHome)) {
            npc.slametGoingHome = goingHome;
            npc.mesh.visible = true;
            npc.walkQueue = route;
            npc.speed = 2.15;
            npc.slametRouteRetryAt = 0;
          } else {
            npc.slametRouteRetryAt = state.simSeconds + 1;
            return;
          }
        } else return;
      }
      if (npc.slametGoingHome !== goingHome) {
        animateHuman(npc, dt);
        return;
      }
      if (goingHome && !npc.mesh.visible) return;
      if (!goingHome && npc.mesh.visible === false) npc.mesh.visible = true;
      if (npc.walkQueue.length) {
        const target = npc.walkQueue[0];
        if (moveFacilityVisitor(npc, target, dt, npc.speed)) npc.walkQueue.shift();
        npc.activity = 'walk';
        npc.currentActivityLabel = goingHome ? 'Pulang ke rumah (18.00–06.00)' : 'Kembali bertugas di gerbang';
        animateHuman(npc, dt);
        if (npc.walkQueue.length === 0 && goingHome) {
          npc.mesh.visible = false;
          npc.currentActivityLabel = 'Di rumah sampai pukul 06.00';
        } else if (npc.walkQueue.length === 0) {
          npc.mesh.position.copy(PAK_SLAMET_POST_POSITION);
          npc.activity = 'sweep';
          npc.currentActivityLabel = 'Menyapu trotoar depan kos';
          npc.speed = 1.5;
          npc.mesh.rotation.y = Math.PI;
        }
      } else if (!goingHome) {
        npc.activity = 'sweep';
        animateHuman(npc, dt);
      }
    }

    function initNPCsAndTraffic() {
      setStatus('Menyiapkan Lalu Lintas & Warga Kampung...', 74);

      // Pak Slamet menjaga gerbang dari LUAR komplek kos (trotoar) agar tidak melanggar batas penyewa
      const slamet = createRealisticHuman({
        name: 'Pak Slamet', role: 'Penjaga Kos (Luar Gerbang)', room: 'Trotoar Depan',
        job: 'Kebersihan & Keamanan', gender: 'M', shirt: '#15803d', skin: '#d9a47c',
        activity: 'sweep', isTenant: false
      });
      slamet.isPakSlamet = true;
      slamet.slametGoingHome = null;
      slamet.mesh.position.set(10.2, 0.14, 11.2);
      scene.add(slamet.mesh);
      state.npcs.push(slamet);
      state.slametNpc = slamet;

      // Warga sekitar komplek (selalu di luar pagar kos)
      const villagerSpots = [];
      const villagerStreetBands = [-98, -73, -48, -23, 2];
      KAMPUNG_V_ROADS.forEach((roadX, roadIndex) => {
        villagerStreetBands.forEach((streetZ, bandIndex) => {
          const side = (roadIndex + bandIndex) % 2 === 0 ? -1 : 1;
          villagerSpots.push([roadX + side * 2.9, streetZ]);
        });
      });
      villagerSpots.forEach(([vx, vz], i) => {
        const isF = i % 2 === 1;
        const name = `${pick(isF ? FIRST_NAMES_F : FIRST_NAMES_M)} ${pick(LAST_NAMES)}`;
        const v = createRealisticHuman({
          name, role: 'Warga Kampung', room: 'Perumahan Luar', job: pick(JOBS),
          gender: isF ? 'F' : 'M', shirt: pick(SHIRT_COLORS), skin: pick(SKIN_TONES),
          hijab: isF && Math.random() < 0.5, activity: 'walk', isTenant: false
        });
        v.mesh.position.set(vx, 0.08, vz);
        v.lastPos.copy(v.mesh.position);
        scene.add(v.mesh);
        v.isVillager = true;
        state.villagers.push(v);
        state.npcs.push(v);
        pickVillagerBehavior(v);
      });

      // Kendaraan lalu lintas jalan raya (2 lajur, mobil & motor)
      const carColors = [0x1e3a8a, 0xdc2626, 0xf8fafc, 0x334155, 0x059669, 0xd97706];
      const variants = ['mpv', 'hatch', 'sedan', 'pickup'];
      for (let i = 0; i < 6; i++) {
        const dir = i % 2 === 0 ? 1 : -1;
        const laneZ = dir === 1 ? 18.15 : 14.95;
        const hasVideotronTrailer = i === 2;
        const mesh = hasVideotronTrailer
          ? attachMobileVideotronTrailer(new THREE.Group())
          : buildCarMesh(carColors[i % carColors.length], variants[i % variants.length]);
        mesh.position.set(-70 + i * 28, 0.02, laneZ);
        mesh.rotation.y = dir === 1 ? 0 : Math.PI;
        const headlight = i < 2 ? addVehicleHeadlight(mesh, true) : null;
        scene.add(mesh);
        state.vehicles.push({
          mesh,
          dir,
          speed: hasVideotronTrailer ? rand(4.2, 5.4) : rand(7.5, 12.5),
          isCar: true,
          headlight,
          hasVideotronTrailer,
          trafficHalfLength: hasVideotronTrailer ? 5.0 : undefined
        });
      }
      for (let i = 0; i < 4; i++) {
        const dir = i % 2 === 0 ? 1 : -1;
        const laneZ = dir === 1 ? 18.15 : 14.95;
        const moto = buildMotorcycleMesh(pick([0xdc2626, 0x0f172a, 0x0284c7, 0xf59e0b]));
        const rider = createRealisticHuman({
          name: 'Pengendara', role: 'Pengendara Jalan Raya', room: 'Jalan Raya',
          job: '-', gender: Math.random() < 0.5 ? 'M' : 'F', shirt: pick(SHIRT_COLORS),
          helmet: true, activity: 'ride', isTenant: false
        });
        rider.mesh.position.set(0, 0.34, -0.18);
        moto.add(rider.mesh);
        moto.position.set(-55 + i * 38, 0.02, laneZ);
        moto.rotation.y = dir === 1 ? Math.PI / 2 : -Math.PI / 2;
        scene.add(moto);
        state.vehicles.push({ mesh: moto, dir, speed: rand(9.0, 14.0), isCar: false, rider, headlight: null });
      }

      spawnKampungMotoRiders();
    }

    function spawnKampungMotoRiders() {
      // Jalur motor membentuk loop kampung yang tersambung ke jalan raya utama.
      state.kampungRiders = [];
      const motoPalette = [0xdc2626, 0x0f172a, 0x0284c7, 0xf59e0b, 0x16a34a, 0x7c3aed, 0x475569];
      const forwardLoop = (westX, eastX) => [
        new THREE.Vector3(westX - 0.78, 0.08, -108),
        new THREE.Vector3(westX - 0.78, 0.08, 9.4),
        new THREE.Vector3(westX - 0.78, 0.08, 18.15),
        new THREE.Vector3(eastX + 0.78, 0.08, 18.15),
        new THREE.Vector3(eastX + 0.78, 0.08, 9.4),
        new THREE.Vector3(eastX + 0.78, 0.08, -108),
        new THREE.Vector3(eastX + 0.78, 0.08, -110.18),
        new THREE.Vector3(westX - 0.78, 0.08, -110.18)
      ];
      const reverseLoop = (westX, eastX) => [
        new THREE.Vector3(eastX - 0.78, 0.08, -108),
        new THREE.Vector3(eastX - 0.78, 0.08, 9.4),
        new THREE.Vector3(eastX - 0.78, 0.08, 14.95),
        new THREE.Vector3(westX + 0.78, 0.08, 14.95),
        new THREE.Vector3(westX + 0.78, 0.08, 9.4),
        new THREE.Vector3(westX + 0.78, 0.08, -108),
        new THREE.Vector3(westX + 0.78, 0.08, -108.62),
        new THREE.Vector3(eastX - 0.78, 0.08, -108.62)
      ];

      // Sepuluh pengendara, satu per arah pada setiap loop, menjaga persimpangan tetap lancar.
      for (let i = 0; i < (KAMPUNG_V_ROADS.length - 1) * 2; i++) {
        const pairIndex = Math.floor(i / 2);
        const westX = KAMPUNG_V_ROADS[pairIndex];
        const eastX = KAMPUNG_V_ROADS[pairIndex + 1];
        const pathPoints = i % 2 === 0 ? forwardLoop(westX, eastX) : reverseLoop(westX, eastX);
        const pathIndex = Math.floor(Math.random() * pathPoints.length);
        const previous = pathPoints[(pathIndex + pathPoints.length - 1) % pathPoints.length];
        const target = pathPoints[pathIndex];
        const progress = rand(0.12, 0.88);
        const moto = buildMotorcycleMesh(pick(motoPalette));
        const rider = createRealisticHuman({
          name: pick(i % 2 ? FIRST_NAMES_F : FIRST_NAMES_M) + ' ' + pick(LAST_NAMES),
          role: 'Pengendara Motor Kampung', room: 'Jalan Kampung', job: pick(JOBS),
          gender: i % 2 ? 'F' : 'M', shirt: pick(SHIRT_COLORS),
          helmet: true, activity: 'ride', isTenant: false
        });
        rider.mesh.position.set(0, 0.34, -0.18);
        moto.add(rider.mesh);
        moto.position.set(
          previous.x + (target.x - previous.x) * progress,
          0.02,
          previous.z + (target.z - previous.z) * progress
        );
        moto.rotation.y = Math.atan2(target.x - previous.x, target.z - previous.z);
        scene.add(moto);
        state.kampungRiders.push({ mesh: moto, pathPoints, pathIndex, speed: rand(3.8, 6.2), rider });
      }
    }

    function ensureDailyMissionBoard() {
      if (!state.rooms.length) return false;
      const progression = state.progression;
      if (progression.missionDay === state.day && progression.boardVersion >= DAILY_MISSION_BOARD_VERSION && progression.missions.length >= 4) return false;
      const availableUpgradeKeys = Object.keys(UPGRADE_DEFS).filter((key) =>
        state.rooms.some((room) => !room.bankSeized && getRoomAssetLevel(room.upgrades?.[key]) < MAX_ROOM_UPGRADE_LEVEL)
      );
      const availableUpgradeCount = state.rooms.reduce((count, room) => count + (
        room.bankSeized ? 0 : Object.keys(UPGRADE_DEFS).reduce((sum, key) => (
          sum + Math.max(0, MAX_ROOM_UPGRADE_LEVEL - getRoomAssetLevel(room.upgrades?.[key]))
        ), 0)
      ), 0);
      progression.missions = createDailyMissionBoard({
        day: state.day,
        rentableRooms: getRentableRoomCount(),
        availableUpgradeKeys,
        previousMissions: progression.missions,
        hasPendingRent: state.pendingRentBills.length > 0,
        pendingRentCount: state.pendingRentBills.length,
        availableUpgradeCount,
        currentMoney: state.money,
        occupiedRooms: state.rooms.filter((room) => room.tenant && !room.bankSeized).length
      });
      progression.missionDay = state.day;
      progression.boardVersion = DAILY_MISSION_BOARD_VERSION;
      updateDailyMissionProgress({ notify: false, persist: false });
      scheduleAutoSave();
      return true;
    }

    function updateDailyMissionProgress({ notify = true, persist = true, render = true } = {}) {
      if (!state.progression.missions.length) return false;
      const previous = state.progression.missions;
      const occupiedRooms = state.rooms.filter((room) => room.tenant && !room.bankSeized).length;
      const next = updateMissionProgress(previous, { money: state.money, occupiedRooms });
      if (JSON.stringify(previous) === JSON.stringify(next)) return false;
      state.progression.missions = next;
      if (persist) scheduleAutoSave();
      if (notify && next.some((item, index) => item.completed && !previous[index]?.completed && !item.claimed)) {
        showToast('Misi selesai. Buka tombol Level di HUD untuk klaim hadiah dan XP.', 'success');
      }
      if (render && state.missionHudOpen) renderMissionHud();
      return true;
    }

    function recordDailyMissionEvent(kind, upgradeKey = null) {
      ensureDailyMissionBoard();
      const next = applyMissionEvent(state.progression.missions, { kind, upgradeKey });
      if (JSON.stringify(state.progression.missions) === JSON.stringify(next)) return false;
      state.progression.missions = next;
      updateDailyMissionProgress({ notify: false, persist: false, render: false });
      scheduleAutoSave();
      if (state.missionHudOpen) renderMissionHud();
      showToast(kind === 'collect-rent' ? 'Misi collect rutin selesai.' : 'Misi upgrade perabotan selesai.', 'success');
      return true;
    }

    function syncLevelUpRewardHud() {
      const modal = document.getElementById('level-up-modal');
      if (!modal) return false;
      const currentLevel = getPlayerLevel(state.progression.xp);
      const previousLevel = Math.max(1, Number(state.progression.rewardedLevel) || currentLevel);
      if (state.menuOpen || !state.hasSessionStarted || currentLevel <= previousLevel) {
        modal.classList.add('hidden');
        return false;
      }
      const levelReward = calculateLevelUpRewardTotal(previousLevel, currentLevel);
      const titleEl = document.getElementById('level-up-title');
      const copyEl = document.getElementById('level-up-copy');
      const subEl = document.getElementById('level-up-sub');
      const rewardEl = document.getElementById('level-up-reward');
      const unlockedSlots = getUnlockedBusinessSlots(currentLevel);
      if (titleEl) titleEl.textContent = `Naik Level ${currentLevel}!`;
      if (copyEl) copyEl.textContent = `Selamat Anda naik level ${currentLevel}, silahkan klaim hadiah dibawah ini`;
      if (subEl) {
        const rangeLabel = previousLevel + 1 === currentLevel
          ? `Hadiah level ${currentLevel}`
          : `Akumulasi hadiah level ${previousLevel + 1}–${currentLevel}`;
        subEl.textContent = `${rangeLabel} • Slot usaha terbuka: ${unlockedSlots}`;
      }
      if (rewardEl) rewardEl.textContent = `Rp ${fmtRp(levelReward)}`;
      modal.classList.remove('hidden');
      return true;
    }

    function claimLevelUpReward() {
      const currentLevel = getPlayerLevel(state.progression.xp);
      const previousLevel = Math.max(1, Number(state.progression.rewardedLevel) || currentLevel);
      if (currentLevel <= previousLevel) {
        document.getElementById('level-up-modal')?.classList.add('hidden');
        return false;
      }
      const levelReward = calculateLevelUpRewardTotal(previousLevel, currentLevel);
      state.progression.rewardedLevel = currentLevel;
      const desc = previousLevel + 1 === currentLevel
        ? `Hadiah naik level ${currentLevel}`
        : `Hadiah naik level ${previousLevel + 1}-${currentLevel}`;
      if (levelReward > 0) recordTransaction(levelReward, desc, 'income', 'mission');
      if (state.settings.audioOn) audio.cash();
      document.getElementById('level-up-modal')?.classList.add('hidden');
      showToast(`Hadiah naik level ${currentLevel} sebesar Rp ${fmtRp(levelReward)} berhasil diklaim.`, 'success');
      scheduleAutoSave();
      updateHUD();
      if (state.missionHudOpen) renderMissionHud();
      return true;
    }

    function claimDailyMission(missionId) {
      const target = state.progression.missions.find((item) => item.id === missionId);
      if (!target?.completed || target.claimed) return;
      const previousLevel = Math.max(1, Number(state.progression.rewardedLevel) || getPlayerLevel(state.progression.xp));
      target.claimed = true;
      state.progression.xp = Math.min(1_000_000_000, state.progression.xp + target.xpReward);
      recordTransaction(target.reward, `Hadiah misi: ${target.title}`, 'income', 'mission');
      const currentLevel = getPlayerLevel(state.progression.xp);
      if (currentLevel > previousLevel) {
        showToast(`Selamat Anda naik level ${currentLevel}! Silahkan klaim hadiah naik level.`, 'success');
        syncLevelUpRewardHud();
      } else {
        state.progression.rewardedLevel = Math.max(previousLevel, currentLevel);
        showToast(`Hadiah Rp ${fmtRp(target.reward)} dan ${target.xpReward} XP berhasil diklaim.`, 'success');
      }
      scheduleAutoSave();
      updateHUD();
      if (state.missionHudOpen) renderMissionHud();
    }

    function claimAllDailyMissions() {
      const claimable = state.progression.missions.filter((item) => item?.completed && !item.claimed);
      if (claimable.length === 0) return 0;
      const previousLevel = Math.max(1, Number(state.progression.rewardedLevel) || getPlayerLevel(state.progression.xp));
      let totalReward = 0;
      let totalXp = 0;
      claimable.forEach((item) => {
        item.claimed = true;
        totalReward += Math.max(0, Number(item.reward) || 0);
        totalXp += Math.max(0, Number(item.xpReward) || 0);
      });
      state.progression.xp = Math.min(1_000_000_000, state.progression.xp + totalXp);
      if (totalReward > 0) {
        recordTransaction(totalReward, `Klaim semua misi (${claimable.length} misi)`, 'income', 'mission');
      }
      const currentLevel = getPlayerLevel(state.progression.xp);
      if (currentLevel > previousLevel) {
        showToast(`Berhasil klaim ${claimable.length} misi (Rp ${fmtRp(totalReward)}, +${totalXp} XP). Selamat Anda naik level ${currentLevel}! Silahkan klaim hadiah naik level.`, 'success');
        syncLevelUpRewardHud();
      } else {
        state.progression.rewardedLevel = Math.max(previousLevel, currentLevel);
        showToast(`Berhasil klaim ${claimable.length} misi: Rp ${fmtRp(totalReward)} dan +${totalXp} XP.`, 'success');
      }
      scheduleAutoSave();
      updateHUD();
      if (state.missionHudOpen) renderMissionHud();
      return claimable.length;
    }

    function recordTransaction(amount, desc, type = 'income', category = 'opex') {
      state.money += amount;
      if (category === 'liability') {
        // Pinjaman dan pokok pelunasan mengubah kas/liabilitas, bukan laba rugi.
      } else if (amount >= 0) {
        state.totalIncome += amount;
        state.monthlyRev += amount;
        if (category === 'rev') state.monthlyTaxableRevenue += amount;
        if (category === 'work') state.monthlyWorkRev += amount;
      } else {
        state.totalExpense += Math.abs(amount);
        if (category === 'capex') state.monthlyCapex += Math.abs(amount);
        else state.monthlyOpex += Math.abs(amount);
      }
      const pnlEntry = classifyPnlTransaction(amount, desc, category);
      if (pnlEntry) state.monthlyDetails = addPnlDetailAmount(state.monthlyDetails, pnlEntry.bucket, pnlEntry.key, Math.abs(amount));
      state.transactions.unshift({ id: uid('tx'), amount, desc, type, category, time: fmtStamp() });
      if (state.transactions.length > 60) state.transactions.pop();
      state.cashHistory.push(state.money);
      if (state.cashHistory.length > 30) state.cashHistory.shift();
      updateDailyMissionProgress();
      scheduleAutoSave();
    }

    function recordLoanPayment(amount, interest, description) {
      state.money -= amount;
      const bookedInterest = Math.max(0, Math.min(amount, interest));
      const principalPaid = Math.max(0, amount - bookedInterest);
      state.totalExpense += bookedInterest;
      state.monthlyOpex += bookedInterest;
      if (bookedInterest > 0) state.monthlyDetails = addPnlDetailAmount(state.monthlyDetails, 'opex', 'bunga_pinjaman', bookedInterest);
      if (principalPaid > 0) state.monthlyDetails = addPnlDetailAmount(state.monthlyDetails, 'cashflow', 'loanPrincipalPaid', principalPaid);
      state.transactions.unshift({ id: uid('tx'), amount: -amount, desc: description, type: 'expense', category: 'liability', time: fmtStamp() });
      if (state.transactions.length > 60) state.transactions.pop();
      state.cashHistory.push(state.money);
      if (state.cashHistory.length > 30) state.cashHistory.shift();
      scheduleAutoSave();
      updateHUD();
    }

    function getActiveLoans() {
      return (state.loans?.contracts || []).filter((loan) => !loan.closed && !loan.defaulted && Number(loan.balance) > 0);
    }

    function getTotalOutstandingDebt() {
      return (state.loans?.contracts || []).reduce((sum, loan) => sum + Math.max(0, Number(loan.balance) || 0), 0);
    }

    function getRentableRoomCount() {
      return state.rooms.filter((room) => !room.bankSeized).length;
    }

    function getBankLoanAccessStatus() {
      return getBankLoanUnlockStatus({
        activeBlockCount: state.blocks.filter((block) => getBlockRoomCount(block) > 0).length,
        activeRoomCount: getRentableRoomCount()
      });
    }

    function getMonthlyDebtDue() {
      return getActiveLoans().reduce((sum, loan) => sum + Math.max(0, Number(loan.installmentAmount) || 0), 0);
    }

    function getAvailableKosCollateralValue() {
      const assetValue = state.rooms.filter((room) => !room.bankSeized).length * RAB_PER_ROOM;
      const pledged = getActiveLoans().filter((loan) => loan.provider === 'bank' && loan.secured)
        .reduce((sum, loan) => sum + Math.max(0, Number(loan.collateralValue) || 0), 0);
      return Math.max(0, assetValue - pledged);
    }

    function addLoanChatMessage(provider, text, sourceEventId = null) {
      const isBank = provider === 'bank';
      const id = isBank ? 'loan-bank-chat' : 'loan-pinjol-chat';
      const name = isBank ? 'KosBank • Kredit' : 'Dana Kilat • Pinjol';
      let chat = state.chats.find((item) => item.id === id);
      if (!chat) {
        chat = { id, contactId: id, category: 'services', name, isGroup: false, unread: 0, avatar: '', messages: [] };
        state.chats.push(chat);
      }
      addChatMessage(chat, isBank ? 'Petugas KosBank' : 'Dana Kilat', text, 'them', sourceEventId);
    }

    function buildBankSeizureMarker(room) {
      const marker = new THREE.Group();
      const cv = document.createElement('canvas');
      cv.width = 512;
      cv.height = 160;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(0, 0, 512, 160);
      ctx.strokeStyle = '#fca5a5';
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, 496, 144);
      ctx.fillStyle = '#fef2f2';
      ctx.font = 'bold 62px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DISITA BANK', 256, 78);
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 30px Inter, sans-serif';
      ctx.fillText('Tebus di KosBank', 256, 126);
      const tex = new THREE.CanvasTexture(cv);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = MAX_TEX_ANISO;
      const frontMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 });
      const sideMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.78 });
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(1.16, 0.36, 0.05),
        [sideMat, sideMat, sideMat, sideMat, frontMat, sideMat]
      );
      board.position.y = 1.24;
      marker.add(board);
      marker.position.set(room.cx, FLOOR_Y, room.doorZ + 0.14);
      return marker;
    }

    function disposeBankSeizureMarker(marker) {
      if (!marker) return;
      scene.remove(marker);
      marker.traverse?.((obj) => {
        obj.geometry?.dispose?.();
        const mats = Array.isArray(obj.material) ? obj.material : (obj.material ? [obj.material] : []);
        mats.forEach((mat) => {
          mat?.map?.dispose?.();
          mat?.dispose?.();
        });
      });
    }

    function clearRoomBankSeizure(room) {
      if (!room) return;
      if (room.bankSeizureMarker) {
        disposeBankSeizureMarker(room.bankSeizureMarker);
        room.bankSeizureMarker = null;
      }
      room.bankSeized = false;
      room.seizedValue = 0;
    }

    function markRoomAsBankSeized(room) {
      if (!room || room.bankSeized) return;
      if (room.tenant) evictTenant(room, 'karena aset kamar disita bank setelah angsuran pinjaman gagal dibayar tiga kali');
      if (room.bankSeizureMarker) disposeBankSeizureMarker(room.bankSeizureMarker);
      room.bankSeized = true;
      const marker = buildBankSeizureMarker(room);
      scene.add(marker);
      room.bankSeizureMarker = marker;
    }

    function redeemBankSeizedRoom(roomLabel) {
      const rm = state.rooms.find((room) => room.label === roomLabel);
      if (!rm || !rm.bankSeized) return false;
      const cost = Math.max(1, Number(rm.seizedValue) || RAB_PER_ROOM);
      if (state.money < cost) {
        showToast(`Saldo Kas tidak cukup untuk menebus Kamar ${rm.label}! Butuh Rp ${fmtRp(cost)}.`, 'danger');
        return false;
      }
      recordTransaction(-cost, `Tebus sitaan bank Kamar ${rm.label}`, 'expense', 'capex');
      clearRoomBankSeizure(rm);
      audio.cash();
      showToast(`🔓 Kamar ${rm.label} berhasil ditebus (-Rp ${fmtRp(cost)}). Papan segel dilepas & kamar siap disewakan lagi!`, 'success');
      updateHUD();
      const card = document.getElementById('npc-card');
      if (card && !card.classList.contains('hidden')) showNpcCard(null, rm);
      renderPhoneIfOpen(true);
      scheduleAutoSave();
      return true;
    }

    function seizeKosAssetsForLoan(loan) {
      const amountOwed = Math.max(0, Number(loan.balance) || 0);
      const rooms = state.rooms.filter((room) => !room.bankSeized)
        .sort((a, b) => Number(a.rentPrice || 0) - Number(b.rentPrice || 0));
      const plan = planLoanForeclosure(loan.provider, amountOwed, rooms.length, RAB_PER_ROOM);
      let remaining = amountOwed;
      for (const room of rooms.slice(0, plan.roomsToSeize)) {
        markRoomAsBankSeized(room);
        const recovered = Math.min(remaining, RAB_PER_ROOM);
        room.seizedValue = recovered;
        remaining -= recovered;
      }
      loan.foreclosedValue = plan.foreclosedValue;
      loan.balance = plan.remainingDebt;
      loan.defaulted = true;
      state.liabilityAssetRating = Math.max(0, state.liabilityAssetRating - (loan.provider === 'bank' ? 28 : 18));
      state.reputation = Math.max(0, +(state.reputation - (loan.provider === 'bank' ? 0.35 : 0.2)).toFixed(2));
      if (loan.provider === 'pinjol') spawnDebtCollector(loan);
      addLoanChatMessage(loan.provider, loan.provider === 'bank'
        ? `Tiga angsuran ${loan.id} belum dibayar. Bank menyita aset kamar senilai Rp ${fmtRp(loan.foreclosedValue)}. Sisa tagihan Rp ${fmtRp(loan.balance)}.`
        : `Tiga angsuran ${loan.id} terlewat. Petugas penagihan datang ke gerbang kos. Sisa tagihan Rp ${fmtRp(loan.balance)}.`,
      `loan:${loan.id}:default`);
      showToast(loan.provider === 'bank'
        ? `Bank menyita aset kos senilai Rp ${fmtRp(loan.foreclosedValue)}; rating aset turun.`
        : 'Penagih pinjol datang ke gerbang kos; rating aset turun.', 'danger');
      updateHUD();
      renderPhoneIfOpen();
      scheduleAutoSave();
    }

    function updateDebtCollector(npc, dt) {
      if (npc.walkQueue.length > 0) {
        const target = npc.walkQueue[0];
        if (Math.hypot(target.x - npc.mesh.position.x, target.z - npc.mesh.position.z) < 0.3 || moveNpcTowardPoint(npc, target, dt, npc.speed)) npc.walkQueue.shift();
        npc.activity = 'walk';
        animateHuman(npc, dt);
        return;
      }
      if (!npc.arrived) {
        npc.arrived = true;
        npc.activity = 'angry';
        npc.visitTimer = 8;
        animateHuman(npc, dt);
        return;
      }
      if (!npc.leaving && npc.visitTimer > 0) {
        npc.visitTimer -= dt;
        npc.activity = 'angry';
        animateHuman(npc, dt);
        return;
      }
      if (!npc.leaving) {
        npc.leaving = true;
        npc.walkQueue = buildExteriorWaypoints(
          npc.mesh.position,
          new THREE.Vector3(SPAWN_SIDEWALK_WEST_X, 0.08, 11.2),
          npc
        );
        return;
      }
      removeNpcCleanly(npc);
    }

    function spawnDebtCollector(loan) {
      const collector = createRealisticHuman({
        name: 'Penagih Dana Kilat', role: 'Debt Collector Pinjol', room: 'Gerbang Kos',
        job: 'Penagih', gender: 'M', shirt: '#b91c1c', skin: '#b87956', cap: true,
        capColor: 0x450a0a, activity: 'walk', isTenant: false
      });
      collector.isDebtCollector = true;
      collector.mesh.position.set(SPAWN_SIDEWALK_WEST_X, 0.08, 11.2);
      collector.walkQueue = buildExteriorWaypoints(
        collector.mesh.position,
        new THREE.Vector3(10.2, 0.08, 11.2),
        collector
      );
      collector.speed = 2.0;
      scene.add(collector.mesh);
      state.npcs.push(collector);
      addLoanChatMessage('pinjol', 'Petugas penagihan datang ke gerbang kos karena tiga angsuran belum dibayar. Rating aset dan reputasi menurun.', `loan:${loan.id}:collector-arrived`);
    }

    function processLoanDay(day) {
      if (!state.loans || state.loans.lastProcessedDay >= day) return;
      state.loans.lastProcessedDay = day;
      for (const loan of state.loans.contracts) {
        if (loan.closed || loan.defaulted || !(loan.balance > 0)) continue;
        const dueDay = Math.floor(Number(loan.nextDueDay) || day + 1);
        const daysUntilDue = dueDay - day;
        const milestones = loan.provider === 'bank' ? [7, 3, 1, 0] : [14, 7, 3, 1, 0];
        if (milestones.includes(daysUntilDue)) {
          const key = `${dueDay}:${daysUntilDue}`;
          loan.remindersSent = Array.isArray(loan.remindersSent) ? loan.remindersSent : [];
          if (!loan.remindersSent.includes(key)) {
            loan.remindersSent.push(key);
            const dueDateText = fmtDateFromGameDay(dueDay);
            addLoanChatMessage(loan.provider, daysUntilDue > 0
              ? `Pengingat ${daysUntilDue} hari: angsuran Rp ${fmtRp(loan.installmentAmount)} jatuh tempo pada ${dueDateText} (Hari ${dueDay}).`
              : `Hari ini (${dueDateText}) jatuh tempo angsuran Rp ${fmtRp(loan.installmentAmount)}. Saldo KosBank Anda Rp ${fmtRp(state.money)}.`,
            `loan:${loan.id}:reminder:${key}`);
          }
        }
        if (day < dueDay) continue;
        const installment = Math.min(Number(loan.installmentAmount) || 0, loan.balance + (loan.interestRemaining || 0));
        if (state.money >= installment) {
          let interest = 0;
          if (loan.provider === 'bank') {
            interest = Math.min(loan.balance, Math.ceil(loan.balance * loan.annualRate / 12));
          } else {
            interest = Math.min(Number(loan.interestRemaining) || 0,
              Math.ceil((Number(loan.interestRemaining) || 0) / Math.max(1, Number(loan.installmentsRemaining) || 1)));
          }
          const principalPaid = Math.min(loan.balance, Math.max(0, installment - interest));
          recordLoanPayment(installment, interest, `Angsuran ${loan.provider === 'bank' ? 'KosBank' : 'Pinjol'} ${loan.id}`);
          loan.balance = Math.max(0, loan.balance - principalPaid);
          loan.interestRemaining = Math.max(0, (Number(loan.interestRemaining) || 0) - interest);
          loan.installmentsRemaining = Math.max(0, (Number(loan.installmentsRemaining) || 1) - 1);
          loan.missedInstallments = 0;
          if (loan.balance <= 0 || loan.installmentsRemaining === 0) {
            loan.balance = 0;
            loan.closed = true;
            addLoanChatMessage(loan.provider, `Pinjaman ${loan.id} lunas. Terima kasih telah membayar tepat waktu.`, `loan:${loan.id}:closed:${dueDay}`);
          } else {
            loan.nextDueDay += Math.max(1, Number(loan.intervalDays) || 30);
            addLoanChatMessage(loan.provider, `Angsuran Rp ${fmtRp(installment)} diterima. Sisa pokok Rp ${fmtRp(loan.balance)}. Jatuh tempo berikutnya ${fmtDateFromGameDay(loan.nextDueDay)}.`, `loan:${loan.id}:payment:${dueDay}`);
          }
        } else {
          loan.missedInstallments = (Number(loan.missedInstallments) || 0) + 1;
          loan.nextDueDay += Math.max(1, Number(loan.intervalDays) || 30);
          addLoanChatMessage(loan.provider, `Angsuran gagal: saldo Rp ${fmtRp(state.money)} belum cukup. Tunggakan ${loan.missedInstallments}/3. Jatuh tempo berikutnya ${fmtDateFromGameDay(loan.nextDueDay)}.`, `loan:${loan.id}:missed:${dueDay}`);
          if (loan.missedInstallments >= 3) seizeKosAssetsForLoan(loan);
        }
      }
      updateHUD();
      renderPhoneIfOpen();
      scheduleAutoSave();
    }

    function takeBankLoan(principal, months, secured) {
      const access = getBankLoanAccessStatus();
      if (!access.unlocked) {
        showToast(`Pinjaman Bank terbuka setelah 2 blok dan 8 kamar aktif. Saat ini ${access.activeBlockCount}/2 blok, ${access.activeRoomCount}/8 kamar.`, 'warn');
        return;
      }
      const amount = Number(principal);
      const term = Number(months);
      if (!Number.isSafeInteger(amount) || amount < 10_000_000 || amount > 200_000_000 || amount % 1_000_000 !== 0 || !Number.isInteger(term) || term < 12 || term > 60) {
        showToast('Nominal atau tenor pinjaman bank tidak valid.', 'warn');
        return;
      }
      const rate = getBankAnnualRate(secured);
      const collateralValue = secured ? Math.ceil(amount * 1.25) : 0;
      if (secured && getAvailableKosCollateralValue() < collateralValue) {
        showToast(`Agunan belum cukup. Nilai agunan Kos yang tersedia Rp ${fmtRp(getAvailableKosCollateralValue())}.`, 'warn');
        return;
      }
      const installmentAmount = calculateMonthlyInstallment(amount, rate, term);
      const loan = {
        id: uid('bank'), provider: 'bank', secured: Boolean(secured), principal: amount, balance: amount,
        annualRate: rate, termCount: term, totalInterest: Math.max(0, installmentAmount * term - amount),
        interestRemaining: Math.max(0, installmentAmount * term - amount), installmentAmount,
        installmentsRemaining: term, originalInstallmentCount: term, intervalDays: DAYS_PER_MONTH,
        nextDueDay: state.day + DAYS_PER_MONTH, missedInstallments: 0, remindersSent: [],
        collateralValue, createdDay: state.day, closed: false, defaulted: false
      };
      const schedule = getLoanScheduleSummary(loan, state.day);
      const firstDueDateText = fmtDateFromGameDay(loan.nextDueDay);
      const maturityDateText = fmtShortDate(schedule.maturityMonth, schedule.maturityDayOfMonth);
      state.loans.contracts.push(loan);
      recordTransaction(amount, `Pencairan pinjaman KosBank ${loan.id} (liabilitas)`, 'loan', 'liability');
      addLoanChatMessage('bank', `Pinjaman Rp ${fmtRp(amount)} disetujui (${secured ? 'dengan agunan' : 'tanpa agunan'}). Angsuran Rp ${fmtRp(installmentAmount)}/bulan, bunga ${(rate * 100).toFixed(2)}% efektif per tahun. Pembayaran pertama jatuh tempo 30 hari setelah pencairan, pada ${firstDueDateText} (Hari ${loan.nextDueDay}). Estimasi lunas ${maturityDateText} (Bulan ke-${schedule.maturityMonth}, Hari ke-${schedule.maturityDayOfMonth}; ${schedule.remainingPayments} kali pembayaran).`, `loan:${loan.id}:created`);
      updateHUD();
      renderPhoneIfOpen();
      showToast(`Pinjaman bank cair Rp ${fmtRp(amount)}. Angsuran pertama ${firstDueDateText} (Hari ${loan.nextDueDay}).`, 'success');
    }

    function takePinjolLoan(principal, tenorDays) {
      const amount = Number(principal);
      const days = Number(tenorDays);
      if (!Number.isSafeInteger(amount) || amount < 10_000_000 || amount > 50_000_000 || amount % 1_000_000 !== 0) {
        showToast('Nominal pinjol harus Rp 10 jt sampai Rp 50 jt.', 'warn');
        return;
      }
      const terms = createPinjolTerms(amount, days);
      if (!terms) {
        showToast('Tenor pinjol harus 14 hari sampai 12 bulan.', 'warn');
        return;
      }
      const loan = {
        id: uid('pjl'), provider: 'pinjol', secured: false, principal: amount, balance: amount,
        dailyRate: terms.dailyRate, totalInterest: terms.totalInterest, interestRemaining: terms.totalInterest,
        installmentAmount: terms.installmentAmount, installmentsRemaining: terms.installmentCount,
        originalInstallmentCount: terms.installmentCount, intervalDays: terms.intervalDays,
        nextDueDay: state.day + Math.min(days, terms.intervalDays), tenorDays: days,
        missedInstallments: 0, remindersSent: [], collateralValue: 0,
        createdDay: state.day, closed: false, defaulted: false
      };
      const schedule = getLoanScheduleSummary(loan, state.day);
      const firstDueDateText = fmtDateFromGameDay(loan.nextDueDay);
      const maturityDateText = fmtShortDate(schedule.maturityMonth, schedule.maturityDayOfMonth);
      state.loans.contracts.push(loan);
      recordTransaction(amount, `Pencairan pinjol Dana Kilat ${loan.id} (liabilitas)`, 'loan', 'liability');
      addLoanChatMessage('pinjol', `Dana Kilat mencairkan Rp ${fmtRp(amount)}. Tenor ${days} hari, biaya ${((terms.dailyRate * 100)).toFixed(1)}% per hari, total biaya Rp ${fmtRp(terms.totalInterest)}. Angsuran Rp ${fmtRp(terms.installmentAmount)} pertama jatuh tempo ${firstDueDateText} (Hari ${loan.nextDueDay}). Estimasi lunas ${maturityDateText} (Bulan ke-${schedule.maturityMonth}, Hari ke-${schedule.maturityDayOfMonth}; ${schedule.remainingPayments} kali pembayaran).`, `loan:${loan.id}:created`);
      updateHUD();
      renderPhoneIfOpen();
      showToast(`Pinjol cair Rp ${fmtRp(amount)}. Jatuh tempo pertama ${firstDueDateText}. Total biaya Rp ${fmtRp(terms.totalInterest)}.`, 'success');
    }

    function getGoldMarketTrend() {
      if (state.goldMarket.price > state.goldMarket.previousPrice) return 'up';
      if (state.goldMarket.price < state.goldMarket.previousPrice) return 'down';
      return 'flat';
    }

    function renderGoldMarketChart() {
      const history = state.goldMarket.history.slice(-GOLD_MARKET_HISTORY_DAYS);
      if (history.length === 0) return '';

      const firstPoint = history[0];
      const lastPoint = history[history.length - 1];
      const minimum = Math.min(...history.map((point) => point.price));
      const maximum = Math.max(...history.map((point) => point.price));
      const priceRange = maximum - minimum;
      const linePoints = history.map((point, index) => {
        const x = history.length === 1 ? 12 + index * 256 : 12 + (index / (history.length - 1)) * 256;
        const y = priceRange === 0 ? 35 : 58 - ((point.price - minimum) / priceRange) * 46;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      });
      const linePath = history.length === 1 ? 'M 12 35 L 268 35' : `M ${linePoints.join(' L ')}`;
      const areaPath = `M 12 64 L ${linePoints.join(' L ')} L 268 64 Z`;
      const direction = lastPoint.price > firstPoint.price ? 'up'
        : lastPoint.price < firstPoint.price ? 'down' : 'flat';
      const trendStyle = direction === 'up' ? 'text-emerald-300'
        : direction === 'down' ? 'text-rose-300' : 'text-slate-300';
      const trendLabel = direction === 'up' ? '▲ Naik'
        : direction === 'down' ? '▼ Turun' : '● Stabil';
      const todayChange = history.length > 1
        ? lastPoint.price - history[history.length - 2].price
        : 0;
      const todayStyle = todayChange > 0 ? 'text-emerald-300'
        : todayChange < 0 ? 'text-rose-300' : 'text-slate-400';
      const todayLabel = todayChange > 0 ? 'Hari ini naik'
        : todayChange < 0 ? 'Hari ini turun' : 'Hari ini stabil';
      const lineColor = direction === 'down' ? '#fb7185' : '#34d399';
      const lastPointX = history.length === 1 ? '268' : linePoints[linePoints.length - 1].split(',')[0];
      const lastPointY = linePoints[linePoints.length - 1].split(',')[1];

      return `
        <div class="rounded-xl border border-white/10 bg-slate-950/60 p-2">
          <div class="mb-1 flex items-center justify-between gap-2 text-[9px] font-bold">
            <span class="text-slate-300">Grafik harga • ${history.length} hari game</span>
            <span class="${todayStyle}">${todayLabel}</span>
          </div>
          <svg viewBox="0 0 280 72" class="block h-16 w-full" role="img" aria-label="Grafik pergerakan harga emas selama ${history.length} hari game">
            <defs>
              <linearGradient id="gold-market-fill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stop-color="${lineColor}" stop-opacity=".28" />
                <stop offset="100%" stop-color="${lineColor}" stop-opacity="0" />
              </linearGradient>
            </defs>
            <path d="${areaPath}" fill="url(#gold-market-fill)" />
            <path d="${linePath}" fill="none" stroke="${lineColor}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
            <circle cx="${lastPointX}" cy="${lastPointY}" r="3.5" fill="${lineColor}" />
          </svg>
          <div class="flex items-center justify-between text-[8px] text-slate-500">
            <span>Hari ${firstPoint.day}</span>
            <span class="${trendStyle}">${trendLabel}</span>
            <span>Hari ${lastPoint.day}</span>
          </div>
        </div>`;
    }

    function updateGoldMarket(newDay) {
      const market = state.goldMarket;
      if (newDay <= 0 || market.history[market.history.length - 1]?.day >= newDay) return;

      if (newDay % GOLD_MARKET_UPDATE_INTERVAL_DAYS === 0 && newDay > market.lastUpdatedDay) {
        market.previousPrice = market.price;
        const direction = Math.random() < 0.5 ? -1 : 1;
        const change = direction * (0.01 + Math.random() * 0.04);
        market.price = Math.max(
          GOLD_MARKET_MIN_PRICE,
          Math.min(GOLD_MARKET_MAX_PRICE, Math.round((market.price * (1 + change)) / 1_000) * 1_000)
        );
        market.lastUpdatedDay = newDay;
      }
      market.history.push({ day: newDay, price: market.price });
      market.history = market.history.slice(-GOLD_MARKET_HISTORY_DAYS);
      updateHUD();
      renderPhoneIfOpen(true);
      scheduleAutoSave();
    }

    function recordGoldMarketCashMovement(amount, description) {
      state.money += amount;
      const pnlEntry = classifyPnlTransaction(amount, description, 'gold-market');
      if (pnlEntry) state.monthlyDetails = addPnlDetailAmount(state.monthlyDetails, pnlEntry.bucket, pnlEntry.key, Math.abs(amount));
      state.transactions.unshift({
        id: uid('tx'), amount, currency: 'cash', desc: description,
        type: 'transfer', category: 'gold-market', time: fmtStamp()
      });
      state.transactions.length = Math.min(state.transactions.length, 60);
      state.cashHistory.push(state.money);
      if (state.cashHistory.length > 30) state.cashHistory.shift();
      scheduleAutoSave();
    }

    function recordGoldMarketGoldMovement(amount, description) {
      state.transactions.unshift({
        id: uid('tx'), amount, currency: 'gold', desc: description,
        type: 'transfer', category: 'gold-market', time: fmtStamp()
      });
      state.transactions.length = Math.min(state.transactions.length, 60);
      scheduleAutoSave();
    }

    function tradeGold(action, rawAmount) {
      const amount = Number(rawAmount);
      const unitPrice = state.goldMarket.price;
      if (!Number.isSafeInteger(amount) || amount <= 0) {
        showToast('Masukkan jumlah Emas yang valid.', 'warn');
        return false;
      }
      const total = amount * unitPrice;
      if (!Number.isSafeInteger(total)) {
        showToast('Nilai transaksi terlalu besar.', 'warn');
        return false;
      }

      if (action === 'buy') {
        if (state.money < total) {
          showToast(`Kas KosBank tidak cukup untuk membeli ${amount} Emas.`, 'danger');
          return false;
        }
        if (!Number.isSafeInteger(state.gold + amount)) {
          showToast('Saldo Emas melewati batas transaksi.', 'warn');
          return false;
        }
        recordGoldMarketCashMovement(-total, `Beli ${amount} Emas • Rp ${fmtRp(unitPrice)}/gram`);
        state.gold += amount;
        recordGoldMarketGoldMovement(amount, `Emas dibeli • Rp ${fmtRp(total)}`);
        showToast(`🪙 Berhasil beli ${amount} Emas seharga Rp ${fmtRp(total)}.`, 'success');
      } else if (action === 'sell') {
        if (state.gold < amount) {
          showToast(`Saldo Emas tidak cukup untuk menjual ${amount} Emas.`, 'danger');
          return false;
        }
        if (!Number.isSafeInteger(state.money + total)) {
          showToast('Saldo KosBank melewati batas transaksi.', 'warn');
          return false;
        }
        recordGoldMarketCashMovement(total, `Jual ${amount} Emas • Rp ${fmtRp(unitPrice)}/gram`);
        state.gold -= amount;
        recordGoldMarketGoldMovement(-amount, `Emas dijual • Rp ${fmtRp(total)}`);
        showToast(`💰 Berhasil jual ${amount} Emas seharga Rp ${fmtRp(total)}.`, 'success');
      } else {
        showToast('Jenis transaksi Emas tidak valid.', 'warn');
        return false;
      }

      audio.cash();
      updateHUD();
      renderPhoneIfOpen();
      return true;
    }

    function grantWelcomeGoldBonus() {
      if (state.welcomeGoldGranted) return false;
      state.gold += 10;
      state.welcomeGoldGranted = true;
      recordGoldMarketGoldMovement(10, 'Bonus pemain baru');
      addGroupMessage('Sistem', '🎁 Bonus pemain baru: 10 Emas sudah masuk ke KosBank.', 'system');
      return true;
    }

    const GOLD_PRICE_RATES_PERCENT = { plot: 0.00003, facility: 0.0003 };

    function calculateGoldCost(cashCost, ratePercent) {
      return Math.max(1, Math.ceil(cashCost * ratePercent / 100));
    }

    function renderPaymentMethodSelector(scope) {
      const selected = state.paymentMethods[scope] === 'gold' ? 'gold' : 'cash';
      const pricingHint = scope === 'block'
        ? 'Tarif Emas: 10 per kamar'
        : scope === 'plot'
          ? 'Biaya Emas menyesuaikan harga kavling'
          : 'Biaya Emas menyesuaikan biaya fasilitas';
      return `
        <div class="rounded-xl bg-slate-900/70 border border-white/10 px-2.5 py-2">
          <label class="flex items-center justify-between gap-2 text-[10px]">
            <span class="font-bold text-slate-200">Metode pembayaran</span>
            <select data-payment-method="${scope}" class="game-select game-select-sm max-w-[58%] rounded-lg bg-slate-950 border border-white/15 px-2 py-1 text-[10px] font-bold text-white">
              <option value="cash" ${selected === 'cash' ? 'selected' : ''}>Kas KosBank</option>
              <option value="gold" ${selected === 'gold' ? 'selected' : ''}>Emas</option>
            </select>
          </label>
          <div class="mt-1 text-[9px] text-amber-200/80">${pricingHint}</div>
        </div>`;
    }

    function bindPaymentMethodSelector(container, scope, onChange) {
      container?.querySelectorAll(`[data-payment-method="${scope}"]`).forEach((select) => {
        select.onchange = () => {
          state.paymentMethods[scope] = select.value === 'gold' ? 'gold' : 'cash';
          onChange();
        };
      });
    }

    function formatPaymentAmount(method, cashCost, goldCost) {
      return method === 'gold' ? `${goldCost} Emas` : `Rp ${fmtRp(cashCost)}`;
    }

    function payWithCashOrGold(method, cashCost, goldCost, description, category = 'capex') {
      if (method === 'gold') {
        if (state.gold < goldCost) {
          showToast(`Emas tidak cukup! Butuh ${goldCost} Emas (saldo ${state.gold} Emas).`, 'danger');
          return false;
        }
        state.gold -= goldCost;
        state.transactions.unshift({
          id: uid('tx'), amount: -goldCost, currency: 'gold', desc: description,
          type: 'expense', category, time: fmtStamp()
        });
        if (state.transactions.length > 60) state.transactions.pop();
        scheduleAutoSave();
        return true;
      }
      if (method !== 'cash') {
        showToast('Metode pembayaran tidak valid.', 'warn');
        return false;
      }
      if (state.money < cashCost) {
        showToast(`Saldo Kas tidak cukup! Butuh Rp ${fmtRp(cashCost)}`, 'danger');
        return false;
      }
      recordTransaction(-cashCost, description, 'expense', category);
      return true;
    }

    function getSecurityStats(level = state.securityLevel, hired = state.securityHired, portalLevel = state.portalLevel) {
      const lv = Math.max(0, Math.min(3, Math.floor(Number(level) || 0)));
      const pLv = Math.max(0, Math.min(2, Math.floor(Number(portalLevel) || 0)));
      const baseTheft = [0.05, 0.25, 0.50, 0.75][lv];
      const hiredTheftBonus = hired && lv > 0 ? [0, 0.25, 0.25, 0.21][lv] : 0;
      const portalTheftBonus = pLv >= 2 ? 0.20 : pLv === 1 ? 0.10 : 0;
      const baseGuest = [0, 0.20, 0.45, 0.70][lv];
      const hiredGuestBonus = hired && lv > 0 ? 0.15 : 0;
      const portalGuestBonus = pLv * 0.08;
      const basePreman = [0, 0.15, 0.40, 0.75][lv];
      const hiredPremanBonus = hired && lv > 0 ? 0.15 : 0;
      const comfortBonus = [0, 8, 15, 22][lv] + (hired && lv > 0 ? 6 : 0) + (pLv > 0 ? 3 : 0);
      const satisfactionBonus = [0, 2, 4, 6][lv] + (hired && lv > 0 ? 3 : 0);
      const theftCompDiscount = [0, 0, 0.25, 0.40][lv];
      return {
        level: lv,
        theftBlockChance: Math.min(1, +(baseTheft + hiredTheftBonus + portalTheftBonus).toFixed(2)),
        guestBlockChance: Math.min(0.95, +(baseGuest + hiredGuestBonus + portalGuestBonus).toFixed(2)),
        premanBlockChance: Math.min(0.95, +(basePreman + hiredPremanBonus).toFixed(2)),
        comfortBonus,
        satisfactionBonus,
        theftCompDiscount
      };
    }

    function getTheftBlockChance() {
      return getSecurityStats().theftBlockChance;
    }

    function getGuestBlockChance() {
      return getSecurityStats().guestBlockChance;
    }

    function getPremanBlockChance() {
      return getSecurityStats().premanBlockChance;
    }

    function getSecurityComfortBonus() {
      return getSecurityStats().comfortBonus;
    }

    function getSecuritySatisfactionBonus() {
      return getSecurityStats().satisfactionBonus;
    }

    function getTheftCompensationAmount() {
      return Math.round(MOTOR_THEFT_COMPENSATION * (1 - getSecurityStats().theftCompDiscount));
    }

    function spawnSecurityGuard() {
      if (state.securityNpc) {
        if (!state.npcs.includes(state.securityNpc)) state.npcs.push(state.securityNpc);
        if (state.securityNpc.mesh && state.securityNpc.mesh.parent !== scene) scene.add(state.securityNpc.mesh);
        return state.securityNpc;
      }
      const guard = createRealisticHuman({
        name: pick(['Pak Hendra', 'Pak Rudi', 'Pak Joko', 'Pak Wahyu']),
        role: 'Security / Satpam',
        room: 'Pos Security',
        job: `Keamanan • Gaji Rp ${fmtRp(SECURITY_MONTHLY_SALARY)}/bln`,
        gender: 'M',
        shirt: '#1e3a8a',
        skin: '#d9a47c',
        cap: true,
        capColor: 0x0f172a,
        activity: 'idle',
        isTenant: false,
        isStaff: true
      });
      guard.speed = 2.4;
      guard.currentActivityLabel = 'Berjaga di Pos Security 🛡️';
      guard.mesh.position.set(SECURITY_GUARD_HOME.x, 0.08, SECURITY_GUARD_HOME.z);
      guard.mesh.rotation.y = Math.PI / 2;
      guard.securityRouteId = null;
      guard.securityActiveRoute = null;
      guard.securityRouteIndex = 0;
      guard.securityChaseRouteId = null;
      guard.securityChaseRoute = [];
      guard.securityChaseRouteIndex = 0;
      scene.add(guard.mesh);
      state.npcs.push(guard);
      state.securityNpc = guard;
      return guard;
    }

    function moveSecurityGuardAlongRoute(guard, route, dt, speed, routeId) {
      if (!guard || !guard.mesh || !Array.isArray(route) || route.length === 0) return true;
      const position = guard.mesh.position;
      if (guard.securityRouteId !== routeId) {
        guard.securityRouteId = routeId;
        let activeRoute = route.map((pt) => ({ x: Number(pt.x), z: Number(pt.z) }));
        // Pilih titik masuk rute cerdas sesuai posisi satpam agar tidak menembus dinding pos.
        if (routeId === 'portal-open' && position.x >= 9.05) {
          activeRoute = [activeRoute[activeRoute.length - 1]];
        } else if (routeId === 'portal-home') {
          const insidePost = position.x <= 8.85 && position.z >= 6.25 && position.z <= 8.55;
          if (insidePost && activeRoute.length > 2) {
            activeRoute = activeRoute.slice(1);
            let bestIdx = 0;
            let bestDist = Infinity;
            for (let idx = 0; idx < activeRoute.length; idx++) {
              const d = Math.hypot(activeRoute[idx].x - position.x, activeRoute[idx].z - position.z);
              if (d < bestDist) { bestDist = d; bestIdx = idx; }
            }
            activeRoute = activeRoute.slice(bestIdx);
          } else if (Math.hypot(position.x - activeRoute[0].x, position.z - activeRoute[0].z) > 2.5 && (position.x < 7.0 || position.z < 5.2)) {
            const prefix = [];
            if (position.z > BLUE_PATH_PARKING_Z - 0.5 && position.x < BLUE_PATH_TURN_X) {
              prefix.push({ x: position.x, z: BLUE_PATH_PARKING_Z }, { x: BLUE_PATH_TURN_X, z: BLUE_PATH_PARKING_Z });
            }
            if (position.x < GATE_CENTER_X - 4.0) {
              prefix.push({ x: BLUE_PATH_TURN_X, z: BLUE_PATH_BACK_Z }, { x: 9.55, z: BLUE_PATH_BACK_Z });
            }
            activeRoute = [...prefix, ...activeRoute];
          }
        }
        guard.securityActiveRoute = activeRoute;
        guard.securityRouteIndex = 0;
      }
      const activeRoute = Array.isArray(guard.securityActiveRoute) && guard.securityActiveRoute.length > 0
        ? guard.securityActiveRoute
        : route;
      const finalPoint = activeRoute[activeRoute.length - 1];
      if (Math.hypot(finalPoint.x - position.x, finalPoint.z - position.z) <= 0.24) {
        guard.securityRouteId = null;
        guard.securityActiveRoute = null;
        guard.securityRouteIndex = 0;
        return true;
      }
      while (guard.securityRouteIndex < activeRoute.length) {
        const point = activeRoute[guard.securityRouteIndex];
        if (Math.hypot(point.x - position.x, point.z - position.z) > 0.24) break;
        guard.securityRouteIndex += 1;
      }
      if (guard.securityRouteIndex >= activeRoute.length) {
        guard.securityRouteId = null;
        guard.securityActiveRoute = null;
        guard.securityRouteIndex = 0;
        return true;
      }
      const point = activeRoute[guard.securityRouteIndex];
      const prevRegens = guard.movementToken?.regenerations || 0;
      const arrived = moveFacilityVisitor(guard, new THREE.Vector3(point.x, 0.08, point.z), dt, speed);
      if (!arrived && (guard.movementToken?.regenerations || 0) > prevRegens && guard.securityRouteIndex < activeRoute.length - 1) {
        guard.securityRouteIndex += 1;
      }
      return arrived;
    }

    function updateSecurityThiefPursuit(thief, dt) {
      const guard = state.securityNpc;
      if (!state.securityHired || !guard?.mesh || !thief) return false;

      const routeId = `${thief.id}:${thief.stolenPhase}`;
      if (guard.securityChaseRouteId !== routeId) {
        const thiefRoute = (Array.isArray(thief.walkQueue) ? thief.walkQueue : [])
          .filter((point) => Number.isFinite(Number(point?.x)) && Number.isFinite(Number(point?.z)))
          .map((point) => ({ x: Number(point.x), z: Number(point.z) }));
        if (thief.stolenPhase === 'escape' && thiefRoute.length > 1) thiefRoute.pop();
        const startsAtPost = Math.hypot(
          guard.mesh.position.x - SECURITY_GUARD_HOME.x,
          guard.mesh.position.z - SECURITY_GUARD_HOME.z
        ) < 3;
        const postExitRoute = thief.stolenPhase === 'approach' && startsAtPost
          ? SECURITY_POST_EXIT_WAYPOINTS.map((point) => ({ x: point.x, z: point.z }))
          : [];
        guard.securityRouteId = null;
        guard.securityActiveRoute = null;
        guard.securityChaseRouteId = routeId;
        guard.securityChaseRoute = [...postExitRoute, ...thiefRoute];
        guard.securityChaseRouteIndex = 0;
      }

      const route = guard.securityChaseRoute;
      while (guard.securityChaseRouteIndex < route.length) {
        const point = route[guard.securityChaseRouteIndex];
        if (Math.hypot(point.x - guard.mesh.position.x, point.z - guard.mesh.position.z) > 0.3) break;
        guard.securityChaseRouteIndex += 1;
      }
      const prevRegens = guard.movementToken?.regenerations || 0;
      if (guard.securityChaseRouteIndex < route.length) {
        const point = route[guard.securityChaseRouteIndex];
        const chaseSpeed = state.securityLevel >= 3 ? (thief.stolenPhase === 'escape' ? 5.6 : 5.2) : (thief.stolenPhase === 'escape' ? 5.0 : 4.6);
        moveFacilityVisitor(guard, new THREE.Vector3(point.x, 0.08, point.z), dt, chaseSpeed);
        if ((guard.movementToken?.regenerations || 0) > prevRegens && guard.securityChaseRouteIndex < route.length - 1) {
          guard.securityChaseRouteIndex += 1;
        }
      } else if (!thief.motoGroup && thief.mesh?.position) {
        const dx = thief.mesh.position.x - guard.mesh.position.x;
        const dz = thief.mesh.position.z - guard.mesh.position.z;
        if (Math.hypot(dx, dz) > 0.65) {
          moveFacilityVisitor(guard, new THREE.Vector3(thief.mesh.position.x, 0.08, thief.mesh.position.z), dt, 4.6);
        }
      }

      guard.activity = 'jog';
      guard.currentActivityLabel = 'Mengejar maling';
      animateHuman(guard, dt);
      return true;
    }

    function openSecurityCard() {
      closeAllSideCards();
      document.getElementById('security-card')?.classList.remove('hidden');
      renderSecurityCard();
      syncHudSafeBounds();
    }

    function renderSecurityCard() {
      const body = document.getElementById('security-card-body');
      if (!body) return;
      const nextPost = SECURITY_POST_UPGRADES[state.securityLevel];
      const currentName = state.securityLevel === 0
        ? 'Belum Jadi (Fondasi)'
        : SECURITY_POST_UPGRADES[state.securityLevel - 1].name;
      const nextPortal = PORTAL_UPGRADES.find((p) => p.level === state.portalLevel + 1);
      const portalName = state.portalLevel === 0 ? 'Tanpa Portal' : PORTAL_UPGRADES[state.portalLevel - 1].name;
      const nextPostGold = nextPost ? calculateGoldCost(nextPost.cost, GOLD_PRICE_RATES_PERCENT.facility) : 0;
      const nextPortalGold = nextPortal ? calculateGoldCost(nextPortal.cost, GOLD_PRICE_RATES_PERCENT.facility) : 0;
      const currentStats = getSecurityStats();
      const nextStats = nextPost ? getSecurityStats(state.securityLevel + 1) : null;
      const pct = (value) => `${Math.round(value * 100)}%`;
      const theftProtection = currentStats.theftBlockChance >= 0.9 ? 'Maksimal' : currentStats.theftBlockChance >= 0.5 ? 'Tinggi' : currentStats.theftBlockChance >= 0.25 ? 'Sedang' : 'Dasar';
      const guestProtection = currentStats.guestBlockChance >= 0.65 ? 'Ketat' : currentStats.guestBlockChance >= 0.35 ? 'Aktif' : 'Standar';
      const guardStatusText = !state.securityHired
        ? 'Belum ada petugas'
        : state.activeThief
          ? 'Mengejar maling!'
          : state.portalLevel >= 2
            ? 'Memantau portal otomatis & CCTV'
            : state.portalManualForceOpen
              ? 'Portal manual terbuka'
              : 'Berjaga di Pos Security';

      body.innerHTML = `
        <div class="rounded-xl bg-slate-900/75 border border-white/10 p-2.5 space-y-1">
          <div class="flex justify-between gap-2"><span class="text-slate-400">Pos Security (${state.securityLevel}/3)</span><span class="font-extrabold text-emerald-300">${currentName}</span></div>
          <div class="flex justify-between gap-2"><span class="text-slate-400">Petugas Security</span><span class="font-bold ${state.securityHired ? 'text-sky-300' : 'text-rose-300'}">${state.securityHired ? `${state.securityNpc?.name || 'Aktif'} ✓` : 'Belum Di-hire'}</span></div>
          <div class="flex justify-between gap-2"><span class="text-slate-400">Status Tugas</span><span class="font-bold ${state.activeThief ? 'text-amber-300' : 'text-slate-200'} text-right">${guardStatusText}</span></div>
          <div class="flex justify-between gap-2"><span class="text-slate-400">Portal Masuk</span><span class="font-bold text-amber-200">${portalName}</span></div>
          <div class="border-t border-white/10 pt-1.5 mt-1 grid grid-cols-2 gap-x-2 gap-y-1 text-[10px]">
            <span class="text-slate-300">Blokir maling: <b class="text-emerald-300">${pct(currentStats.theftBlockChance)}</b> (${theftProtection})</span>
            <span class="text-slate-300">Tolak tamu: <b class="text-sky-300">${pct(currentStats.guestBlockChance)}</b> (${guestProtection})</span>
            <span class="text-slate-300">Tangkal preman: <b class="text-amber-200">${pct(currentStats.premanBlockChance)}</b></span>
            <span class="text-slate-300">Kenyamanan: <b class="text-cyan-200">+${currentStats.comfortBonus}</b> • Kepuasan <b class="text-emerald-200">+${currentStats.satisfactionBonus}%</b></span>
          </div>
          ${currentStats.theftCompDiscount > 0 ? `<div class="text-[9.5px] text-sky-200">Perlindungan bukti CCTV: klaim kehilangan motor <b>-${pct(currentStats.theftCompDiscount)}</b> (Rp ${fmtRp(getTheftCompensationAmount())}).</div>` : ''}
          <div class="text-[9.5px] text-slate-400">Kasus motor hilang: <b>${state.theftCount}</b> • Digagalkan: <b>${state.theftPreventedCount}</b></div>
        </div>
        ${renderPaymentMethodSelector('facility')}

        ${nextPost ? `
          <div class="rounded-xl bg-emerald-950/40 border border-emerald-400/25 p-2.5 space-y-1.5">
            <div class="font-extrabold text-white">🏗️ ${state.securityLevel === 0 ? 'Bangun' : 'Upgrade'} Pos: ${nextPost.name}</div>
            <div class="text-[10px] text-slate-300 leading-snug">${nextPost.desc}</div>
            <div class="rounded-lg bg-slate-950/60 px-2 py-1.5 text-[9.5px] text-emerald-100 grid grid-cols-2 gap-1">
              <span>Maling: <b>${pct(currentStats.theftBlockChance)} → ${pct(nextStats.theftBlockChance)}</b></span>
              <span>Tamu: <b>${pct(currentStats.guestBlockChance)} → ${pct(nextStats.guestBlockChance)}</b></span>
              <span>Preman: <b>${pct(currentStats.premanBlockChance)} → ${pct(nextStats.premanBlockChance)}</b></span>
              <span>Nyaman: <b>+${currentStats.comfortBonus} → +${nextStats.comfortBonus}</b></span>
            </div>
            <div class="font-bold text-amber-300 tabular-nums">Biaya: ${formatPaymentAmount(state.paymentMethods.facility, nextPost.cost, nextPostGold)}</div>
            <button id="security-upgrade-btn" class="game-btn w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold">
              ${state.securityLevel === 0 ? 'Bangun Pos Security' : 'Upgrade Pos Security'}
            </button>
          </div>
        ` : '<div class="rounded-xl bg-emerald-950/40 border border-emerald-400/30 p-2 text-center font-extrabold text-emerald-300">✓ Pos Security level maksimum (CCTV + Sirine Aktif)</div>'}

        <div class="rounded-xl bg-slate-800/80 border border-white/10 p-2.5 space-y-1.5">
          <div class="font-extrabold text-white">👮 Rekrut / Hire Security</div>
          ${state.securityLevel === 0
            ? `<div class="text-[10px] text-amber-200">Bangun Pos Security terlebih dahulu untuk merekrut satpam.</div>`
            : state.securityHired
              ? `<div class="text-[10px] text-emerald-300"><b>${state.securityNpc?.name || 'Satpam'}</b> bertugas di Pos Security (Gaji Rp ${fmtRp(SECURITY_MONTHLY_SALARY)}/bln).</div>
                 <button id="security-follow-btn" class="game-btn w-full py-1.5 rounded-xl bg-sky-500/25 hover:bg-sky-500/40 border border-sky-400/40 text-sky-200 font-bold text-[10px]">🎥 Lokasi &amp; Ikuti Security</button>`
              : `<div class="text-[10px] text-slate-300">Biaya rekrut &amp; seragam: <b class="text-amber-300">Rp ${fmtRp(SECURITY_HIRE_COST)}</b><br/>Gaji rutin: Rp ${fmtRp(SECURITY_MONTHLY_SALARY)}/bulan</div>
                 <button id="security-hire-btn" class="game-btn w-full py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold">Hire Security</button>`}
        </div>

        <div class="rounded-xl bg-slate-800/80 border border-white/10 p-2.5 space-y-1.5">
          <div class="font-extrabold text-white">🚧 Upgrade Portal Masuk</div>
          ${state.securityLevel === 0
            ? `<div class="text-[10px] text-amber-200">Bangun Pos Security terlebih dahulu untuk memasang portal gerbang.</div>`
            : state.portalLevel === 1 && !state.securityHired
              ? `<div class="text-[10px] text-amber-200"><b>Portal 1 (Manual)</b> aktif — belum ada satpam! Buka/tutup manual di sini, atau <b>Hire Security</b> agar dibukakan otomatis oleh satpam sebelum penyewa tiba.</div>
                 <button id="portal-manual-toggle-btn" class="game-btn w-full py-2 rounded-xl ${state.portalManualForceOpen ? 'bg-rose-500 hover:bg-rose-400 text-white' : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'} font-extrabold">${state.portalManualForceOpen ? 'Tutup Portal Manual' : 'Buka Portal Manual'}</button>
                 <div class="border-t border-white/10 pt-1.5 text-[10px] text-slate-300"><b>${nextPortal.name}</b> — ${nextPortal.desc}</div>
                 <div class="font-bold text-amber-300 tabular-nums">Biaya: ${formatPaymentAmount(state.paymentMethods.facility, nextPortal.cost, nextPortalGold)}</div>
                 <button id="portal-upgrade-btn" class="game-btn w-full py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold">Pasang ${nextPortal.name}</button>`
              : nextPortal
                ? `<div class="text-[10px] text-slate-300"><b>${nextPortal.name}</b> — ${nextPortal.desc}</div>
                   <div class="font-bold text-amber-300 tabular-nums">Biaya: ${formatPaymentAmount(state.paymentMethods.facility, nextPortal.cost, nextPortalGold)}</div>
                   <button id="portal-upgrade-btn" class="game-btn w-full py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold">Pasang ${nextPortal.name}</button>`
                : `<div class="text-[10px] text-emerald-300 font-bold">✓ Portal 2 (Otomatis RFID) sudah aktif!</div>`}
        </div>
      `;
      bindPaymentMethodSelector(body, 'facility', renderSecurityCard);
      document.getElementById('security-upgrade-btn')?.addEventListener('click', buySecurityPostUpgrade);
      document.getElementById('security-hire-btn')?.addEventListener('click', hireSecurityGuard);
      document.getElementById('security-follow-btn')?.addEventListener('click', () => {
        if (!state.securityNpc) return;
        state.followNpc = state.securityNpc;
        if (window.innerWidth < 820) document.getElementById('security-card')?.classList.add('hidden');
        showToast(`🎥 Mengikuti ${state.securityNpc.name} (${state.securityNpc.currentActivityLabel || 'Pos Security'})`, 'info');
      });
      document.getElementById('portal-upgrade-btn')?.addEventListener('click', upgradePortalGate);
      document.getElementById('portal-manual-toggle-btn')?.addEventListener('click', toggleManualPortal);
    }

    function buySecurityPostUpgrade() {
      const upgrade = SECURITY_POST_UPGRADES[state.securityLevel];
      if (!upgrade) return;
      const goldCost = calculateGoldCost(upgrade.cost, GOLD_PRICE_RATES_PERCENT.facility);
      if (!payWithCashOrGold(state.paymentMethods.facility, upgrade.cost, goldCost, `${state.securityLevel === 0 ? 'Bangun' : 'Upgrade'} Pos Security: ${upgrade.name}`)) return;
      state.securityLevel += 1;
      state.reputation = Math.min(5.0, +(state.reputation + (Number(upgrade.repBonus) || 0.1)).toFixed(2));
      if (upgrade.satBonus) {
        state.rooms.forEach((room) => [room.tenant, room.coTenant].filter(Boolean).forEach((tenant) => {
          tenant.satisfaction = Math.min(100, (Number(tenant.satisfaction) || 88) + upgrade.satBonus);
        }));
      }
      renderSecurityPost();
      cacheNpcEnvironmentCollisionBoxes();
      const stats = getSecurityStats();
      audio.cash();
      if (state.securityLevel === 1) generateApplicant(1.0);
      if (state.securityLevel === 1) {
        addGroupMessage('Sistem', `🛡️ Pos Security Level 1 (${upgrade.name}) selesai! Blokir maling ${Math.round(stats.theftBlockChance * 100)}%, Pencari Kos & Promosi terbuka. Segera Hire Security & pasang Portal.`, 'system');
        showToast('🛡️ Pos Security selesai dibangun! Pencari Kos, Hire Security & Portal kini terbuka.', 'success');
      } else {
        addSecurityReportMessage(
          state.securityNpc?.name || 'Pos Security',
          `Pos Security naik ke Level ${state.securityLevel} (${upgrade.name}). Blokir maling ${Math.round(stats.theftBlockChance * 100)}%, tolak tamu liar ${Math.round(stats.guestBlockChance * 100)}%, tangkal preman ${Math.round(stats.premanBlockChance * 100)}%.`,
          `security-upgrade:lv${state.securityLevel}`
        );
        showToast(`🛡️ Pos Security Lv ${state.securityLevel} (${upgrade.name}): blokir maling ${Math.round(stats.theftBlockChance * 100)}%, rating +${upgrade.repBonus.toFixed(2)}!`, 'success');
      }
      updateHUD();
      updateRoomLabels();
      renderSecurityCard();
      scheduleAutoSave();
    }

    function hireSecurityGuard() {
      if (state.securityLevel === 0) {
        showToast('Bangun Pos Security terlebih dahulu!', 'warn');
        return;
      }
      if (state.securityHired) return;
      if (state.money < SECURITY_HIRE_COST) {
        showToast(`Saldo kurang! Butuh Rp ${fmtRp(SECURITY_HIRE_COST)}`, 'danger');
        return;
      }
      recordTransaction(-SECURITY_HIRE_COST, `Rekrut Security Kos (${fmtRp(SECURITY_MONTHLY_SALARY)}/bln)`, 'expense', 'opex');
      state.securityHired = true;
      const guard = spawnSecurityGuard();
      state.reputation = Math.min(5.0, +(state.reputation + 0.12).toFixed(2));
      audio.cash();
      addGroupMessage('Sistem', `👮 ${guard.name} resmi bertugas sebagai Security Kos! Keamanan motor & gerbang meningkat pesat.`, 'system');
      showToast(`👮 Berhasil hire ${guard.name} di Pos Security!`, 'success');
      updateHUD();
      renderSecurityCard();
    }

    function upgradePortalGate() {
      if (state.securityLevel === 0) {
        showToast('Bangun Pos Security terlebih dahulu sebelum memasang portal!', 'warn');
        return;
      }
      const next = PORTAL_UPGRADES.find((p) => p.level === state.portalLevel + 1);
      if (!next) return;
      const goldCost = calculateGoldCost(next.cost, GOLD_PRICE_RATES_PERCENT.facility);
      if (!payWithCashOrGold(state.paymentMethods.facility, next.cost, goldCost, `Upgrade Gerbang: ${next.name}`)) return;
      state.portalLevel = next.level;
      renderPortalGate();
      state.reputation = Math.min(5.0, +(state.reputation + (next.level === 2 ? 0.15 : 0.06)).toFixed(2));
      audio.build();
      addGroupMessage('Sistem', `🚧 ${next.name} resmi terpasang di gerbang utama Kos Sejahtera!`, 'system');
      showToast(`🚧 ${next.name} aktif di gerbang masuk!`, 'success');
      updateHUD();
      renderSecurityCard();
    }

    function toggleManualPortal() {
      if (state.portalLevel !== 1) return;
      state.portalManualForceOpen = !state.portalManualForceOpen;
      state.portalOpenTarget = state.portalManualForceOpen ? 1.28 : 0;
      audio.tone(state.portalManualForceOpen ? 520 : 320, 0.12, 'triangle', 0.06);
      showToast(state.portalManualForceOpen ? '🚧 Portal manual dibuka!' : '🚧 Portal manual ditutup.', 'info');
      renderSecurityCard();
    }

    function updatePortalAndSecurity(dt) {
      if (state.securityHired && state.securityLevel > 0 && !state.securityNpc) {
        spawnSecurityGuard();
      }
      if (state.portalLevel <= 0 && !state.securityNpc) return;
      // Deteksi jauh lebih awal agar portal SUDAH terbuka sebelum penyewa/tamu tiba di depan palang!
      let wantOpen = false;
      let waitingAtClosedManual = false;
      let foodCourierLeavingThroughManualPortal = false;
      for (let i = 0; i < state.npcs.length; i++) {
        const n = state.npcs[i];
        if (n.isThief) continue;
        if (!(n.isTenant || n.isGuest || n.isFoodCourier || n.evicting || n.leaving)) continue;
        const pos = n.motoGroup ? n.motoGroup.position : n.mesh.position;
        const crossing = pathWillCrossPortal(n, pos);
        if (n.isFoodCourier && n.deliveryPhase === 'leaving' && crossing) {
          foodCourierLeavingThroughManualPortal = true;
        }
        const approachingFromRoad = crossing && pos.z >= 9.0 && pos.z <= 20.5 && pos.x >= -14.0 && pos.x <= 22.0;
        const approachingFromInside = crossing && pos.z >= 0.5 && pos.z <= 10.5 && Math.abs(pos.x - GATE_CENTER_X) <= 18.0;
        const nearGateThreshold = Math.abs(pos.x - GATE_CENTER_X) < 6.0 && pos.z > 6.5 && pos.z < 13.8;
        if (approachingFromRoad || approachingFromInside || nearGateThreshold) {
          wantOpen = true;
          if (state.portalLevel === 1 && !state.securityHired && !state.portalManualForceOpen && nearGateThreshold) {
            waitingAtClosedManual = true;
          }
        }
      }
      const truckPickup = state.randomEvents?.trashPickup;
      if (state.trashTruckMesh && (truckPickup?.status === 'arriving' || truckPickup?.status === 'leaving')) {
        const tp = state.trashTruckMesh.position;
        if (Math.abs(tp.x - GATE_CENTER_X) < 6.0 && tp.z > 4.5 && tp.z < 19.5) {
          wantOpen = true;
          foodCourierLeavingThroughManualPortal = true;
        }
      }

      const securityChasing = Boolean(state.securityHired && state.securityNpc?.mesh && state.activeThief);
      if (!securityChasing && state.securityNpc?.securityChaseRouteId) {
        state.securityNpc.securityChaseRouteId = null;
        state.securityNpc.securityChaseRoute = [];
        state.securityNpc.securityChaseRouteIndex = 0;
      }
      if (securityChasing) {
        setSecurityPostDoorOpen(true);
        if (state.portalLevel === 1) {
          state.portalOpenTarget = 1.28;
        } else if (state.portalLevel >= 2) {
          state.portalOpenTarget = 1.35;
        }
        updateSecurityThiefPursuit(state.activeThief, dt);
      }

      const premanAtGate = Boolean(
        !securityChasing
        && state.securityHired
        && state.securityNpc?.mesh
        && state.npcs.some((n) => n.isPreman && ['waiting', 'confronting', 'retaliating'].includes(n.premanPhase))
      );
      if (premanAtGate) {
        const guardPos = state.securityNpc.mesh.position;
        const standX = 10.65, standZ = 8.92;
        const standRoute = [...SECURITY_POST_EXIT_WAYPOINTS, { x: standX, z: standZ }];
        setSecurityPostDoorOpen(true);
        if (Math.hypot(standX - guardPos.x, standZ - guardPos.z) > 0.45) {
          moveSecurityGuardAlongRoute(state.securityNpc, standRoute, dt, 3.8, 'portal-open');
          state.securityNpc.activity = 'walk';
          state.securityNpc.currentActivityLabel = 'Menghadang Preman di Gerbang 🛡️';
        } else {
          state.securityNpc.mesh.rotation.y = Math.atan2(GATE_CENTER_X - guardPos.x, 11.4 - guardPos.z);
          state.securityNpc.activity = 'angry';
          state.securityNpc.currentActivityLabel = 'Menghadang Preman di Gerbang 🛡️';
        }
        animateHuman(state.securityNpc, dt);
      }

      if (securityChasing || premanAtGate) {
        // Satpam mengikuti rute maling atau menghadang preman di depan gerbang.
      } else if (state.portalLevel === 1) {
        // Portal 1 Manual: ada mekanisme nyata satpam berjalan ke tuas, mengangkat & menahan palang, lalu menurunkan kembali
        if (state.securityHired && state.securityNpc?.mesh) {
          const guardPos = state.securityNpc.mesh.position;
          const leverX = 10.65, leverZ = 8.92;
          const leverRoute = [...SECURITY_POST_EXIT_WAYPOINTS, { x: leverX, z: leverZ }];
          const distToLever = Math.hypot(leverX - guardPos.x, leverZ - guardPos.z);

          if (wantOpen) {
            state.portalManualForceOpen = false;
            state.portalManualTimer = 2.8;
            setSecurityPostDoorOpen(true);
            if (distToLever > 0.34) {
              moveSecurityGuardAlongRoute(state.securityNpc, leverRoute, dt, 4.2, 'portal-open');
              state.securityNpc.activity = 'walk';
              state.securityNpc.currentActivityLabel = 'Bergegas Membuka Portal 🚧';
              // Mulai angkat sedikit lebih awal saat satpam sudah hampir menyentuh tuas agar tidak terlambat
              if (distToLever < 1.25) state.portalOpenTarget = 1.28;
            } else {
              state.securityNpc.mesh.rotation.y = Math.PI * 0.5;
              state.securityNpc.activity = 'operate_portal';
              state.portalOpenTarget = 1.28;
              state.securityNpc.currentActivityLabel = 'Membuka Portal Manual 🚧';
            }
          } else if (state.portalManualTimer > 0) {
            state.portalManualTimer = Math.max(0, state.portalManualTimer - dt);
            state.portalOpenTarget = 1.28;
            setSecurityPostDoorOpen(true);
            if (distToLever <= 1.25) {
              state.securityNpc.mesh.rotation.y = Math.PI * 0.5;
              state.securityNpc.activity = 'operate_portal';
              state.securityNpc.currentActivityLabel = 'Menahan Portal Terbuka 🚧';
            } else {
              moveSecurityGuardAlongRoute(state.securityNpc, leverRoute, dt, 4.2, 'portal-open');
              state.securityNpc.activity = 'walk';
              state.securityNpc.currentActivityLabel = 'Bergegas Membuka Portal 🚧';
            }
          } else if (state.portalCurrentAngle > 0.16) {
            // Satpam menurunkan palang manual terlebih dahulu sampai menutup rapat
            state.portalOpenTarget = 0;
            setSecurityPostDoorOpen(true);
            if (distToLever <= 1.25) {
              state.securityNpc.mesh.rotation.y = Math.PI * 0.5;
              state.securityNpc.activity = 'operate_portal';
              state.securityNpc.currentActivityLabel = 'Menutup Portal Manual 🚧';
            } else {
              const returnedToPost = moveSecurityGuardAlongRoute(
                state.securityNpc, SECURITY_POST_RETURN_WAYPOINTS, dt, 2.2, 'portal-home'
              );
              state.securityNpc.activity = returnedToPost ? 'idle' : 'walk';
              state.securityNpc.currentActivityLabel = returnedToPost ? 'Berjaga di Pos Security 🛡️' : 'Kembali ke Pos Security 🛡️';
            }
          } else {
            state.portalOpenTarget = 0;
            const returnedToPost = moveSecurityGuardAlongRoute(
              state.securityNpc, SECURITY_POST_RETURN_WAYPOINTS, dt, 2.2, 'portal-home'
            );
            if (!returnedToPost) {
              setSecurityPostDoorOpen(true);
              state.securityNpc.activity = 'walk';
              state.securityNpc.currentActivityLabel = 'Kembali ke Pos Security 🛡️';
            } else {
              setSecurityPostDoorOpen(false);
              state.securityNpc.activity = 'idle';
              state.securityNpc.mesh.rotation.y = Math.PI / 2;
              state.securityNpc.currentActivityLabel = 'Berjaga di Pos Security 🛡️';
            }
          }
          animateHuman(state.securityNpc, dt);
        } else {
          // Portal manual tanpa satpam: dikontrol manual oleh juragan dari panel Pos Security
          // Ojol yang sudah selesai mengantar membuka palang untuk dirinya saat keluar,
          // supaya tidak tertinggal atau menumpuk ketika tidak ada satpam yang di-hire.
          state.portalOpenTarget = state.portalManualForceOpen || foodCourierLeavingThroughManualPortal ? 1.28 : 0;
          if (waitingAtClosedManual && !foodCourierLeavingThroughManualPortal && state.simSeconds >= (state.portalWaitToastAt || 0)) {
            state.portalWaitToastAt = state.simSeconds + 18;
            showToast('🚧 Ada penyewa menunggu di Portal Manual! Buka di Pos Security atau Hire Security.', 'warn');
            audio.wa();
          }
        }
      } else if (state.portalLevel >= 2) {
        // Portal 2 Otomatis: cepat & presisi dengan LED merah/hijau sejak jauh sebelum penyewa tiba
        state.portalOpenTarget = wantOpen ? 1.35 : 0;
        if (state.securityNpc?.mesh) {
          const returnedToPost = moveSecurityGuardAlongRoute(
            state.securityNpc, SECURITY_POST_RETURN_WAYPOINTS, dt, 2.1, 'portal-home'
          );
          if (!returnedToPost) {
            setSecurityPostDoorOpen(true);
            state.securityNpc.activity = 'walk';
          } else {
            setSecurityPostDoorOpen(false);
            state.securityNpc.activity = 'idle';
            state.securityNpc.mesh.rotation.y = Math.PI / 2;
            state.securityNpc.currentActivityLabel = 'Memantau Portal Otomatis & CCTV 📹';
          }
          animateHuman(state.securityNpc, dt);
        }
      } else if (state.securityNpc?.mesh) {
        const guard = state.securityNpc;
        const returnedToPost = moveSecurityGuardAlongRoute(
          guard, SECURITY_POST_RETURN_WAYPOINTS, dt, 2.2, 'portal-home'
        );
        if (!returnedToPost) {
          setSecurityPostDoorOpen(true);
          guard.activity = 'walk';
          guard.currentActivityLabel = 'Kembali ke Pos Security 🛡️';
        } else {
          setSecurityPostDoorOpen(false);
          guard.activity = 'idle';
          guard.mesh.rotation.y = Math.PI / 2;
          guard.currentActivityLabel = 'Berjaga di Pos Security 🛡️';
        }
        animateHuman(guard, dt);
      }

      if (portalArmGroup) {
        const speed = state.portalLevel >= 2 ? 5.8 : 3.2;
        state.portalCurrentAngle += (state.portalOpenTarget - state.portalCurrentAngle) * Math.min(1, dt * speed);
        portalArmGroup.rotation.z = state.portalCurrentAngle;
      }
      if (portalLedMat) {
        const open = state.portalCurrentAngle > 0.65;
        portalLedMat.color.setHex(open ? 0x22c55e : 0xef4444);
        portalLedMat.emissive.setHex(open ? 0x22c55e : 0xef4444);
      }
    }

    function naturalizeTenantWhatsAppText(tenant, text) {
      const source = String(text || '').trim();
      if (!source || /^(?:maaf|waalaikumsalam|halo|hai|selamat (?:pagi|siang|sore|malam)|sama-sama|hmm|boleh|maksudnya)/i.test(source)) return source;
      const core = source.replace(/^(?:oh iya, makasih sudah ngabarin, pak\.?\s*|waduh, baik pak\.?\s*|siap pak,?\s*|iya pak,?\s*|oke pak,?\s*|hehe iya,?\s*|baik pak,?\s*)/i, '').trim();
      if (!core) return source;
      const openers = {
        jorok: ['Hehe, iya Pak.', 'Iya Pak, nanti saya rapikan ya.'],
        pasangan: ['Iya Pak, makasih sudah ngabarin.', 'Baik Pak, saya paham.'],
        begadang: ['Oke Pak, baru sempat balas ya.', 'Iya Pak, saya jawab sekarang.'],
        gamer: ['Siap Pak, noted ya.', 'Oke Pak, saya nangkep.'],
        masak: ['Iya Pak, siap ya.', 'Baik Pak, makasih infonya.'],
        rajin: ['Baik Pak, langsung saya urus.', 'Siap Pak, nanti saya bereskan.'],
        tenang: ['Baik Pak, saya catat ya.', 'Iya Pak, saya mengerti.']
      };
      const options = openers[tenant?.habit?.id] || openers.tenang;
      const sentence = `${core.charAt(0).toLocaleUpperCase('id-ID')}${core.slice(1)}`;
      return `${pick(options)} ${sentence}`;
    }

    function naturalizeGuardWhatsAppText(text) {
      let detail = String(text || '').trim().replace(/^[^\p{L}\p{N}]+/u, '');
      detail = detail.replace(/^(?:Info Juragan:\s*|LAPORAN MOTOR HILANG!\s*)/i, '');
      if (!detail) return String(text || '');
      if (/^kurir ojek online menitipkan/i.test(detail)) return `Pak/Bu Juragan, kurir baru menitipkan pesanan ${detail.replace(/^kurir ojek online menitipkan\s*/i, '')} ya.`;
      if (/^percobaan pencurian/i.test(detail)) return `Pak/Bu Juragan, tadi ada yang mencoba mencuri motor, tapi berhasil saya gagalkan. ${detail.replace(/^percobaan pencurian[^.!?]*[.!]?\s*/i, '')}`.trim();
      const sentence = `${detail.charAt(0).toLocaleUpperCase('id-ID')}${detail.slice(1)}`;
      return `Pak/Bu Juragan, izin kasih kabar ya. ${sentence}`;
    }

    function naturalizeNpcWhatsAppText(chat, sender, text) {
      if (!chat || chat.id === 'developer-support' || sender === 'Sistem' || sender === 'Juragan') return text;
      if (chat.id === 'loan-bank-chat') {
        if (/^(?:halo kak|selamat beraktivitas, kak)/i.test(text)) return text;
        return `${pick(['Halo Kak, dari KosBank mau mengabarkan ya.', 'Selamat beraktivitas, Kak. Kami ingin mengingatkan:'])} ${text}`;
      }
      if (chat.id === 'loan-pinjol-chat') {
        if (/^(?:kak, aku|hai kak)/i.test(text)) return text;
        return `${pick(['Kak, aku mau mengingatkan ya:', 'Hai Kak, aku kasih info dulu ya:'])} ${text}`;
      }
      if (['group', 'security-reports'].includes(chat.id) && (sender.includes('Pak Slamet') || sender === 'Pos Security' || sender === state.securityNpc?.name)) {
        return naturalizeGuardWhatsAppText(text);
      }
      const groupTenantName = chat.id === 'group' ? sender.replace(/\s+\([A-E]\d{2}\)$/, '') : '';
      const room = chat.id === 'group'
        ? state.rooms.find((candidate) => candidate.tenant?.name === groupTenantName)
        : state.rooms.find((candidate) => candidate.tenant?.id === chat.id || candidate.coTenant?.id === chat.id);
      const tenant = chat.id === 'group' ? room?.tenant : getTenantById(room, chat.id);
      return tenant ? naturalizeTenantWhatsAppText(tenant, text) : text;
    }

    const developerSupportReplyTimers = new Map();

    function scheduleDeveloperSupportReply(chat) {
      if (!chat?.supportReplyPending || chat.supportReplySent || developerSupportReplyTimers.has(chat.id)) return;
      const delay = Math.max(0, (Number(chat.supportReplyDueAt) || Date.now()) - Date.now());
      const timerId = setTimeout(() => {
        developerSupportReplyTimers.delete(chat.id);
        const currentChat = state.chats.find((item) => item.id === chat.id);
        if (!currentChat?.supportReplyPending || currentChat.supportReplySent) return;
        currentChat.supportReplyPending = false;
        currentChat.supportReplySent = true;
        currentChat.supportReplyDueAt = 0;
        addChatMessage(currentChat, 'Developer', 'Oke kak, Semoga kakak suka sama game aku ya', 'them');
        scheduleAutoSave();
      }, delay);
      developerSupportReplyTimers.set(chat.id, timerId);
    }

    function resumeDeveloperSupportReply() {
      const chat = state.chats.find((item) => item.id === 'developer-support');
      if (chat?.supportReplyPending) scheduleDeveloperSupportReply(chat);
    }

    function sendDeveloperSupportLater(chat) {
      if (!chat || chat.id !== 'developer-support' || chat.supportLaterSent) return;
      chat.supportLaterSent = true;
      chat.supportReplyPending = true;
      chat.supportReplyDueAt = Date.now() + 3000;
      addChatMessage(chat, 'Juragan', 'Aku supportnya nanti ya', 'me');
      scheduleDeveloperSupportReply(chat);
      scheduleAutoSave();
    }

    function createChatMessageId() {
      return globalThis.crypto?.randomUUID?.()
        || `${state.gameRunId || 'run'}:${Number(state.gameMinutes) || 0}:${uid('chat-message')}`;
    }

    function ensureSystemChat() {
      let chat = state.chats.find((item) => item.id === 'system-notifications');
      if (!chat) {
        chat = {
          id: 'system-notifications', contactId: 'system-notifications', name: 'Notifikasi Game',
          category: 'system', isGroup: false, unread: 0, avatar: '', messages: []
        };
        state.chats.push(chat);
      }
      return chat;
    }

    function resolveChatSenderId(chat, sender, from) {
      if (from === 'system') return 'system';
      if (from === 'me') return 'player';
      if (!chat.isGroup) return String(chat.contactId || chat.id);
      const senderName = String(sender || '').replace(/\s+\([A-E]\d{2}\)$/, '');
      const senderRoom = state.rooms.find((room) => room.tenant?.name === senderName || room.coTenant?.name === senderName);
      if (senderRoom?.tenant?.name === senderName) return senderRoom.tenant.id;
      if (senderRoom?.coTenant?.name === senderName) return senderRoom.coTenant.id;
      if (senderName === state.securityNpc?.name) return String(state.securityNpc.id || 'security');
      return `staff:${senderName || 'group'}`;
    }

    function addChatMessage(chat, sender, text, from = 'them', sourceEventId = null, { priority = false } = {}) {
      if (from === 'system' || chat?.id === 'system-notifications') return false;
      if (!chat) return false;
      chat.category = getConversationCategory(chat);
      chat.contactId = String(chat.contactId || chat.id);
      const displayText = from === 'them' ? naturalizeNpcWhatsAppText(chat, sender, text) : text;
      const messageId = createChatMessageId();
      const isVisible = state.phoneOpen && state.phoneApp === 'wassap' && state.whatsappView === 'chat' && state.activeChatId === chat.id;
      const gameMinutes = Number(state.gameMinutes) || 0;
      const messageSequence = (Number(state.chatMessageSequence) || 0) + 1;
      const appended = appendConversationMessage(chat, {
        id: messageId,
        conversationId: chat.id,
        senderId: resolveChatSenderId(chat, sender, from),
        recipientId: from === 'me' ? (chat.isGroup ? 'group' : String(chat.contactId || chat.id)) : 'player',
        eventId: String(sourceEventId || messageId),
        sourceEventId: String(sourceEventId || messageId),
        messageType: from === 'system' ? 'system' : from === 'me' ? 'outgoing' : chat.category === 'services' ? 'service' : chat.isGroup ? 'group' : 'conversation',
        timestamp: gameMinutes,
        gameMinutes,
        sequence: messageSequence,
        day: state.day,
        from,
        sender,
        text: displayText,
        priority: Boolean(priority),
        naturalized: from === 'them',
        time: fmtChatStamp(gameMinutes),
        status: from === 'me' ? 'sent' : isVisible ? 'read' : 'delivered',
        ...(isVisible && from === 'them' ? { readAtGameMinutes: gameMinutes } : {})
      });
      if (!appended) return false;
      state.chatMessageSequence = messageSequence;
      if (chat.id === 'group') state.lastGroupMessageDay = state.day;
      if (!isVisible) {
        chat.unread = (chat.unread || 0) + 1;
        audio.wa();
      }
      updateBadge();
      renderPhoneIfOpen();
      scheduleAutoSave();
      return true;
    }

    function naturalizeSavedChatHistory(chat) {
      if (!chat || !Array.isArray(chat.messages)) return;
      chat.messages.forEach((message) => {
        if (message.from !== 'them' || message.naturalized || message.kind === 'developerSupport') return;
        message.text = naturalizeNpcWhatsAppText(chat, message.sender || chat.name, message.text);
        message.naturalized = true;
      });
    }

    function addGroupMessage(sender, text, from = 'them', sourceEventId = null, options = {}) {
      const grp = state.chats.find((c) => c.id === 'group');
      if (grp) addChatMessage(grp, sender, text, from, sourceEventId, options);
    }

    function addSecurityReportMessage(sender, text, sourceEventId) {
      if (state.securityLevel <= 0) {
        addGroupMessage(sender, text, 'them', sourceEventId);
        return;
      }
      let chat = state.chats.find((item) => item.id === 'security-reports');
      if (!chat) {
        chat = {
          id: 'security-reports', contactId: 'security-reports', category: 'operations',
          name: 'Laporan Keamanan Kos', isGroup: true, unread: 0, avatar: '', messages: []
        };
        state.chats.push(chat);
      }
      addChatMessage(chat, sender, text, 'them', sourceEventId);
    }

    function ensurePrivateChat(npc) {
      let ch = state.chats.find((c) => c.id === npc.id);
      if (!ch) {
        ch = {
          id: npc.id, contactId: npc.id, category: 'tenants', name: `${npc.name} (${npc.roomLabel || '-'})`, isGroup: false, unread: 0,
          avatar: generateAvatarDataURL({ gender: npc.gender, shirt: npc.shirt, skin: npc.skin, hijab: npc.hijab }),
          messages: []
        };
        state.chats.push(ch);
      }
      return ch;
    }

    function addPrivateMessage(npc, text, from = 'them', sourceEventId = null, options = {}) {
      const ch = ensurePrivateChat(npc);
      addChatMessage(ch, from === 'me' ? 'Juragan' : npc.name, text, from, sourceEventId, options);
    }

    function ensureRandomEventChat(id, name, category = 'tenants') {
      let chat = state.chats.find((item) => item.id === id);
      if (!chat) {
        chat = { id, contactId: id, category, name, isGroup: false, unread: 0, avatar: '', messages: [] };
        state.chats.push(chat);
      } else {
        chat.name = name;
        chat.category = category;
        chat.contactId = String(chat.contactId || id);
      }
      return chat;
    }

    function sanitizeRandomEventState(value = {}) {
      const source = value && typeof value === 'object' ? value : {};
      const weddingSource = source.wedding && typeof source.wedding === 'object' ? source.wedding : {};
      const romanceSource = source.romance && typeof source.romance === 'object' ? source.romance : {};
      const premanSource = source.preman && typeof source.preman === 'object' ? source.preman : {};
      const weddingStatuses = new Set(['idle', 'offered', 'active', 'declined', 'expired', 'complete']);
      const romanceStatuses = new Set(['idle', 'pending_choice', 'waiting', 'marriage_decision', 'cohabiting', 'married_separate', 'ignored', 'cancelled']);
      const premanStatuses = new Set(['idle', 'offered', 'refused']);
      const validDay = (item, fallback) => Number.isSafeInteger(Number(item)) ? Math.max(0, Math.min(1_000_000, Number(item))) : fallback;
      const validGameMinute = (item) => Number.isSafeInteger(Number(item)) ? Math.max(0, Math.min(1_000_000_000_000, Number(item))) : 0;
      const validText = (item, max = 100) => typeof item === 'string' ? item.slice(0, max) : '';
      const weddingStatus = weddingStatuses.has(weddingSource.status) ? weddingSource.status : 'idle';
      const hasCurrentWeddingSchedule = Number(weddingSource.scheduleVersion) >= 2;
      return {
        wedding: {
          status: weddingStatus,
          nextCheckDay: validDay(
            hasCurrentWeddingSchedule || !['idle', 'declined', 'expired', 'complete'].includes(weddingStatus)
              ? weddingSource.nextCheckDay
              : NaN,
            getNextLandRentalOfferDay(state.day)
          ),
          scheduleVersion: 2,
          id: validText(weddingSource.id, 80),
          renterName: validText(weddingSource.renterName, 60),
          offerDay: validDay(weddingSource.offerDay, 0),
          expiresDay: validDay(weddingSource.expiresDay, 0),
          startDay: validDay(weddingSource.startDay, 0),
          endDay: validDay(weddingSource.endDay, 0),
          startGameMinutes: validGameMinute(weddingSource.startGameMinutes),
          endGameMinutes: validGameMinute(weddingSource.endGameMinutes)
        },
        romance: {
          status: romanceStatuses.has(romanceSource.status) ? romanceSource.status : 'idle',
          nextCheckDay: validDay(romanceSource.nextCheckDay, state.day + 4),
          id: validText(romanceSource.id, 80),
          chatId: validText(romanceSource.chatId, 100),
          tenantAId: validText(romanceSource.tenantAId, 100),
          tenantBId: validText(romanceSource.tenantBId, 100),
          stage: validDay(romanceSource.stage, 0),
          supportCount: validDay(romanceSource.supportCount, 0),
          nextMessageDay: validDay(romanceSource.nextMessageDay, 0),
          cohabitAgreed: typeof romanceSource.cohabitAgreed === 'boolean' ? romanceSource.cohabitAgreed : null,
          cohabitSurcharge: Math.max(0, Math.round(Number(romanceSource.cohabitSurcharge) || 0))
        },
        preman: {
          status: premanStatuses.has(premanSource.status) ? premanSource.status : 'idle',
          nextCheckDay: validDay(premanSource.nextCheckDay, state.day + Math.floor(rand(5, 10))),
          id: validText(premanSource.id, 80),
          name: validText(premanSource.name, 60) || 'Preman Kampung',
          demandDay: validDay(premanSource.demandDay, 0),
          punishDay: validDay(premanSource.punishDay, 0),
          demandAmount: Math.max(PREMAN_DEMAND_AMOUNT, Math.min(20_000_000, Math.round(Number(premanSource.demandAmount) || PREMAN_DEMAND_AMOUNT))),
          tier: premanSource.tier === 'expert' ? 'expert' : 'standard',
          crewCount: Math.max(1, Math.min(2, Math.floor(Number(premanSource.crewCount) || 1))),
          resumeSpeed: Number(premanSource.resumeSpeed) === 0 ? 10 : Math.min(10, Math.max(1, Number(premanSource.resumeSpeed) || 10)),
          lastOutcome: ['none', 'paid', 'refused'].includes(premanSource.lastOutcome) ? premanSource.lastOutcome : 'none'
        },
        trashPickup: (() => {
          const tp = source.trashPickup && typeof source.trashPickup === 'object' ? source.trashPickup : {};
          const tpStatuses = new Set(['idle', 'scheduled', 'arriving', 'collecting', 'leaving']);
          const status = tpStatuses.has(tp.status) ? tp.status : 'idle';
          return {
            status: ['arriving', 'collecting', 'leaving'].includes(status) ? 'scheduled' : status,
            targetBlockIds: Array.isArray(tp.targetBlockIds) ? tp.targetBlockIds.filter((id) => typeof id === 'string').slice(0, 5) : [],
            scheduledGameMinutes: ['arriving', 'collecting', 'leaving'].includes(status) ? Math.floor(state.gameMinutes) : validGameMinute(tp.scheduledGameMinutes),
            requestedDay: validDay(tp.requestedDay, 0),
            emptiedBlockIds: Array.isArray(tp.emptiedBlockIds) ? tp.emptiedBlockIds.filter((id) => typeof id === 'string').slice(0, 5) : [],
            crewPhase: 'to-bin',
            crewTimer: 0
          };
        })(),
        usedRomanceTenantIds: Array.isArray(source.usedRomanceTenantIds)
          ? [...new Set(source.usedRomanceTenantIds.filter((id) => typeof id === 'string').map((id) => id.slice(0, 100)))].slice(0, 100)
          : []
      };
    }

    function getTenantRoomById(tenantId) {
      return state.rooms.find((room) => room.tenant?.id === tenantId || room.coTenant?.id === tenantId) || null;
    }

    function getTenantById(room, tenantId) {
      if (room?.tenant?.id === tenantId) return room.tenant;
      if (room?.coTenant?.id === tenantId) return room.coTenant;
      return null;
    }

    function createWeddingTentMesh() {
      if (state.weddingTentMesh) return state.weddingTentMesh;
      const tent = new THREE.Group();
      tent.position.set(WEDDING_PARKING_CENTER.x, 0, WEDDING_PARKING_CENTER.z);
      tent.userData.npcCollisionIgnore = true;
      const red = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.84, side: THREE.DoubleSide });
      const ivory = new THREE.MeshStandardMaterial({ color: 0xfff7ed, roughness: 0.90, side: THREE.DoubleSide });
      const gold = new THREE.MeshStandardMaterial({ color: 0xd6aa52, metalness: 0.45, roughness: 0.38 });
      const steel = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.68, roughness: 0.30 });
      const carpet = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.94 });
      const chairFabric = new THREE.MeshStandardMaterial({ color: 0xfffdf5, roughness: 0.92 });
      const darkCabinet = new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.72, metalness: 0.25 });
      const speakerCone = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.45 });
      const stageDeckMat = new THREE.MeshStandardMaterial({ color: 0x1e1b2e, roughness: 0.62, metalness: 0.20 });
      const stageSkirtMat = new THREE.MeshStandardMaterial({ color: 0x831843, roughness: 0.86 });
      const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c7a5, roughness: 0.62 });
      const gownMat = new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.36, metalness: 0.38, emissive: 0x831843, emissiveIntensity: 0.22 });
      const hairMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.86 });
      const keyShirtMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.65 });
      const keyPantMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.82 });
      const halfW = 4.8;
      const halfD = 3.25;

      const frameGroup = new THREE.Group();
      const canopyGroup = new THREE.Group();
      const decorGroup = new THREE.Group();
      const dangdutGroup = new THREE.Group();
      const performersGroup = new THREE.Group();
      tent.add(frameGroup, canopyGroup, decorGroup, dangdutGroup);

      // 1) Rangka pipa baja tenda (naik pertama saat jam 06:00).
      [-halfW, 0, halfW].forEach((x) => [-halfD, halfD].forEach((z) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 2.92, 10), steel);
        pole.position.set(x, 1.46, z);
        pole.castShadow = true;
        frameGroup.add(pole);
      }));
      const beam = (x, y, z, sx, sy, sz) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), steel);
        mesh.position.set(x, y, z);
        mesh.castShadow = true;
        frameGroup.add(mesh);
      };
      beam(0, 2.80, -halfD, halfW * 2, 0.09, 0.09);
      beam(0, 2.80, halfD, halfW * 2, 0.09, 0.09);
      beam(-halfW, 2.80, 0, 0.09, 0.09, halfD * 2);
      beam(halfW, 2.80, 0, 0.09, 0.09, halfD * 2);
      beam(0, 3.34, 0, halfW * 2, 0.08, 0.08);
      [-halfW, 0, halfW].forEach((x) => beam(x, 3.12, 0, 0.06, 0.06, halfD * 2));

      // 2) Atap kain merah-putih & rumbai keliling (dipasang setelah rangka).
      for (let panel = 0; panel < 8; panel++) {
        const x0 = -halfW + (halfW * 2 * panel) / 8;
        const x1 = -halfW + (halfW * 2 * (panel + 1)) / 8;
        for (const side of [-1, 1]) {
          const edgeZ = side * halfD;
          const material = panel % 2 === 0 ? red : ivory;
          const geometry = new THREE.BufferGeometry();
          geometry.setAttribute('position', new THREE.Float32BufferAttribute([
            x0, 3.38, 0, x1, 3.38, 0, x1, 2.88, edgeZ,
            x0, 3.38, 0, x1, 2.88, edgeZ, x0, 2.88, edgeZ
          ], 3));
          geometry.computeVertexNormals();
          const panelMesh = new THREE.Mesh(geometry, material);
          panelMesh.castShadow = true;
          panelMesh.receiveShadow = true;
          canopyGroup.add(panelMesh);
          const valance = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.42, 0.07), material);
          valance.position.set((x0 + x1) / 2, 2.63, side * (halfD - 0.02));
          canopyGroup.add(valance);
        }
      }
      for (const side of [-1, 1]) {
        for (let panel = 0; panel < 5; panel++) {
          const z0 = -halfD + (halfD * 2 * panel) / 5;
          const z1 = -halfD + (halfD * 2 * (panel + 1)) / 5;
          const trim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, z1 - z0), panel % 2 ? ivory : red);
          trim.position.set(side * (halfW - 0.02), 2.63, (z0 + z1) / 2);
          canopyGroup.add(trim);
        }
      }

      // 3) Dekorasi pelaminan, karpet, kursi, dan gapura bunga.
      const carpetRunner = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.045, 5.65), carpet);
      carpetRunner.position.set(0, 0.035, -0.1);
      carpetRunner.receiveShadow = true;
      decorGroup.add(carpetRunner);
      const addChair = (x, z) => {
        const chair = new THREE.Group();
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.10, 0.46), chairFabric);
        seat.position.y = 0.48;
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.68, 0.10), chairFabric);
        back.position.set(0, 0.82, -0.18);
        chair.add(seat, back);
        [-0.16, 0.16].forEach((dx) => [-0.16, 0.16].forEach((dz) => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 5), gold);
          leg.position.set(dx, 0.24, dz);
          chair.add(leg);
        }));
        const sash = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.10, 0.08), gold);
        sash.position.set(0, 0.90, -0.12);
        chair.add(sash);
        chair.position.set(x, 0, z);
        decorGroup.add(chair);
      };
      [-2.9, -2.0, -1.1, 1.1, 2.0, 2.9].forEach((x) => [-1.75, -0.35, 1.05].forEach((z) => addChair(x, z)));

      const stage = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.24, 0.95), new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.82 }));
      stage.position.set(0, 0.14, -2.65);
      stage.castShadow = true;
      decorGroup.add(stage);
      const table = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.65), chairFabric);
      table.position.set(0, 1.02, -2.72);
      decorGroup.add(table);
      [-1, 1].forEach((side) => {
        const speaker = new THREE.Mesh(new THREE.BoxGeometry(0.44, 1.12, 0.38), darkCabinet);
        speaker.position.set(side * 4.05, 0.58, -2.62);
        decorGroup.add(speaker);
      });

      const arch = new THREE.Group();
      [-1.1, 1.1].forEach((x) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 2.25, 8), gold);
        post.position.set(x, 1.15, 3.45);
        arch.add(post);
        for (let i = 0; i < 5; i++) {
          const flower = new THREE.Mesh(new THREE.SphereGeometry(0.15 + (i % 2) * 0.025, 7, 6), new THREE.MeshStandardMaterial({ color: [0xfff1f2, 0xfda4af, 0xfef3c7][i % 3], roughness: 0.9 }));
          flower.position.set(x + Math.cos(i * 1.26) * 0.23, 1.8 + Math.sin(i * 1.26) * 0.22, 3.45);
          arch.add(flower);
        }
      });
      const archTop = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.13, 0.12), gold);
      archTop.position.set(0, 2.25, 3.45);
      arch.add(archTop);
      decorGroup.add(arch);

      // 4) Panggung Dangdut & Orgen Tunggal di sisi kanan tenda (terlihat jelas dari kamera isometrik).
      dangdutGroup.position.set(8.0, 0, -0.4);
      const stW = 4.6, stD = 2.7, deckH = 0.56;
      const deckSkirt = new THREE.Mesh(new THREE.BoxGeometry(stW, deckH - 0.06, stD), stageSkirtMat);
      deckSkirt.position.set(0, (deckH - 0.06) / 2, 0);
      deckSkirt.castShadow = true; deckSkirt.receiveShadow = true;
      dangdutGroup.add(deckSkirt);
      const deckTop = new THREE.Mesh(new THREE.BoxGeometry(stW + 0.12, 0.08, stD + 0.12), stageDeckMat);
      deckTop.position.set(0, deckH, 0);
      deckTop.receiveShadow = true; deckTop.castShadow = true;
      dangdutGroup.add(deckTop);
      const frontTrim = new THREE.Mesh(new THREE.BoxGeometry(stW + 0.14, 0.08, 0.05), gold);
      frontTrim.position.set(0, deckH - 0.02, stD / 2 + 0.07);
      dangdutGroup.add(frontTrim);
      const stepDeck = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.26, 0.48), stageSkirtMat);
      stepDeck.position.set(0, 0.13, stD / 2 + 0.26);
      dangdutGroup.add(stepDeck);

      // Rangka truss panggung + atap terpal hitam-ungu
      [-stW / 2 + 0.14, stW / 2 - 0.14].forEach((tx) => [-stD / 2 + 0.14, stD / 2 - 0.14].forEach((tz) => {
        const truss = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.75, 0.10), steel);
        truss.position.set(tx, deckH + 1.375, tz);
        truss.castShadow = true;
        dangdutGroup.add(truss);
      }));
      const topBarF = new THREE.Mesh(new THREE.BoxGeometry(stW, 0.12, 0.12), steel);
      topBarF.position.set(0, deckH + 2.72, stD / 2 - 0.14);
      const topBarB = new THREE.Mesh(new THREE.BoxGeometry(stW, 0.12, 0.12), steel);
      topBarB.position.set(0, deckH + 2.72, -stD / 2 + 0.14);
      const roofDangdut = new THREE.Mesh(
        new THREE.BoxGeometry(stW + 0.4, 0.10, stD + 0.45),
        new THREE.MeshStandardMaterial({ color: 0x3b0764, roughness: 0.78 })
      );
      roofDangdut.position.set(0, deckH + 2.84, 0);
      roofDangdut.castShadow = true;
      dangdutGroup.add(topBarF, topBarB, roofDangdut);

      // Spanduk backdrop dangdut resolusi tinggi
      const bannerCanvas = document.createElement('canvas');
      bannerCanvas.width = 1024; bannerCanvas.height = 384;
      const bg = bannerCanvas.getContext('2d');
      const bGrad = bg.createLinearGradient(0, 0, 1024, 384);
      bGrad.addColorStop(0, '#4c0519'); bGrad.addColorStop(0.5, '#701a75'); bGrad.addColorStop(1, '#1e1b4b');
      bg.fillStyle = bGrad; bg.fillRect(0, 0, 1024, 384);
      for (let i = 0; i < 24; i++) {
        const barH = 35 + ((i * 53) % 140);
        bg.fillStyle = i % 3 === 0 ? 'rgba(244,114,182,0.35)' : i % 3 === 1 ? 'rgba(250,204,21,0.35)' : 'rgba(56,189,248,0.35)';
        bg.fillRect(28 + i * 41, 356 - barH, 28, barH);
      }
      bg.strokeStyle = '#fbbf24'; bg.lineWidth = 14; bg.strokeRect(12, 12, 1000, 360);
      bg.fillStyle = '#fde047'; bg.textAlign = 'center'; bg.font = '900 84px Inter, sans-serif';
      bg.fillText('PANGGUNG DANGDUT', 512, 146);
      bg.fillStyle = '#f9a8d4'; bg.font = '800 44px Inter, sans-serif';
      bg.fillText('LIVE ORGEN TUNGGAL & BIDUAN', 512, 218);
      const bannerTex = new THREE.CanvasTexture(bannerCanvas);
      bannerTex.colorSpace = THREE.SRGBColorSpace;
      bannerTex.anisotropy = MAX_TEX_ANISO;
      const backdrop = new THREE.Mesh(
        new THREE.BoxGeometry(stW - 0.35, 2.25, 0.08),
        new THREE.MeshStandardMaterial({ map: bannerTex, emissive: 0x3b0764, emissiveIntensity: 0.35, roughness: 0.72 })
      );
      backdrop.position.set(0, deckH + 1.25, -stD / 2 + 0.22);
      dangdutGroup.add(backdrop);

      // Lampu LED warna-warni di truss depan panggung
      const stageBulbMats = [];
      const bulbColors = [0xf43f5e, 0xfacc15, 0x22d3ee, 0xe879f9, 0x4ade80];
      for (let i = 0; i < 7; i++) {
        const lx = -stW / 2 + 0.55 + i * ((stW - 1.1) / 6);
        const bulbMat = new THREE.MeshStandardMaterial({
          color: bulbColors[i % bulbColors.length],
          emissive: bulbColors[i % bulbColors.length],
          emissiveIntensity: 0.0,
          roughness: 0.25
        });
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), bulbMat);
        bulb.position.set(lx, deckH + 2.58, stD / 2 - 0.14);
        dangdutGroup.add(bulb);
        stageBulbMats.push(bulbMat);
      }
      const stageLight = new THREE.PointLight(0xf472b6, 0, 12, 1.8);
      stageLight.visible = false;
      stageLight.position.set(0, deckH + 2.2, 0.45);
      dangdutGroup.add(stageLight);

      // Tower sound system kiri-kanan + subwoofer + monitor wedge
      [-1, 1].forEach((side) => {
        const towerX = side * (stW / 2 - 0.45);
        const cab = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.48, 0.50), darkCabinet);
        cab.position.set(towerX, deckH + 0.74, stD / 2 - 0.55);
        cab.castShadow = true;
        dangdutGroup.add(cab);
        [0.42, 1.04].forEach((wy) => {
          const woofer = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.06, 12), speakerCone);
          woofer.rotation.x = Math.PI / 2;
          woofer.position.set(towerX, deckH + wy, stD / 2 - 0.29);
          dangdutGroup.add(woofer);
        });
        const wedge = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.26, 0.34), darkCabinet);
        wedge.position.set(side * 1.15, deckH + 0.14, stD / 2 - 0.28);
        wedge.rotation.x = -0.35;
        dangdutGroup.add(wedge);
      });

      // Stand keyboard & orgen tunggal
      const kbGroup = new THREE.Group();
      kbGroup.position.set(-1.12, deckH, -0.32);
      [-0.36, 0.36].forEach((lx) => {
        const kbLeg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.82, 0.05), steel);
        kbLeg.position.set(lx, 0.41, 0);
        kbGroup.add(kbLeg);
      });
      const kbBody = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.12, 0.40), darkCabinet);
      kbBody.position.set(0, 0.84, 0);
      kbGroup.add(kbBody);
      const kbKeys = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.04, 0.18), ivory);
      kbKeys.position.set(0, 0.90, 0.10);
      kbGroup.add(kbKeys);
      dangdutGroup.add(kbGroup);

      // Stand mikrofon biduan di tengah panggung
      const micStand = new THREE.Group();
      const micBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 0.04, 10), steel);
      micBase.position.y = 0.02;
      const micPole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 1.28, 6), steel);
      micPole.position.y = 0.66;
      micStand.add(micBase, micPole);
      micStand.position.set(0.35, deckH, 0.55);
      dangdutGroup.add(micStand);

      // 5) Biduan dangdut & pemain orgen tunggal (muncul & bergoyang saat acara mulai pukul 07:00).
      const biduan = new THREE.Group();
      biduan.position.set(0.35, deckH, 0.22);
      const bSkirt = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.64, 14), gownMat);
      bSkirt.position.y = 0.54; bSkirt.castShadow = true;
      const bTorso = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.48, 0.20), gownMat);
      bTorso.position.y = 1.02; bTorso.castShadow = true;
      const bSash = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 0.22), gold);
      bSash.position.y = 0.86;
      const bHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), skinMat);
      bHead.position.y = 1.44; bHead.castShadow = true;
      const bHair = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.22, 0.48, 12), hairMat);
      bHair.position.set(0, 1.36, -0.05);
      const bArmL = new THREE.Group(); bArmL.position.set(-0.24, 1.22, 0);
      const bArmLM = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.44, 0.10), skinMat); bArmLM.position.y = -0.20; bArmL.add(bArmLM);
      const bArmR = new THREE.Group(); bArmR.position.set(0.24, 1.22, 0);
      const bArmRM = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.44, 0.10), skinMat); bArmRM.position.y = -0.20; bArmR.add(bArmRM);
      const micHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.18, 6), steel);
      micHandle.rotation.x = Math.PI / 2; micHandle.position.set(0, -0.36, 0.14);
      const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), gold);
      micHead.position.set(0, -0.36, 0.24);
      bArmR.add(micHandle, micHead);
      bArmR.rotation.x = -1.15;
      biduan.add(bSkirt, bTorso, bSash, bHead, bHair, bArmL, bArmR);
      performersGroup.add(biduan);

      const keyboardist = new THREE.Group();
      keyboardist.position.set(-1.12, deckH, -0.78);
      const kLegs = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.20), keyPantMat);
      kLegs.position.y = 0.36;
      const kTorso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.52, 0.22), keyShirtMat);
      kTorso.position.y = 0.98; kTorso.castShadow = true;
      const kHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 12), skinMat);
      kHead.position.y = 1.42; kHead.castShadow = true;
      const kHair = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
      kHair.position.y = 1.44;
      const kArmL = new THREE.Group(); kArmL.position.set(-0.24, 1.18, 0);
      const kArmLM = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.42, 0.10), keyShirtMat); kArmLM.position.y = -0.18; kArmL.add(kArmLM);
      const kArmR = new THREE.Group(); kArmR.position.set(0.24, 1.18, 0);
      const kArmRM = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.42, 0.10), keyShirtMat); kArmRM.position.y = -0.18; kArmR.add(kArmRM);
      kArmL.rotation.x = -1.1; kArmR.rotation.x = -1.1;
      keyboardist.add(kLegs, kTorso, kHead, kHair, kArmL, kArmR);
      performersGroup.add(keyboardist);

      dangdutGroup.add(performersGroup);

      tent.userData.setupGroups = { frameGroup, canopyGroup, decorGroup, dangdutGroup, performersGroup };
      tent.userData.stageRefs = { biduan, bArmL, bArmR, keyboardist, kArmL, kArmR, stageBulbMats, stageLight, bulbColors };
      tent.userData.phase = 'active';
      tent.userData.setupProgress = 1;
      scene.add(tent);
      state.weddingTentMesh = tent;
      return tent;
    }

    function applyWeddingSetupProgress(tent, progress, phase) {
      const groups = tent?.userData?.setupGroups;
      if (!groups) return;
      const clamp01 = (v) => Math.max(0.001, Math.min(1, v));
      const band = (p, a, b) => Math.max(0, Math.min(1, (p - a) / Math.max(0.001, b - a)));
      const p = phase === 'active' ? 1 : Math.max(0, Math.min(1, Number(progress) || 0));

      const f = phase === 'active' ? 1 : band(p, 0.0, 0.32);
      groups.frameGroup.visible = f > 0.01;
      groups.frameGroup.scale.set(1, clamp01(f), 1);

      const c = phase === 'active' ? 1 : band(p, 0.25, 0.62);
      groups.canopyGroup.visible = c > 0.01;
      groups.canopyGroup.scale.set(clamp01(c), 1, clamp01(c));

      const d = phase === 'active' ? 1 : band(p, 0.50, 0.86);
      groups.decorGroup.visible = d > 0.01;
      groups.decorGroup.scale.set(1, clamp01(d), 1);

      const s = phase === 'active' ? 1 : band(p, 0.55, 0.96);
      groups.dangdutGroup.visible = s > 0.01;
      groups.dangdutGroup.scale.set(1, clamp01(s), 1);

      groups.performersGroup.visible = phase === 'active';
      tent.userData.phase = phase;
      tent.userData.setupProgress = p;
    }

    function updateWeddingTentVisuals(realDt, tSec = performance.now() * 0.001) {
      const tent = state.weddingTentMesh;
      if (!tent) return;
      const refs = tent.userData?.stageRefs;
      const wedding = state.randomEvents?.wedding;
      const phase = getWeddingPhaseForState(wedding);
      if (phase === 'setup') {
        const progress = getWeddingSetupProgress(state.gameMinutes, wedding.startGameMinutes);
        applyWeddingSetupProgress(tent, progress, 'setup');
      } else if (phase === 'active' && tent.userData.phase !== 'active') {
        applyWeddingSetupProgress(tent, 1, 'active');
      }
      if (!refs) return;

      const isActive = phase === 'active';
      refs.stageBulbMats.forEach((mat, i) => {
        if (!isActive) {
          mat.emissiveIntensity = 0;
          return;
        }
        const wave = Math.sin(tSec * 6.5 + i * 1.15);
        mat.emissiveIntensity = wave > 0.15 ? 2.4 : 0.35;
      });
      if (refs.stageLight) {
        if (isActive) {
          refs.stageLight.intensity = 6 + Math.sin(tSec * 7.2) * 2.5;
          refs.stageLight.visible = true;
          refs.stageLight.color.setHex(refs.bulbColors[Math.floor(tSec * 2.2) % refs.bulbColors.length]);
        } else {
          refs.stageLight.intensity = 0;
          refs.stageLight.visible = false;
        }
      }
      if (isActive) {
        // Gerakan goyang & bernyanyi biduan dangdut + pemain orgen tunggal.
        refs.biduan.position.x = 0.35 + Math.sin(tSec * 2.6) * 0.32;
        refs.biduan.position.y = 0.56 + Math.abs(Math.sin(tSec * 5.2)) * 0.05;
        refs.biduan.rotation.y = Math.sin(tSec * 1.8) * 0.36;
        refs.biduan.rotation.z = Math.sin(tSec * 5.2) * 0.06;
        refs.bArmL.rotation.x = -0.75 + Math.sin(tSec * 4.4) * 0.55;
        refs.bArmL.rotation.z = -0.35 - Math.abs(Math.sin(tSec * 3.1)) * 0.45;
        refs.bArmR.rotation.x = -1.15 + Math.sin(tSec * 5.2) * 0.16;

        refs.keyboardist.position.y = 0.56 + Math.abs(Math.sin(tSec * 4.8)) * 0.025;
        refs.kArmL.rotation.x = -1.08 + Math.sin(tSec * 9.0) * 0.10;
        refs.kArmR.rotation.x = -1.08 + Math.cos(tSec * 9.5) * 0.10;
      }

      // Animasi tukang pemasang tenda saat jam 06:00–06:59.
      if (phase === 'setup') {
        state.npcs.filter((npc) => npc.isWeddingCrew).forEach((worker, idx) => {
          worker.activity = 'work';
          worker.animPhase += realDt * 4.5;
          worker.mesh.rotation.y += Math.sin(tSec * 1.4 + idx) * realDt * 0.6;
          worker.armL.rotation.x = -0.8 + Math.sin(tSec * 5 + idx) * 0.35;
          worker.armR.rotation.x = -1.1 + Math.cos(tSec * 6 + idx) * 0.42;
        });
      }
    }

    function removeWeddingTentMesh() {
      if (!state.weddingTentMesh) return;
      scene.remove(state.weddingTentMesh);
      state.weddingTentMesh.traverse((item) => {
        item.geometry?.dispose?.();
        const materials = Array.isArray(item.material) ? item.material : [item.material];
        materials.filter(Boolean).forEach((material) => {
          material.map?.dispose?.();
          material.dispose?.();
        });
      });
      state.weddingTentMesh = null;
    }

    function getWeddingPhaseForState(wedding) {
      if (wedding?.status !== 'active') return 'idle';
      const hasMinuteWindow = Number(wedding.endGameMinutes) > Number(wedding.startGameMinutes);
      return hasMinuteWindow
        ? getWeddingRentalPhase(state.gameMinutes, wedding.startGameMinutes, wedding.endGameMinutes)
        : (state.day >= wedding.startDay && state.day < wedding.endDay ? 'active' : 'idle');
    }

    function isWeddingRentalActive(wedding) {
      return getWeddingPhaseForState(wedding) === 'active';
    }

    function removeWeddingCrew() {
      state.npcs.filter((npc) => npc.isWeddingCrew).forEach(removeNpcCleanly);
    }

    function syncWeddingCrew(eventId) {
      const spots = [
        [-3.6, 3.0], [3.6, 3.0], [8.0, 1.55]
      ];
      const current = state.npcs.filter((npc) => npc.isWeddingCrew);
      if (current.length === spots.length && current.every((npc) => npc.weddingEventId === eventId)) return;
      removeWeddingCrew();
      spots.forEach(([ox, oz], index) => {
        const crew = createRealisticHuman({
          name: `Kru Tenda ${index + 1}`,
          role: 'Kru Tenda & Panggung',
          job: 'Memasang tenda & panggung dangdut',
          gender: 'M',
          shirt: index === 2 ? '#7c3aed' : '#ea580c',
          skin: ['#d9a47c', '#c89068', '#e7b892'][index % 3],
          cap: true,
          capColor: index === 2 ? 0x1e1b4b : 0xfacc15,
          activity: 'work'
        });
        crew.isWeddingCrew = true;
        crew.weddingEventId = eventId;
        crew.mesh.position.set(WEDDING_PARKING_CENTER.x + ox, 0.08, WEDDING_PARKING_CENTER.z + oz);
        crew.mesh.rotation.y = index === 2 ? Math.PI : (index === 0 ? 0.6 : -0.6);
        scene.add(crew.mesh);
        state.npcs.push(crew);
      });
    }

    function syncWeddingTent() {
      const wedding = state.randomEvents?.wedding;
      const phase = getWeddingPhaseForState(wedding);
      if (phase === 'setup') {
        const tent = createWeddingTentMesh();
        const progress = getWeddingSetupProgress(state.gameMinutes, wedding.startGameMinutes);
        applyWeddingSetupProgress(tent, progress, 'setup');
        if (state.npcs.some((npc) => npc.isWeddingGuest)) removeWeddingGuests();
        syncWeddingCrew(wedding.id);
        const chat = ensureRandomEventChat('wedding-rental', `${wedding.renterName || 'Penyewa Hajatan'} · Sewa Hajatan`);
        addChatMessage(
          chat,
          wedding.renterName || 'Penyewa Hajatan',
          'Assalamu\'alaikum Pak/Bu, tim kami mulai memasang tenda & panggung dangdut pukul 06.00. Acara dimulai tepat pukul 07.00.',
          'them',
          `${wedding.id}:setup`
        );
      } else if (phase === 'active') {
        const tent = createWeddingTentMesh();
        applyWeddingSetupProgress(tent, 1, 'active');
        if (state.npcs.some((npc) => npc.isWeddingCrew)) removeWeddingCrew();
        syncWeddingGuests(wedding.id);
      } else {
        if (state.weddingTentMesh) removeWeddingTentMesh();
        if (state.npcs.some((npc) => npc.isWeddingCrew)) removeWeddingCrew();
        if (state.npcs.some((npc) => npc.isWeddingGuest)) removeWeddingGuests();
      }
    }

    function finishWeddingRental(wedding, day = state.day) {
      if (!wedding || wedding.status !== 'active') return false;
      wedding.status = 'complete';
      removeWeddingTentMesh();
      removeWeddingCrew();
      removeWeddingGuests();
      const chat = ensureRandomEventChat('wedding-rental', `${wedding.renterName || 'Penyewa Hajatan'} · Sewa Hajatan`);
      addChatMessage(chat, wedding.renterName || 'Penyewa Hajatan', 'Acara sudah selesai. Halaman parkir sudah kami bersihkan dan kosongkan. Terima kasih, Pak/Bu.');
      wedding.nextCheckDay = getNextLandRentalOfferDay(day);
      return true;
    }

    function updateWeddingRentalClock({ persist = true } = {}) {
      const wedding = state.randomEvents?.wedding;
      if (wedding?.status === 'active'
        && Number(wedding.endGameMinutes) > Number(wedding.startGameMinutes)
        && state.gameMinutes >= Number(wedding.endGameMinutes)) {
        finishWeddingRental(wedding, state.day);
        if (persist) {
          updateHUD();
          renderPhoneIfOpen();
          scheduleAutoSave();
        }
      }
      syncWeddingTent();
    }

    function removeWeddingGuests() {
      state.npcs.filter((npc) => npc.isWeddingGuest).forEach(removeNpcCleanly);
    }

    function syncWeddingGuests(eventId) {
      const guestPositions = [
        [-4.0, -2.25], [-4.0, -1.10], [-4.0, 0.05], [-4.0, 1.20], [-4.0, 2.30],
        [4.0, -2.25], [4.0, -1.10], [4.0, 0.05], [4.0, 1.20], [4.0, 2.30],
        [-3.45, 2.45], [-2.20, 2.45], [-1.0, 2.45], [1.0, 2.45], [2.20, 2.45], [3.45, 2.45],
        [6.6, 2.25], [7.55, 2.35], [8.55, 2.35], [9.45, 2.20]
      ];
      const currentGuests = state.npcs.filter((npc) => npc.isWeddingGuest);
      if (currentGuests.length === guestPositions.length && currentGuests.every((npc) => npc.weddingEventId === eventId)) return;
      removeWeddingGuests();

      const shirts = ['#0f766e', '#2563eb', '#9333ea', '#dc2626', '#ca8a04', '#db2777', '#0891b2', '#4d7c0f'];
      guestPositions.forEach(([offsetX, offsetZ], index) => {
        const gender = index % 3 === 0 ? 'F' : 'M';
        const guest = createRealisticHuman({
          name: `Tamu Hajatan ${String(index + 1).padStart(2, '0')}`,
          role: 'Tamu Hajatan',
          job: 'Tamu acara',
          gender,
          shirt: shirts[index % shirts.length],
          skin: ['#e7b892', '#c98f68', '#f1c7a5', '#a96f4d'][index % 4],
          hijab: gender === 'F' && index % 2 === 0,
          activity: 'chat'
        });
        guest.isWeddingGuest = true;
        guest.weddingEventId = eventId;
        guest.mesh.position.set(WEDDING_PARKING_CENTER.x + offsetX, 0.08, WEDDING_PARKING_CENTER.z + offsetZ);
        guest.mesh.rotation.y = ((index * 2.399963) % (Math.PI * 2));
        scene.add(guest.mesh);
        state.npcs.push(guest);
      });
    }

    function isExpertThreatTier() {
      return getPlayerLevel(state.progression?.xp || 0) >= 3 || state.securityLevel >= 3;
    }

    function getPremanDemandAmount(preman = state.randomEvents?.preman) {
      const stored = Number(preman?.demandAmount);
      if (Number.isFinite(stored) && stored >= PREMAN_DEMAND_AMOUNT) return Math.round(stored);
      return isExpertThreatTier() ? 7_500_000 : PREMAN_DEMAND_AMOUNT;
    }

    function removePremanActors() {
      state.npcs.filter((npc) => npc.isPreman).forEach(removeNpcCleanly);
    }

    function spawnPremanCrew({
      eventId = `preman-${state.day}`,
      name = 'Preman Kampung',
      expert = isExpertThreatTier(),
      mode = 'demand',
      startAtGate = false
    } = {}) {
      removePremanActors();
      const crewCount = expert ? 2 : 1;
      const crew = [];
      for (let i = 0; i < crewCount; i++) {
        const isLeader = i === 0;
        const npc = createRealisticHuman({
          name: isLeader ? name : `Anggota ${name}`,
          role: expert ? (isLeader ? 'Bos Preman (Expert)' : 'Anak Buah Preman') : 'Preman Kampung',
          room: 'Gerbang Kos',
          job: expert ? 'Ormas / Preman Senior' : 'Pemalak Kampung',
          gender: 'M',
          shirt: expert ? (isLeader ? '#450a0a' : '#1f2937') : '#7f1d1d',
          skin: isLeader ? '#9a6544' : '#b87956',
          cap: true,
          capColor: expert ? 0x09090b : 0x450a0a,
          activity: 'walk',
          isTenant: false
        });
        npc.isPreman = true;
        npc.isPremanLeader = isLeader;
        npc.premanEventId = eventId;
        npc.premanExpert = expert;
        npc.premanMode = mode; // 'demand' | 'blocked' | 'retaliate'
        npc.premanPhase = startAtGate ? (mode === 'demand' ? 'waiting' : mode === 'blocked' ? 'confronting' : 'retaliating') : 'arriving';
        npc.premanWaitTimer = mode === 'blocked' ? 2.6 : mode === 'retaliate' ? 3.2 : 0;
        npc.speed = expert ? 2.8 : 2.3;
        const standX = GATE_CENTER_X + (crewCount === 1 ? 0 : (i === 0 ? -0.9 : 0.9));
        const standZ = 11.4 + (i === 0 ? 0 : 0.35);
        if (startAtGate) {
          npc.mesh.position.set(standX, 0.08, standZ);
          npc.mesh.rotation.y = Math.PI;
          npc.walkQueue = [];
          npc.activity = 'angry';
        } else {
          npc.mesh.position.set(SPAWN_SIDEWALK_WEST_X + i * -1.4, 0.08, 11.4 + (i === 0 ? 0 : 0.35));
          npc.walkQueue = [
            new THREE.Vector3(standX - 2.0, 0.08, standZ),
            new THREE.Vector3(standX, 0.08, standZ)
          ];
        }
        npc.currentActivityLabel = expert
          ? (mode === 'retaliate' ? 'Mengintimidasi gerbang (Expert) ⚠️' : 'Meminta jatah keamanan (Expert) ⚠️')
          : 'Menuju gerbang kos ⚠️';
        scene.add(npc.mesh);
        state.npcs.push(npc);
        crew.push(npc);
      }
      return crew;
    }

    function sendPremanCrewLeaving(mode = 'calm') {
      const crew = state.npcs.filter((npc) => npc.isPreman);
      crew.forEach((npc, idx) => {
        npc.premanPhase = 'leaving';
        npc.activity = mode === 'angry' ? 'jog' : 'walk';
        npc.speed = mode === 'angry' ? 3.1 : 2.4;
        npc.walkQueue = [
          new THREE.Vector3(GATE_CENTER_X - 4.0 - idx * 1.1, 0.08, 11.45 + idx * 0.25),
          new THREE.Vector3(SPAWN_SIDEWALK_WEST_X, 0.08, 11.45 + idx * 0.25)
        ];
        npc.currentActivityLabel = mode === 'calm'
          ? 'Meninggalkan gerbang kos'
          : 'Mundur dari gerbang kos';
      });
    }

    function updatePremanBehavior(npc, dt) {
      if (!npc?.mesh) return;
      if (npc.premanPhase === 'arriving') {
        if (npc.walkQueue.length > 0) {
          const tgt = npc.walkQueue[0];
          const dist = Math.hypot(tgt.x - npc.mesh.position.x, tgt.z - npc.mesh.position.z);
          if (dist < 0.22 || moveNpcTowardPoint(npc, tgt, dt, npc.speed)) {
            npc.walkQueue.shift();
          }
          npc.activity = 'walk';
          animateHuman(npc, dt);
          return;
        }
        npc.mesh.rotation.y = Math.PI;
        npc.activity = 'angry';
        if (npc.premanMode === 'blocked') {
          npc.premanPhase = 'confronting';
          npc.premanWaitTimer = npc.premanExpert ? 3.0 : 2.4;
          if (npc.isPremanLeader) {
            state.reputation = Math.min(5.0, +(state.reputation + (npc.premanExpert ? 0.06 : 0.03)).toFixed(2));
            addSecurityReportMessage(
              state.securityNpc?.name || 'Pos Security',
              `${npc.name}${npc.premanExpert ? ' (Geng Expert - 2 orang)' : ''} datang meminta uang keamanan di gerbang, tetapi berhasil dihalau Pos Security Level ${state.securityLevel}${state.securityHired ? ' dan petugas berjaga' : ''}.`,
              `preman-blocked:${npc.premanEventId}`
            );
            showToast(`🛡️ Pos Security Lv ${state.securityLevel} berhasil menghadang ${npc.name}!`, 'success');
            updateHUD();
          }
        } else if (npc.premanMode === 'retaliate') {
          npc.premanPhase = 'retaliating';
          npc.premanWaitTimer = 3.2;
          if (npc.isPremanLeader) {
            const repPenalty = npc.premanExpert ? (state.securityLevel >= 3 ? 0.8 : 1.2) : 1.0;
            const satPenalty = npc.premanExpert ? (state.securityLevel >= 3 ? 12 : 20) : 15;
            state.reputation = Math.max(0, Number((Number(state.reputation) - repPenalty).toFixed(2)));
            state.rooms.forEach((room) => [room.tenant, room.coTenant].filter(Boolean).forEach((tenant) => {
              tenant.satisfaction = Math.max(0, (Number(tenant.satisfaction) || 0) - satPenalty);
              tenant.lastSatisfactionDay = state.day;
            }));
            addSecurityReportMessage(
              state.securityNpc?.name || 'Pos Security',
              `${npc.name}${npc.premanExpert ? ' bersama anggotanya' : ''} kembali mengintimidasi gerbang karena permintaan sebelumnya ditolak. Rating kos turun ${repPenalty.toFixed(1)} poin & kepuasan penghuni -${satPenalty}%.`,
              `preman-retaliate:${npc.premanEventId}`
            );
            showToast(`${npc.name} mengintimidasi gerbang: rating -${repPenalty.toFixed(1)} & kepuasan turun.`, 'danger');
            const preman = state.randomEvents?.preman;
            if (preman) {
              preman.status = 'idle';
              preman.punishDay = 0;
              preman.lastOutcome = 'refused';
              preman.nextCheckDay = state.day + Math.floor(rand(npc.premanExpert ? 6 : 9, npc.premanExpert ? 12 : 16));
            }
            updateHUD();
            updateRoomLabels();
            renderPhoneIfOpen();
            scheduleAutoSave();
          }
        } else {
          npc.premanPhase = 'waiting';
          npc.currentActivityLabel = npc.premanExpert
            ? 'Menunggu keputusan Juragan (Expert) ⚠️'
            : 'Menunggu keputusan Juragan di gerbang ⚠️';
          if (npc.isPremanLeader) {
            audio.warn();
            showToast(`⚠️ ${npc.name}${npc.premanExpert ? ' (2 orang • Expert)' : ''} sudah tiba di gerbang!`, 'danger');
            showPremanDemandModal();
          }
        }
        animateHuman(npc, dt);
        return;
      }

      if (npc.premanPhase === 'confronting' || npc.premanPhase === 'retaliating') {
        npc.mesh.rotation.y = Math.PI;
        npc.activity = 'angry';
        npc.premanWaitTimer = (npc.premanWaitTimer || 0) - dt;
        animateHuman(npc, dt);
        if (npc.premanWaitTimer <= 0) {
          sendPremanCrewLeaving('angry');
        }
        return;
      }

      if (npc.premanPhase === 'waiting') {
        npc.mesh.rotation.y = Math.PI;
        npc.activity = 'angry';
        animateHuman(npc, dt);
        return;
      }

      if (npc.premanPhase === 'leaving') {
        if (npc.walkQueue.length > 0) {
          const tgt = npc.walkQueue[0];
          const dist = Math.hypot(tgt.x - npc.mesh.position.x, tgt.z - npc.mesh.position.z);
          if (dist < 0.28 || moveNpcTowardPoint(npc, tgt, dt, npc.speed)) {
            npc.walkQueue.shift();
          }
          animateHuman(npc, dt);
          return;
        }
        removeNpcCleanly(npc);
      }
    }

    function showPremanDemandModal() {
      const preman = state.randomEvents?.preman;
      const modal = document.getElementById('preman-demand-modal');
      if (!modal || preman?.status !== 'offered') return;
      if (state.timeSpeed > 0) {
        preman.resumeSpeed = state.timeSpeed;
        state.savedSpeedBeforePreman = state.timeSpeed;
        setSpeed(0);
      }
      const isExpert = preman.tier === 'expert';
      const demandAmount = getPremanDemandAmount(preman);
      const name = document.getElementById('preman-demand-name');
      const tierEl = document.getElementById('preman-demand-tier');
      const amountEl = document.getElementById('preman-demand-amount');
      const copy = document.getElementById('preman-demand-copy');
      const warning = document.getElementById('preman-demand-warning');
      const payButton = document.getElementById('preman-pay-btn');
      if (name) name.textContent = `${preman.name || 'Preman Kampung'}${isExpert ? ` • Expert (${preman.crewCount || 2} orang)` : ''}`;
      if (tierEl) tierEl.textContent = isExpert ? 'Ancaman Expert • Diminta sekarang' : 'Diminta sekarang';
      if (amountEl) amountEl.textContent = `Rp ${fmtRp(demandAmount)}`;
      if (copy) copy.textContent = `${isExpert ? 'Geng preman senior (2 orang) telah tiba di gerbang' : 'Preman telah tiba di gerbang'} dan meminta uang keamanan Rp ${fmtRp(demandAmount)} untuk kos ${state.kosName}. Pilih keputusan Juragan.`;
      if (warning) {
        warning.textContent = isExpert
          ? 'Mode Expert (Lv 3+): jika ditolak, mereka kembali dengan intimidasi lebih berat besok. Pos Security Lv 3+ membantu meredam dampak rating & kepuasan.'
          : 'Jika ditolak, mereka akan kembali besok. Rating kos turun 1 poin dan kepuasan penghuni ikut turun.';
      }
      if (payButton) {
        const canPay = Number(state.money) >= demandAmount;
        payButton.disabled = !canPay;
        payButton.textContent = `Bayar Rp ${fmtRp(demandAmount)}`;
        payButton.title = canPay ? `Bayar jatah Rp ${fmtRp(demandAmount)}` : 'Saldo KosBank belum cukup untuk membayar';
        payButton.className = `game-btn rounded-xl px-3 py-2.5 text-[11px] font-black ${canPay ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400' : 'cursor-not-allowed bg-slate-800 text-slate-500 opacity-70'}`;
      }
      modal.classList.remove('hidden');
    }

    function closePremanDemandModal() {
      document.getElementById('preman-demand-modal')?.classList.add('hidden');
      const canResume = !state.pnlModalOpen && !state.rentModalOpen && !state.workModalOpen && !state.lateRentDecisionModalOpen;
      if (canResume && state.timeSpeed === 0 && state.savedSpeedBeforePreman > 0) {
        setSpeed(state.savedSpeedBeforePreman);
      }
      state.savedSpeedBeforePreman = 10;
    }

    function resolvePremanDemand(pay) {
      const preman = state.randomEvents?.preman;
      if (preman?.status !== 'offered') return;
      const demandAmount = getPremanDemandAmount(preman);
      const isExpert = preman.tier === 'expert';
      if (pay && Number(state.money) < demandAmount) {
        showToast(`Saldo KosBank belum cukup untuk membayar Rp ${fmtRp(demandAmount)}.`, 'warn');
        return;
      }
      if (pay) {
        recordTransaction(-demandAmount, `Jatah preman / ormas kampung${isExpert ? ' (Expert)' : ''}`, 'expense', 'opex');
        preman.status = 'idle';
        preman.lastOutcome = 'paid';
        preman.punishDay = 0;
        preman.nextCheckDay = state.day + Math.floor(rand(isExpert ? 7 : 9, isExpert ? 13 : 16));
        sendPremanCrewLeaving('calm');
        showToast(`Permintaan Rp ${fmtRp(demandAmount)} dibayar. Preman meninggalkan gerbang kos.`, 'success');
      } else {
        preman.status = 'refused';
        preman.lastOutcome = 'refused';
        preman.punishDay = state.day + 1;
        sendPremanCrewLeaving('angry');
        showToast('Permintaan ditolak. Mereka mengancam akan kembali besok.', 'warn');
      }
      closePremanDemandModal();
      updateHUD();
      renderPhoneIfOpen();
      scheduleAutoSave();
    }

    function createWeddingRentalOffer() {
      const wedding = state.randomEvents.wedding;
      const renterName = chooseWeddingRenterName(wedding.renterName);
      const eventId = `wedding-${state.day}-${Math.floor(Math.random() * 1_000_000)}`;
      Object.assign(wedding, {
        id: eventId,
        status: 'offered',
        renterName,
        offerDay: state.day,
        expiresDay: state.day + 2,
        startDay: 0,
        endDay: 0,
        startGameMinutes: 0,
        endGameMinutes: 0
      });
      wedding.nextCheckDay = getNextLandRentalOfferDay(state.day);
      const chat = ensureRandomEventChat('wedding-rental', `${renterName} · Sewa Hajatan`);
      chat.priority = true;
      addChatMessage(
        chat,
        renterName,
        `Assalamu'alaikum, Pak/Bu Juragan. Keluarga kami sedang menyiapkan hajatan pernikahan dan ingin menyewa halaman parkir kos selama dua hari. Kami menawarkan Rp 20.000.000 untuk sewanya. Apakah halaman bisa kami gunakan?`,
        'them',
        `${eventId}:offer`,
        { priority: true }
      );
    }

    function resolveWeddingRental(choice) {
      const wedding = state.randomEvents.wedding;
      if (wedding?.status !== 'offered') return;
      const chat = state.chats.find((item) => item.id === 'wedding-rental');
      if (!chat) return;
      chat.priority = false;
      if (choice === 'accept') {
        wedding.status = 'active';
        const rentalWindow = getWeddingRentalWindow(state.gameMinutes, 2);
        wedding.startGameMinutes = rentalWindow.startGameMinutes;
        wedding.endGameMinutes = rentalWindow.endGameMinutes;
        wedding.startDay = getGameDay(wedding.startGameMinutes);
        wedding.endDay = getGameDay(wedding.endGameMinutes);
        addChatMessage(chat, 'Juragan', 'Baik, halaman parkir bisa disewa untuk hajatan dengan biaya Rp 20.000.000.', 'me');
        recordTransaction(20_000_000, 'Sewa halaman parkir untuk hajatan pernikahan', 'income', 'rev');
        addChatMessage(chat, wedding.renterName, 'Alhamdulillah, terima kasih banyak, Pak/Bu. Kami akan menjaga kebersihan dan mengembalikan halaman setelah acara.');
        syncWeddingTent();
        audio.cash();
        showToast(`Sewa hajatan diterima: Rp 20.000.000 masuk. Tenda & panggung dangdut mulai dipasang ${wedding.startDay > state.day ? 'besok ' : ''}pukul 06.00 (acara 07.00).`, 'success');
      } else {
        wedding.status = 'declined';
        wedding.nextCheckDay = getNextLandRentalOfferDay(state.day);
        addChatMessage(chat, 'Juragan', 'Maaf, halaman parkir belum bisa disewakan untuk acara kali ini.', 'me');
        addChatMessage(chat, wedding.renterName, 'Baik, Pak/Bu. Terima kasih sudah memberi kabar. Semoga lain waktu ada kesempatan.');
        showToast('Tawaran sewa hajatan ditolak.', 'info');
      }
      updateHUD();
      renderPhoneIfOpen();
      scheduleAutoSave();
    }

    function getEligibleRomanceResidents() {
      return state.rooms
        .filter((room) => room.tenant && !room.coTenant && !room.bankSeized && room.tenant.motoState === 'resident')
        .map((room) => ({ room, tenant: room.tenant }));
    }

    function startRandomTenantRomance() {
      const used = new Set(state.randomEvents.usedRomanceTenantIds);
      const candidates = getEligibleRomanceResidents().filter(({ tenant }) => !used.has(tenant.id));
      if (candidates.length < 2) return false;
      const initiator = pick(candidates);
      const otherCandidates = candidates.filter((entry) => entry.tenant !== initiator.tenant);
      const partner = pick(otherCandidates);
      const eventId = `romance-${state.day}-${Math.floor(Math.random() * 1_000_000)}`;
      const chatId = eventId;
      const romance = state.randomEvents.romance;
      Object.assign(romance, {
        id: eventId,
        chatId,
        status: 'pending_choice',
        tenantAId: initiator.tenant.id,
        tenantBId: partner.tenant.id,
        stage: 0,
        supportCount: 0,
        nextMessageDay: 0
      });
      state.randomEvents.usedRomanceTenantIds.push(initiator.tenant.id, partner.tenant.id);
      const chat = ensureRandomEventChat(chatId, `${initiator.tenant.name} · Cerita Hati`);
      addChatMessage(chat, initiator.tenant.name, `Juragan, aku ingin cerita sedikit. Aku sepertinya mulai suka sama ${partner.tenant.name} dari kamar ${partner.room.label}. Menurut Juragan, aku sebaiknya mencoba mengenalnya lebih dekat?`);
      return true;
    }

    function resolveTenantRomanceChoice(choice) {
      const romance = state.randomEvents.romance;
      const chat = state.chats.find((item) => item.id === romance?.chatId);
      if (!chat) return;
      if (romance.status === 'pending_choice') {
        const tenant = getTenantById(getTenantRoomById(romance.tenantAId), romance.tenantAId);
        const sender = tenant?.name || chat.name.split(' · ')[0];
        if (choice === 'ignore') {
          romance.status = 'ignored';
          romance.nextCheckDay = state.day + Math.floor(rand(8, 15));
          addChatMessage(chat, 'Juragan', 'Terima kasih sudah cerita. Untuk sekarang aku belum bisa ikut campur, ya.', 'me');
          addChatMessage(chat, sender, 'Tidak apa-apa, Juragan. Terima kasih sudah membaca ceritaku. Aku akan tetap menghormati keputusannya.');
        } else if (choice === 'support') {
          romance.supportCount += 1;
          romance.stage = romance.supportCount;
          if (romance.supportCount >= 3) {
            romance.status = 'marriage_decision';
            const hostRoom = getTenantRoomById(romance.tenantAId);
            const rentUpdate = calculateCohabitRentUpdate(hostRoom?.rentPrice || 0);
            romance.cohabitSurcharge = rentUpdate.surcharge;
            addChatMessage(chat, 'Juragan', 'Aku mendukung kalian untuk membicarakan hubungan ini dengan serius.', 'me');
            addChatMessage(chat, sender, `Terima kasih, Juragan. Kami sudah saling menyampaikan perasaan dan ingin menikah. Kalau nanti menikah, apakah kami boleh tinggal bersama dalam satu kamar kos? (Jika diizinkan, berlaku tambahan biaya sewa +25%: +Rp ${fmtRp(rentUpdate.surcharge)}/bln menjadi Rp ${fmtRp(rentUpdate.newRent)}/bln)`);
          } else {
            romance.status = 'waiting';
            romance.nextMessageDay = state.day + Math.floor(rand(2, 4));
            addChatMessage(chat, 'Juragan', 'Aku mendukungmu. Kenali dia baik-baik dan bicarakan dengan jujur, ya.', 'me');
            addChatMessage(chat, sender, 'Makasih, Juragan. Aku akan mencoba bicara baik-baik dengannya dan kabari Juragan lagi.');
          }
        }
      } else if (romance.status === 'marriage_decision' && ['allow', 'separate'].includes(choice)) {
        const hostRoom = getTenantRoomById(romance.tenantAId);
        const partnerRoom = getTenantRoomById(romance.tenantBId);
        const host = getTenantById(hostRoom, romance.tenantAId);
        const partner = getTenantById(partnerRoom, romance.tenantBId);
        if (choice === 'allow' && hostRoom && partnerRoom && host && partner && hostRoom !== partnerRoom && !hostRoom.coTenant) {
          const rentUpdate = calculateCohabitRentUpdate(hostRoom.rentPrice);
          const avgSatisfaction = ((Number(host.satisfaction) || 85) + (Number(partner.satisfaction) || 85)) / 2;
          const agreeChance = avgSatisfaction >= 85 ? 0.68 : avgSatisfaction >= 72 ? 0.55 : 0.42;
          const tenantAgreed = Math.random() < agreeChance;
          romance.cohabitSurcharge = rentUpdate.surcharge;
          romance.cohabitAgreed = tenantAgreed;
          addChatMessage(chat, 'Juragan', `Kalian boleh tinggal bersama di ${hostRoom.label}, dengan tambahan biaya sewa 25% (+Rp ${fmtRp(rentUpdate.surcharge)}/bln) sehingga menjadi Rp ${fmtRp(rentUpdate.newRent)}/bln. Bagaimana, setuju?`, 'me');
          if (tenantAgreed) {
            const oldPartnerRoom = partnerRoom;
            const moveRoute = [
              ...buildPathFromRoomToInnerGate(oldPartnerRoom, partner.mesh.position),
              ...buildPathToRoom(new THREE.Vector3(GATE_CENTER_X, 0.06, BLUE_PATH_BACK_Z), hostRoom)
            ];
            if (oldPartnerRoom.parkedMoto) {
              scene.remove(oldPartnerRoom.parkedMoto);
              oldPartnerRoom.parkedMoto = null;
            }
            if (oldPartnerRoom.motoSlotIdx >= 0) delete state.usedMotoSlots[oldPartnerRoom.motoSlotIdx];
            oldPartnerRoom.motoSlotIdx = -1;
            oldPartnerRoom.tenant = null;
            oldPartnerRoom.motorTheftPending = false;
            oldPartnerRoom.motorTheftCompensation = 0;
            oldPartnerRoom.cleanerNpcId = null;
            state.pendingRentBills = state.pendingRentBills.filter((bill) => bill.roomLabel !== oldPartnerRoom.label);
            hostRoom.cohabitBaseRent = rentUpdate.baseRent;
            hostRoom.cohabitSurcharge = rentUpdate.surcharge;
            hostRoom.rentPrice = rentUpdate.newRent;
            partner.isCohabitant = true;
            partner.maritalStatus = 'married_cohabiting';
            partner.spouseName = host.name;
            partner.role = 'Pasangan / Menikah';
            host.maritalStatus = 'married_cohabiting';
            host.spouseName = partner.name;
            host.role = 'Penghuni Kos (Menikah)';
            partner.room = hostRoom.label;
            partner.roomLabel = hostRoom.label;
            partner.nextRentBillDay = host.nextRentBillDay;
            partner.rentDayIndex = host.rentDayIndex || 0;
            partner.rentArrears = 0;
            partner.rentArrearsCount = 0;
            partner.rentDecisionPending = false;
            partner.routineState = 'idle';
            partner.currentActivityLabel = `Pindah bersama ke ${hostRoom.label}`;
            partner.walkQueue = moveRoute;
            partner.activity = 'walk';
            hostRoom.coTenant = partner;
            romance.status = 'cohabiting';
            const tenantChat = state.chats.find((item) => item.id === partner.id);
            if (tenantChat) tenantChat.name = `${partner.name} (${hostRoom.label})`;
            addChatMessage(chat, host.name, `Kami setuju, Juragan! Tambahan 25% (+Rp ${fmtRp(rentUpdate.surcharge)}/bln) tidak masalah, total sewa ${hostRoom.label} jadi Rp ${fmtRp(rentUpdate.newRent)}/bln. Terima kasih sudah mengizinkan kami tinggal bersama.`);
            showToast(`✅ ${host.name} & ${partner.name} setuju (+25% sewa: Rp ${fmtRp(rentUpdate.newRent)}/bln) dan tinggal bersama di ${hostRoom.label}!`, 'success');
          } else {
            romance.status = 'cancelled';
            romance.cohabitAgreed = false;
            addChatMessage(chat, host.name, `Mohon maaf Juragan, setelah kami hitung lagi kami belum setuju dengan tambahan biaya 25% (+Rp ${fmtRp(rentUpdate.surcharge)}/bln). Jadi kami memutuskan pindah dari kos ya. Terima kasih banyak atas waktunya 🙏`);
            showToast(`🚪 ${host.name} & ${partner.name} tidak setuju dengan tambahan +25% sewa, sehingga memutuskan pindah dari kos.`, 'warn');
            const repBeforeMove = state.reputation;
            const moveReason = 'setelah menolak tambahan biaya sewa tinggal bersama (+25%)';
            evictTenant(partnerRoom, moveReason, { reputationAfter: repBeforeMove });
            evictTenant(hostRoom, moveReason, { reputationAfter: repBeforeMove });
          }
        } else {
          romance.status = 'married_separate';
          if (host) {
            host.maritalStatus = 'married_separate';
            host.spouseName = partner?.name || 'Pasangan';
            host.role = 'Penghuni Kos (Menikah)';
          }
          if (partner) {
            partner.maritalStatus = 'married_separate';
            partner.spouseName = host?.name || 'Pasangan';
            partner.role = 'Penghuni Kos (Menikah)';
          }
          addChatMessage(chat, 'Juragan', 'Selamat atas pernikahannya. Untuk saat ini kalian tetap tinggal di kamar masing-masing, ya.', 'me');
          addChatMessage(chat, host?.name || 'Penghuni kos', 'Baik, Juragan. Kami mengerti dan akan tetap tinggal terpisah. Terima kasih sudah memberi keputusan.');
          showToast('Pasangan menikah dan tetap tinggal di kamar masing-masing.', 'info');
        }
        romance.nextCheckDay = state.day + Math.floor(rand(10, 18));
        updateDailyMissionProgress();
        updateHUD();
      }
      renderPhoneIfOpen();
      scheduleAutoSave();
    }

    function updateRandomKosEvents() {
      const events = state.randomEvents;
      if (!events) return;
      const day = Math.max(1, Math.floor(Number(state.day) || 1));
      let changed = false;
      const wedding = events.wedding;
      const hasWeddingMinuteWindow = Number(wedding.endGameMinutes) > Number(wedding.startGameMinutes);
      if (wedding.status === 'active'
        && (hasWeddingMinuteWindow ? state.gameMinutes >= Number(wedding.endGameMinutes) : day >= wedding.endDay)) {
        finishWeddingRental(wedding, day);
        changed = true;
      } else if (wedding.status === 'offered' && day > wedding.expiresDay) {
        wedding.status = 'expired';
        wedding.nextCheckDay = getNextLandRentalOfferDay(day);
        const chat = ensureRandomEventChat('wedding-rental', `${wedding.renterName || 'Penyewa Hajatan'} · Sewa Hajatan`);
        chat.priority = false;
        addChatMessage(chat, wedding.renterName || 'Penyewa Hajatan', 'Karena belum ada kabar, kami sudah mendapat tempat lain untuk acara. Terima kasih, Pak/Bu.');
        changed = true;
      } else if (['idle', 'declined', 'expired', 'complete'].includes(wedding.status) && day >= wedding.nextCheckDay) {
        createWeddingRentalOffer();
        changed = true;
      }

      // Trash Center bisa penuh secara acak (atau saat mencapai kapasitas sesuai level upgrade) dan memicu komplain penghuni
      for (const block of state.blocks) {
        if (!block.trashCenterPurchased) continue;
        const tcTier = getTrashCenterTier(getTrashCenterLevel(block));
        const tcCap = tcTier.capacity;
        if (!block.trashCenterFull) {
          if (!Number(block.trashCenterNextFullDay)) {
            block.trashCenterNextFullDay = day + Math.floor(rand(tcTier.refillMinDays, tcTier.refillMaxDays));
            changed = true;
          } else if (day >= block.trashCenterNextFullDay || Number(block.trashCenterCount) >= tcCap) {
            markTrashCenterFull(block);
            changed = true;
          }
        } else if (block.trashCenterLastComplaintDay !== day) {
          sendTrashFullComplaint(block, { isFirstNotice: false });
          changed = true;
        }
      }

      const romance = events.romance;
      if (romance.status === 'waiting' && day >= romance.nextMessageDay) {
        const tenant = getTenantById(getTenantRoomById(romance.tenantAId), romance.tenantAId);
        const partner = getTenantById(getTenantRoomById(romance.tenantBId), romance.tenantBId);
        if (!tenant || !partner) {
          romance.status = 'cancelled';
          romance.nextCheckDay = day + Math.floor(rand(8, 15));
        } else {
          romance.status = 'pending_choice';
          const chat = state.chats.find((item) => item.id === romance.chatId);
          const text = romance.stage === 1
            ? `Aku sudah beberapa kali ngobrol dengan ${partner.name}. Rasanya kami cocok dan ingin menjalani hubungan dengan sungguh-sungguh. Menurut Juragan, aku sebaiknya lanjut?`
            : `Kami makin yakin dengan hubungan ini, Juragan. Aku ingin melamar ${partner.name}. Aku boleh lanjut membicarakan pernikahan dengannya?`;
          if (chat) addChatMessage(chat, tenant.name, text);
        }
        changed = true;
      } else if (['idle', 'ignored', 'cancelled', 'cohabiting', 'married_separate'].includes(romance.status) && day >= romance.nextCheckDay) {
        romance.nextCheckDay = day + Math.floor(rand(6, 12));
        if (Math.random() < 0.24) startRandomTenantRomance();
        changed = true;
      }

      const preman = events.preman;
      const expertThreat = isExpertThreatTier();
      if (preman.status === 'refused' && day >= preman.punishDay) {
        const hasRetaliationCrew = state.npcs.some((npc) => npc.isPreman && npc.premanMode === 'retaliate');
        if (!hasRetaliationCrew) {
          spawnPremanCrew({
            eventId: preman.id || `preman-retaliate-${day}`,
            name: preman.name || (expertThreat ? 'Geng Preman Senior' : 'Preman Kampung'),
            expert: preman.tier === 'expert' || expertThreat,
            mode: 'retaliate'
          });
          showToast(`⚠️ ${preman.name || 'Preman Kampung'} datang kembali ke gerbang kos!`, 'danger');
          changed = true;
        }
      } else if (preman.status === 'idle' && day >= preman.nextCheckDay) {
        preman.nextCheckDay = day + Math.floor(rand(expertThreat ? 4 : 5, expertThreat ? 8 : 10));
        const premanChance = expertThreat ? 0.34 : 0.24;
        if (Math.random() < premanChance) {
          const eventId = `preman-${day}-${Math.floor(Math.random() * 1_000_000)}`;
          const premanName = expertThreat
            ? pick(['Bos Preman Senior', 'Ormas Penguasa Wilayah', 'Geng Keamanan Malam'])
            : pick(['Preman Kampung', 'Ormas Setempat', 'Perwakilan Keamanan']);
          if (Math.random() < getPremanBlockChance()) {
            spawnPremanCrew({ eventId, name: premanName, expert: expertThreat, mode: 'blocked' });
            showToast(`🚨 ${premanName} menuju gerbang — Pos Security bersiaga menghadang!`, 'warn');
          } else {
            preman.status = 'offered';
            preman.id = eventId;
            preman.name = premanName;
            preman.tier = expertThreat ? 'expert' : 'standard';
            preman.crewCount = expertThreat ? 2 : 1;
            preman.demandAmount = expertThreat ? 7_500_000 : PREMAN_DEMAND_AMOUNT;
            preman.demandDay = day;
            preman.punishDay = 0;
            preman.resumeSpeed = state.timeSpeed > 0 ? state.timeSpeed : 10;
            spawnPremanCrew({ eventId, name: premanName, expert: expertThreat, mode: 'demand' });
            showToast(`🚨 ${premanName}${expertThreat ? ' (2 orang • Expert)' : ''} sedang berjalan menuju gerbang kos!`, 'danger');
          }
        }
        changed = true;
      } else if (preman.status === 'offered') {
        const hasDemandCrew = state.npcs.some((npc) => npc.isPreman && npc.premanMode === 'demand');
        if (!hasDemandCrew) {
          spawnPremanCrew({
            eventId: preman.id || `preman-${day}`,
            name: preman.name || 'Preman Kampung',
            expert: preman.tier === 'expert',
            mode: 'demand',
            startAtGate: true
          });
        }
        const leaderArrived = state.npcs.some((npc) => npc.isPreman && npc.isPremanLeader && npc.premanPhase === 'waiting');
        if (leaderArrived) showPremanDemandModal();
      }
      syncWeddingTent();
      if (changed) scheduleAutoSave();
    }

    function pickFreshTenantReply(chat, tenant, replies) {
      const recentReplies = new Set(
        chat.messages.slice(-8)
          .filter((entry) => entry.from === 'them' && entry.sender === tenant.name)
          .map((entry) => entry.text)
      );
      const freshReplies = replies.filter((reply) => !recentReplies.has(reply));
      return pick(freshReplies.length > 0 ? freshReplies : replies);
    }

    function createRelevantTenantReply(chat, room, message, tenantOverride = room.tenant) {
      const text = message.toLocaleLowerCase('id-ID');
      const tenant = tenantOverride;
      const dailyRent = getDailyRentAmount(room.rentPrice);

      if (/\b(air|bocor|wc|toilet|kamar mandi|keran|pipa|listrik|lampu|ac|rusak|perbaiki)\b/.test(text)) {
        return pickFreshTenantReply(chat, tenant, [
          'Oh iya, makasih sudah ngabarin, Pak. Nanti saya coba cek juga ya.',
          'Waduh, baik Pak. Kalau masih bermasalah nanti saya kabari lagi.',
          'Siap Pak, makasih. Nanti saya lihat dulu ya 🙏'
        ]);
      }
      if (/\b(motor|parkir|satpam|security|maling|portal|keamanan)\b/.test(text)) {
        return state.securityHired
          ? pickFreshTenantReply(chat, tenant, [
            'Aman kok, tadi satpam juga kelihatan jaga. Makasih ya, Pak.',
            'Iya Pak, parkiran sejauh ini aman 🙂',
            'Siap Pak, terima kasih sudah mengingatkan 🙏'
          ])
          : pickFreshTenantReply(chat, tenant, [
            'Siap Pak, nanti saya kunci setang juga biar lebih aman.',
            'Iya Pak, makasih sudah ngingetin. Saya lebih hati-hati ya.',
            'Oke Pak, motornya saya pastikan terkunci 🙏'
          ]);
      }
      if (/\b(sewa|tagihan|bayar|pembayaran|uang kos|lunas)(?:nya)?\b/.test(text)) {
        if (/\b(berapa|nominal|jumlah|rincian|total)\b/.test(text)) {
          return `Iya Pak, tagihan hari ini Rp ${fmtRp(dailyRent)} ya 🙂`;
        }
        return pickFreshTenantReply(chat, tenant, [
          'Siap Pak, saya usahakan bayar sesuai jadwal ya.',
          'Iya Pak, nanti saya kabari kalau sudah transfer 🙏',
          'Oke Pak, soal pembayaran sudah saya ingat.'
        ]);
      }
      if (/\b(sampah|bersih|sapu|kebersihan)\b/.test(text)) {
        return room.trashPiles.length > 0
          ? pickFreshTenantReply(chat, tenant, [
            'Iya Pak, maaf belum sempat saya bereskan. Nanti saya sapu ya 🧹',
            'Waduh, iya Pak. Saya bereskan sekarang, maaf ya.',
            'Maaf Pak, tadi kelewat. Saya rapikan sebentar lagi 🙏'
          ])
          : pickFreshTenantReply(chat, tenant, [
            'Siap Pak, nanti saya rapikan kalau ada yang kotor.',
            'Oke Pak, saya jaga tetap bersih ya.',
            'Iya Pak, makasih sudah mengingatkan 🙂'
          ]);
      }
      if (/\b(berisik|bising|suara|musik|tenang)\b/.test(text)) {
        return pickFreshTenantReply(chat, tenant, [
          'Hehe iya, maaf Pak. Saya kecilin sekarang ya.',
          'Siap Pak, maaf kalau tadi berisik 🙏',
          'Oke Pak, saya pelankan. Terima kasih sudah ngasih tahu.'
        ]);
      }
      if (/\b(makasih|terima kasih|thanks|apresiasi)\b/.test(text)) {
        return pickFreshTenantReply(chat, tenant, [
          'Sama-sama, Pak 🙂',
          'Hehe siap, Pak. Makasih juga 🙏',
          'Iya Pak, sama-sama ya.'
        ]);
      }
      if (/^assalam/.test(text)) {
        return pickFreshTenantReply(chat, tenant, [
          'Waalaikumsalam, Pak 🙏',
          'Waalaikumsalam Pak 🙂',
          'Waalaikumsalam, ada apa ya Pak?'
        ]);
      }
      if (/^(halo|hai|hei)\b/.test(text)) {
        return pickFreshTenantReply(chat, tenant, [
          'Halo Pak 🙂',
          'Hai Pak, ada apa?',
          'Iya Pak, kenapa?'
        ]);
      }
      const timeGreeting = text.match(/\b(pagi|siang|sore|malam)\b/);
      if (timeGreeting) {
        const greeting = timeGreeting[1];
        const capitalizedGreeting = `${greeting.charAt(0).toUpperCase()}${greeting.slice(1)}`;
        return pickFreshTenantReply(chat, tenant, [
          `${capitalizedGreeting} juga, Pak 😊`,
          `Iya Pak, selamat ${greeting} 🙂`,
          `Selamat ${greeting} juga, Pak.`
        ]);
      }
      if (/\b(kenapa|gimana|bagaimana|apa|kok|kapan|di mana|dimana)\b|\?/.test(text)) {
        return pickFreshTenantReply(chat, tenant, [
          'Hmm, yang bagian mana ya Pak? Biar saya nggak salah nangkep.',
          'Boleh dijelasin sedikit lagi, Pak? Saya takut salah paham.',
          'Maksudnya yang tadi itu, Pak?'
        ]);
      }
      return pickFreshTenantReply(chat, tenant, [
        'Iya Pak, siap 🙂',
        'Oke Pak, makasih sudah ngabarin.',
        'Siap, Pak. Nanti saya kabari lagi ya.',
        'Oh begitu, Pak. Baik, saya ingat ya 🙏'
      ]);
    }

    function sendOwnerWhatsAppMessage(chat, message) {
      const text = message.trim();
      if (!text) return;
      if (chat.id === TRASH_COLLECTOR_CHAT_ID) {
        requestTrashPickup();
        return;
      }
      addChatMessage(chat, 'Juragan', text, 'me');

      const room = chat.isGroup
        ? pick(state.rooms.filter((candidate) => candidate.tenant)) || null
        : state.rooms.find((candidate) => candidate.tenant?.id === chat.id || candidate.coTenant?.id === chat.id) || null;
      const respondingTenant = chat.isGroup ? room?.tenant : getTenantById(room, chat.id);

      if (INAPPROPRIATE_OWNER_CHAT.test(text)) {
        const response = 'Pak/Bu, pesan itu membuat saya tidak nyaman. Mohon jaga batas dan tetap profesional.';
        const affectedTenantName = respondingTenant?.name;
        if (respondingTenant) {
          addChatMessage(chat, respondingTenant.name, response, 'them');
          const reputationBefore = state.reputation;
          evictTenant(room, 'setelah menerima pesan tidak pantas dari pemilik kos');
          state.reputation = Math.max(0, +(reputationBefore - 0.5).toFixed(2));
        } else {
          const responseSender = chat.isGroup ? 'Pak Slamet (Penjaga)' : 'Sistem';
          addChatMessage(chat, responseSender, chat.isGroup
            ? 'Mohon gunakan grup kos untuk komunikasi yang sopan dan berkaitan dengan kebutuhan penghuni.'
            : 'Penghuni ini sudah tidak tinggal di kos.');
          state.reputation = Math.max(0, +(state.reputation - 0.25).toFixed(2));
        }
        updateHUD();
        if (affectedTenantName) renderPhoneIfOpen();
        showToast(affectedTenantName
          ? `Rating turun karena pesan tidak pantas. ${affectedTenantName} memutuskan pindah.`
          : 'Rating turun karena pesan tidak pantas.', 'danger');
        scheduleAutoSave();
        return;
      }

      if (!respondingTenant) {
        addChatMessage(chat, chat.isGroup ? 'Pak Slamet (Penjaga)' : 'Sistem', chat.isGroup
          ? 'Belum ada penghuni aktif yang bisa membalas di grup saat ini.'
          : 'Penghuni ini sudah tidak tinggal di kos.');
        return;
      }
      addChatMessage(chat, respondingTenant.name, createRelevantTenantReply(chat, room, text, respondingTenant), 'them');
    }

    function generateApplicant(boost = 1.0, { silent = false, deferRender = false } = {}) {
      if (state.securityLevel < 1) return;
      if (state.applicants.length >= 6) return;
      const emptyRooms = state.rooms.filter((r) => !r.tenant && !r.bankSeized);
      if (emptyRooms.length === 0) return;
      const isF = Math.random() < 0.48;
      const gender = isF ? 'F' : 'M';
      const hijab = isF && Math.random() < 0.5;
      const name = `${pick(isF ? FIRST_NAMES_F : FIRST_NAMES_M)} ${pick(LAST_NAMES)}`;
      const shirt = pick(SHIRT_COLORS);
      const skin = pick(SKIN_TONES);
      const habit = pick(HABIT_TRAITS);
      const targetRm = pick(emptyRooms);
      const app = {
        id: uid('app'), name, gender, hijab, shirt, skin,
        job: pick(JOBS),
        bio: pick(BIOS),
        habit,
        budget: Math.round((targetRm.rentPrice + (boost > 1.5 ? 180_000 : 0) + rand(-60_000, 220_000)) / 50_000) * 50_000,
        motoColor: pick([0xdc2626, 0x0f172a, 0x0284c7, 0x16a34a, 0xd97706, 0x6d28d9]),
        avatar: generateAvatarDataURL({ gender, shirt, skin, hijab }),
        time: fmtStamp()
      };
      state.applicants.unshift(app);
      if (!silent) {
        if (!(state.phoneOpen && state.phoneApp === 'pencari')) state.applicantsUnread = (Number(state.applicantsUnread) || 0) + 1;
        showToast(`📩 Calon penghuni baru: ${app.name} (${app.job})`, 'info');
        audio.wa();
      }
      updateBadge();
      if (!deferRender) renderPhoneIfOpen();
    }

    function regenerateApplicants() {
      if (state.securityLevel < 1) {
        showToast('Bangun Pos Security hingga Level 1 sebelum mencari penyewa.', 'warn');
        return;
      }
      if (!state.rooms.some((room) => !room.tenant && !room.bankSeized)) {
        showToast('Tidak ada kamar kosong untuk menerima calon penghuni.', 'warn');
        return;
      }
      state.applicants.length = 0;
      while (state.applicants.length < 6) {
        const previousCount = state.applicants.length;
        generateApplicant(1.0, { silent: true, deferRender: true });
        if (state.applicants.length === previousCount) break;
      }
      state.applicantsUnread = state.phoneOpen && state.phoneApp === 'pencari' ? 0 : state.applicants.length;
      updateBadge();
      renderPhoneIfOpen();
      scheduleAutoSave();
      showToast(`🔄 Daftar calon penghuni diperbarui (${state.applicants.length} calon).`, 'success');
    }

    function findFreeMotoSlot(blockId = null, preferredRoomLabel = null) {
      if (preferredRoomLabel) {
        const preferredIdx = getRoomMotoSlotIndex({ blockId, label: preferredRoomLabel });
        if (preferredIdx >= 0 && !state.usedMotoSlots[preferredIdx]) return preferredIdx;
      }
      if (blockId) {
        const blockIdx = MOTO_SLOTS.findIndex((s) => s.blockId === blockId && !state.usedMotoSlots[MOTO_SLOTS.indexOf(s)]);
        if (blockIdx >= 0) return blockIdx;
      }
      for (let i = 0; i < MOTO_SLOTS.length; i++) {
        if (!state.usedMotoSlots[i]) return i;
      }
      return -1;
    }

    function acceptApplicant(appId, roomLabel = null) {
      if (state.securityLevel < 1) {
        showToast('Bangun Pos Security hingga Level 1 sebelum menerima penyewa.', 'warn');
        return;
      }
      const idx = state.applicants.findIndex((a) => a.id === appId);
      if (idx === -1) return;
      const emptyRooms = state.rooms.filter((r) => !r.tenant && !r.bankSeized);
      if (emptyRooms.length === 0) {
        showToast('Semua kamar sudah penuh! Bangun kamar tambahan di Blok B–E terlebih dahulu.', 'warn');
        return;
      }
      const rm = (roomLabel && emptyRooms.find((r) => r.label === roomLabel)) || emptyRooms[0];
      const app = state.applicants.splice(idx, 1)[0];

      state.reputation = Math.min(5.0, +(state.reputation + 0.04).toFixed(2));
      audio.cash();

      // Buat penyewa 3D masuk naik motor dari gerbang -> parkir permanen -> jalan bawa tas & koper
      const npc = createRealisticHuman({
        name: app.name, role: 'Penghuni Kos', room: rm.label, job: app.job,
        gender: app.gender, shirt: app.shirt, skin: app.skin, hijab: app.hijab,
        activity: 'ride', roomLabel: rm.label, isTenant: true, mood: 92, habit: app.habit
      });
      npc.satisfaction = Math.round(Math.max(74, Math.min(98, (Number(npc.mood) || 88) + rand(-8, 9))));
      npc.lastSatisfactionDay = state.day;
      npc.nextRentBillDay = state.day + 1;
      const firstDayRent = getRentInstallmentAmount(rm.rentPrice, 0);
      npc.rentDayIndex = 1;
      npc.rentArrears = 0;
      npc.rentArrearsCount = 0;
      npc.rentDecisionPending = false;
      rm.tenant = npc;
      state.pendingRentBills.push({
        id: uid('bill'),
        roomLabel: rm.label,
        tenantName: npc.name,
        monthlyRent: rm.rentPrice,
        days: 1,
        amount: firstDayRent,
        arrearsAmount: 0,
        billDay: state.day
      });
      updateDailyMissionProgress();

      const slotIdx = findFreeMotoSlot(rm.blockId, rm.label);
      const motoMesh = buildMotorcycleMesh(app.motoColor);
      if (slotIdx !== -1) {
        state.usedMotoSlots[slotIdx] = rm.label;
        npc.motoSlotIdx = slotIdx;
        rm.motoSlotIdx = slotIdx;
        const slot = MOTO_SLOTS[slotIdx];
        const mGrp = new THREE.Group();
        // Spawn dari ujung jalan barat -> melewati depan Pos Security dulu -> masuk portal -> parkiran motor blok masing-masing
        mGrp.position.set(SPAWN_ROAD_WEST_X, 0.05, 18.25);
        mGrp.rotation.y = Math.PI / 2;
        mGrp.add(motoMesh);
        npc.mesh.position.set(0, 0.34, -0.18);
        mGrp.add(npc.mesh);
        scene.add(mGrp);

        npc.motoGroup = mGrp;
        npc.motoMesh = motoMesh;
        npc.motoState = 'riding';
        const motoRouteToSlot = slot.blockId === 'A'
          ? [
              ...buildPathFromWestRoadToGate(true),
              new THREE.Vector3(slot.x, 0.05, BLUE_PATH_PARKING_Z),
              new THREE.Vector3(slot.x, 0.05, slot.z)
            ]
          : [
              new THREE.Vector3(POS_SECURITY_FRONT_X, 0.05, 18.25),
              new THREE.Vector3(GATE_CENTER_X, 0.05, 18.25),
              new THREE.Vector3(GATE_CENTER_X, 0.05, 12.60),
              new THREE.Vector3(GATE_CENTER_X, 0.05, PORTAL_ENTRY_STOP_Z),
              new THREE.Vector3(GATE_CENTER_X, 0.05, 8.85),
              new THREE.Vector3(GATE_CENTER_X, 0.05, BLUE_PATH_BACK_Z),
              new THREE.Vector3(GANG_CENTER_X, 0.05, BLUE_PATH_BACK_Z),
              new THREE.Vector3(GANG_CENTER_X, 0.05, slot.laneZ),
              new THREE.Vector3(slot.x, 0.05, slot.laneZ),
              new THREE.Vector3(slot.x, 0.05, slot.z)
            ];
        npc.walkQueue = motoRouteToSlot;
        npc.speed = 6.0;
      } else {
        // Fallback jika 20 slot penuh: jalan kaki dari ujung trotoar barat -> depan pos -> portal -> jalur biru
        npc.luggageGroup = buildLuggageGroup();
        npc.mesh.add(npc.luggageGroup);
        npc.mesh.position.set(SPAWN_SIDEWALK_WEST_X, 0.08, 11.20);
        npc.activity = 'walk';
        npc.motoState = 'walking_in';
        npc.walkQueue = [
          ...buildPathFromWestRoadToGate(false),
          ...buildPathToRoom(new THREE.Vector3(GATE_CENTER_X, 0.06, BLUE_PATH_BACK_Z), rm)
        ];
        npc.speed = 2.6;
        scene.add(npc.mesh);
      }

      state.npcs.push(npc);
      ensurePrivateChat(npc);
      addGroupMessage('Sistem', `${app.name} (${app.job}) masuk ke kamar ${rm.label}! Atap blok otomatis transparan agar terlihat jelas.`, 'system');
      addPrivateMessage(npc, `Halo Pak/Bu Juragan! Terima kasih sudah diterima di kamar ${rm.label}. Saya sedang menuju kamar ya 🙏`);
      showToast(`✅ ${app.name} menempati ${rm.label}. Tagihan hari pertama siap di-collect.`, 'success');
      updateHUD();
      updateRoomLabels();
      updateBadge();
      renderPhoneIfOpen();
      scheduleAutoSave();
    }

    function rejectApplicant(appId) {
      const idx = state.applicants.findIndex((a) => a.id === appId);
      if (idx === -1) return;
      const app = state.applicants.splice(idx, 1)[0];
      showToast(`Lamaran ${app.name} ditolak.`, 'info');
      updateBadge();
      renderPhoneIfOpen();
    }

    function buyRoomUpgrade(roomLabel, key) {
      const rm = state.rooms.find((r) => r.label === roomLabel);
      const def = UPGRADE_DEFS[key];
      if (!rm || !def) return;
      const currentLevel = getRoomAssetLevel(rm.upgrades?.[key]);
      const nextTier = getNextRoomUpgradeTier(key, currentLevel);
      if (!nextTier) {
        showToast(`${def.name} di ${rm.label} sudah level maksimum (Lv ${MAX_ROOM_UPGRADE_LEVEL}).`, 'info');
        return;
      }
      if (state.money < nextTier.cost) {
        showToast(`Saldo kurang! Butuh Rp ${fmtRp(nextTier.cost)} untuk ${nextTier.label}.`, 'danger');
        return;
      }
      recordTransaction(-nextTier.cost, `Upgrade ${nextTier.label} (Lv ${nextTier.level}) — Kamar ${rm.label}`, 'expense', 'capex');
      rm.upgrades[key] = nextTier.level;
      rm.rentPrice += nextTier.rentAdd;
      recordDailyMissionEvent('upgrade', key);
      if (rm.upgradeMeshes?.applyLevels) {
        rm.upgradeMeshes.applyLevels(rm.upgrades);
      } else if (rm.upgradeMeshes?.[key]) {
        rm.upgradeMeshes[key].visible = true;
      }
      if (key === 'kasur' && rm.tikarGroup) rm.tikarGroup.visible = false;
      audio.cash();
      showToast(`✨ ${rm.label}: ${nextTier.label} (Lv ${nextTier.level}/3)! Sewa +Rp ${fmtRp(nextTier.rentAdd)}/bln.`, 'success');
      updateHUD();
      renderPhoneIfOpen(true);
      scheduleAutoSave();
    }

    function activatePromo(cat, id) {
      if (state.securityLevel < 1) {
        showToast('Bangun Pos Security hingga Level 1 sebelum mencari penyewa.', 'warn');
        return;
      }
      const def = (PROMO_DEFS[cat] || []).find((p) => p.id === id);
      if (!def) return;
      if (state.money < def.cost) {
        showToast(`Saldo tidak cukup untuk ${def.name}`, 'danger');
        return;
      }
      recordTransaction(-def.cost, `Promosi: ${def.name}`, 'expense', 'opex');
      state.activePromos.push({ ...def, left: def.dur });
      if (cat === 'kol') state.reputation = Math.min(5.0, +(state.reputation + 0.1).toFixed(2));
      state.nextApplicantSec = Math.min(state.nextApplicantSec, state.simSeconds + 2.5);
      audio.cash();
      showToast(`📣 ${def.name} aktif selama ${def.dur} detik!`, 'success');
      updateHUD();
      renderPhoneIfOpen();
    }

    function markGuestArrivedAtRoom(guest) {
      if (!guest?.isGuest || guest.arrivedAtRoom) return;
      const rm = state.rooms.find((room) => room.guestNpc === guest);
      if (!rm?.tenant) return;
      guest.arrivedAtRoom = true;
      rm.guestViolation = true;
      rm.tenant.routineState = 'terrace_guest';
      rm.tenant.currentActivityLabel = 'Menerima Pasangan di Teras ⚠️';
      rm.tenant.walkQueue = buildPathToRoomActivity(rm.tenant.mesh.position, rm, rm.terracePos, true);
      rm.tenant.routineTimer = 6;
      rm.tenant.activity = 'walk';
      addGroupMessage('Pak Slamet (Penjaga)', `⚠️ Info Juragan: ${rm.tenant.name} (${rm.label}) membawa pasangan ke teras. Silakan klik penghuni untuk Tegur/Usir.`);
      showToast(`⚠️ ${rm.tenant.name} (${rm.label}) membawa pasangan ke teras!`, 'warn');
      audio.warn();
      updateHUD();
      if (state.selectedNpc === rm.tenant) showNpcCard(rm.tenant);
      renderPhoneIfOpen();
    }

    function triggerGuestHabit() {
      const candidates = state.rooms.filter((r) =>
        r.tenant && r.tenant.motoState === 'resident' && !r.guestNpc &&
        state.simSeconds >= (r.guestCooldownUntilSec || 0)
      );
      if (candidates.length === 0) return;
      const blockedChance = getGuestBlockChance();
      if (Math.random() < blockedChance) {
        showToast(`🛡️ Pos Security Lv ${state.securityLevel} mencegah tamu tak terdaftar.`, 'success');
        return;
      }
      const prefer = candidates.filter((r) => r.tenant.habit?.id === 'pasangan');
      const rm = prefer.length > 0 ? pick(prefer) : (Math.random() < 0.22 ? pick(candidates) : null);
      if (!rm) return;
      const t = rm.tenant;
      const gGender = t.gender === 'M' ? 'F' : 'M';
      const guest = createRealisticHuman({
        name: `Tamu ${t.name.split(' ')[0]}`, role: 'Tamu / Pasangan', room: `Teras ${rm.label}`,
        job: 'Berkunjung', gender: gGender, shirt: pick(SHIRT_COLORS), skin: pick(SKIN_TONES),
        hijab: gGender === 'F' && Math.random() < 0.4, activity: 'walk', isTenant: false, isGuest: true
      });
      // Tamu dari luar spawn di ujung trotoar barat -> depan Pos Security -> portal -> jalur biru
      guest.mesh.position.set(SPAWN_SIDEWALK_WEST_X, 0.08, 11.20);
      const roomPts = buildPathToRoom(new THREE.Vector3(GATE_CENTER_X, 0.06, BLUE_PATH_BACK_Z), rm);
      roomPts.splice(-2, 2); // Hentikan di luar pintu; tamu menuju teras tanpa menembus kamar.
      roomPts.push(rm.guestPos.clone());
      guest.walkQueue = [
        ...buildPathFromWestRoadToGate(false),
        ...roomPts
      ];
      scene.add(guest.mesh);
      state.npcs.push(guest);
      rm.guestNpc = guest;
      guest.arrivedAtRoom = false;
      rm.guestViolation = false;
    }

    function getFoodDeliveryBoundaryPoint(y = 0.05) {
      return new THREE.Vector3(POS_SECURITY_DELIVERY_X, y, POS_SECURITY_DELIVERY_Z);
    }

    function createFoodParcelMesh(boundary = getFoodDeliveryBoundaryPoint(0.25)) {
      const parcel = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.38, 0.36),
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.78 })
      );
      parcel.position.copy(boundary);
      parcel.castShadow = true;
      parcel.userData.npcCollisionIgnore = true;
      scene.add(parcel);
      return parcel;
    }

    function removeFoodParcel(delivery) {
      if (!delivery?.packageMesh) return;
      scene.remove(delivery.packageMesh);
      delivery.packageMesh.geometry.dispose();
      delivery.packageMesh.material.dispose();
      delivery.packageMesh = null;
    }

    function finishFoodDeliveryIfResolved(delivery) {
      if (!delivery || !delivery.tenantCollected || delivery.courierNpc) return false;
      removeFoodParcel(delivery);
      if (state.activeFoodDelivery === delivery) state.activeFoodDelivery = null;
      return true;
    }

    function finishFoodCourierDeparture(courier) {
      const delivery = state.activeFoodDelivery;
      if (delivery?.courierNpc === courier) {
        delivery.courierNpc = null;
        finishFoodDeliveryIfResolved(delivery);
      }
      removeNpcCleanly(courier);
    }

    function cancelActiveFoodDelivery() {
      const delivery = state.activeFoodDelivery;
      if (!delivery) return;
      const room = state.rooms.find((candidate) => candidate.label === delivery.roomLabel);
      const tenant = room?.tenant?.id === delivery.tenantId ? room.tenant : null;
      if (tenant?.foodDeliveryState) {
        tenant.foodDeliveryState = '';
        tenant.foodOrderName = '';
        tenant.foodPickupReturnRoute = null;
        if (tenant.routineState === 'food_delivery') {
          tenant.routineState = 'idle';
          tenant.walkQueue = buildPathToRoom(tenant.mesh.position, room);
        }
      }
      removeFoodParcel(delivery);
      if (delivery.courierNpc) removeNpcCleanly(delivery.courierNpc);
      state.activeFoodDelivery = null;
    }

    function triggerFoodDelivery() {
      if (state.activeFoodDelivery) return;
      const candidates = state.rooms.filter((room) =>
        room.tenant
        && room.tenant.motoState === 'resident'
        && !room.tenant.foodDeliveryState
        && !room.cleaningActive
        && room.tenant.routineState !== 'out'
      );
      if (candidates.length === 0) return;

      const room = pick(candidates);
      const tenant = room.tenant;
      const foodName = pick(['nasi goreng', 'ayam geprek', 'bakso', 'soto ayam', 'seblak', 'kopi dan roti']);
      const orderId = `food-order:${createChatMessageId()}`;
      const courier = createRealisticHuman({
        name: pick(['Dani', 'Fajar', 'Rizky', 'Aldi', 'Rian']),
        role: 'Kurir Ojek Online', room: 'Pos Security', job: 'Kurir makanan online',
        gender: 'M', shirt: '#16a34a', skin: pick(SKIN_TONES),
        helmet: true, activity: 'ride', isTenant: false
      });
      courier.id = `${state.gameRunId || 'run'}:${orderId}:courier`;
      const motorcycle = buildMotorcycleMesh(0x16a34a);
      const motoGroup = new THREE.Group();
      motoGroup.position.set(SPAWN_ROAD_WEST_X, 0.05, 18.25);
      motoGroup.rotation.y = Math.PI / 2;
      motoGroup.add(motorcycle);
      courier.mesh.position.set(0, 0.34, -0.18);
      motoGroup.add(courier.mesh);
      courier.motoGroup = motoGroup;
      courier.motoMesh = motorcycle;
      courier.isFoodCourier = true;
      courier.deliveryPhase = 'arriving';
      const securityBoundary = getFoodDeliveryBoundaryPoint();
      courier.speed = 6.2;
      // Ojol mendekati gerbang dari jalur jalan, melintas di tengah bukaan, lalu membelok ke depan Pos Security.
      courier.deliveryRoute = buildOjolSecurityRoute({
        gateCenterX: GATE_CENTER_X,
        portalZ: PORTAL_Z,
        roadZ: 18.25,
        deliveryX: securityBoundary.x,
        deliveryZ: securityBoundary.z,
        approachOffset: PORTAL_ENTRY_STOP_Z - PORTAL_Z
      });
      courier.walkQueue = courier.deliveryRoute.map((point) => new THREE.Vector3(point.x, 0.05, point.z));
      scene.add(motoGroup);
      state.npcs.push(courier);

      state.activeFoodDelivery = {
        orderId,
        roomLabel: room.label,
        tenantId: tenant.id,
        tenantName: tenant.name,
        courierName: courier.name,
        foodName,
        pickupMethod: state.securityLevel === 0 ? 'meet-at-foundation' : 'meet-at-post',
        phase: 'courier',
        pickupDelay: 0,
        courierNpc: courier,
        packageMesh: null
      };
      ensurePrivateChat(tenant);
      showToast(`🍜 ${tenant.name} (${room.label}) memesan ${foodName} lewat ojek online.`, 'info');
    }

    function updateFoodDeliveryCourier(courier, dt) {
      if (!courier.motoGroup) {
        finishFoodCourierDeparture(courier);
        return;
      }
      const mover = courier.motoGroup.position;
      if (courier.deliveryPhase === 'dropping') {
        courier.routineTimer -= dt;
        animateHuman(courier, dt);
        if (courier.routineTimer <= 0) {
          courier.deliveryPhase = 'leaving';
          courier.currentActivityLabel = 'Pulang setelah menitipkan pesanan 🛵';
          // Courier keluar melalui rute yang sama dan selesai setelah mencapai jalan luar.
          // Meneruskan motor sampai spawn jauh di ujung jalan membuat kurir tetap memenuhi
          // daftar NPC dan terlihat menumpuk setelah transaksi pengantaran selesai.
          const departureRoute = buildOjolDepartureRoute(courier.deliveryRoute);
          courier.walkQueue = departureRoute.map((point) => new THREE.Vector3(point.x, 0.05, point.z));
          courier.npcObstacleDetour = null;
          courier.pathBlockedTime = 0;
          courier.leavingStuckTime = 0;
          courier.portalWaitTime = 0;
          if (courier.walkQueue.length === 0) {
            finishFoodCourierDeparture(courier);
            return;
          }
          // Selaraskan posisi tepat di titik drop-off dan arahkan motor ke jalur keluar
          // agar putaran 180° di tempat tidak menyapu kotak kolisi pagar / pilar gerbang.
          const dropPoint = getFoodDeliveryBoundaryPoint(0.05);
          if (Math.hypot(mover.x - dropPoint.x, mover.z - dropPoint.z) < 0.65) {
            mover.x = dropPoint.x;
            mover.z = dropPoint.z;
          }
          const firstExit = courier.walkQueue[0];
          courier.motoGroup.rotation.y = Math.atan2(firstExit.x - mover.x, firstExit.z - mover.z);
        }
        return;
      }

      if (courier.walkQueue.length === 0) {
        if (courier.deliveryPhase === 'arriving') {
          const delivery = state.activeFoodDelivery;
          if (!delivery || delivery.courierNpc !== courier) {
            removeNpcCleanly(courier);
            return;
          }
          const dropPoint = getFoodDeliveryBoundaryPoint(0.05);
          mover.x = dropPoint.x;
          mover.z = dropPoint.z;
          delivery.phase = 'waiting';
          delivery.pickupDelay = 5;
          delivery.packageMesh = createFoodParcelMesh(getFoodDeliveryBoundaryPoint(0.25));
          courier.deliveryPhase = 'dropping';
          courier.routineTimer = 0.8;
          courier.currentActivityLabel = 'Menitipkan pesanan di Pos Security 📦';
          const securityName = state.securityNpc?.name || 'Pak Slamet';
          addGroupMessage(
            `${securityName} (Security)`,
            `📦 Kurir menitipkan ${delivery.foodName} di Pos Security untuk ${delivery.tenantName} (${delivery.roomLabel}). Silakan diambil ya.`,
            'them',
            `${delivery.orderId}:security-announced`
          );
          const room = state.rooms.find((candidate) => candidate.label === delivery.roomLabel);
          if (room?.tenant?.id === delivery.tenantId) {
            addGroupMessage(room.tenant.name, `Makasih infonya, Pak. Saya segera turun mengambil ${delivery.foodName} di Pos Security.`, 'them', `${delivery.orderId}:tenant-acknowledged`);
          }
          showToast(`📦 Pesanan ${delivery.tenantName} sudah dititipkan di Pos Security.`, 'success');
          return;
        }
        finishFoodCourierDeparture(courier);
        return;
      }

      const target = courier.walkQueue[0];
      const dx = target.x - mover.x, dz = target.z - mover.z;
      const dist = Math.hypot(dx, dz);
      if (shouldYieldForPortal(courier, mover, target)) {
        courier.motoGroup.rotation.y = Math.atan2(dx, dz);
        courier.portalWaitTime = (courier.portalWaitTime || 0) + dt;
        courier.currentActivityLabel = 'Menunggu portal untuk mengantar pesanan 🚧';
        courier.activity = 'ride';
        animateHuman(courier, dt);
        return;
      }
      courier.portalWaitTime = 0;
      if (dist < 0.3) {
        courier.walkQueue.shift();
        courier.leavingStuckTime = 0;
      } else {
        const prevX = mover.x, prevZ = mover.z;
        const prevTokenRegens = courier.movementToken?.regenerations || 0;
        moveNpcTowardPoint(courier, target, dt, courier.speed, null, courier.motoGroup);
        const tokenRegenerated = (courier.movementToken?.regenerations || 0) > prevTokenRegens;
        if (courier.deliveryPhase === 'leaving') {
          const moved = Math.hypot(mover.x - prevX, mover.z - prevZ);
          if (tokenRegenerated || moved < 0.02) {
            courier.leavingStuckTime = (courier.leavingStuckTime || 0) + dt;
            if (tokenRegenerated || courier.leavingStuckTime >= 1.8) {
              if (mover.z >= PORTAL_Z + 4.5) {
                finishFoodCourierDeparture(courier);
                return;
              }
              tryRerouteNpcWithoutTeleport(courier, target, null, courier.motoGroup);
              courier.leavingStuckTime = 0;
            }
          } else {
            courier.leavingStuckTime = 0;
          }
        }
      }
      if (courier.deliveryPhase === 'arriving') courier.currentActivityLabel = 'Mengantar pesanan ke Pos Security 🛵';
      courier.activity = 'ride';
      animateHuman(courier, dt);
    }

    function updateActiveFoodDelivery(dt) {
      const delivery = state.activeFoodDelivery;
      if (!delivery) return;
      const room = state.rooms.find((candidate) => candidate.label === delivery.roomLabel);
      if (!room?.tenant || room.tenant.id !== delivery.tenantId) {
        cancelActiveFoodDelivery();
        return;
      }
      if (delivery.phase !== 'waiting') return;

      delivery.pickupDelay -= dt;
      if (delivery.pickupDelay > 0) return;
      const tenant = room.tenant;
      if (tenant.motoState !== 'resident' || room.cleaningActive) {
        delivery.pickupDelay = 1.5;
        return;
      }
      delivery.phase = 'to_post';
      tenant.foodDeliveryState = 'to_post';
      tenant.foodOrderName = delivery.foodName;
      tenant.currentActivityLabel = 'Berjalan mengambil pesanan makanan 📦';
      tenant.routineState = 'food_delivery';
      tenant.currentActivityLabel = delivery.pickupMethod === 'meet-at-foundation'
        ? 'Berjalan menjemput Ojol di batas fondasi Pos Security'
        : 'Berjalan mengambil pesanan di batas Pos Security';
      const pickupRoute = buildPathToSecurityPost(room, tenant.mesh.position, tenant);
      tenant.foodPickupReturnRoute = pickupRoute.slice(0, -1).reverse().map((point) => point.clone());
      tenant.foodPickupReturnRoute.push(room.insidePos.clone());
      tenant.walkQueue = pickupRoute;
      tenant.speed = 2.8;
      addGroupMessage(
        tenant.name,
        delivery.pickupMethod === 'meet-at-foundation'
          ? 'Saya keluar sendiri untuk menjemput kurir di batas fondasi Pos Security.'
          : 'Saya keluar sendiri untuk mengambil pesanan di batas Pos Security.',
        'them',
        `${delivery.orderId}:pickup-started`
      );
    }

    function updateTenantFoodDelivery(tenant, room, dt) {
      const delivery = state.activeFoodDelivery;
      if (!delivery || delivery.tenantId !== tenant.id) {
        tenant.foodDeliveryState = '';
        tenant.foodOrderName = '';
        tenant.foodPickupReturnRoute = null;
        tenant.routineState = 'idle';
        tenant.walkQueue = buildPathToRoom(tenant.mesh.position, room);
        return;
      }
      tenant.mesh.rotation.x = 0;
      if (tenant.foodDeliveryState === 'collecting') {
        tenant.activity = 'idle';
        tenant.routineTimer -= dt;
        if (tenant.routineTimer <= 0) {
          removeFoodParcel(delivery);
          if (delivery) delivery.phase = 'returning';
          tenant.foodDeliveryState = 'returning';
          tenant.currentActivityLabel = 'Membawa pesanan ke kamar 🍜';
          tenant.walkQueue = tenant.foodPickupReturnRoute?.length
            ? tenant.foodPickupReturnRoute.map((point) => point.clone())
            : buildPathToRoom(tenant.mesh.position, room);
        }
        return;
      }

      if (tenant.walkQueue.length === 0) {
        if (tenant.foodDeliveryState === 'to_post') {
          tenant.foodDeliveryState = 'collecting';
          tenant.currentActivityLabel = 'Mengambil pesanan makanan 📦';
          tenant.routineTimer = 1.2;
          if (delivery) delivery.phase = 'at_post';
        } else if (tenant.foodDeliveryState === 'returning') {
          const foodName = tenant.foodOrderName || 'pesanan';
          tenant.foodDeliveryState = '';
          tenant.foodOrderName = '';
          tenant.foodPickupReturnRoute = null;
          tenant.routineState = 'idle';
          tenant.routineTimer = 0;
          tenant.currentActivityLabel = 'Kembali ke kamar membawa pesanan 🍜';
          if (delivery?.tenantId === tenant.id) {
            delivery.tenantCollected = true;
            delivery.phase = 'tenant_complete';
            finishFoodDeliveryIfResolved(delivery);
          }
          addGroupMessage(tenant.name, `Sudah saya ambil dari Pos Security, Pak. Makasih ya 🍜`, 'them', `${delivery.orderId}:tenant-collected`);
        }
        return;
      }

      const target = tenant.walkQueue[0];
      const dx = target.x - tenant.mesh.position.x, dz = target.z - tenant.mesh.position.z;
      const dist = Math.hypot(dx, dz);
      if (shouldYieldForPortal(tenant, tenant.mesh.position, target)) {
        tenant.mesh.rotation.y = Math.atan2(dx, dz);
        tenant.currentActivityLabel = 'Menunggu Portal Terbuka 🚧';
        tenant.activity = 'idle';
        return;
      }
      if (dist < 0.08 || moveNpcTowardPoint(tenant, target, dt, tenant.speed)) {
        tenant.walkQueue.shift();
        tenant.stuckTimer = 0;
      } else {
        tenant.stuckTimer = (tenant.stuckTimer || 0) + dt;
        if (tenant.stuckTimer >= 1.8) {
          tryRerouteNpcWithoutTeleport(tenant, target);
          tenant.stuckTimer = 0;
        }
      }
      tenant.activity = 'walk';
    }

    function triggerTrashHabit() {
      const candidates = state.rooms.filter((r) =>
        r.tenant && r.tenant.motoState === 'resident' && r.trashPiles.length < 4 && !r.cleaningActive &&
        state.simSeconds >= (r.trashCooldownUntilSec || 0)
      );
      if (candidates.length === 0) return;
      const prefer = candidates.filter((r) => r.tenant.habit?.id === 'jorok');
      const rm = prefer.length > 0 ? pick(prefer) : (Math.random() < 0.16 ? pick(candidates) : null);
      if (!rm) return;
      const count = rm.trashPiles.length;
      const spots = [
        new THREE.Vector3(rm.cx - 0.15, FLOOR_Y + 0.05, rm.blockZ + 1.35),
        new THREE.Vector3(rm.cx + 0.45, FLOOR_Y + 0.05, rm.blockZ + 0.45),
        new THREE.Vector3(rm.cx - 1.10, FLOOR_Y + 0.05, rm.blockZ + 0.25),
        new THREE.Vector3(rm.cx + 0.72, FLOOR_Y + 0.06, rm.zCenter + 0.25)
      ];
      const pos = spots[count % spots.length];
      const pile = buildTrashPileMesh();
      pile.position.copy(pos);
      scene.add(pile);
      rm.trashPiles.push(pile);
      const block = state.blocks.find((item) => item.id === rm.blockId);
      const hasTrashCenter = Boolean(block?.trashCenterPurchased && block.trashCenter && block.trashCenterPoint);
      if (hasTrashCenter && !rm.cleaningActive) {
        rm.cleaningActive = true;
        rm.trashCooldownUntilSec = state.simSeconds + rand(1440 * 3, 1440 * 6);
        rm.tenant.routineTimer = 2.0;
        addGroupMessage('Pak Slamet (Penjaga)', `🗑️ Sampah menumpuk di ${rm.label}. ${rm.tenant.name} sedang membawanya ke Trash Center Blok ${rm.blockId}.`);
        showToast(`🗑️ Tumpukan sampah muncul di ${rm.label}!`, 'warn');
        audio.warn();
        scheduleAutoSave();
      } else if (!hasTrashCenter && !rm.cleaningActive) {
        // Keep the pile until the player warns the tenant or installs a center.
        rm.trashCooldownUntilSec = state.simSeconds + rand(1440 * 3, 1440 * 6);
        addGroupMessage('Pak Slamet (Penjaga)', `🗑️ Sampah mulai menumpuk di ${rm.label}; belum ada Trash Center untuk membuangnya.`);
        showToast(`🗑️ Tumpukan sampah muncul di ${rm.label}!`, 'warn');
        audio.warn();
        scheduleAutoSave();
      }
    }

    function triggerMotorTheft() {
      if (state.activeThief) return;
      const candidates = state.rooms.filter((r) => r.tenant && r.tenant.motoState === 'resident' && r.parkedMoto && r.motoSlotIdx !== -1);
      if (candidates.length === 0) return;

      const rm = pick(candidates);
      const blockedChance = getTheftBlockChance();
      if (state.securityLevel > 0 && Math.random() < blockedChance) {
        state.theftPreventedCount += 1;
        state.reputation = Math.min(5.0, +(state.reputation + 0.04).toFixed(2));
        addSecurityReportMessage(state.securityNpc?.name || 'Pos Security', `Percobaan pencurian motor di parkiran depan kamar ${rm.label} berhasil digagalkan. Pelaku sudah kabur.`, `theft:${state.day}:${rm.label}:prevented:${state.theftPreventedCount}`);
        showToast('🛡️ Percobaan maling motor berhasil digagalkan oleh Security / Portal!', 'success');
        audio.wa();
        return;
      }

      const expertThief = isExpertThreatTier();
      // Spawn maling motor menyelinap dari gerbang menuju motor target
      const thief = createRealisticHuman({
        name: expertThief ? 'Spesialis Curanmor' : 'Orang Mencurigakan',
        role: expertThief ? 'Maling Motor (Expert)' : 'Maling Motor',
        room: 'Area Parkir',
        job: expertThief ? 'Pelaku Curanmor Senior' : 'Pelaku Curanmor',
        gender: 'M',
        shirt: expertThief ? '#09090b' : '#111827',
        skin: '#c89068',
        cap: true,
        capColor: 0x09090b,
        isThief: true,
        activity: 'walk'
      });
      thief.expertThreat = expertThief;
      thief.currentActivityLabel = expertThief ? 'Menyelinap cepat di Parkiran (Expert) ⚠️' : 'Mengendap di Parkiran ⚠️';
      thief.targetRoom = rm;
      thief.stolenPhase = 'approach';
      thief.speed = expertThief ? 3.8 : 3.2;
      thief.mesh.position.set(GATE_CENTER_X, 0.08, 12.6);
      const motoPos = rm.parkedMoto.position;
      thief.walkQueue = [
        new THREE.Vector3(GATE_CENTER_X, 0.06, 8.85),
        new THREE.Vector3(GATE_CENTER_X, 0.06, BLUE_PATH_BACK_Z),
        new THREE.Vector3(BLUE_PATH_TURN_X, 0.06, BLUE_PATH_BACK_Z),
        new THREE.Vector3(BLUE_PATH_TURN_X, 0.06, BLUE_PATH_PARKING_Z),
        new THREE.Vector3(motoPos.x, 0.06, BLUE_PATH_PARKING_Z),
        new THREE.Vector3(motoPos.x, 0.06, motoPos.z)
      ];
      scene.add(thief.mesh);
      state.npcs.push(thief);
      state.activeThief = thief;
      audio.warn();
      showToast('🚨 Ada orang mencurigakan masuk area parkir motor!', 'danger');
    }

    function updateThiefBehavior(thief, dt) {
      const rm = thief.targetRoom;
      if (thief.stolenPhase === 'approach') {
        if (thief.walkQueue.length > 0) {
          const tgt = thief.walkQueue[0];
          const dx = tgt.x - thief.mesh.position.x, dz = tgt.z - thief.mesh.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.35 || moveNpcTowardPoint(thief, tgt, dt, thief.speed)) {
            thief.walkQueue.shift();
            thief.stuckTimer = 0;
          } else {
            thief.stuckTimer = (thief.stuckTimer || 0) + dt;
            if (thief.stuckTimer >= 1.8) {
              tryRerouteNpcWithoutTeleport(thief, tgt);
              thief.stuckTimer = 0;
            }
          }
          thief.activity = 'jog';
          animateHuman(thief, dt);
        } else {
          // Ambil motor & kabur lewat gerbang
          if (rm && rm.parkedMoto) {
            const stolenMoto = rm.parkedMoto;
            const slotIdx = rm.motoSlotIdx;
            const mGrp = new THREE.Group();
            mGrp.position.copy(stolenMoto.position);
            stolenMoto.position.set(0, 0, 0);
            stolenMoto.rotation.set(0, 0, 0);
            mGrp.add(stolenMoto);
            thief.mesh.position.set(0, 0.34, -0.18);
            mGrp.add(thief.mesh);
            scene.add(mGrp);
            thief.motoGroup = mGrp;
            thief.motoMesh = stolenMoto;
            rm.parkedMoto = null;
            if (slotIdx !== -1) { delete state.usedMotoSlots[slotIdx]; rm.motoSlotIdx = -1; }
            thief.activity = 'ride';
            thief.speed = 6.2;
            thief.walkQueue = [
              new THREE.Vector3(mGrp.position.x, 0.05, BLUE_PATH_PARKING_Z),
              new THREE.Vector3(BLUE_PATH_TURN_X, 0.05, BLUE_PATH_PARKING_Z),
              new THREE.Vector3(BLUE_PATH_TURN_X, 0.05, BLUE_PATH_BACK_Z),
              new THREE.Vector3(GATE_CENTER_X, 0.05, BLUE_PATH_BACK_Z),
              new THREE.Vector3(GATE_CENTER_X, 0.05, 13.5),
              new THREE.Vector3(GATE_CENTER_X + 32, 0.05, 14.75)
            ];
            thief.stolenPhase = 'escape';
            state.theftCount += 1;
            const victim = rm.tenant?.name || `Kamar ${rm.label}`;
            const compensationAmount = getTheftCompensationAmount();
            rm.motorTheftPending = Boolean(rm.tenant);
            rm.motorTheftCompensation = rm.motorTheftPending ? compensationAmount : 0;
            const report = state.securityLevel > 0
              ? `Laporan keamanan: motor ${victim} di kamar ${rm.label} dibawa kabur pelaku. Mohon cek dan catat kehilangan ini.${compensationAmount < MOTOR_THEFT_COMPENSATION ? ` Bukti CCTV menekan estimasi ganti rugi menjadi Rp ${fmtRp(compensationAmount)}.` : ''}`
              : `Laporan motor hilang: motor penghuni ${victim} (${rm.label}) dibawa kabur maling. Bangun Pos Security dan rekrut satpam agar risiko pencurian berkurang.`;
            addSecurityReportMessage(state.securityNpc?.name || 'Pak Slamet (Penjaga)', report, `theft:${state.day}:${rm.label}:stolen:${state.theftCount}`);
            if (rm.tenant) {
              addPrivateMessage(rm.tenant, `Pak/Bu Juragan, motor saya hilang dicuri 😭 Mohon ganti rugi Rp ${fmtRp(compensationAmount)}. Saya akan menunggu keputusan Bapak/Ibu di Wassap.`);
            }
            showToast(`🚨 Motor ${victim} (${rm.label}) hilang dicuri maling!`, 'danger');
            audio.warn();
            updateHUD();
          } else {
            removeNpcCleanly(thief);
            state.activeThief = null;
            if (state.securityNpc) {
              state.securityNpc.securityChaseRouteId = null;
              state.securityNpc.securityChaseRoute = [];
              state.securityNpc.securityChaseRouteIndex = 0;
            }
          }
        }
      } else if (thief.stolenPhase === 'escape') {
        const mover = thief.motoGroup || thief.mesh;
        if (thief.walkQueue.length > 0) {
          const tgt = thief.walkQueue[0];
          const dx = tgt.x - mover.position.x, dz = tgt.z - mover.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.45 || moveNpcTowardPoint(thief, tgt, dt, thief.speed, null, mover)) {
            thief.walkQueue.shift();
            thief.escapeStuckTimer = 0;
          } else {
            thief.escapeStuckTimer = (thief.escapeStuckTimer || 0) + dt;
            if (thief.escapeStuckTimer >= 1.8) {
              tryRerouteNpcWithoutTeleport(thief, tgt, null, mover);
              thief.escapeStuckTimer = 0;
            }
          }
          animateHuman(thief, dt);
        } else {
          removeNpcCleanly(thief);
          state.activeThief = null;
          if (state.securityNpc) {
            state.securityNpc.securityChaseRouteId = null;
            state.securityNpc.securityChaseRoute = [];
            state.securityNpc.securityChaseRouteIndex = 0;
          }
        }
      }
    }

    function resolveMotorTheft(roomLabel, compensate) {
      const rm = state.rooms.find((room) => room.label === roomLabel);
      if (!rm?.motorTheftPending || !rm.tenant) return;

      const tenant = rm.tenant;
      const compensation = Math.max(0, Number(rm.motorTheftCompensation) || MOTOR_THEFT_COMPENSATION);
      if (compensate && state.money < compensation) {
        showToast(`Kas KosBank tidak cukup. Kompensasi perlu Rp ${fmtRp(compensation)}.`, 'warn');
        return;
      }

      rm.motorTheftPending = false;
      rm.motorTheftCompensation = 0;
      if (compensate) {
        recordTransaction(-compensation, `Kompensasi motor hilang ${tenant.name} (${rm.label})`, 'expense', 'opex');
        addPrivateMessage(tenant, `Saya mengganti rugi motor sebesar Rp ${fmtRp(compensation)}.`, 'me');
        addPrivateMessage(tenant, 'Terima kasih sudah mengganti rugi motor saya, Pak/Bu. Saya tetap tinggal di kos ini 🙏');
        showToast(`Kompensasi Rp ${fmtRp(compensation)} telah dibayar kepada ${tenant.name}.`, 'success');
        updateHUD();
        renderPhoneIfOpen();
        scheduleAutoSave();
        return;
      }

      addPrivateMessage(tenant, 'Maaf, saya tidak memberi kompensasi atas motor yang hilang.', 'me');
      evictTenant(rm, 'karena motor yang hilang tidak mendapat kompensasi', { reputationAfter: 2.0 });
      scheduleAutoSave();
    }

    function warnTenant(rm) {
      if (!rm || !rm.tenant) return;
      const t = rm.tenant;
      let did = false;
      if (rm.guestViolation && rm.guestNpc) {
        const g = rm.guestNpc;
        rm.guestViolation = false;
        rm.guestNpc = null;
        // Jeda waktu lama setelah ditegur (4–7 hari game!)
        rm.guestCooldownUntilSec = state.simSeconds + rand(1440 * 4, 1440 * 7);
        if (g) {
          g.leaving = true;
          g.role = 'Keluar Kos (Diusir)';
          g.walkQueue = buildPathToGate(rm, g.mesh.position);
          g.activity = 'walk';
          g.speed = 2.6;
        }
        const reply = 'Maaf Pak/Bu Juragan 🙏 pasangan saya sudah pulang. Saya tidak akan mengulanginya lagi.';
        addGroupMessage(`${t.name} (${rm.label})`, reply);
        addPrivateMessage(t, 'Mohon jaga aturan jam tamu di kos ya, pasangan/tamu tidak boleh menginap tanpa izin.', 'me');
        addPrivateMessage(t, reply, 'them');
        did = true;
      }
      if (rm.trashPiles.length > 0 && !rm.cleaningActive) {
        // Jeda waktu lama setelah ditegur (3–6 hari game!)
        rm.trashCooldownUntilSec = state.simSeconds + rand(1440 * 3, 1440 * 6);
        const block = state.blocks.find((item) => item.id === rm.blockId);
        if (block?.trashCenterPurchased && block.trashCenter && block.trashCenterPoint) {
          rm.cleaningActive = true;
          const reply = `Maaf Pak, saya rapikan sekarang ya. Sampahnya nanti saya buang ke Trash Center Blok ${rm.blockId} 🙏`;
          addGroupMessage(`${t.name} (${rm.label})`, reply);
          addPrivateMessage(t, `Mohon segera bersihkan tumpukan sampah di kamar ${rm.label} ya.`, 'me');
          addPrivateMessage(t, reply, 'them');
        } else {
          rm.cleaningActive = false;
          const reply = 'Maaf pak, saya belum bisa buang sampah karena gak ada trash center';
          addGroupMessage(`${t.name} (${rm.label})`, reply);
          addPrivateMessage(t, `Mohon segera rapikan sampah di kamar ${rm.label} ya.`, 'me');
          addPrivateMessage(t, reply, 'them');
        }
        did = true;
      }
      if (did) {
        if (t.routineState === 'terrace_guest') {
          t.routineState = 'idle';
          t.routineTimer = 0;
          t.walkQueue = [];
          assignRandomTenantActivity(t, rm);
        }
        state.reputation = Math.min(5.0, +(state.reputation + 0.03).toFixed(2));
        showToast(`✅ ${t.name} (${rm.label}) sudah ditegur & membalas.`, 'success');
        if (state.selectedNpc === t) showNpcCard(t);
        updateHUD();
        renderPhoneIfOpen();
        scheduleAutoSave();
      } else {
        addPrivateMessage(t, 'Mohon jaga kebersihan, ketertiban, dan kenyamanan kos ya. Saya mengingatkan agar aturan bersama tetap dijaga 🙏', 'me');
        const replyText = rm.cleaningActive
          ? `Baik Pak/Bu, siap! Ini saya sedang membereskan dan membuang sampah kamar ${rm.label} ya 🙏`
          : pick([
            'Siap Pak/Bu Juragan, maaf kalau ada yang kurang berkenan. Saya akan lebih menjaga aturan kos 🙏',
            'Baik Pak/Bu, makasih sudah mengingatkan. Saya usahakan kamar dan lingkungan tetap bersih dan tertib 😊',
            'Maaf Pak/Bu, saya terima tegurannya. Mulai sekarang saya lebih tertib ya 🙏'
          ]);
        addPrivateMessage(t, replyText, 'them');
        showToast(`Teguran dikirim kepada ${t.name} & penyewa sudah membalas lewat Wassap.`, 'success');
      }
    }

    function evictTenant(rm, departureReason = '', { reputationAfter } = {}) {
      if (!rm || !rm.tenant) return;
      const t = rm.tenant;
      const coTenant = rm.coTenant || null;
      rm.coTenant = null;
      // Usir pasangan sekalian jika ada
      if (rm.guestNpc) {
        const g = rm.guestNpc; rm.guestNpc = null; rm.guestViolation = false;
        if (g.arrivedAtRoom) {
          g.leaving = true; g.role = 'Keluar Kos (Diusir)';
          g.walkQueue = buildPathToGate(rm, g.mesh.position);
          g.activity = 'walk'; g.speed = 2.8;
        } else {
          removeNpcCleanly(g);
        }
      }
      // Bersihkan sisa sampah, jemuran, & motor parkir
      rm.trashPiles.forEach((p) => scene.remove(p));
      rm.trashPiles = [];
      rm.cleaningActive = false;
      rm.cleanerNpcId = null;
      if (rm.cohabitSurcharge > 0) {
        rm.rentPrice = Math.max(rm.baseRent, Number(rm.cohabitBaseRent) || (rm.rentPrice - rm.cohabitSurcharge));
        rm.cohabitBaseRent = 0;
        rm.cohabitSurcharge = 0;
      }
      if (rm.clothesRack) rm.clothesRack.visible = false;
      rm.laundryHideAt = 0;
      if (rm.parkedMoto) { scene.remove(rm.parkedMoto); rm.parkedMoto = null; }
      if (rm.motoSlotIdx !== -1) { delete state.usedMotoSlots[rm.motoSlotIdx]; rm.motoSlotIdx = -1; }
      if (t.motoGroup) {
        // Jika masih naik motor saat diusir, lepas dari motor group
        scene.add(t.mesh);
        t.mesh.position.copy(rm.terracePos);
        scene.remove(t.motoGroup);
        t.motoGroup = null; t.motoMesh = null;
      }

      // Bawa tas & koper keluar gerbang
      if (!t.luggageGroup) { t.luggageGroup = buildLuggageGroup(); t.mesh.add(t.luggageGroup); }
      t.mesh.rotation.x = 0;
      t.mesh.position.copy(rm.terracePos);
      t.evicting = true;
      t.isTenant = false;
      t.role = 'Keluar Kos (Diusir)';
      t.activity = 'walk';
      t.speed = 2.4;
      t.walkQueue = buildPathToGate(rm, t.mesh.position);
      state.evictingNPCs.push(t);
      if (coTenant) {
        if (!coTenant.luggageGroup) { coTenant.luggageGroup = buildLuggageGroup(); coTenant.mesh.add(coTenant.luggageGroup); }
        coTenant.mesh.rotation.x = 0;
        coTenant.mesh.position.set(rm.cx - 0.55, FLOOR_Y, rm.doorZ + 0.72);
        coTenant.evicting = true;
        coTenant.isTenant = false;
        coTenant.isCohabitant = false;
        coTenant.role = 'Keluar Kos (Diusir)';
        coTenant.activity = 'walk';
        coTenant.speed = 2.4;
        coTenant.walkQueue = buildPathToGate(rm, coTenant.mesh.position);
        state.evictingNPCs.push(coTenant);
      }
      rm.motorTheftPending = false;
      rm.motorTheftCompensation = 0;
      rm.tenant = null;
      updateDailyMissionProgress();

      const departingNames = coTenant ? `${t.name} dan ${coTenant.name}` : t.name;
      addGroupMessage('Sistem', departureReason
        ? `${departingNames} memutuskan pindah dari kamar ${rm.label} ${departureReason}.`
        : `${departingNames} telah dikeluarkan dari kamar ${rm.label} membawa barang bawaannya.`, 'system');
      showToast(departureReason
        ? `🚪 ${t.name} memutuskan pindah dari ${rm.label}.`
        : `🚪 ${t.name} diusir keluar dari ${rm.label}.`, 'danger');
      state.reputation = Number.isFinite(reputationAfter)
        ? Math.max(0, Math.min(5, reputationAfter))
        : Math.max(2.5, +(state.reputation - 0.05).toFixed(2));
      if (state.selectedNpc === t) document.getElementById('npc-card')?.classList.add('hidden');
      updateHUD();
      renderPhoneIfOpen();
    }

    function isTenantDayOff(t) {
      return ((state.day - 1) % 7) === t.dayOff;
    }

    function assignRandomTenantActivity(t, rm) {
      if (rm.guestViolation && rm.guestNpc) {
        t.routineState = 'terrace_guest';
        t.currentActivityLabel = 'Menerima Pasangan di Teras ⚠️';
        t.walkQueue = buildPathToRoomActivity(t.mesh.position, rm, rm.terracePos, true);
        t.routineTimer = 6;
        return;
      }
      const hour = getDayMinutes(state.gameMinutes) / 60;
      const dayOff = isTenantDayOff(t);

      // Saat libur kerja (siang/pagi), peluang acak menjemur pakaian atau menyapu halaman (bukan setiap menit!)
      if (dayOff && hour >= 7.5 && hour <= 16.5 && state.simSeconds >= (t.choreCooldownUntil || 0) && t.lastChoreDay !== state.day) {
        if (Math.random() < 0.34) {
          t.lastChoreDay = state.day;
          t.choreCooldownUntil = state.simSeconds + rand(180, 420);
          const chore = Math.random() < 0.5 ? 'laundry' : 'sweep_yard';
          t.routineState = chore;
          t.mesh.rotation.x = 0;
          if (chore === 'laundry') {
            if (rm.clothesRack) rm.clothesRack.visible = true;
            rm.laundryHideAt = state.simSeconds + rand(180, 320);
            t.currentActivityLabel = 'Jemur Pakaian (Libur) 👕';
            t.walkQueue = buildPathToRoomActivity(t.mesh.position, rm, rm.laundryPos, true);
            t.routineTimer = rand(10, 18);
          } else {
            t.currentActivityLabel = 'Nyapu Halaman (Libur) 🧹';
            t.walkQueue = buildPathToRoomActivity(t.mesh.position, rm, rm.yardSweepPos, true);
            t.routineTimer = rand(10, 16);
          }
          return;
        }
      }

      const pool = ['lie', 'wc', 'eat', 'game', 'terrace', 'out'];
      if (getRoomAssetLevel(rm.upgrades.meja) > 0) pool.push('desk', 'game');
      if (getRoomAssetLevel(rm.upgrades.tv) > 0) pool.push('tv', 'game');
      if (getRoomAssetLevel(rm.upgrades.kompor) > 0) pool.push('cook', 'eat');
      if (t.habit?.id === 'gamer') pool.push('game', 'game');
      if (t.habit?.id === 'masak') pool.push('eat', 'cook');
      if (hour >= 6.0 && hour < 8.5) pool.push('wc', 'eat');
      else if (hour >= 11.5 && hour < 13.5) pool.push('eat', 'eat');
      else if (hour >= 18.0 && hour < 20.5) pool.push('eat', 'wc', 'game');
      else if (hour >= 22 || hour < 6) {
        pool.push('lie', 'lie', 'lie');
        if (t.habit?.id === 'begadang' || t.habit?.id === 'gamer') pool.push('game', 'desk', 'tv');
      }

      const act = pick(pool);
      t.routineState = act;
      t.mesh.rotation.x = 0;
      const partnerOffset = t.isCohabitant && rm.tenant && rm.coTenant === t ? 0.38 : 0;
      const withOffset = (vec, dx = partnerOffset, dz = 0) => {
        if (!vec || !partnerOffset) return vec;
        const copy = vec.clone();
        copy.x += dx;
        copy.z += dz;
        return copy;
      };
      if (act === 'lie') {
        const bedTier = getRoomUpgradeTier('kasur', rm.upgrades.kasur);
        const bed = withOffset(bedTier ? rm.bedLiePos : rm.tikarLiePos, partnerOffset ? 0.42 : 0, 0);
        t.currentActivityLabel = bedTier ? `Tidur di ${bedTier.label} 🛏️` : 'Tidur di Tikar 😴';
        t.walkQueue = buildPathToRoomActivity(t.mesh.position, rm, bed);
        t.routineTimer = rand(8, 15);
      } else if (act === 'wc') {
        t.currentActivityLabel = 'Mandi 🚿';
        t.walkQueue = buildPathToRoomActivity(t.mesh.position, rm, withOffset(rm.wcStandPos, partnerOffset ? 0.22 : 0, 0));
        t.routineTimer = rand(5, 9);
      } else if (act === 'eat') {
        t.currentActivityLabel = 'Makan 🍜';
        const onTerrace = Math.random() < 0.35;
        const target = withOffset(onTerrace ? rm.terracePos : rm.eatPos, partnerOffset ? 0.34 : 0, 0);
        t.walkQueue = buildPathToRoomActivity(t.mesh.position, rm, target, onTerrace);
        t.routineTimer = rand(7, 12);
      } else if (act === 'game') {
        t.currentActivityLabel = 'Main Game 🎮';
        const onTerrace = Math.random() < 0.3;
        const target = withOffset(onTerrace ? rm.terracePos : rm.gamePos, partnerOffset ? 0.34 : 0, 0);
        t.walkQueue = buildPathToRoomActivity(t.mesh.position, rm, target, onTerrace);
        t.routineTimer = rand(8, 14);
      } else if (act === 'desk') {
        const deskTier = getRoomUpgradeTier('meja', rm.upgrades.meja);
        t.currentActivityLabel = deskTier ? `${deskTier.label} 💻` : 'Kerja / Laptop 💻';
        t.walkQueue = buildPathToRoomActivity(t.mesh.position, rm, withOffset(rm.deskPos, partnerOffset ? 0.26 : 0, 0));
        t.routineTimer = rand(7, 13);
      } else if (act === 'tv') {
        const tvTier = getRoomUpgradeTier('tv', rm.upgrades.tv);
        t.currentActivityLabel = tvTier ? `Nonton ${tvTier.label} 📺` : 'Nonton TV 📺';
        t.walkQueue = buildPathToRoomActivity(t.mesh.position, rm, withOffset(rm.tvPos, partnerOffset ? 0.28 : 0, 0));
        t.routineTimer = rand(7, 12);
      } else if (act === 'cook') {
        const stoveTier = getRoomUpgradeTier('kompor', rm.upgrades.kompor);
        t.currentActivityLabel = stoveTier ? `Masak (${stoveTier.label}) 🍳` : 'Memasak 🍳';
        t.walkQueue = buildPathToRoomActivity(t.mesh.position, rm, withOffset(rm.cookPos, partnerOffset ? 0.26 : 0, 0));
        t.routineTimer = rand(6, 11);
      } else if (act === 'terrace') {
        t.currentActivityLabel = 'Santai di Teras ☕';
        t.walkQueue = buildPathToRoomActivity(t.mesh.position, rm, withOffset(rm.terracePos, partnerOffset ? 0.45 : 0, 0), true);
        t.routineTimer = rand(6, 12);
      } else {
        t.currentActivityLabel = 'Keluar ke Jalan & Balik 🚶';
        // Keluar & kembali mengikuti jalur biru di belakang Pos Security dan ujung jalan barat
        t.walkQueue = [
          ...buildPathToGate(rm, t.mesh.position),
          ...buildPathFromWestRoadToGate(false),
          ...buildPathToRoom(new THREE.Vector3(GATE_CENTER_X, 0.06, BLUE_PATH_BACK_Z), rm)
        ];
        t.routineTimer = rand(10, 16);
      }
    }

    function updateTenantRoutine(t, dt) {
      const rm = state.rooms.find((r) => r.tenant === t || r.coTenant === t);
      if (!rm) return;
      if (t.lastSatisfactionDay !== state.day) {
        t.lastSatisfactionDay = state.day;
        const comfort = Math.round((getRoomAssetComfortPoints(rm.upgrades) / 16) * 10) / 10;
        const securityBoost = state.securityHired ? 1 : state.securityLevel > 0 ? 0.4 : 0;
        const block = state.blocks.find((b) => b.id === rm.blockId);
        const dailyStress = (t.rentArrears > 0 ? 4 : 0) + (rm.guestViolation ? 2 : 0) + (rm.trashPiles?.length ? 1.5 : 0) + (block?.trashCenterFull ? 1.5 : 0);
        t.satisfaction = Math.max(42, Math.min(100, Math.round((Number(t.satisfaction) || 88) + rand(-3, 3) + comfort + securityBoost - dailyStress)));
        scheduleAutoSave();
      }
      if (t.foodDeliveryState) {
        updateTenantFoodDelivery(t, rm, dt);
        animateHuman(t, dt);
        return;
      }

      // Mode riding motor dari ujung jalan barat -> lewat depan pos -> belok masuk portal -> slot parkir permanen
      if (t.motoState === 'riding' && t.motoGroup) {
        if (t.walkQueue.length > 0) {
          const tgt = t.walkQueue[0];
          const dx = tgt.x - t.motoGroup.position.x, dz = tgt.z - t.motoGroup.position.z;
          const dist = Math.hypot(dx, dz);
          if (shouldYieldForPortal(t, t.motoGroup.position, tgt)) {
            t.motoGroup.rotation.y = Math.atan2(dx, dz);
            t.currentActivityLabel = 'Menunggu Portal Terbuka 🚧';
            t.activity = 'ride';
            animateHuman(t, dt);
            return;
          }
          if (dist < 0.25) {
            t.walkQueue.shift();
          } else {
            moveNpcTowardPoint(t, tgt, dt, t.speed, null, t.motoGroup);
          }
          t.currentActivityLabel = 'Menuju Parkiran Kos 🛵';
          t.activity = 'ride';
          animateHuman(t, dt);
        } else {
          // Sampai slot parkir! Lepas motor permanen di slot, penyewa turun bawa tas & koper
          const p = t.motoGroup.position.clone();
          const m = t.motoMesh;
          if (m) {
            m.position.copy(p);
            m.rotation.y = Math.PI; // Parkir rapi menghadap depan/utara
            scene.add(m);
            rm.parkedMoto = m;
          }
          t.mesh.position.set(p.x, 0.06, p.z - 0.65);
          scene.add(t.mesh);
          scene.remove(t.motoGroup);
          t.motoGroup = null; t.motoMesh = null;
          t.luggageGroup = buildLuggageGroup();
          t.mesh.add(t.luggageGroup);
          t.activity = 'walk';
          t.speed = 2.4;
          t.motoState = 'walking_in';
          t.walkQueue = buildPathToRoom(t.mesh.position, rm);
        }
        return;
      }

      // Mode jalan masuk kamar sambil bawa tas & koper
      if (t.motoState === 'walking_in') {
        if (t.walkQueue.length > 0) {
          const tgt = t.walkQueue[0];
          const dx = tgt.x - t.mesh.position.x, dz = tgt.z - t.mesh.position.z;
          const dist = Math.hypot(dx, dz);
          if (shouldYieldForPortal(t, t.mesh.position, tgt)) {
            t.mesh.rotation.y = Math.atan2(dx, dz);
            t.currentActivityLabel = 'Menunggu Portal Terbuka 🚧';
            t.activity = 'idle';
            animateHuman(t, dt);
            return;
          }
          if (dist < 0.08 || moveNpcTowardPoint(t, tgt, dt, t.speed)) {
            t.walkQueue.shift();
            t.stuckTimer = 0;
          } else {
            t.stuckTimer = (t.stuckTimer || 0) + dt;
            if (t.stuckTimer >= 1.8) {
              if (!tryRerouteNpcWithoutTeleport(t, tgt)) t.walkQueue.shift();
              t.stuckTimer = 0;
            }
          }
          t.activity = 'walk';
          animateHuman(t, dt);
        } else {
          if (t.luggageGroup) { t.mesh.remove(t.luggageGroup); t.luggageGroup = null; }
          t.motoState = 'resident';
          assignRandomTenantActivity(t, rm);
        }
        return;
      }

      // Mode bersih-bersih sampah setelah ditegur (dikelola satu penyewa agar tidak rebutan)
      const cleanupBlock = rm.cleaningActive ? state.blocks.find((item) => item.id === rm.blockId) : null;
      if (rm.cleaningActive && (!cleanupBlock?.trashCenterPurchased || !cleanupBlock.trashCenter || !cleanupBlock.trashCenterPoint)) {
        rm.cleaningActive = false;
        rm.cleanerNpcId = null;
        t.trashCarryRoute = null;
      }
      if (rm.cleaningActive && (!rm.cleanerNpcId || rm.cleanerNpcId === t.id || !state.npcs.some((n) => n.id === rm.cleanerNpcId))) {
        rm.cleanerNpcId = t.id;
        const block = cleanupBlock;
        const trashCenter = block.trashCenterPoint;
        if (t.trashCarryPile) {
          if (!t.trashCarryRoute) t.trashCarryRoute = buildTrashCenterPath(rm);
          const nextTrashWaypoint = t.trashCarryRoute[0];
          const horizTrashDist = Math.hypot(t.mesh.position.x - trashCenter.x, t.mesh.position.z - trashCenter.z);
          if (nextTrashWaypoint) {
            if (moveNpcTowardPoint(t, nextTrashWaypoint, dt, 2.3)) {
              t.trashCarryRoute.shift();
              t.cleanupStuckTimer = 0;
            } else {
              t.cleanupStuckTimer = (t.cleanupStuckTimer || 0) + dt;
              if (t.cleanupStuckTimer >= 1.8) {
                tryRerouteNpcWithoutTeleport(t, nextTrashWaypoint);
                t.cleanupStuckTimer = 0;
              }
            }
            t.activity = 'walk';
            t.currentActivityLabel = `Membawa sampah ke Trash Center Blok ${rm.blockId}`;
          } else if (horizTrashDist <= 1.25) {
            const carriedPileIndex = rm.trashPiles.indexOf(t.trashCarryPile);
            if (carriedPileIndex !== -1) rm.trashPiles.splice(carriedPileIndex, 1);
            t.mesh.remove(t.trashCarryPile);
            scene.remove(t.trashCarryPile);
            t.trashCarryPile = null;
            t.trashCarryRoomLabel = null;
            t.trashCarryRoute = null;
            t.cleanupStuckTimer = 0;
            t.trashReturnRoute = buildTrashCenterPath(rm).slice(0, -1).reverse().map((point) => point.clone());
            t.trashReturnRoute.push(rm.insidePos.clone());
            depositTrashAtBlockCenter(block);
            t.mesh.position.y = FLOOR_Y;
            t.activity = 'sweep';
            t.routineTimer = 0.9;
          } else {
            moveNpcTowardPoint(t, trashCenter, dt, 2.3);
            t.activity = 'walk';
          }
          animateHuman(t, dt);
          return;
        }
        if (t.trashReturnRoute) {
          if (t.trashReturnRoute.length > 0) {
            const returnWaypoint = t.trashReturnRoute[0];
            if (moveNpcTowardPoint(t, returnWaypoint, dt, 2.3)) {
              t.trashReturnRoute.shift();
              t.cleanupStuckTimer = 0;
            } else {
              t.cleanupStuckTimer = (t.cleanupStuckTimer || 0) + dt;
              if (t.cleanupStuckTimer >= 1.8) {
                tryRerouteNpcWithoutTeleport(t, returnWaypoint);
                t.cleanupStuckTimer = 0;
              }
            }
            t.activity = 'walk';
            t.currentActivityLabel = `Kembali dari Trash Center Blok ${rm.blockId}`;
            animateHuman(t, dt);
            return;
          }
          t.trashReturnRoute = null;
        }
        if (rm.trashPiles.length === 0) {
          rm.cleaningActive = false;
          rm.cleanerNpcId = null;
          addGroupMessage(`${t.name} (${rm.label})`, `Sampah sudah saya buang ke Trash Center Blok ${rm.blockId}. ✨`);
          if (state.selectedNpc === t) showNpcCard(t);
          t.routineTimer = 1.5;
          scheduleAutoSave();
          return;
        }
        const pile = rm.trashPiles[0];
        const dx = pile.position.x - t.mesh.position.x, dz = pile.position.z - t.mesh.position.z;
        const dist = Math.hypot(dx, dz);
        t.mesh.rotation.x = 0;
        if (dist > 0.55) {
          if (!moveNpcTowardPoint(t, pile.position, dt, 2.3)) {
            t.cleanupStuckTimer = (t.cleanupStuckTimer || 0) + dt;
            if (t.cleanupStuckTimer >= 1.8) {
              tryRerouteNpcWithoutTeleport(t, pile.position);
              t.cleanupStuckTimer = 0;
            }
          } else t.cleanupStuckTimer = 0;
          t.activity = 'walk';
        } else {
          t.cleanupStuckTimer = 0;
          t.activity = 'sweep';
          t.routineTimer -= dt;
          if (t.routineTimer <= 0) {
            scene.remove(pile);
            pile.scale.setScalar(0.42);
            pile.position.set(0.30, 0.98, 0.05);
            t.mesh.add(pile);
            t.trashCarryPile = pile;
            t.trashCarryRoomLabel = rm.label;
            t.trashCarryRoute = buildTrashCenterPath(rm);
            t.currentActivityLabel = `Membawa sampah ke Trash Center Blok ${rm.blockId}`;
            t.routineTimer = 0.9;
          }
        }
        animateHuman(t, dt);
        return;
      }

      // Rutinitas harian penghuni normal
      if (t.walkQueue.length > 0) {
        const tgt = t.walkQueue[0];
        const dx = tgt.x - t.mesh.position.x, dz = tgt.z - t.mesh.position.z;
        const dist = Math.hypot(dx, dz);
        if (shouldYieldForPortal(t, t.mesh.position, tgt)) {
          t.mesh.rotation.y = Math.atan2(dx, dz);
          t.currentActivityLabel = 'Menunggu Portal Terbuka 🚧';
          t.activity = 'idle';
          animateHuman(t, dt);
          return;
        }
        t.mesh.rotation.x = 0;
        if (dist < 0.08 || moveNpcTowardPoint(t, tgt, dt, 2.2)) {
          t.walkQueue.shift();
          t.stuckTimer = 0;
        } else {
          t.stuckTimer = (t.stuckTimer || 0) + dt;
          if (t.stuckTimer >= 2.2) {
            if (!tryRerouteNpcWithoutTeleport(t, tgt)) {
              t.walkQueue = [];
              t.routineTimer = 0;
            }
            t.stuckTimer = 0;
          }
          t.activity = 'walk';
        }
      } else {
        if (t.routineState === 'lie') t.activity = 'lie';
        else if (t.routineState === 'terrace_guest') t.activity = 'chat';
        else if (t.routineState === 'eat') t.activity = 'eat';
        else if (t.routineState === 'game') t.activity = 'game';
        else if (t.routineState === 'desk') {
          t.activity = 'desk';
          t.mesh.rotation.y = -Math.PI / 2;
        } else if (t.routineState === 'tv') {
          t.activity = 'tv';
          t.mesh.rotation.y = Math.PI / 2;
        } else if (t.routineState === 'wc') t.activity = 'shower';
        else if (t.routineState === 'laundry') t.activity = 'laundry';
        else if (t.routineState === 'sweep_yard') t.activity = 'sweep';
        else if (t.routineState === 'cook') {
          t.activity = 'cook';
          t.mesh.rotation.y = Math.atan2(0.44, 0.33);
        } else t.activity = 'idle';
        t.routineTimer -= dt;
        if (t.routineTimer <= 0) assignRandomTenantActivity(t, rm);
      }
      animateHuman(t, dt);
    }
