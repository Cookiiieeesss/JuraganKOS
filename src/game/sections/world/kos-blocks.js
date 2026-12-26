    /* =====================================================================
     * 10. BANGUNAN KOS (BLOK A LENGKAP + BLOK B–E FONDASI & KONSTRUKSI)
     * ===================================================================== */
    function createFoundationBlock(blockDef, firstRoomIndex = 0, includeHitbox = true) {
      const grp = new THREE.Group();
      grp.userData.npcBlockArchitecture = true;
      const remainingRoomCount = MAX_ROOMS_PER_BLOCK - firstRoomIndex;
      const w = ROOM_WIDTH * remainingRoomCount;
      const d = ROOM_DEPTH;
      const centerOffsetX = firstRoomIndex * ROOM_WIDTH / 2;
      grp.position.set(blockDef.xCenter + centerOffsetX, 0, blockDef.zCenter);

      // Pola selang-seling (checkerboard): B & E setengah jadi, C & D baru mulai pondasi.
      const isHalfBuilt = blockDef.id === 'B' || blockDef.id === 'E';
      const useHebel = blockDef.id === 'E';
      const masonryMat = useHebel ? (MAT.hebel || MAT.concrete) : MAT.brick;
      const mortarMat = MAT.concrete;
      const sandMat = new THREE.MeshStandardMaterial({ color: 0xd2bf93, roughness: 0.96 });
      const gravMat = new THREE.MeshStandardMaterial({ color: 0x6f7580, roughness: 0.96 });
      const plankMat = new THREE.MeshStandardMaterial({ color: 0x9a6d3a, roughness: 0.88 });
      const stringMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
      const cementBagMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.95 });
      const cementInkMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.9 });
      const mixerOrangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.48, metalness: 0.35 });

      const addRebarCage = (cx, cz, baseY, height, count = 4, addStirrups = true) => {
        const offsets = count === 4 ? [[-0.06, -0.06], [0.06, -0.06], [0.06, 0.06], [-0.06, 0.06]] : [[-0.05, 0], [0.05, 0]];
        offsets.forEach(([ox, oz]) => {
          const rb = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, height, 6), MAT.rebar);
          rb.position.set(cx + ox, baseY + height / 2, cz + oz);
          rb.castShadow = true;
          grp.add(rb);
        });
        if (addStirrups) {
          for (let sy = baseY + 0.16; sy < baseY + height - 0.08; sy += 0.24) {
            const ring = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.018, 0.15), MAT.rebar);
            ring.position.set(cx, sy, cz);
            grp.add(ring);
          }
        }
      };

      const addBrickPallet = (x, y, z, mat = MAT.brick) => {
        const pallet = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.56), plankMat);
        pallet.position.set(x, y + 0.03, z); grp.add(pallet);
        const stack = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.48), mat);
        stack.position.set(x, y + 0.28, z); stack.castShadow = true; grp.add(stack);
      };

      const addCementBags = (x, y, z) => {
        for (let b = 0; b < 3; b++) {
          const bag = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.26), b % 2 ? cementBagMat : mortarMat);
          bag.position.set(x + (b % 2) * 0.04, y + 0.055 + b * 0.11, z);
          bag.rotation.y = (b - 1) * 0.12;
          bag.castShadow = true;
          grp.add(bag);
        }
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.03, 0.12), cementInkMat);
        stripe.position.set(x, y + 0.34, z); grp.add(stripe);
      };

      const addWheelbarrow = (x, y, z, rotY = 0.4) => {
        const wb = new THREE.Group();
        const tub = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.38), MAT.steel);
        tub.position.set(0, 0.34, 0); tub.castShadow = true; wb.add(tub);
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.07, 10), new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 }));
        wheel.rotation.x = Math.PI / 2; wheel.position.set(0.32, 0.14, 0); wb.add(wheel);
        [-0.14, 0.14].forEach((hz) => {
          const handle = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.035, 0.035), MAT.rebar);
          handle.position.set(-0.34, 0.34, hz); wb.add(handle);
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.22, 0.03), MAT.steel);
          leg.position.set(-0.18, 0.11, hz); wb.add(leg);
        });
        wb.position.set(x, y, z); wb.rotation.y = rotY;
        grp.add(wb);
      };

      if (isHalfBuilt) {
        // ========== BANGUNAN SETENGAH JADI (dinding naik bertahap, kolom tinggi, bekisting & perancah) ==========
        const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.42, 0.30, d + 1.55), MAT.stone);
        slab.position.set(0, 0.15, 0.65); slab.receiveShadow = true; slab.castShadow = true; grp.add(slab);
        const floorBed = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.06, d + 0.1), mortarMat);
        floorBed.position.set(0, 0.32, 0); floorBed.receiveShadow = true; grp.add(floorBed);

        // Dinding belakang bertingkat (sebagian tinggi penuh, sebagian masih pasangan bata/hebel bertangga)
        for (let i = 0; i < remainingRoomCount; i++) {
          const rx = (i - (remainingRoomCount - 1) / 2) * ROOM_WIDTH;
          const backH = useHebel ? [2.65, 2.30, 1.95, 2.45][i % 4] : [2.45, 2.05, 1.68, 2.25][i % 4];
          const bw = markNpcCollisionWall(new THREE.Mesh(new THREE.BoxGeometry(ROOM_WIDTH - 0.12, backH, 0.18), masonryMat));
          bw.position.set(rx, 0.30 + backH / 2, -d / 2 + 0.10); bw.castShadow = true; bw.receiveShadow = true; grp.add(bw);
          // Sebagian area sudah diplester / acian abu-abu
          if (i % 2 === (useHebel ? 0 : 1)) {
            const plasterH = Math.max(0.8, backH - 0.45);
            const plaster = new THREE.Mesh(new THREE.BoxGeometry(ROOM_WIDTH * 0.55, plasterH, 0.21), useHebel ? MAT.wall : mortarMat);
            plaster.position.set(rx - 0.45, 0.30 + plasterH / 2, -d / 2 + 0.10); grp.add(plaster);
          }
          // Sekat dalam antar kamar (tinggi bertahap)
          if (i < remainingRoomCount - 1) {
            const partH = [2.20, 1.72, 1.38][i % 3];
            const part = markNpcCollisionWall(new THREE.Mesh(new THREE.BoxGeometry(0.16, partH, d - 0.4), masonryMat));
            part.position.set(rx + ROOM_WIDTH / 2, 0.30 + partH / 2, -0.05); part.castShadow = true; grp.add(part);
          }
          // Dinding depan dengan bukaan pintu & jendela yang masih mentah + balok lintel
          const frontZ = d / 2 - 0.10;
          const fLeftH = i === remainingRoomCount - 1 ? 1.15 : 2.15;
          const fLeft = markNpcCollisionWall(new THREE.Mesh(new THREE.BoxGeometry(0.92, fLeftH, 0.16), masonryMat));
          fLeft.position.set(rx - 1.42, 0.30 + fLeftH / 2, frontZ); fLeft.castShadow = true; grp.add(fLeft);
          const fMidH = i % 2 === 0 ? 1.85 : 1.05;
          const fMid = markNpcCollisionWall(new THREE.Mesh(new THREE.BoxGeometry(0.46, fMidH, 0.16), masonryMat));
          fMid.position.set(rx + 0.08, 0.30 + fMidH / 2, frontZ); fMid.castShadow = true; grp.add(fMid);
          const fWinBot = markNpcCollisionWall(new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.92, 0.16), masonryMat));
          fWinBot.position.set(rx + 0.90, 0.76, frontZ); fWinBot.castShadow = true; grp.add(fWinBot);
          const fRightH = i === 0 ? 2.30 : 1.45;
          const fRight = markNpcCollisionWall(new THREE.Mesh(new THREE.BoxGeometry(0.42, fRightH, 0.16), masonryMat));
          fRight.position.set(rx + 1.67, 0.30 + fRightH / 2, frontZ); fRight.castShadow = true; grp.add(fRight);
          if (i % 2 === 0) {
            // Lintel beton/kayu di atas bukaan pintu & jendela
            const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.16, 0.20), mortarMat);
            lintel.position.set(rx - 0.55, 2.36, frontZ); lintel.castShadow = true; grp.add(lintel);
          }
          // Step susunan bata belum rata di bagian atas
          const stepBrick = new THREE.Mesh(new THREE.BoxGeometry(ROOM_WIDTH * 0.42, 0.34, 0.18), masonryMat);
          stepBrick.position.set(rx + 0.55, 0.30 + backH + 0.17, -d / 2 + 0.10); grp.add(stepBrick);
        }

        // Dinding samping luar naik setengah jadi
        [-w / 2 + 0.08, w / 2 - 0.08].forEach((sx, sideIdx) => {
          const sh = sideIdx === 0 ? 2.45 : 1.65;
          const sw = markNpcCollisionWall(new THREE.Mesh(new THREE.BoxGeometry(0.18, sh, d - 0.2), masonryMat));
          sw.position.set(sx, 0.30 + sh / 2, 0); sw.castShadow = true; grp.add(sw);
        });

        // Balok ring atas parsial dengan papan bekisting kayu
        const ringBeam = new THREE.Mesh(new THREE.BoxGeometry(w * 0.58, 0.24, 0.24), mortarMat);
        ringBeam.position.set(-w * 0.20, 3.05, -d / 2 + 0.10); ringBeam.castShadow = true; grp.add(ringBeam);
        const formwork = new THREE.Mesh(new THREE.BoxGeometry(w * 0.58, 0.28, 0.04), plankMat);
        formwork.position.set(-w * 0.20, 3.05, -d / 2 + 0.24); grp.add(formwork);

        // Kolom beton bertulang tinggi penuh dengan besi stek mencuat di atas
        for (let i = 0; i <= remainingRoomCount; i++) {
          const cx = -w / 2 + i * ROOM_WIDTH;
          [-d / 2 + 0.12, d / 2 - 0.1].forEach((cz) => {
            const facesCenterGap = (blockDef.id === 'B' && i === remainingRoomCount)
              || (blockDef.id === 'D' && i === 0);
            if (facesCenterGap && cz > 0) return;
            const colH = cz < 0 ? 2.85 : 2.55;
            const col = markNpcCollisionWall(new THREE.Mesh(new THREE.BoxGeometry(0.24, colH, 0.24), mortarMat));
            col.position.set(cx, 0.30 + colH / 2, cz); col.castShadow = true; grp.add(col);
            addRebarCage(cx, cz, 0.30 + colH, 0.85, 4, true);
          });
        }

        // Perancah bambu di depan bangunan & papan pijakan tukang
        const scafZ = d / 2 + 0.58;
        const scafEnd = Math.min(w / 2 - 0.3, w * 0.35);
        for (let sx = -w / 2 + 0.3; sx <= scafEnd; sx += 2.6) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 2.75, 6), MAT.bamboo);
          post.position.set(sx, 1.55, scafZ); post.castShadow = true; grp.add(post);
          const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.85, 5), MAT.bamboo);
          brace.rotation.x = Math.PI / 2; brace.position.set(sx, 1.68, scafZ - 0.38); grp.add(brace);
        }
        const catwalkW = Math.max(2.6, scafEnd - (-w / 2 + 0.3));
        const catwalk = new THREE.Mesh(new THREE.BoxGeometry(catwalkW, 0.06, 0.42), plankMat);
        catwalk.position.set((-w / 2 + 0.3 + scafEnd) / 2, 1.72, scafZ - 0.12); catwalk.castShadow = true; grp.add(catwalk);
        const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, catwalkW, 6), MAT.bamboo);
        rail.rotation.z = Math.PI / 2; rail.position.set((-w / 2 + 0.3 + scafEnd) / 2, 2.38, scafZ + 0.02); grp.add(rail);

        // Tangga kayu bersandar
        const ladder = new THREE.Group();
        [-0.18, 0.18].forEach((lx) => {
          const side = new THREE.Mesh(new THREE.BoxGeometry(0.045, 2.6, 0.06), plankMat);
          side.position.x = lx; ladder.add(side);
        });
        for (let ry = -0.95; ry <= 0.95; ry += 0.32) {
          const rung = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.03, 0.04), plankMat);
          rung.position.y = ry; ladder.add(rung);
        }
        ladder.position.set(w * 0.18, 1.32, d / 2 + 0.35); ladder.rotation.x = -0.26; grp.add(ladder);

        // Molen cor mini, tumpukan material & terpal biru
        const mixer = new THREE.Group();
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.56, 12), mixerOrangeMat);
        drum.position.set(0, 0.58, 0); drum.rotation.z = 0.58; drum.castShadow = true; mixer.add(drum);
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.42), MAT.steel);
        frame.position.set(0, 0.22, 0); mixer.add(frame);
        [-0.24, 0.24].forEach((wz) => {
          const mw = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 10), new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 }));
          mw.rotation.x = Math.PI / 2; mw.position.set(-0.18, 0.14, wz); mixer.add(mw);
        });
        mixer.position.set(-w / 2 + 1.5, 0.30, d / 2 + 0.42); mixer.rotation.y = 0.6; grp.add(mixer);

        addBrickPallet(w / 2 - 1.35, 0.30, 0.65, masonryMat);
        addCementBags(w / 2 - 2.35, 0.30, 0.72);
        addWheelbarrow(0.35, 0.30, 0.55, -0.5);
        const tarpPile = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.34, 0.78), MAT.tarp);
        tarpPile.position.set(-w / 2 + 3.4, 0.47, 0.78); tarpPile.castShadow = true; grp.add(tarpPile);
      } else {
        // ========== BARU MULAI PONDASI (galian tanah, batu kali, sloof beton, bekisting, besi cakar ayam & bowplank) ==========
        const soilBed = new THREE.Mesh(new THREE.BoxGeometry(w + 1.1, 0.08, d + 2.0), MAT.soil);
        soilBed.position.set(0, 0.04, 0.55); soilBed.receiveShadow = true; grp.add(soilBed);

        // Gundukan tanah galian di sisi luar
        for (let m = 0; m < remainingRoomCount; m++) {
          const rx = (m - (remainingRoomCount - 1) / 2) * ROOM_WIDTH;
          const mound = new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.32, 10), MAT.soil);
          mound.position.set(rx + (m % 2 ? 0.55 : -0.55), 0.20, -d / 2 - 0.55); mound.scale.set(1.5, 1, 0.85); grp.add(mound);
        }

        // Jalur pondasi batu kali & sebagian sloof beton dicor
        [-d / 2 + 0.12, d / 2 - 0.10].forEach((sz, idx) => {
          const trench = new THREE.Mesh(new THREE.BoxGeometry(w + 0.26, 0.20, 0.62), MAT.stone);
          trench.position.set(0, 0.14, sz); trench.receiveShadow = true; trench.castShadow = true; grp.add(trench);
          if (idx === 0) {
            // Sebagian sloof belakang sudah cor beton + papan bekisting
            const sloofLen = w * 0.68;
            const sloof = markNpcCollisionWall(new THREE.Mesh(new THREE.BoxGeometry(sloofLen, 0.32, 0.32), mortarMat));
            sloof.position.set(-w * 0.14, 0.34, sz); sloof.castShadow = true; grp.add(sloof);
            const boardF = new THREE.Mesh(new THREE.BoxGeometry(sloofLen, 0.26, 0.04), plankMat);
            boardF.position.set(-w * 0.14, 0.34, sz + 0.18); grp.add(boardF);
            const boardB = new THREE.Mesh(new THREE.BoxGeometry(sloofLen, 0.26, 0.04), plankMat);
            boardB.position.set(-w * 0.14, 0.34, sz - 0.18); grp.add(boardB);
            // Besi memanjang sloof untuk sisi yang belum dicor
            for (let b = -1; b <= 1; b += 2) {
              const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, w * 0.34, 5), MAT.rebar);
              bar.rotation.z = Math.PI / 2; bar.position.set(w * 0.33, 0.36 + b * 0.05, sz); grp.add(bar);
            }
          }
        });

        // Jalur galian melintang + batu kali antar kamar
        for (let i = 0; i <= remainingRoomCount; i++) {
          const cx = -w / 2 + i * ROOM_WIDTH;
          const crossStone = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.18, d - 0.2), MAT.stone);
          crossStone.position.set(cx, 0.13, 0); crossStone.receiveShadow = true; grp.add(crossStone);
          [-d / 2 + 0.12, d / 2 - 0.1].forEach((cz) => {
            const facesCenterGap = (blockDef.id === 'B' && i === remainingRoomCount)
              || (blockDef.id === 'D' && i === 0);
            if (facesCenterGap && cz > 0) return;
            // Tapak cakar ayam + stek besi beton pendek
            const footing = markNpcCollisionWall(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.26, 0.68), mortarMat));
            footing.position.set(cx, 0.21, cz); footing.castShadow = true; grp.add(footing);
            addRebarCage(cx, cz, 0.34, 0.92, 4, true);
          });
        }

        // Bowplank (patok kayu & benang ukur oranye di sekeliling pondasi)
        const bx = w / 2 + 0.45, bzN = -d / 2 - 0.35, bzS = d / 2 + 0.35;
        [[-bx, bzN], [bx, bzN], [-bx, bzS], [bx, bzS]].forEach(([px, pz]) => {
          const stake = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.08), plankMat);
          stake.position.set(px, 0.42, pz); grp.add(stake);
        });
        [[0, bzN, bx * 2, 0.02], [0, bzS, bx * 2, 0.02], [-bx, 0, 0.02, bzS - bzN], [bx, 0, 0.02, bzS - bzN]].forEach(([sx, sz, sw, sd]) => {
          const line = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.02, sd), stringMat);
          line.position.set(sx, 0.68, sz); grp.add(line);
        });

        // Material baru diturunkan: pasir, kerikil, bata merah, semen, gerobak & terpal
        for (let i = 0; i < remainingRoomCount; i++) {
          const rx = (i - (remainingRoomCount - 1) / 2) * ROOM_WIDTH;
          if (i % 2 === 0) {
            const sand = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.52, 14), sandMat);
            sand.position.set(rx - 0.25, 0.34, 0.35); sand.castShadow = true; grp.add(sand);
          } else {
            const grav = new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.36, 12), gravMat);
            grav.position.set(rx + 0.35, 0.26, -0.25); grav.castShadow = true; grp.add(grav);
          }
          if (i === 0) addBrickPallet(rx + 0.85, 0.08, 0.92, MAT.brick);
          if (i === remainingRoomCount - 1) {
            addCementBags(rx - 0.55, 0.08, 0.88);
            const tarp = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.26, 0.62), MAT.tarp);
            tarp.position.set(rx + 0.45, 0.21, 0.72); tarp.castShadow = true; grp.add(tarp);
          }
        }
        addWheelbarrow(-0.2, 0.08, 0.95, 0.35);
      }

      // Papan proyek resolusi tinggi
      const pc = document.createElement('canvas'); pc.width = 512; pc.height = 192;
      const pg = pc.getContext('2d');
      pg.fillStyle = '#0f172a'; pg.fillRect(0, 0, 512, 192);
      pg.strokeStyle = isHalfBuilt ? '#f59e0b' : '#38bdf8'; pg.lineWidth = 10; pg.strokeRect(8, 8, 496, 176);
      pg.fillStyle = isHalfBuilt ? '#fde047' : '#7dd3fc'; pg.font = 'bold 64px Inter, sans-serif'; pg.textAlign = 'center';
      pg.fillText(blockDef.name.toUpperCase(), 256, 86);
      pg.fillStyle = '#e2e8f0'; pg.font = '600 34px Inter, sans-serif';
      pg.fillText(isHalfBuilt ? 'Setengah Jadi' : 'Mulai Pondasi', 256, 144);
      const pTex = new THREE.CanvasTexture(pc); pTex.colorSpace = THREE.SRGBColorSpace; pTex.anisotropy = MAX_TEX_ANISO;
      const sign = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.70, 0.08), new THREE.MeshStandardMaterial({ map: pTex }));
      sign.position.set(0, 1.38, d / 2 + 1.05); sign.castShadow = true; grp.add(sign);

      if (includeHitbox) {
        const hitBlock = new THREE.Mesh(new THREE.BoxGeometry(ROOM_WIDTH * MAX_ROOMS_PER_BLOCK + 0.8, 2.8, d + 1.9), new THREE.MeshBasicMaterial({ visible: false }));
        hitBlock.position.set(-centerOffsetX, 1.4, 0.5);
        hitBlock.userData.blockId = blockDef.id;
        grp.add(hitBlock); grp.userData.hitMesh = hitBlock; blockClickables.push(hitBlock);
      }

      scene.add(grp);
      return grp;
    }

    function createCompletedBlock(blockDef, roomCount = MAX_ROOMS_PER_BLOCK) {
      const grp = new THREE.Group();
      grp.userData.npcBlockArchitecture = true;
      const totalW = ROOM_WIDTH * roomCount;
      const centerOffsetX = (roomCount - MAX_ROOMS_PER_BLOCK) * ROOM_WIDTH / 2;
      const zC = blockDef.zCenter;
      grp.position.set(blockDef.xCenter + centerOffsetX, 0, zC);

      const slab = new THREE.Mesh(new THREE.BoxGeometry(totalW + 0.5, FLOOR_Y, ROOM_DEPTH + 1.55), MAT.stone);
      slab.position.set(0, FLOOR_Y / 2, 0.65); slab.receiveShadow = true; slab.castShadow = true; grp.add(slab);
      const terraceFloor = new THREE.Mesh(new THREE.BoxGeometry(totalW + 0.3, 0.06, 1.38), MAT.tile);
      terraceFloor.position.set(0, FLOOR_Y + 0.03, ROOM_DEPTH / 2 + 0.68); terraceFloor.receiveShadow = true; grp.add(terraceFloor);
      const backWall = markNpcCollisionWall(new THREE.Mesh(new THREE.BoxGeometry(totalW + 0.16, ROOM_HEIGHT, 0.18), MAT.wall));
      backWall.position.set(0, FLOOR_Y + ROOM_HEIGHT / 2, -ROOM_DEPTH / 2); backWall.castShadow = true; backWall.receiveShadow = true; grp.add(backWall);
      const endWallL = markNpcCollisionWall(new THREE.Mesh(new THREE.BoxGeometry(0.18, ROOM_HEIGHT, ROOM_DEPTH), MAT.wall));
      endWallL.position.set(-totalW / 2, FLOOR_Y + ROOM_HEIGHT / 2, 0); endWallL.castShadow = true; grp.add(endWallL);
      const endWallR = markNpcCollisionWall(new THREE.Mesh(new THREE.BoxGeometry(0.18, ROOM_HEIGHT, ROOM_DEPTH), MAT.wall));
      endWallR.position.set(totalW / 2, FLOOR_Y + ROOM_HEIGHT / 2, 0); endWallR.castShadow = true; grp.add(endWallR);

      const rooms = [];
      for (let i = 0; i < roomCount; i++) {
        const localCx = (i - (roomCount - 1) / 2) * ROOM_WIDTH;
        const worldCx = blockDef.xCenter + (i - (MAX_ROOMS_PER_BLOCK - 1) / 2) * ROOM_WIDTH;
        const worldCz = zC + 3.05;
        const rNum = `${blockDef.id}0${i + 1}`;
        const roomGroup = new THREE.Group();
        roomGroup.position.set(localCx, 0, 0);
        grp.add(roomGroup);

        const rFloor = new THREE.Mesh(new THREE.BoxGeometry(ROOM_WIDTH - 0.1, 0.05, ROOM_DEPTH - 0.12), MAT.tile);
        rFloor.position.set(0, FLOOR_Y + 0.025, 0); rFloor.receiveShadow = true; roomGroup.add(rFloor);

        if (i < roomCount - 1) {
          const part = markNpcCollisionWall(new THREE.Mesh(new THREE.BoxGeometry(0.14, ROOM_HEIGHT, ROOM_DEPTH), MAT.wallInner));
          part.position.set(ROOM_WIDTH / 2, FLOOR_Y + ROOM_HEIGHT / 2, 0); roomGroup.add(part);
        }

        // Dinding depan terpotong pintu (-0.95..-0.15) dan jendela (+0.35..+1.45)
        const fZ = ROOM_DEPTH / 2;
        const segL = markNpcCollisionWall(new THREE.Mesh(new THREE.BoxGeometry(0.95, ROOM_HEIGHT, 0.16), MAT.wall));
        segL.position.set(-1.425, FLOOR_Y + ROOM_HEIGHT / 2, fZ); segL.castShadow = true; roomGroup.add(segL);
        const segM = markNpcCollisionWall(new THREE.Mesh(new THREE.BoxGeometry(0.50, ROOM_HEIGHT, 0.16), MAT.wall));
        segM.position.set(0.10, FLOOR_Y + ROOM_HEIGHT / 2, fZ); segM.castShadow = true; roomGroup.add(segM);
        const segR = markNpcCollisionWall(new THREE.Mesh(new THREE.BoxGeometry(0.45, ROOM_HEIGHT, 0.16), MAT.wall));
        segR.position.set(1.675, FLOOR_Y + ROOM_HEIGHT / 2, fZ); segR.castShadow = true; roomGroup.add(segR);
        const doorTop = markNpcCollisionWall(new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.85, 0.16), MAT.wall));
        doorTop.position.set(-0.55, FLOOR_Y + 2.525, fZ); doorTop.castShadow = true; roomGroup.add(doorTop);
        const winBot = markNpcCollisionWall(new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.96, 0.16), MAT.wall));
        winBot.position.set(0.90, FLOOR_Y + 0.48, fZ); winBot.castShadow = true; roomGroup.add(winBot);
        const winTop = markNpcCollisionWall(new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.82, 0.16), MAT.wall));
        winTop.position.set(0.90, FLOOR_Y + 2.54, fZ); winTop.castShadow = true; roomGroup.add(winTop);
        const hood = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.08, 0.42), MAT.accent);
        hood.position.set(0.90, FLOOR_Y + 2.22, fZ + 0.18); hood.castShadow = true; roomGroup.add(hood);

        // Kusen & Daun Pintu (kusen tipis tidak dijadikan blocker agar bukaan pintu 0.80m mulus untuk NPC)
        const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.12, 0.20), MAT.woodDark); frameL.position.set(-0.95, FLOOR_Y + 1.06, fZ); roomGroup.add(frameL);
        const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.12, 0.20), MAT.woodDark); frameR.position.set(-0.15, FLOOR_Y + 1.06, fZ); roomGroup.add(frameR);
        const frameT = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.06, 0.20), MAT.woodDark); frameT.position.set(-0.55, FLOOR_Y + 2.10, fZ); roomGroup.add(frameT);

        const doorPivot = new THREE.Group();
        doorPivot.position.set(-0.92, FLOOR_Y, fZ + 0.04);
        const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.76, 2.06, 0.055), MAT.wood);
        doorLeaf.position.set(0.38, 1.03, 0); doorLeaf.castShadow = true; doorPivot.add(doorLeaf);
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), MAT.brass);
        knob.position.set(0.66, 0.98, 0.05); doorPivot.add(knob);
        roomGroup.add(doorPivot);

        // Jendela berongga 4 sisi + gorden samping + kaca bening transparan agar interior terlihat jelas!
        const glassMat = makeWindowGlassMat();
        const winGroup = new THREE.Group();
        winGroup.position.set(0.90, FLOOR_Y + 1.54, fZ + 0.02);
        const wfT = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.06, 0.09), MAT.woodDark); wfT.position.y = 0.58; winGroup.add(wfT);
        const wfB = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.06, 0.09), MAT.woodDark); wfB.position.y = -0.58; winGroup.add(wfB);
        const wfL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.16, 0.09), MAT.woodDark); wfL.position.x = -0.54; winGroup.add(wfL);
        const wfR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.16, 0.09), MAT.woodDark); wfR.position.x = 0.54; winGroup.add(wfR);
        const wfM = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.10, 0.04), MAT.woodDark); winGroup.add(wfM);
        const curtMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9, side: THREE.DoubleSide });
        const curL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.04, 0.03), curtMat); curL.position.set(-0.44, 0, -0.10); winGroup.add(curL);
        const curR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.04, 0.03), curtMat); curR.position.set(0.44, 0, -0.10); winGroup.add(curR);
        const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 1.10), glassMat);
        winGlass.position.z = 0.015; winGroup.add(winGlass);
        roomGroup.add(winGroup);

        // Lampu plafon interior kamar (hangat saat malam sehingga isi kamar jelas terlihat lewat jendela)
        const roomLampMat = new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xffd27d, emissiveIntensity: 0.0 });
        const roomBulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), roomLampMat);
        roomBulb.position.set(0, FLOOR_Y + 2.75, 0.15); roomGroup.add(roomBulb);
        roomLights.push(roomLampMat);

        // Tikar tidur bawaan (terlihat sampai upgrade Kasur dibeli)
        const gTikar = new THREE.Group();
        const tikarMesh = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.03, 1.72), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.92 }));
        tikarMesh.position.set(-1.05, FLOOR_Y + 0.065, -1.20); gTikar.add(tikarMesh);
        const tikarPil = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.10, 0.28), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 }));
        tikarPil.position.set(-1.05, FLOOR_Y + 0.12, -1.86); gTikar.add(tikarPil);
        roomGroup.add(gTikar);

        // Plat nomor kamar
        const nc = document.createElement('canvas'); nc.width = 128; nc.height = 64;
        const ng = nc.getContext('2d');
        ng.fillStyle = '#0f172a'; ng.fillRect(0, 0, 128, 64);
        ng.strokeStyle = '#38bdf8'; ng.lineWidth = 5; ng.strokeRect(4, 4, 120, 56);
        ng.fillStyle = '#ffffff'; ng.font = 'bold 34px Inter, sans-serif'; ng.textAlign = 'center';
        ng.fillText(rNum, 64, 44);
        const nTex = new THREE.CanvasTexture(nc); nTex.colorSpace = THREE.SRGBColorSpace;
        const nPlate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.03), new THREE.MeshStandardMaterial({ map: nTex }));
        nPlate.position.set(-0.55, FLOOR_Y + 2.38, fZ + 0.10); roomGroup.add(nPlate);

        // Kolom teras & lampu teras
        const tCol = new THREE.Mesh(new THREE.BoxGeometry(0.18, ROOM_HEIGHT, 0.18), MAT.trimWhite);
        tCol.position.set(ROOM_WIDTH / 2, FLOOR_Y + ROOM_HEIGHT / 2, fZ + 1.24); tCol.castShadow = true; roomGroup.add(tCol);
        const umpak = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.36, 0.26), MAT.stone);
        umpak.position.set(ROOM_WIDTH / 2, FLOOR_Y + 0.18, fZ + 1.24); roomGroup.add(umpak);
        const lampMat = new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xffd27d, emissiveIntensity: 0.0 });
        const lampHousing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.18), MAT.steel);
        lampHousing.position.set(-0.1, FLOOR_Y + 2.71, fZ + 0.65); roomGroup.add(lampHousing);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), lampMat);
        lamp.position.set(-0.1, FLOOR_Y + 2.63, fZ + 0.65); roomGroup.add(lamp);
        blockLamps.push(lampMat);

        // ========== WC & KAMAR MANDI DALAM (WAJIB ADA DI SETIAP KAMAR!) ==========
        const kmFloor = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.06, 1.42), MAT.bathFloor);
        kmFloor.position.set(1.06, FLOOR_Y + 0.035, -1.52); roomGroup.add(kmFloor);
        const kmWallSide = new THREE.Mesh(new THREE.BoxGeometry(0.10, 2.45, 1.42), MAT.bathWall);
        kmWallSide.position.set(0.30, FLOOR_Y + 1.24, -1.52); roomGroup.add(kmWallSide);
        const kmWallFrontR = new THREE.Mesh(new THREE.BoxGeometry(0.84, 2.45, 0.10), MAT.bathWall);
        kmWallFrontR.position.set(1.38, FLOOR_Y + 1.24, -0.82); roomGroup.add(kmWallFrontR);
        const kmWallTop = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.55, 0.10), MAT.bathWall);
        kmWallTop.position.set(0.62, FLOOR_Y + 2.19, -0.82); roomGroup.add(kmWallTop);
        const kmVent = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.12), MAT.steel);
        kmVent.position.set(0.62, FLOOR_Y + 2.24, -0.82); roomGroup.add(kmVent);
        const kmLampMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe0f2fe, emissiveIntensity: 0.25 });
        const kmLamp = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), kmLampMat);
        kmLamp.position.set(1.06, FLOOR_Y + 2.38, -1.48); roomGroup.add(kmLamp);
        roomLights.push(kmLampMat);

        const kmDoorPivot = new THREE.Group();
        kmDoorPivot.position.set(0.31, FLOOR_Y, -0.82);
        const kmDoor = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.92, 0.045), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.36 }));
        kmDoor.position.set(0.31, 0.96, 0); kmDoorPivot.add(kmDoor);
        const kmKnob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), MAT.chrome);
        kmKnob.position.set(0.54, 0.95, 0.04); kmDoorPivot.add(kmKnob);
        kmDoorPivot.rotation.y = -0.85;
        roomGroup.add(kmDoorPivot);

        const wcBase = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.15, 0.38, 12), MAT.ceramicWhite);
        wcBase.position.set(1.32, FLOOR_Y + 0.22, -1.94); roomGroup.add(wcBase);
        const wcSeat = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.032, 8, 14), MAT.ceramicWhite);
        wcSeat.rotation.x = Math.PI / 2; wcSeat.position.set(1.32, FLOOR_Y + 0.42, -1.92); roomGroup.add(wcSeat);
        const wcTank = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.18), MAT.ceramicWhite);
        wcTank.position.set(1.32, FLOOR_Y + 0.58, -2.18); roomGroup.add(wcTank);
        const wcFlush = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.025, 0.05), MAT.chrome);
        wcFlush.position.set(1.32, FLOOR_Y + 0.78, -2.18); roomGroup.add(wcFlush);
        const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.44, 0.34), new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.05, metalness: 0.92 }));
        mirror.position.set(0.37, FLOOR_Y + 1.48, -1.48); roomGroup.add(mirror);
        const matWC = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.26), new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.95 }));
        matWC.position.set(0.65, FLOOR_Y + 0.06, -0.64); roomGroup.add(matWC);
        const drain = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.015, 0.12), MAT.steel);
        drain.position.set(0.86, FLOOR_Y + 0.068, -1.68); roomGroup.add(drain);
        const shPole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.75, 6), MAT.chrome);
        shPole.position.set(1.72, FLOOR_Y + 1.05, -1.25); roomGroup.add(shPole);
        const shHead = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 0.06, 10), MAT.chrome);
        shHead.position.set(1.58, FLOOR_Y + 1.92, -1.25); shHead.rotation.z = 0.45; roomGroup.add(shHead);
        const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.16, 0.34, 10), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 }));
        bucket.position.set(1.56, FLOOR_Y + 0.22, -1.35); roomGroup.add(bucket);

        // ========== GRUP UPGRADE ISI KAMAR (3 LEVEL DENGAN BUKTI VISUAL NYATA) ==========
        const upMeshes = {};
        const setTierVisibility = (group, key, level) => {
          if (!group) return;
          const lv = getRoomAssetLevel(level);
          group.visible = lv > 0;
          const tiers = group.userData?.tierGroups;
          if (!tiers) return;
          if (tiers.lv1) tiers.lv1.visible = lv === 1;
          if (tiers.lv2) tiers.lv2.visible = lv === 2;
          if (tiers.lv3) tiers.lv3.visible = lv >= 3;
          if (tiers.lv2Plus) tiers.lv2Plus.visible = lv >= 2;
          if (tiers.lv3Only) tiers.lv3Only.visible = lv >= 3;
        };

        // --- KASUR (Lv1 Single | Lv2 Queen Springbed | Lv3 King Hotel + Nakas & Lampu) ---
        const gKasur = new THREE.Group(); gKasur.visible = false;
        const kLv1 = new THREE.Group();
        const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.22, 1.85), MAT.wood);
        bedFrame.position.set(-1.10, FLOOR_Y + 0.16, -1.25); kLv1.add(bedFrame);
        const headboard = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.72, 0.10), MAT.woodDark);
        headboard.position.set(-1.10, FLOOR_Y + 0.56, -2.14); kLv1.add(headboard);
        const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.22, 1.74), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 }));
        mattress.position.set(-1.10, FLOOR_Y + 0.38, -1.24); kLv1.add(mattress);
        const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 1.05), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.88 }));
        blanket.position.set(-1.10, FLOOR_Y + 0.49, -0.88); kLv1.add(blanket);
        [-1.36, -0.84].forEach((px) => {
          const pil = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.28), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 }));
          pil.position.set(px, FLOOR_Y + 0.52, -1.92); kLv1.add(pil);
        });
        const kLv2 = new THREE.Group();
        const qFrame = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.26, 1.98), MAT.woodDark);
        qFrame.position.set(-1.02, FLOOR_Y + 0.18, -1.22); kLv2.add(qFrame);
        const qHead = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.92, 0.14), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 }));
        qHead.position.set(-1.02, FLOOR_Y + 0.66, -2.16); kLv2.add(qHead);
        const qMatt = new THREE.Mesh(new THREE.BoxGeometry(1.40, 0.28, 1.88), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.82 }));
        qMatt.position.set(-1.02, FLOOR_Y + 0.44, -1.21); kLv2.add(qMatt);
        const qDuvet = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.10, 1.24), new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.85 }));
        qDuvet.position.set(-1.02, FLOOR_Y + 0.59, -0.84); kLv2.add(qDuvet);
        const qRunner = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.04, 0.34), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.82 }));
        qRunner.position.set(-1.02, FLOOR_Y + 0.63, -0.45); kLv2.add(qRunner);
        [-1.34, -0.70].forEach((px) => {
          const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.30), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 }));
          p1.position.set(px, FLOOR_Y + 0.62, -1.90); kLv2.add(p1);
          const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.13, 0.22), new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.82 }));
          p2.position.set(px, FLOOR_Y + 0.64, -1.66); kLv2.add(p2);
        });
        const kLv3 = new THREE.Group();
        const rug = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.025, 2.25), new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.95 }));
        rug.position.set(-0.92, FLOOR_Y + 0.055, -1.10); kLv3.add(rug);
        const hFrame = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.30, 2.02), MAT.woodDark);
        hFrame.position.set(-0.98, FLOOR_Y + 0.20, -1.20); kLv3.add(hFrame);
        const hHead = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.18, 0.16), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 }));
        hHead.position.set(-0.98, FLOOR_Y + 0.78, -2.16); kLv3.add(hHead);
        const hGold = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.06, 0.18), MAT.brass);
        hGold.position.set(-0.98, FLOOR_Y + 1.38, -2.16); kLv3.add(hGold);
        const hMatt = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.34, 1.92), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }));
        hMatt.position.set(-0.98, FLOOR_Y + 0.49, -1.19); kLv3.add(hMatt);
        const hDuvet = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.12, 1.32), new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.82 }));
        hDuvet.position.set(-0.98, FLOOR_Y + 0.66, -0.82); kLv3.add(hDuvet);
        const hRunner = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.04, 0.36), MAT.brass);
        hRunner.position.set(-0.98, FLOOR_Y + 0.72, -0.38); kLv3.add(hRunner);
        [-1.34, -0.62].forEach((px) => {
          const hp = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.16, 0.32), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.84 }));
          hp.position.set(px, FLOOR_Y + 0.71, -1.90); kLv3.add(hp);
          const hp2 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.24), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.78 }));
          hp2.position.set(px, FLOOR_Y + 0.73, -1.64); kLv3.add(hp2);
        });
        // Nakas & lampu tidur hangat di samping kasur King Hotel
        const nakas = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.48, 0.38), MAT.woodDark);
        nakas.position.set(-0.02, FLOOR_Y + 0.28, -1.92); kLv3.add(nakas);
        const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.18, 8), MAT.brass);
        lampBase.position.set(-0.02, FLOOR_Y + 0.61, -1.92); kLv3.add(lampBase);
        const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.18, 10), new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 0.9 }));
        lampShade.position.set(-0.02, FLOOR_Y + 0.78, -1.92); kLv3.add(lampShade);
        gKasur.add(kLv1, kLv2, kLv3);
        gKasur.userData.tierGroups = { lv1: kLv1, lv2: kLv2, lv3: kLv3 };
        roomGroup.add(gKasur); upMeshes.kasur = gKasur;

        // --- MEJA KERJA (Lv1 Laptop | Lv2 Dual Monitor | Lv3 Setup Gaming RGB) ---
        const gMeja = new THREE.Group(); gMeja.visible = false;
        const mCommon = new THREE.Group();
        const deskTop = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 1.16), MAT.wood);
        deskTop.position.set(-1.42, FLOOR_Y + 0.74, 0.78); mCommon.add(deskTop);
        [[-1.66,0.28],[-1.18,0.28],[-1.66,1.28],[-1.18,1.28]].forEach(([lx, lz]) => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.72, 0.05), MAT.steel);
          leg.position.set(lx, FLOOR_Y + 0.36, lz); mCommon.add(leg);
        });
        const chair = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.06, 0.40), MAT.accent);
        chair.position.set(-0.92, FLOOR_Y + 0.45, 0.78); mCommon.add(chair);
        const mLv1 = new THREE.Group();
        const lapBase = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.34), MAT.steel);
        lapBase.position.set(-1.42, FLOOR_Y + 0.78, 0.78); mLv1.add(lapBase);
        const lapScr = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.34), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.35 }));
        lapScr.position.set(-1.54, FLOOR_Y + 0.89, 0.78); mLv1.add(lapScr);
        const mLv2Plus = new THREE.Group();
        const kb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.42), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 }));
        kb.position.set(-1.32, FLOOR_Y + 0.78, 0.78); mLv2Plus.add(kb);
        [0.50, 1.04].forEach((mz) => {
          const stand = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.06), MAT.steel);
          stand.position.set(-1.58, FLOOR_Y + 0.85, mz); mLv2Plus.add(stand);
          const mon = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.32, 0.50), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 }));
          mon.position.set(-1.56, FLOOR_Y + 0.98, mz); mLv2Plus.add(mon);
          const scr = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.26, 0.44), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.65 }));
          scr.position.set(-1.54, FLOOR_Y + 0.98, mz); mLv2Plus.add(scr);
        });
        const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 0.40), MAT.steel);
        chairBack.position.set(-0.74, FLOOR_Y + 0.72, 0.78); mLv2Plus.add(chairBack);
        const mLv3Only = new THREE.Group();
        const rgbStrip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.035, 1.18), new THREE.MeshBasicMaterial({ color: 0xe879f9 }));
        rgbStrip.position.set(-1.12, FLOOR_Y + 0.74, 0.78); mLv3Only.add(rgbStrip);
        const pcTower = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.44, 0.38), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.5 }));
        pcTower.position.set(-1.42, FLOOR_Y + 0.24, 0.04); mLv3Only.add(pcTower);
        const pcGlow = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.30, 0.24), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
        pcGlow.position.set(-1.29, FLOOR_Y + 0.25, 0.04); mLv3Only.add(pcGlow);
        const gamingAccent = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.48, 0.14), new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0x9f1239, emissiveIntensity: 0.4 }));
        gamingAccent.position.set(-0.71, FLOOR_Y + 0.74, 0.78); mLv3Only.add(gamingAccent);
        gMeja.add(mCommon, mLv1, mLv2Plus, mLv3Only);
        gMeja.userData.tierGroups = { lv1: mLv1, lv2Plus: mLv2Plus, lv3Only: mLv3Only };
        roomGroup.add(gMeja); upMeshes.meja = gMeja;

        // --- AC (Lv1 0.5 PK | Lv2 1 PK Inverter | Lv3 1.5 PK Smart Plasma + Dual Outdoor Fan) ---
        const gAC = new THREE.Group(); gAC.visible = false;
        const acIn = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.26, 0.22), MAT.ceramicWhite);
        acIn.position.set(-1.05, FLOOR_Y + 2.38, -2.14); gAC.add(acIn);
        const backExtZ = -ROOM_DEPTH / 2 - 0.14;
        const brkL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.38), MAT.steel); brkL.position.set(-1.25, FLOOR_Y + 1.54, backExtZ - 0.06); gAC.add(brkL);
        const brkR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.38), MAT.steel); brkR.position.set(-0.85, FLOOR_Y + 1.54, backExtZ - 0.06); gAC.add(brkR);
        const acOut = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.50, 0.28), MAT.trimWhite);
        acOut.position.set(-1.05, FLOOR_Y + 1.82, backExtZ - 0.10); acOut.castShadow = true; gAC.add(acOut);
        const fanRing = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 14), MAT.steel);
        fanRing.rotation.x = Math.PI / 2; fanRing.position.set(-1.14, FLOOR_Y + 1.82, backExtZ - 0.24); gAC.add(fanRing);
        const acFan = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.055, 0.03), MAT.chrome);
        acFan.position.set(-1.14, FLOOR_Y + 1.82, backExtZ - 0.26); gAC.add(acFan);
        const cuPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.65, 6), MAT.copper);
        cuPipe.position.set(-0.66, FLOOR_Y + 2.08, backExtZ - 0.02); gAC.add(cuPipe);
        state.acFans.push({ mesh: acFan, group: gAC });
        const acLv2Plus = new THREE.Group();
        const invLed = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.02), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        invLed.position.set(-0.78, FLOOR_Y + 2.38, -2.02); acLv2Plus.add(invLed);
        const cuPipe2 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.68, 6), MAT.copper);
        cuPipe2.position.set(-0.58, FLOOR_Y + 2.08, backExtZ - 0.02); acLv2Plus.add(cuPipe2);
        const acLv3Only = new THREE.Group();
        const plasmaTrim = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.05, 0.24), MAT.brass);
        plasmaTrim.position.set(-1.05, FLOOR_Y + 2.52, -2.14); acLv3Only.add(plasmaTrim);
        const outTop = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.44, 0.30), MAT.trimWhite);
        outTop.position.set(-1.05, FLOOR_Y + 2.32, backExtZ - 0.10); acLv3Only.add(outTop);
        const fanRing2 = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 12), MAT.steel);
        fanRing2.rotation.x = Math.PI / 2; fanRing2.position.set(-1.14, FLOOR_Y + 2.32, backExtZ - 0.25); acLv3Only.add(fanRing2);
        const acFan2 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.03), MAT.chrome);
        acFan2.position.set(-1.14, FLOOR_Y + 2.32, backExtZ - 0.27); acLv3Only.add(acFan2);
        state.acFans.push({ mesh: acFan2, group: acLv3Only });
        gAC.add(acLv2Plus, acLv3Only);
        gAC.userData.tierGroups = { lv2Plus: acLv2Plus, lv3Only: acLv3Only };
        roomGroup.add(gAC); upMeshes.ac = gAC;

        // --- TV (Lv1 32" | Lv2 Smart 43" + Soundbar | Lv3 Cinema 55" + Tower Speakers) ---
        const gTV = new THREE.Group(); gTV.visible = false;
        const tvCab = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, 0.96), MAT.wood);
        tvCab.position.set(1.62, FLOOR_Y + 0.26, 0.22); gTV.add(tvCab);
        const tvLv1 = new THREE.Group();
        const tvBox = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.96), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25 }));
        tvBox.position.set(1.74, FLOOR_Y + 1.48, 0.22); tvLv1.add(tvBox);
        const tvScr = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.48, 0.88), new THREE.MeshStandardMaterial({ color: 0x1d4ed8, emissive: 0x1d4ed8, emissiveIntensity: 0.3 }));
        tvScr.position.set(1.69, FLOOR_Y + 1.48, 0.22); tvLv1.add(tvScr);
        const tvLv2 = new THREE.Group();
        const tv43 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.72, 1.24), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.22 }));
        tv43.position.set(1.74, FLOOR_Y + 1.50, 0.22); tvLv2.add(tv43);
        const scr43 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.64, 1.16), new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0ea5e9, emissiveIntensity: 0.48 }));
        scr43.position.set(1.69, FLOOR_Y + 1.50, 0.22); tvLv2.add(scr43);
        const soundbar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.10, 0.92), MAT.steel);
        soundbar.position.set(1.66, FLOOR_Y + 0.56, 0.22); tvLv2.add(soundbar);
        const tvLv3 = new THREE.Group();
        const tv55 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.92, 1.56), new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.18, metalness: 0.4 }));
        tv55.position.set(1.74, FLOOR_Y + 1.54, 0.22); tvLv3.add(tv55);
        const scr55 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.84, 1.48), new THREE.MeshStandardMaterial({ color: 0x7c3aed, emissive: 0x8b5cf6, emissiveIntensity: 0.65 }));
        scr55.position.set(1.69, FLOOR_Y + 1.54, 0.22); tvLv3.add(scr55);
        const bias = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.98, 1.62), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
        bias.position.set(1.79, FLOOR_Y + 1.54, 0.22); tvLv3.add(bias);
        const sb3 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 1.18), MAT.steel);
        sb3.position.set(1.65, FLOOR_Y + 0.57, 0.22); tvLv3.add(sb3);
        [-0.66, 1.10].forEach((sz) => {
          const spk = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.05, 0.22), new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.6 }));
          spk.position.set(1.64, FLOOR_Y + 0.56, sz); tvLv3.add(spk);
        });
        gTV.add(tvLv1, tvLv2, tvLv3);
        gTV.userData.tierGroups = { lv1: tvLv1, lv2: tvLv2, lv3: tvLv3 };
        roomGroup.add(gTV); upMeshes.tv = gTV;

        // --- WIFI (Lv1 2-Antena | Lv2 Dual-Band 4-Antena | Lv3 WiFi 6 Mesh Tower) ---
        const gWifi = new THREE.Group(); gWifi.visible = false;
        const rBox = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.06, 0.16), MAT.steel);
        rBox.position.set(0.90, FLOOR_Y + 2.35, fZ - 0.16); gWifi.add(rBox);
        [-0.08, 0.08].forEach((ax) => {
          const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 5), MAT.steel);
          ant.position.set(0.90 + ax, FLOOR_Y + 2.46, fZ - 0.18); gWifi.add(ant);
        });
        const ledMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), ledMat);
        led.position.set(0.90, FLOOR_Y + 2.35, fZ - 0.24); gWifi.add(led);
        state.wifiLeds.push({ mat: ledMat, group: gWifi });
        const wLv2Plus = new THREE.Group();
        [-0.14, 0.14].forEach((ax) => {
          const ant2 = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.24, 5), MAT.chrome);
          ant2.position.set(0.90 + ax, FLOOR_Y + 2.50, fZ - 0.18); wLv2Plus.add(ant2);
        });
        const wShelf = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.22), MAT.wood);
        wShelf.position.set(0.90, FLOOR_Y + 2.30, fZ - 0.16); wLv2Plus.add(wShelf);
        const wLv3Only = new THREE.Group();
        [-0.12, 0.12].forEach((mx) => {
          const node = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.34, 10), MAT.ceramicWhite);
          node.position.set(0.90 + mx, FLOOR_Y + 2.49, fZ - 0.16); wLv3Only.add(node);
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.01, 6, 12), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
          ring.rotation.x = Math.PI / 2; ring.position.set(0.90 + mx, FLOOR_Y + 2.66, fZ - 0.16); wLv3Only.add(ring);
        });
        gWifi.add(wLv2Plus, wLv3Only);
        gWifi.userData.tierGroups = { lv2Plus: wLv2Plus, lv3Only: wLv3Only };
        roomGroup.add(gWifi); upMeshes.wifi = gWifi;

        // --- KOMPOR (Lv1 2-Tungku | Lv2 Kompor Kaca + Cooker Hood | Lv3 Kitchen Set Induksi) ---
        const gKompor = new THREE.Group(); gKompor.visible = false;
        const kCab = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.52), MAT.woodDark);
        kCab.position.set(1.36, FLOOR_Y + 0.38, 1.38); gKompor.add(kCab);
        const stoveLv1 = new THREE.Group();
        const stove = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.07, 0.38), MAT.chrome);
        stove.position.set(1.36, FLOOR_Y + 0.77, 1.38); stoveLv1.add(stove);
        [1.22, 1.50].forEach((bx) => {
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.015, 6, 10), MAT.steel);
          ring.rotation.x = Math.PI / 2; ring.position.set(bx, FLOOR_Y + 0.815, 1.38); stoveLv1.add(ring);
        });
        const lpg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.32, 10), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.4 }));
        lpg.position.set(0.84, FLOOR_Y + 0.20, 1.48); stoveLv1.add(lpg);
        const kLv2Plus = new THREE.Group();
        const glassTop = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.06, 0.46), new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.12, metalness: 0.6 }));
        glassTop.position.set(1.36, FLOOR_Y + 0.77, 1.38); kLv2Plus.add(glassTop);
        const cookerHood = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.18, 0.44), MAT.chrome);
        cookerHood.position.set(1.36, FLOOR_Y + 2.02, 1.38); kLv2Plus.add(cookerHood);
        const duct = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.62, 0.26), MAT.steel);
        duct.position.set(1.36, FLOOR_Y + 2.40, 1.38); kLv2Plus.add(duct);
        const lpgBlue = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.40, 10), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 }));
        lpgBlue.position.set(0.84, FLOOR_Y + 0.24, 1.48); kLv2Plus.add(lpgBlue);
        const kLv3Only = new THREE.Group();
        const marbleTop = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.07, 0.56), MAT.ceramicWhite);
        marbleTop.position.set(1.24, FLOOR_Y + 0.75, 1.38); kLv3Only.add(marbleTop);
        const indGlow = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.28), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
        indGlow.position.set(1.36, FLOOR_Y + 0.805, 1.38); kLv3Only.add(indGlow);
        const upperCab = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.52, 0.34), MAT.wood);
        upperCab.position.set(1.24, FLOOR_Y + 2.38, 1.54); kLv3Only.add(upperCab);
        const hoodLight = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.03, 0.08), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
        hoodLight.position.set(1.36, FLOOR_Y + 1.92, 1.38); kLv3Only.add(hoodLight);
        gKompor.add(stoveLv1, kLv2Plus, kLv3Only);
        gKompor.userData.tierGroups = { lv1: stoveLv1, lv2Plus: kLv2Plus, lv3Only: kLv3Only };
        roomGroup.add(gKompor); upMeshes.kompor = gKompor;

        // Exposed helper so save/load/upgrade always apply the right tier geometry.
        upMeshes.applyLevels = (upgrades) => {
          Object.keys(UPGRADE_DEFS).forEach((key) => setTierVisibility(upMeshes[key], key, upgrades?.[key]));
        };

        // Jemuran pakaian lipat (tampil saat penghuni menjemur pakaian di hari libur kerja!)
        const clothesRack = new THREE.Group();
        clothesRack.position.set(1.02, FLOOR_Y + 0.06, fZ + 0.82);
        clothesRack.visible = false;
        [-0.44, 0.44].forEach((rx) => {
          const leg1 = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.05, 5), MAT.chrome);
          leg1.position.set(rx, 0.50, -0.14); leg1.rotation.x = 0.24; clothesRack.add(leg1);
          const leg2 = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.05, 5), MAT.chrome);
          leg2.position.set(rx, 0.50, 0.14); leg2.rotation.x = -0.24; clothesRack.add(leg2);
        });
        const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.96, 6), MAT.chrome);
        topBar.rotation.z = Math.PI / 2; topBar.position.set(0, 0.98, 0); clothesRack.add(topBar);
        const midBar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.94, 5), MAT.chrome);
        midBar.rotation.z = Math.PI / 2; midBar.position.set(0, 0.68, 0); clothesRack.add(midBar);
        [[ -0.30, 0x38bdf8 ], [ -0.05, 0xf43f5e ], [ 0.20, 0xfacc15 ], [ 0.36, 0x22c55e ]].forEach(([cx, col], ci) => {
          const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.18, ci === 3 ? 0.34 : 0.42, 0.03), new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 }));
          shirt.position.set(cx, ci % 2 === 0 ? 0.77 : 0.74, ci % 2 === 0 ? 0.02 : -0.02);
          clothesRack.add(shirt);
        });
        roomGroup.add(clothesRack);

        rooms.push({
          label: rNum,
          blockId: blockDef.id,
          col: blockDef.col,
          cx: worldCx,
          zCenter: worldCz,
          blockZ: zC,
          doorZ: zC + fZ + 0.04,
          insidePos: new THREE.Vector3(worldCx - 0.15, FLOOR_Y, zC + 0.65),
          terracePos: new THREE.Vector3(worldCx - 0.55, FLOOR_Y, worldCz),
          laundryPos: new THREE.Vector3(worldCx + 0.52, FLOOR_Y, worldCz),
          guestPos: new THREE.Vector3(worldCx + 0.55, FLOOR_Y, worldCz),
          bedLiePos: new THREE.Vector3(worldCx - 1.10, FLOOR_Y + 0.60, zC - 1.25),
          tikarLiePos: new THREE.Vector3(worldCx - 1.05, FLOOR_Y + 0.20, zC - 1.20),
          wcStandPos: new THREE.Vector3(worldCx + 0.75, FLOOR_Y, zC - 1.25),
          deskPos: new THREE.Vector3(worldCx - 0.90, FLOOR_Y, zC + 0.78),
          eatPos: new THREE.Vector3(worldCx - 0.15, FLOOR_Y, zC + 0.35),
          gamePos: new THREE.Vector3(worldCx - 0.95, FLOOR_Y, zC - 0.05),
          tvPos: new THREE.Vector3(worldCx + 0.50, FLOOR_Y, zC + 0.22),
          cookPos: new THREE.Vector3(worldCx + 0.92, FLOOR_Y, zC + 1.05),
          yardSweepPos: new THREE.Vector3(worldCx - 0.35, 0.06, worldCz + 1.45),
          clothesRack,
          laundryHideAt: 0,
          hasWC: true,
          baseRent: 950_000,
          rentPrice: 950_000,
          doorOpen: false,
          doorPivot,
          glassMat,
          tikarGroup: gTikar,
          upgrades: { kasur: 0, meja: 0, ac: 0, tv: 0, wifi: 0, kompor: 0 },
          upgradeMeshes: upMeshes,
          tenant: null,
          guestNpc: null,
          guestViolation: false,
          guestCooldownUntilSec: 0,
          trashPiles: [],
          trashCooldownUntilSec: 0,
          cleaningActive: false,
          parkedMoto: null,
          motoSlotIdx: -1,
          motorTheftPending: false,
          motorTheftCompensation: 0
        });
      }

      const farCol = new THREE.Mesh(new THREE.BoxGeometry(0.18, ROOM_HEIGHT, 0.18), MAT.trimWhite);
      farCol.position.set(-totalW / 2, FLOOR_Y + ROOM_HEIGHT / 2, ROOM_DEPTH / 2 + 1.24); farCol.castShadow = true; grp.add(farCol);
      const farUmpak = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.36, 0.26), MAT.stone);
      farUmpak.position.set(-totalW / 2, FLOOR_Y + 0.18, ROOM_DEPTH / 2 + 1.24); grp.add(farUmpak);

      const roofMat = MAT.roof.clone(); roofMat.transparent = true; roofMat.opacity = 1.0;
      const gutterMat = MAT.trimWhite.clone(); gutterMat.transparent = true; gutterMat.opacity = 1.0;
      const roofSpanZ = ROOM_DEPTH + 2.3;
      const roof = createHipRoofMesh(totalW / 2 + 0.68, roofSpanZ / 2, Math.max(0.5, totalW / 2 - 2.35), 2.35, roofMat);
      roof.position.set(0, FLOOR_Y + ROOM_HEIGHT, 0.60); grp.add(roof);
      const gutter = new THREE.Mesh(new THREE.BoxGeometry(totalW + 1.3, 0.10, 0.14), gutterMat);
      gutter.position.set(0, FLOOR_Y + ROOM_HEIGHT - 0.04, 0.60 + roofSpanZ / 2); grp.add(gutter);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, FLOOR_Y + ROOM_HEIGHT, 6), MAT.trimWhite);
      pipe.position.set(totalW / 2 + 0.25, (FLOOR_Y + ROOM_HEIGHT) / 2, ROOM_DEPTH / 2 + 0.1); grp.add(pipe);

      // Parkiran motor rapi khusus blok ini (slot berdampingan 1.50m, selaras 1:1 dengan MOTO_SLOTS sesuai jumlah kamar)
      const parkingZLocal = (BLOCK_PARKING_Z_BY_ID[blockDef.id] ?? (blockDef.zCenter + 6.10)) - zC;
      const parkingGroup = new THREE.Group();
      parkingGroup.userData.npcCollisionIgnore = true;
      parkingGroup.position.set(-centerOffsetX, 0, parkingZLocal);

      const firstSlotX = -(MAX_ROOMS_PER_BLOCK - 1) / 2 * MOTO_SLOT_SPACING;
      const lastSlotX = firstSlotX + (roomCount - 1) * MOTO_SLOT_SPACING;
      const bayCenterX = (firstSlotX + lastSlotX) / 2;
      const bayWidth = roomCount * MOTO_SLOT_SPACING + 0.34;
      const bayDepth = 2.08;

      const pLineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.9 });
      const pPadMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88 });
      const pCurbMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.78 });
      const pStopMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 });

      const bayPad = new THREE.Mesh(new THREE.BoxGeometry(bayWidth, 0.03, bayDepth), pPadMat);
      bayPad.position.set(bayCenterX, 0.032, 0);
      bayPad.receiveShadow = true;
      parkingGroup.add(bayPad);

      // Kanstin beton rapi di kiri, kanan, dan sisi belakang bay parkir
      const backCurb = new THREE.Mesh(new THREE.BoxGeometry(bayWidth + 0.16, 0.09, 0.12), pCurbMat);
      backCurb.position.set(bayCenterX, 0.055, bayDepth / 2 + 0.02);
      parkingGroup.add(backCurb);
      [-bayWidth / 2 - 0.02, bayWidth / 2 + 0.02].forEach((cx) => {
        const sideCurb = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.08, bayDepth + 0.08), pCurbMat);
        sideCurb.position.set(bayCenterX + cx, 0.05, 0);
        parkingGroup.add(sideCurb);
      });

      // Garis pembatas slot putih tajam + wheel-stopper kuning di tiap slot
      for (let i = 0; i <= roomCount; i++) {
        const dividerX = firstSlotX - MOTO_SLOT_SPACING / 2 + i * MOTO_SLOT_SPACING;
        const divider = new THREE.Mesh(new THREE.PlaneGeometry(0.06, bayDepth - 0.34), pLineMat);
        divider.rotation.x = -Math.PI / 2;
        divider.position.set(dividerX, 0.050, 0.06);
        parkingGroup.add(divider);
      }
      for (let i = 0; i < roomCount; i++) {
        const slotX = firstSlotX + i * MOTO_SLOT_SPACING;
        const wheelStop = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.065, 0.11), pStopMat);
        wheelStop.position.set(slotX, 0.065, bayDepth / 2 - 0.24);
        parkingGroup.add(wheelStop);
      }

      // Garis header putih tipis & teks kecil "PARKIR MOTOR" di sisi masuk
      const frontLine = new THREE.Mesh(new THREE.PlaneGeometry(bayWidth - 0.24, 0.06), pLineMat);
      frontLine.rotation.x = -Math.PI / 2;
      frontLine.position.set(bayCenterX, 0.050, -bayDepth / 2 + 0.12);
      parkingGroup.add(frontLine);

      // Rambu P biru-putih mungil di sudut kiri bay parkir
      const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.48, 8), MAT.steel);
      signPost.position.set(bayCenterX - bayWidth / 2 - 0.06, 0.74, bayDepth / 2 - 0.06);
      parkingGroup.add(signPost);
      const pCanvas = document.createElement('canvas');
      pCanvas.width = 128; pCanvas.height = 128;
      const pCtx = pCanvas.getContext('2d');
      if (pCtx) {
        pCtx.fillStyle = '#0284c7'; pCtx.fillRect(0, 0, 128, 128);
        pCtx.strokeStyle = '#ffffff'; pCtx.lineWidth = 10; pCtx.strokeRect(8, 8, 112, 112);
        pCtx.fillStyle = '#ffffff'; pCtx.font = '900 84px Inter, sans-serif';
        pCtx.textAlign = 'center'; pCtx.textBaseline = 'middle';
        pCtx.fillText('P', 64, 68);
      }
      const pTex = new THREE.CanvasTexture(pCanvas);
      pTex.colorSpace = THREE.SRGBColorSpace;
      const pBoard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.04), new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.45 }));
      pBoard.position.set(bayCenterX - bayWidth / 2 - 0.06, 1.56, bayDepth / 2 - 0.06);
      parkingGroup.add(pBoard);

      grp.add(parkingGroup);

      // Penerangan teras & area parkiran yang memadai untuk blok yang sudah dibangun
      const blockLights = [];
      const lightOffsets = roomCount > 2 ? [-totalW * 0.25, totalW * 0.25] : [0];
      lightOffsets.forEach((lx) => {
        const pt = new THREE.PointLight(0xffdfb0, 0, 22, 1.35);
        pt.position.set(lx, FLOOR_Y + 2.85, ROOM_DEPTH / 2 + 1.55);
        pt.visible = false;
        grp.add(pt);
        blockLights.push(pt);
        blockAreaLights.push(pt);
      });

      const hitBlock = new THREE.Mesh(new THREE.BoxGeometry(totalW + 0.8, 3.6, ROOM_DEPTH + 1.8), new THREE.MeshBasicMaterial({ visible: false }));
      hitBlock.position.set(-centerOffsetX, 1.8, 0.5);
      hitBlock.userData.blockId = blockDef.id;
      grp.add(hitBlock); grp.userData.hitMesh = hitBlock; blockClickables.push(hitBlock);

      scene.add(grp);
      return { mesh: grp, rooms, roofMat, gutterMat, roofMesh: roof, blockLights };
    }

    function createBlockWithRemainingFoundation(blockDef, roomCount) {
      const built = createCompletedBlock(blockDef, roomCount);
      if (roomCount < MAX_ROOMS_PER_BLOCK) {
        built.mesh.attach(createFoundationBlock(blockDef, roomCount, false));
      }
      return built;
    }

    function disposeBlockLights(block) {
      if (!block?.blockLights?.length) return;
      block.blockLights.forEach((pt) => {
        const idx = blockAreaLights.indexOf(pt);
        if (idx !== -1) blockAreaLights.splice(idx, 1);
        pt.parent?.remove(pt);
      });
      block.blockLights = [];
    }

    function initBlocks() {
      state.blocks = [];
      state.rooms = [];
      blockClickables.length = 0;
      blockAreaLights.length = 0;
      BLOCK_DEFS.forEach((def) => {
        if (def.built) {
          const built = createCompletedBlock(def);
          state.blocks.push({ ...def, roomCount: MAX_ROOMS_PER_BLOCK, buildRoomCount: 0, buildLeft: 0, buildSpeedMultiplier: 1, building: false, mesh: built.mesh, roofMat: built.roofMat, gutterMat: built.gutterMat, roofMesh: built.roofMesh, blockLights: built.blockLights || [] });
          state.rooms.push(...built.rooms);
        } else {
          const fnd = createFoundationBlock(def);
          state.blocks.push({ ...def, roomCount: 0, buildRoomCount: 0, buildLeft: 0, buildSpeedMultiplier: 1, building: false, mesh: fnd, roofMat: null, gutterMat: null, roofMesh: null, blockLights: [] });
        }
      });
      state.blocks.forEach((block) => {
        block.trashCenter = null;
        block.trashCenterPoint = null;
        block.trashCenterPurchased = false;
        block.trashCenterLevel = 1;
        block.trashCenterCount = 0;
        block.trashCenterFull = false;
        block.trashCenterNextFullDay = 0;
        block.trashCenterLastComplaintDay = 0;
      });
    }

    function installBlockTrashCenter(block, { silent = false } = {}) {
      if (!block || getBlockRoomCount(block) <= 0) return false;
      if (block.trashCenter && block.trashCenterPoint) return false;
      if (block.trashCenter) scene.remove(block.trashCenter);
      block.trashCenterPurchased = true;
      block.trashCenterLevel = getTrashCenterLevel(block);
      const tcTier = getTrashCenterTier(block.trashCenterLevel);
      if (!Number(block.trashCenterNextFullDay)) {
        block.trashCenterNextFullDay = Math.max(1, Number(state.day) || 1) + Math.floor(rand(tcTier.refillMinDays, tcTier.refillMaxDays));
      }
      const center = buildBlockTrashCenterMesh(block.id);
      center.userData.npcCollisionIgnore = true;
      const blockRightX = block.xCenter + ROOM_WIDTH * MAX_ROOMS_PER_BLOCK / 2;
      center.position.set(blockRightX + 0.98, 0, block.zCenter + 0.45);
      center.rotation.y = Math.PI / 2;
      center.castShadow = true;
      scene.add(center);
      block.trashCenter = center;
      block.trashCenterPoint = new THREE.Vector3(center.position.x + 1.05, 0.08, center.position.z);
      updateBlockTrashCenter(block);
      state.rooms.filter((room) => room.blockId === block.id && room.trashPiles?.length).forEach((room) => {
        room.cleaningActive = true;
      });
      if (!silent) {
        audio.build();
        showToast(`🗑️ Trash Center Blok ${block.id} terpasang.`, 'success');
        updateHUD();
        renderPhoneIfOpen(true);
        scheduleAutoSave();
      }
      return true;
    }

    function buyBlockTrashCenter(blockId) {
      const block = state.blocks.find((item) => item.id === blockId);
      if (!block || block.trashCenterPurchased) return;
      if (getBlockRoomCount(block) <= 0) {
        showToast(`Bangun kamar di Blok ${block.id} sebelum memasang Trash Center.`, 'warn');
        return;
      }
      if (state.money < TRASH_CENTER_INSTALL_COST) {
        showToast(`Saldo kurang! Butuh Rp ${fmtRp(TRASH_CENTER_INSTALL_COST)}.`, 'danger');
        return;
      }
      recordTransaction(-TRASH_CENTER_INSTALL_COST, `Upgrade Tambahan: Trash Center Blok ${block.id}`, 'expense', 'capex');
      installBlockTrashCenter(block);
    }

    function upgradeBlockTrashCenter(blockId) {
      const block = state.blocks.find((item) => item.id === blockId);
      if (!block || !block.trashCenterPurchased) return false;
      const nextTier = getNextTrashCenterUpgrade(block);
      if (!nextTier) {
        showToast(`Trash Center Blok ${block.id} sudah kapasitas maksimal!`, 'info');
        return false;
      }
      if (state.money < nextTier.cost) {
        showToast(`Saldo kurang! Butuh Rp ${fmtRp(nextTier.cost)} untuk upgrade kapasitas Trash Center.`, 'danger');
        return false;
      }
      recordTransaction(-nextTier.cost, `Upgrade Trash Center Blok ${block.id} (Lv ${nextTier.level} • ${nextTier.capacity} kantong)`, 'expense', 'capex');
      block.trashCenterLevel = nextTier.level;
      if ((Number(block.trashCenterCount) || 0) < nextTier.capacity) {
        block.trashCenterFull = false;
        block.trashCenterLastComplaintDay = 0;
      }
      block.trashCenterNextFullDay = Math.max(1, Number(state.day) || 1) + Math.floor(rand(nextTier.refillMinDays, nextTier.refillMaxDays));
      updateBlockTrashCenter(block);
      audio.build();
      showToast(`🗑️ Trash Center Blok ${block.id} naik ke Lv ${nextTier.level} (${nextTier.label} • kapasitas ${nextTier.capacity} kantong)!`, 'success');
      updateHUD();
      renderPhoneIfOpen(true);
      scheduleAutoSave();
      return true;
    }

    function buildTrashCenterPath(room) {
      const block = state.blocks.find((item) => item.id === room.blockId);
      if (!block?.trashCenterPoint) return [];
      const doorInside = new THREE.Vector3(room.cx - 0.55, FLOOR_Y, room.doorZ - 0.62);
      const doorFront = new THREE.Vector3(room.cx - 0.55, FLOOR_Y, room.doorZ + 0.68);
      const frontWalkZ = room.blockZ + ROOM_DEPTH / 2 + 1.85;
      return [
        doorInside,
        doorFront,
        new THREE.Vector3(doorFront.x, 0.08, frontWalkZ),
        new THREE.Vector3(block.trashCenterPoint.x, 0.08, frontWalkZ),
        block.trashCenterPoint.clone()
      ].filter((point, index, points) => index === 0 || point.distanceToSquared(points[index - 1]) > 0.04);
    }

    function focusBlock(blockId, openCard = true) {
      const b = state.blocks.find((x) => x.id === blockId);
      if (!b) return;
      state.selectedBlockId = blockId;
      state.followNpc = null;
      if (state.mode === 'walk') {
        state.mode = 'orbit';
        document.getElementById('lbl-cam-mode').textContent = 'Orbit';
        document.getElementById('walk-hint').classList.add('hidden');
      }
      const target = new THREE.Vector3(b.xCenter, 0.6, b.zCenter + 0.5);
      const offset = getResponsiveCamOffset();
      state.camGoalTarget = target.clone();
      state.camGoalPos = target.clone().add(offset);

      document.querySelectorAll('.blk-btn').forEach((btn) => {
        const active = btn.dataset.focusBlock === blockId;
        btn.className = active
          ? 'blk-btn game-btn px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold bg-sky-500/35 text-sky-100 border border-sky-400/50 flex items-center gap-1'
          : 'blk-btn game-btn px-2.5 py-1.5 rounded-xl text-[11px] font-bold text-slate-300 hover:bg-white/10 flex items-center gap-1';
      });
      if (openCard) updateBlockCard(b);
      else document.getElementById('block-card')?.classList.add('hidden');
    }

    function renderBuildSpeedSelector(blockId) {
      if (state.speedBoosts.length === 0) return '';
      const counts = new Map();
      state.speedBoosts.forEach((boost) => counts.set(boost, (counts.get(boost) || 0) + 1));
      const options = [...counts.entries()].sort((a, b) => a[0] - b[0])
        .map(([boost, count]) => `<option value="${boost}">⚡ +${boost}× (total ${boost + 1}×, stok ${count})</option>`)
        .join('');
      return `
        <label class="flex items-center justify-between gap-2 rounded-xl bg-sky-950/55 border border-sky-400/20 px-2.5 py-2 text-[10px]">
          <span class="font-bold text-sky-200">Boost satu proyek</span>
          <select data-build-speed="${blockId}" class="game-select game-select-sm max-w-[60%] rounded-lg bg-slate-950 border border-white/15 px-2 py-1 text-[10px] font-bold text-white">
            <option value="0">Kecepatan normal</option>
            ${options}
          </select>
        </label>`;
    }

    function getSelectedBuildSpeedBoost(container, blockId) {
      if (!container) return 0;
      const select = Array.from(container.querySelectorAll('[data-build-speed]'))
        .find((element) => element.dataset.buildSpeed === blockId);
      const boost = Number(select?.value);
      return Number.isInteger(boost) && boost >= 1 && boost <= 5 ? boost : 0;
    }

    function updateBlockCard(b) {
      const card = document.getElementById('block-card');
      if (!card || !b) return;
      closeAllSideCards();
      if (window.innerWidth < 820 && state.phoneOpen) togglePhone(false);
      state.selectedBlockId = b.id;
      state.blockCardOpen = true;
      document.getElementById('block-card-name').textContent = `${b.name} (${b.col})`;
      const subEl = document.getElementById('block-card-sub');
      const descEl = document.getElementById('block-card-desc');
      const speedEl = document.getElementById('block-card-speed');
      const actionsEl = document.getElementById('block-card-actions');
      const roomCount = getBlockRoomCount(b);
      const remaining = MAX_ROOMS_PER_BLOCK - roomCount;
      const requiredLevel = getBlockUnlockLevel(b.id);
      const lockedByLevel = roomCount === 0 && getPlayerLevel(state.progression.xp) < requiredLevel;
      const speedSelector = !lockedByLevel && !b.building && roomCount < MAX_ROOMS_PER_BLOCK ? renderBuildSpeedSelector(b.id) : '';
      const paymentSelector = !lockedByLevel && !b.building && roomCount < MAX_ROOMS_PER_BLOCK ? renderPaymentMethodSelector('block') : '';
      if (speedEl) {
        speedEl.innerHTML = `${paymentSelector}${speedSelector}`;
        speedEl.classList.toggle('hidden', !paymentSelector && !speedSelector);
        bindPaymentMethodSelector(speedEl, 'block', () => updateBlockCard(b));
      }
      if (lockedByLevel) {
        const playerLevel = getPlayerLevel(state.progression.xp);
        subEl.textContent = `Terkunci • Perlu Level ${requiredLevel}`;
        subEl.className = 'text-[11px] text-amber-300 font-semibold';
        descEl.textContent = `Blok ini terbuka di Level ${requiredLevel}. Level kamu sekarang ${playerLevel}; selesaikan dan klaim misi untuk mendapat XP.`;
        actionsEl.innerHTML = `<button class="game-btn flex-1 py-2 rounded-xl bg-slate-700 text-slate-300 text-xs font-extrabold" disabled>Terkunci • Level ${requiredLevel}</button>`;
      } else if (roomCount === MAX_ROOMS_PER_BLOCK) {
        const rs = state.rooms.filter((r) => r.blockId === b.id);
        const occ = rs.filter((r) => r.tenant).length;
        subEl.textContent = `Aktif • ${occ}/${rs.length} Kamar Terisi`;
        subEl.className = 'text-[11px] text-emerald-300 font-semibold';
        descEl.textContent = occ > 0
          ? 'Atap otomatis transparan agar aktivitas penghuni & isi kamar terlihat jelas.'
          : 'Semua kamar di blok ini masih kosong dengan WC dalam.';
        actionsEl.innerHTML = '<button id="block-card-action" class="game-btn flex-1 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-extrabold">Atur & Upgrade Kamar</button>';
        actionsEl.querySelector('#block-card-action').onclick = () => { state.phoneApp = 'bank'; state.bankTab = 'kamar'; togglePhone(true); };
      } else if (b.building) {
        const buildPct = Math.round(getBlockBuildProgress(b) * 100);
        const buildStage = getBlockBuildStageLabel(buildPct / 100);
        subEl.textContent = `Dalam Konstruksi (${formatConstructionTime(b.buildLeft)}) • ${buildPct}%`;
        subEl.className = 'text-[11px] text-sky-300 font-semibold';
        descEl.textContent = `👷 3 Tukang sedang mengerjakan ${buildStage} untuk ${b.buildRoomCount} kamar WC dalam${b.buildSpeedMultiplier > 1 ? `, dipercepat ${b.buildSpeedMultiplier}×` : ''}.`;
        actionsEl.innerHTML = '<button class="game-btn flex-1 py-2 rounded-xl bg-amber-500/30 text-amber-200 text-xs font-extrabold" disabled>Sedang Dibangun...</button>';
      } else if (remaining < MAX_ROOMS_PER_BLOCK) {
        subEl.textContent = `Aktif • ${roomCount}/${MAX_ROOMS_PER_BLOCK} kamar selesai`;
        subEl.className = 'text-[11px] text-emerald-300 font-semibold';
        descEl.textContent = `Tambah kamar satu per satu atau selesaikan ${remaining} kamar yang tersisa.`;
        actionsEl.innerHTML = `
          <button data-block-build="${b.id}" data-room-count="1" class="game-btn flex-1 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-extrabold">Tambah 1 • ${formatPaymentAmount(state.paymentMethods.block, RAB_PER_ROOM, 10)}</button>
          ${remaining > 1 ? `<button data-block-build="${b.id}" data-room-count="${remaining}" class="game-btn flex-1 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[10px] font-extrabold">Lengkapi ${remaining} • ${formatPaymentAmount(state.paymentMethods.block, RAB_PER_ROOM * remaining, 10 * remaining)}</button>` : ''}`;
        actionsEl.querySelectorAll('[data-block-build]').forEach((button) => {
          button.onclick = () => startBuildBlock(button.dataset.blockBuild, Number(button.dataset.roomCount), getSelectedBuildSpeedBoost(speedEl, b.id), state.paymentMethods.block);
        });
      } else {
        subEl.textContent = 'Fondasi Siap Bangun';
        subEl.className = 'text-[11px] text-amber-300 font-semibold';
        descEl.textContent = `Pilih bangun 1 kamar terlebih dahulu atau sekaligus 4 kamar. Biaya per kamar Rp ${fmtRp(RAB_PER_ROOM)}.`;
        actionsEl.innerHTML = `
          <button data-block-build="${b.id}" data-room-count="1" class="game-btn flex-1 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-extrabold">Bangun 1 Kamar • ${formatPaymentAmount(state.paymentMethods.block, RAB_PER_ROOM, 10)}</button>
          <button data-block-build="${b.id}" data-room-count="${MAX_ROOMS_PER_BLOCK}" class="game-btn flex-1 py-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[10px] font-extrabold">Bangun 4 • ${formatPaymentAmount(state.paymentMethods.block, RAB_PER_ROOM * MAX_ROOMS_PER_BLOCK, 10 * MAX_ROOMS_PER_BLOCK)}</button>`;
        actionsEl.querySelectorAll('[data-block-build]').forEach((button) => {
          button.onclick = () => startBuildBlock(button.dataset.blockBuild, Number(button.dataset.roomCount), getSelectedBuildSpeedBoost(speedEl, b.id), state.paymentMethods.block);
        });
      }
      card.classList.remove('hidden');
      syncHudSafeBounds();
    }

    function getBlockBuildProgress(block) {
      if (!block?.building || !block.buildRoomCount) return 0;
      const duration = Math.max(1, BUILD_SECONDS * block.buildRoomCount / (block.buildSpeedMultiplier || 1));
      return Math.max(0, Math.min(1, 1 - Math.max(0, Number(block.buildLeft) || 0) / duration));
    }

    function getBlockBuildStageLabel(progress = 0) {
      const p = Math.max(0, Math.min(1, Number(progress) || 0));
      if (p < 0.25) return 'Galian & Pondasi';
      if (p < 0.55) return 'Pasang Bata & Kolom';
      if (p < 0.82) return 'Plester & Rangka Atap';
      return 'Pasang Atap & Finishing';
    }

    function disposeObjectTree(obj) {
      if (!obj) return;
      scene.remove(obj);
      obj.traverse?.((child) => {
        child.geometry?.dispose?.();
        const mats = Array.isArray(child.material) ? child.material : (child.material ? [child.material] : []);
        mats.forEach((mat) => {
          if (NPC_SHARED_MATERIALS.has(mat)) return;
          mat?.map?.dispose?.();
          mat?.dispose?.();
        });
      });
    }

    function getBlockConstructionArea(block) {
      const startIdx = getBlockRoomCount(block);
      const buildCount = Math.max(1, Math.min(MAX_ROOMS_PER_BLOCK - startIdx, Number(block.buildRoomCount) || 1));
      const minLocalX = (startIdx - MAX_ROOMS_PER_BLOCK / 2) * ROOM_WIDTH;
      const maxLocalX = minLocalX + buildCount * ROOM_WIDTH;
      const minX = block.xCenter + minLocalX;
      const maxX = block.xCenter + maxLocalX;
      return {
        startIdx,
        buildCount,
        minX,
        maxX,
        centerX: (minX + maxX) / 2,
        width: buildCount * ROOM_WIDTH,
        zCenter: block.zCenter,
        frontZ: block.zCenter + ROOM_DEPTH / 2 + 1.05
      };
    }

    function removeBlockConstructionCrew(block) {
      if (!block) return;
      const workers = state.npcs.filter((n) => n.isConstructionWorker && n.constructionBlockId === block.id);
      workers.forEach((worker) => removeNpcCleanly(worker));
    }

    function removeBlockConstructionRig(block) {
      if (!block) return;
      if (block.constructionRig) {
        disposeObjectTree(block.constructionRig);
        block.constructionRig = null;
      }
      removeBlockConstructionCrew(block);
    }

    function buildBlockConstructionRig(block) {
      if (!block?.building) return null;
      if (block.constructionRig) disposeObjectTree(block.constructionRig);
      const area = getBlockConstructionArea(block);
      const rig = new THREE.Group();
      rig.userData.npcCollisionIgnore = true;
      rig.position.set(area.centerX, 0, area.zCenter);

      const wallMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.92 });
      const plasterMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.88 });
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.86 });
      const roofMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.72 });
      const mixerMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45, metalness: 0.3 });
      const coneMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.55 });
      const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 });

      // Lantai kerja & beton cor baru
      const floorGroup = new THREE.Group();
      const freshSlab = new THREE.Mesh(new THREE.BoxGeometry(area.width + 0.25, 0.32, ROOM_DEPTH + 1.15), plasterMat);
      freshSlab.position.set(0, 0.16, 0.45);
      floorGroup.add(freshSlab);
      rig.add(floorGroup);

      // Dinding bata/plester tumbuh dari bawah ke atas mengikuti progress
      const wallGroup = new THREE.Group();
      const w = area.width;
      const d = ROOM_DEPTH;
      const backW = new THREE.Mesh(new THREE.BoxGeometry(w - 0.1, ROOM_HEIGHT, 0.18), wallMat);
      backW.position.set(0, ROOM_HEIGHT / 2, -d / 2 + 0.08);
      wallGroup.add(backW);
      const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.18, ROOM_HEIGHT, d - 0.16), wallMat);
      leftW.position.set(-w / 2 + 0.09, ROOM_HEIGHT / 2, 0);
      wallGroup.add(leftW);
      const rightW = new THREE.Mesh(new THREE.BoxGeometry(0.18, ROOM_HEIGHT, d - 0.16), wallMat);
      rightW.position.set(w / 2 - 0.09, ROOM_HEIGHT / 2, 0);
      wallGroup.add(rightW);
      for (let i = 1; i < area.buildCount; i++) {
        const divX = -w / 2 + i * ROOM_WIDTH;
        const part = new THREE.Mesh(new THREE.BoxGeometry(0.14, ROOM_HEIGHT, d - 0.24), wallMat);
        part.position.set(divX, ROOM_HEIGHT / 2, 0);
        wallGroup.add(part);
      }
      for (let i = 0; i < area.buildCount; i++) {
        const rx = (i - (area.buildCount - 1) / 2) * ROOM_WIDTH;
        const frontPillar = new THREE.Mesh(new THREE.BoxGeometry(0.95, ROOM_HEIGHT, 0.16), plasterMat);
        frontPillar.position.set(rx - 1.38, ROOM_HEIGHT / 2, d / 2 - 0.08);
        wallGroup.add(frontPillar);
        const frontRight = new THREE.Mesh(new THREE.BoxGeometry(1.15, ROOM_HEIGHT * 0.72, 0.16), wallMat);
        frontRight.position.set(rx + 1.05, ROOM_HEIGHT * 0.36, d / 2 - 0.08);
        wallGroup.add(frontRight);
      }
      wallGroup.position.y = 0.30;
      wallGroup.scale.y = 0.05;
      rig.add(wallGroup);

      // Rangka atap kayu & balok ring
      const frameGroup = new THREE.Group();
      for (let i = 0; i <= area.buildCount; i++) {
        const tx = -w / 2 + i * ROOM_WIDTH;
        const trussL = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.12, d * 0.75), woodMat);
        trussL.position.set(tx, FLOOR_Y + ROOM_HEIGHT + 0.55, -d * 0.22);
        trussL.rotation.x = 0.42;
        frameGroup.add(trussL);
        const trussR = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.12, d * 0.75), woodMat);
        trussR.position.set(tx, FLOOR_Y + ROOM_HEIGHT + 0.55, d * 0.22);
        trussR.rotation.x = -0.42;
        frameGroup.add(trussR);
      }
      const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.12, 0.14), woodMat);
      ridgeBeam.position.set(0, FLOOR_Y + ROOM_HEIGHT + 1.05, 0);
      frameGroup.add(ridgeBeam);
      frameGroup.visible = false;
      rig.add(frameGroup);

      // Atap naik saat tahap finishing
      const roofGroup = new THREE.Group();
      const roofShell = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.62, 1.35, 4), roofMat);
      roofShell.rotation.y = Math.PI / 4;
      roofShell.scale.set((w + 0.9) / Math.max(w, d), 1, (d + 1.8) / Math.max(w, d));
      roofShell.position.set(0, FLOOR_Y + ROOM_HEIGHT + 0.72, 0.35);
      roofGroup.add(roofShell);
      roofGroup.visible = false;
      rig.add(roofGroup);

      // Perancah bambu, cone safety, & molen cor berputar
      const scafGroup = new THREE.Group();
      const scafZ = d / 2 + 0.82;
      for (let sx = -w / 2 + 0.35; sx <= w / 2 - 0.35; sx += 2.4) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 2.6, 6), stripeMat);
        post.position.set(sx, 1.3, scafZ);
        scafGroup.add(post);
      }
      const plank = new THREE.Mesh(new THREE.BoxGeometry(Math.max(1.8, w - 0.4), 0.06, 0.36), woodMat);
      plank.position.set(0, 1.56, scafZ - 0.14);
      scafGroup.add(plank);
      [-w / 2 - 0.2, w / 2 + 0.2].forEach((cx) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 8), coneMat);
        cone.position.set(cx, 0.21, scafZ + 0.45);
        scafGroup.add(cone);
      });
      const mixerDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 0.52, 10), mixerMat);
      mixerDrum.position.set(-w / 2 + 0.7, 0.58, scafZ + 0.55);
      mixerDrum.rotation.z = 0.55;
      scafGroup.add(mixerDrum);
      rig.add(scafGroup);

      rig.userData = {
        ...rig.userData,
        floorGroup,
        wallGroup,
        frameGroup,
        roofGroup,
        scafGroup,
        mixerDrum,
        wallMat,
        plasterMat
      };
      scene.add(rig);
      block.constructionRig = rig;
      return rig;
    }

    function spawnBlockConstructionCrew(block) {
      if (!block?.building) return;
      removeBlockConstructionCrew(block);
      const area = getBlockConstructionArea(block);
      const workerNames = ['Pak Joko', 'Kang Asep', 'Bang Rudi'];
      workerNames.forEach((name, idx) => {
        const worker = createRealisticHuman({
          name,
          role: 'Tukang Bangunan',
          room: block.name,
          job: idx === 0 ? 'Mandor Proyek' : idx === 1 ? 'Tukang Bata' : 'Kenek Material',
          gender: 'M',
          shirt: idx === 0 ? '#f59e0b' : '#ea580c',
          skin: pick(SKIN_TONES),
          cap: true,
          capColor: 0xfacc15,
          activity: 'work_hammer',
          isTenant: false
        });
        worker.isConstructionWorker = true;
        worker.constructionBlockId = block.id;
        worker.constructionSlot = idx;
        worker.constructionPhase = idx === 2 ? 'walk' : 'work';
        worker.constructionTimer = rand(2.5, 5.5);
        worker.speed = 1.95;
        // Rompi safety kuning neon sederhana & alat palu/sekop kecil di tangan
        const vest = new THREE.Mesh(
          new THREE.BoxGeometry(0.38, 0.36, 0.24),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.72 })
        );
        vest.position.set(0, 1.12, 0);
        worker.mesh.add(vest);
        const tool = new THREE.Mesh(
          new THREE.BoxGeometry(0.05, 0.42, 0.05),
          new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 })
        );
        tool.position.set(0.24, 0.96, 0.14);
        tool.rotation.x = 0.55;
        const head = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 0.07, 0.07),
          new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.3 })
        );
        head.position.set(0, 0.20, 0.03);
        tool.add(head);
        worker.mesh.add(tool);
        worker.constructionTool = tool;
        const startX = area.minX + ((idx + 0.5) / workerNames.length) * area.width;
        const startZ = area.frontZ + (idx === 2 ? 0.85 : 0.25);
        worker.mesh.position.set(startX, 0.08, startZ);
        worker.constructionTarget = new THREE.Vector3(startX, 0.08, startZ);
        worker.currentActivityLabel = `Membangun ${block.name}`;
        scene.add(worker.mesh);
        state.npcs.push(worker);
      });
    }

    function ensureBlockConstructionVisuals(block) {
      if (!block?.building) return;
      if (!block.constructionRig) buildBlockConstructionRig(block);
      const activeWorkers = state.npcs.filter((n) => n.isConstructionWorker && n.constructionBlockId === block.id);
      if (!activeWorkers.length) spawnBlockConstructionCrew(block);
    }

    function updateBlockConstructionVisuals(block, realDt, tSec = 0) {
      if (!block?.building) return;
      ensureBlockConstructionVisuals(block);
      const progress = getBlockBuildProgress(block);
      const stageLabel = getBlockBuildStageLabel(progress);
      const rig = block.constructionRig;
      if (rig?.userData) {
        const { floorGroup, wallGroup, frameGroup, roofGroup, scafGroup, mixerDrum, wallMat, plasterMat } = rig.userData;
        if (floorGroup) {
          const floorProgress = Math.max(0.15, Math.min(1, progress / 0.22));
          floorGroup.scale.y = floorProgress;
        }
        if (wallGroup) {
          const wallProgress = Math.max(0.05, Math.min(1, (progress - 0.12) / 0.52));
          wallGroup.scale.y = wallProgress;
          wallGroup.visible = progress >= 0.08;
        }
        if (frameGroup) {
          frameGroup.visible = progress >= 0.52;
        }
        if (roofGroup) {
          roofGroup.visible = progress >= 0.76;
          const roofScale = Math.max(0.15, Math.min(1, (progress - 0.74) / 0.24));
          roofGroup.scale.set(1, roofScale, 1);
        }
        if (scafGroup) {
          scafGroup.visible = progress < 0.96;
        }
        if (mixerDrum) {
          mixerDrum.rotation.y += realDt * 3.8;
        }
        if (wallMat && plasterMat) {
          wallMat.color.setHex(progress >= 0.62 ? 0xd6d3d1 : 0xb45309);
        }
      }

      const area = getBlockConstructionArea(block);
      const workers = state.npcs.filter((n) => n.isConstructionWorker && n.constructionBlockId === block.id);
      workers.forEach((worker, idx) => {
        worker.currentActivityLabel = `${stageLabel} (${Math.round(progress * 100)}%)`;
        worker.constructionTimer = (worker.constructionTimer || 0) - realDt;
        const target = worker.constructionTarget || new THREE.Vector3(area.centerX, 0.08, area.frontZ + 0.35);
        const dx = target.x - worker.mesh.position.x;
        const dz = target.z - worker.mesh.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.18) {
          const step = Math.min(dist, (worker.speed || 1.9) * realDt);
          worker.mesh.position.x += (dx / dist) * step;
          worker.mesh.position.z += (dz / dist) * step;
          worker.mesh.rotation.y = Math.atan2(dx, dz);
          worker.activity = 'walk';
          if (worker.constructionTool) worker.constructionTool.rotation.x = 0.25 + Math.sin(tSec * 8 + idx) * 0.18;
        } else {
          worker.mesh.rotation.y = Math.PI;
          worker.activity = idx === 1 && progress < 0.25 ? 'sweep' : 'work';
          if (worker.constructionTool) {
            worker.constructionTool.rotation.x = 0.5 + Math.abs(Math.sin(tSec * 9.5 + idx * 1.7)) * 1.15;
          }
          if (worker.constructionTimer <= 0) {
            const nextX = Math.max(area.minX + 0.5, Math.min(area.maxX - 0.5, rand(area.minX + 0.6, area.maxX - 0.6)));
            const nextZ = idx === 2
              ? area.frontZ + rand(0.2, 1.35)
              : area.frontZ + rand(-0.2, 0.55);
            worker.constructionTarget = new THREE.Vector3(nextX, 0.08, nextZ);
            worker.constructionTimer = rand(3.0, 6.0);
          }
        }
        animateHuman(worker, realDt);
      });
    }

    function spawnConstructionDust(x, z) {
      if (state.constructionDust.length >= 48) return;
      const m = new THREE.Mesh(
        new THREE.DodecahedronGeometry(rand(0.28, 0.55), 0),
        new THREE.MeshBasicMaterial({ color: 0xe7e5e4, transparent: true, opacity: 0.45 })
      );
      m.position.set(x + rand(-6, 6), rand(0.6, 2.2), z + rand(-2.5, 2.5));
      scene.add(m);
      state.constructionDust.push({ m, life: 1.0 });
    }

    function startBuildBlock(blockId, roomCount = 1, speedBoost = 0, paymentMethod = state.paymentMethods.block) {
      const b = state.blocks.find((x) => x.id === blockId);
      const currentRoomCount = b ? getBlockRoomCount(b) : 0;
      const remaining = MAX_ROOMS_PER_BLOCK - currentRoomCount;
      if (!b || remaining <= 0 || b.building || ![1, remaining].includes(roomCount)) return;
      const requiredLevel = getBlockUnlockLevel(b.id);
      const playerLevel = getPlayerLevel(state.progression.xp);
      if (currentRoomCount === 0 && playerLevel < requiredLevel) {
        showToast(`${b.name} terbuka di Level ${requiredLevel}. Level kamu sekarang ${playerLevel}.`, 'warn');
        updateBlockCard(b);
        return;
      }
      if (speedBoost !== 0 && (!Number.isInteger(speedBoost) || speedBoost < 1 || speedBoost > 5 || !state.speedBoosts.includes(speedBoost))) {
        showToast('Boost Speed tersebut tidak tersedia.', 'warn');
        return;
      }
      const cost = RAB_PER_ROOM * roomCount;
      const goldCost = 10 * roomCount;
      if (!payWithCashOrGold(paymentMethod, cost, goldCost, `Bangun ${b.name} (${roomCount} Kamar + WC Dalam)`)) return;
      if (speedBoost > 0) state.speedBoosts.splice(state.speedBoosts.indexOf(speedBoost), 1);
      b.building = true;
      b.buildRoomCount = roomCount;
      b.buildSpeedMultiplier = 1 + speedBoost;
      b.buildLeft = BUILD_SECONDS * roomCount / b.buildSpeedMultiplier;
      ensureBlockConstructionVisuals(b);
      audio.build();
      showToast(`🏗️ Pembangunan ${b.name} dimulai (${roomCount} kamar • 3 tukang aktif${speedBoost ? `, bonus Speed +${speedBoost}× (total ${b.buildSpeedMultiplier}×)` : ''}, estimasi ${formatConstructionTime(b.buildLeft)})!`, 'info');
      updateHUD();
      if (state.selectedBlockId === b.id) updateBlockCard(b);
      renderPhoneIfOpen();
      scheduleAutoSave();
    }

    function finishBuildBlock(b) {
      removeBlockConstructionRig(b);
      b.building = false;
      const addedRoomCount = b.buildRoomCount;
      b.roomCount = Math.min(MAX_ROOMS_PER_BLOCK, getBlockRoomCount(b) + addedRoomCount);
      b.built = b.roomCount === MAX_ROOMS_PER_BLOCK;
      b.buildRoomCount = 0;
      b.buildLeft = 0;
      b.buildSpeedMultiplier = 1;
      const previousRooms = new Map(state.rooms.filter((room) => room.blockId === b.id).map((room) => [room.label, room]));
      state.rooms = state.rooms.filter((room) => room.blockId !== b.id);
      disposeBlockLights(b);
      if (b.mesh) {
        if (b.mesh.userData?.hitMesh) {
          const hIdx = blockClickables.indexOf(b.mesh.userData.hitMesh);
          if (hIdx !== -1) blockClickables.splice(hIdx, 1);
        }
        scene.remove(b.mesh);
      }
      const built = createBlockWithRemainingFoundation(b, b.roomCount);
      built.rooms.forEach((room) => {
        const previous = previousRooms.get(room.label);
        if (!previous) return;
        room.rentPrice = previous.rentPrice;
        room.motoSlotIdx = previous.motoSlotIdx;
        room.guestCooldownUntilSec = previous.guestCooldownUntilSec;
        room.trashCooldownUntilSec = previous.trashCooldownUntilSec;
        room.trashPiles = previous.trashPiles;
        room.cleaningActive = previous.cleaningActive;
        room.parkedMoto = previous.parkedMoto;
        room.guestNpc = previous.guestNpc;
        room.guestViolation = previous.guestViolation;
        room.tenant = previous.tenant;
        room.coTenant = previous.coTenant;
        if (previous.bankSeized) {
          room.bankSeized = true;
          room.seizedValue = Math.max(0, Number(previous.seizedValue) || 0);
          room.bankSeizureMarker = previous.bankSeizureMarker || null;
        } else if (previous.bankSeizureMarker) {
          clearRoomBankSeizure(previous);
        }
        room.upgrades = previous.upgrades;
        if (room.upgradeMeshes?.applyLevels) {
          room.upgradeMeshes.applyLevels(room.upgrades);
        } else {
          Object.keys(UPGRADE_DEFS).forEach((key) => {
            if (room.upgradeMeshes[key]) room.upgradeMeshes[key].visible = getRoomAssetLevel(room.upgrades[key]) > 0;
          });
        }
        if (getRoomAssetLevel(room.upgrades.kasur) > 0 && room.tikarGroup) room.tikarGroup.visible = false;
        room.doorOpen = previous.doorOpen;
        room.doorPivot.rotation.y = previous.doorPivot.rotation.y;
      });
      b.mesh = built.mesh; b.roofMat = built.roofMat; b.gutterMat = built.gutterMat; b.roofMesh = built.roofMesh; b.blockLights = built.blockLights || [];
      cacheNpcEnvironmentCollisionBoxes();
      state.rooms.push(...built.rooms);
      audio.cash();
      showToast(`🎉 ${b.name} selesai! ${addedRoomCount} kamar baru siap disewa.`, 'success');
      addGroupMessage('Sistem', `${b.name} selesai dibangun! Kini memiliki ${b.roomCount}/${MAX_ROOMS_PER_BLOCK} kamar, total kos ${state.rooms.length} unit.`, 'system');
      updateHUD();
      if (state.selectedBlockId === b.id) updateBlockCard(b);
      renderPhoneIfOpen();
      scheduleAutoSave();
    }
