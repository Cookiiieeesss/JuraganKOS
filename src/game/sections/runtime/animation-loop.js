    /* =====================================================================
     * 17. LOOP UTAMA ANIMASI
     * ===================================================================== */
    let lastTime = performance.now();
    let hudTimer = 0;
    let lastHouseholdActivityDay = -1;
    let lastHouseholdActivityHour = -1;

    let animationFrameId = null;

    function animate(now) {
      animationFrameId = null;
      if (state.menuOpen) {
        lastTime = now;
        return;
      }
      animationFrameId = requestAnimationFrame(animate);
      try {
        const realDt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        // Shader time selalu hidup
        const tSec = now * 0.001;
        skyUniforms.uTime.value = tSec;
        waterUniforms.uTime.value = tSec;
        riverUniforms.uTime.value = tSec;
        riceUniforms.uTime.value = tSec;

        // Update gerak burung di langit sawah
        for (let i = 0; i < state.birds.length; i++) {
          const b = state.birds[i];
          b.g.position.x += b.speed * realDt;
          if (b.g.position.x > 65) b.g.position.x = -65;
          const flap = Math.sin(tSec * 9.0 + b.phase) * 0.45;
          b.wl.rotation.z = flap;
          b.wr.rotation.z = -flap;
        }

        // Simulasi waktu game (jeda saat di Menu Utama; kecepatan bermain tetap 10×)
        if (!state.menuOpen && state.timeSpeed > 0) {
          const simDt = realDt * state.timeSpeed;
          state.simSeconds += simDt;
          const previousDayMinutes = getDayMinutes(state.gameMinutes);
          state.gameMinutes += simDt;
          const currentDayMinutes = getDayMinutes(state.gameMinutes);
          if (previousDayMinutes < 12 * 60 && currentDayMinutes >= 12 * 60) {
            openPriorityDeveloperMessage();
          }
          updateWeather(realDt);

          const newDay = getGameDay(state.gameMinutes);
          if (newDay !== state.day) {
            state.day = newDay;
            resetDailyKavlingMood();
            updateGoldMarket(newDay);
            generateWeeklyRentBill(newDay);
            ensureDailyMissionBoard();
            updateDailyMissionProgress();
            checkMonthRollover(newDay);
            processLoanDay(newDay);
            updateRandomKosEvents();
            const cEl = document.getElementById('hud-clock');
            if (cEl) { cEl.classList.remove('clock-pulse'); void cEl.offsetWidth; cEl.classList.add('clock-pulse'); }
          }
          const householdHour = Math.floor(currentDayMinutes / 60);
          if (state.day !== lastHouseholdActivityDay || householdHour !== lastHouseholdActivityHour) {
            updateKampungHouseholdActivity();
            lastHouseholdActivityDay = state.day;
            lastHouseholdActivityHour = householdHour;
          }

          // Update konstruksi blok
          for (let i = 0; i < state.blocks.length; i++) {
            const b = state.blocks[i];
            if (b.building) {
              b.buildLeft -= realDt;
              if (Math.random() < 0.35) spawnConstructionDust(b.mesh?.position.x ?? b.xCenter, b.zCenter);
              if (b.buildLeft <= 0) finishBuildBlock(b);
            }
          }

          // Update konstruksi upgrade kavling kampung
          for (let i = 0; i < state.kavlingPlots.length; i++) {
            const p = state.kavlingPlots[i];
            if (p.status === 'building') {
              p.buildLeft -= realDt;
              if (Math.random() < 0.30) spawnConstructionDust(p.x, p.z);
              if (p.buildLeft <= 0) finishUpgradeKavling(p);
            }
          }

          // Update promo aktif
          for (let i = state.activePromos.length - 1; i >= 0; i--) {
            state.activePromos[i].left -= realDt;
            if (state.activePromos[i].left <= 0) state.activePromos.splice(i, 1);
          }

          updateActiveFoodDelivery(realDt);

          // Update NPC penyewa, tamu, kurir, maling motor, & keluar
          for (let i = state.npcs.length - 1; i >= 0; i--) {
            const n = state.npcs[i];
            if (n.isDebtCollector) {
              updateDebtCollector(n, realDt);
            } else if (n.isFoodCourier) {
              updateFoodDeliveryCourier(n, realDt);
            } else if (n.isThief) {
              updateThiefBehavior(n, realDt);
            } else if (n.isPakSlamet) {
              updatePakSlamet(n, realDt);
            } else if (n.evicting || n.leaving) {
              if (n.walkQueue.length > 0) {
                const tgt = n.walkQueue[0];
                const dx = tgt.x - n.mesh.position.x, dz = tgt.z - n.mesh.position.z;
                const dist = Math.hypot(dx, dz);
                if (shouldYieldForPortal(n, n.mesh.position, tgt)) {
                  n.mesh.rotation.y = Math.atan2(dx, dz);
                  n.activity = 'idle';
                } else {
                  if (dist < 0.02) n.walkQueue.shift();
                  else {
                    moveNpcTowardPoint(n, tgt, realDt, n.speed);
                  }
                  n.activity = 'walk';
                }
                animateHuman(n, realDt);
              } else {
                removeNpcCleanly(n);
              }
            } else if (n.isGuest) {
              if (n.walkQueue.length > 0) {
                const tgt = n.walkQueue[0];
                const dx = tgt.x - n.mesh.position.x, dz = tgt.z - n.mesh.position.z;
                const dist = Math.hypot(dx, dz);
                if (shouldYieldForPortal(n, n.mesh.position, tgt)) {
                  n.mesh.rotation.y = Math.atan2(dx, dz);
                  n.activity = 'idle';
                } else {
                  if (dist < 0.02) n.walkQueue.shift();
                  else {
                    moveNpcTowardPoint(n, tgt, realDt, 2.4);
                  }
                  n.activity = 'walk';
                }
              } else {
                n.activity = 'chat';
                markGuestArrivedAtRoom(n);
              }
              animateHuman(n, realDt);
            } else if (n.isTenant) {
              const previousActivity = n._lastAmbientActivity;
              updateTenantRoutine(n, realDt);
              if (n.activity === 'shower' && previousActivity !== 'shower') ambience.shower();
              n._lastAmbientActivity = n.activity;
            } else if (!n.isVillager && !n.isStaff && n.role !== 'Pengendara Jalan Raya' && n.role !== 'Pengendara Motor Kampung') {
              animateHuman(n, realDt);
            }
          }

          updateKavlingBusinessVisitors(realDt);
          updateBusinessTransactionBubbles(realDt);

          // Update warga kampung (selalu di luar area kos)
          for (let i = 0; i < state.villagers.length; i++) {
            updateVillagerBehavior(state.villagers[i], realDt);
          }
          updateNightStreetVendors(realDt);

          // Update pengendara motor di jalan kampung (bukan hanya orang jalan kaki!)
          for (let i = 0; i < state.kampungRiders.length; i++) {
            const kr = state.kampungRiders[i];
            let remaining = kr.speed * realDt;
            let guard = 0;
            while (remaining > 0.001 && guard++ < 12) {
              const target = kr.pathPoints[kr.pathIndex];
              const dx = target.x - kr.mesh.position.x;
              const dz = target.z - kr.mesh.position.z;
              const distance = Math.hypot(dx, dz);
              if (distance < 0.01) {
                kr.pathIndex = (kr.pathIndex + 1) % kr.pathPoints.length;
                continue;
              }
              const step = Math.min(distance, remaining);
              const nextX = kr.mesh.position.x + (dx / distance) * step;
              const nextZ = kr.mesh.position.z + (dz / distance) * step;
              let blocked = false;
              const wouldOverlap = (other, minGap) => {
                const currentGap = Math.hypot(kr.mesh.position.x - other.x, kr.mesh.position.z - other.z);
                const nextGap = Math.hypot(nextX - other.x, nextZ - other.z);
                return nextGap < minGap && nextGap < currentGap;
              };
              for (const vehicle of state.vehicles) {
                if (wouldOverlap(vehicle.mesh.position, vehicle.isCar ? 3.1 : 1.8)) { blocked = true; break; }
              }
              if (!blocked) {
                for (let otherIndex = 0; otherIndex < state.kampungRiders.length; otherIndex++) {
                  if (otherIndex === i) continue;
                  const other = state.kampungRiders[otherIndex];
                  if (wouldOverlap(other.mesh.position, 1.3)) { blocked = true; break; }
                }
              }
              if (blocked) break;
              kr.mesh.position.x = nextX;
              kr.mesh.position.z = nextZ;
              kr.mesh.rotation.y = Math.atan2(dx, dz);
              remaining -= step;
              if (step >= distance - 0.001) kr.pathIndex = (kr.pathIndex + 1) % kr.pathPoints.length;
            }
          }

          // Update portal gerbang & petugas security
          updatePortalAndSecurity(realDt);

          // Update sembunyikan jemuran otomatis setelah selesai dijemur
          for (let i = 0; i < state.rooms.length; i++) {
            const rm = state.rooms[i];
            if (rm.clothesRack && rm.clothesRack.visible && rm.laundryHideAt > 0 && state.simSeconds >= rm.laundryHideAt) {
              rm.clothesRack.visible = false;
              rm.laundryHideAt = 0;
            }
          }

          // Update lalu lintas jalan raya
          for (let i = 0; i < state.vehicles.length; i++) {
            const v = state.vehicles[i];
            const previousX = v.mesh.position.x;
            const halfWidth = v.isCar ? 0.88 : 0.43;
            let travel = v.speed * realDt;
            for (let j = 0; j < state.vehicles.length; j++) {
              if (j === i) continue;
              const other = state.vehicles[j];
              if (other.dir !== v.dir) continue;
              const otherHalfWidth = other.isCar ? 0.88 : 0.43;
              if (Math.abs(v.mesh.position.z - other.mesh.position.z) >= halfWidth + otherHalfWidth + 0.08) continue;
              const gapAhead = (other.mesh.position.x - previousX) * v.dir;
              if (gapAhead < 0) continue;
              const safeGap = getRoadTrafficSafeGap(v, other.isCar);
              travel = Math.min(travel, Math.max(0, gapAhead - safeGap));
            }
            for (const rider of state.kampungRiders) {
              if (Math.abs(v.mesh.position.z - rider.mesh.position.z) >= halfWidth + 0.5) continue;
              const gapAhead = (rider.mesh.position.x - previousX) * v.dir;
              if (gapAhead < 0) continue;
              const safeGap = getRoadTrafficSafeGap(v, false);
              travel = Math.min(travel, Math.max(0, gapAhead - safeGap));
            }
            const nextX = previousX + v.dir * travel;
            const wrapped = (v.dir === 1 && nextX > 73) || (v.dir === -1 && nextX < -73);
            let wheelTravel = travel;
            if (wrapped) {
              const entryX = v.dir === 1 ? -73 : 73;
              const blockedAtEntry = !isRoadTrafficEntryClear(v, entryX, state.vehicles, state.kampungRiders);
              v.mesh.position.x = blockedAtEntry ? (v.dir === 1 ? 73 : -73) : entryX;
              if (blockedAtEntry) wheelTravel = Math.max(0, (v.mesh.position.x - previousX) * v.dir);
            }
            else {
              v.mesh.position.x = nextX;
              const crossedCenter = v.dir === 1
                ? previousX < 0 && nextX >= 0
                : previousX > 0 && nextX <= 0;
              if (crossedCenter) ambience.vehiclePass(v);
            }
            if (v.isCar && v.mesh.userData.wheels) {
              v.mesh.userData.wheels.forEach((w) => { w.rotation.z -= v.dir * wheelTravel * 2.5; });
            }
          }

          // Event anti-spam
          if (state.simSeconds >= state.nextApplicantSec) {
            const boost = state.activePromos.reduce((acc, p) => Math.max(acc, p.boost || 1), 1.0);
            state.nextApplicantSec = state.simSeconds + rand(12, 20) / boost;
            generateApplicant(boost);
          }
          if (state.simSeconds >= state.nextChatterSec) {
            state.nextChatterSec = state.simSeconds + rand(30, 90);
            if (getDayMinutes() >= 20 * 60 && state.lastGroupMessageDay !== state.day) {
              const dailyUpdate = createDailyGroupUpdate();
              if (dailyUpdate) addGroupMessage(dailyUpdate.sender, dailyUpdate.text);
            }
          }
          if (state.simSeconds >= state.nextGuestSec) {
            state.nextGuestSec = state.simSeconds + rand(1440 * 1.5, 1440 * 3.5);
            triggerGuestHabit();
          }
          if (state.simSeconds >= state.nextTrashSec) {
            state.nextTrashSec = state.simSeconds + rand(1440 * 1.2, 1440 * 3.0);
            triggerTrashHabit();
          }
          if (state.simSeconds >= state.nextFoodDeliverySec) {
            state.nextFoodDeliverySec = state.simSeconds + rand(1440 * 1.1, 1440 * 2.2);
            triggerFoodDelivery();
          }
          if (state.simSeconds >= state.nextTheftSec) {
            // Acak jarak jauh: 8–15 hari game (tidak setiap hari atau setiap minggu!)
            state.nextTheftSec = state.simSeconds + rand(1440 * 8, 1440 * 15);
            triggerMotorTheft();
          }
        }

        if (state.lightingTransition) {
          const transition = state.lightingTransition;
          transition.elapsed += realDt;
          const progress = Math.min(1, transition.elapsed / transition.duration);
          const target = state.lightingMode === 'auto'
            ? getDayMinutes(state.gameMinutes) / 60
            : ((transition.from + transition.delta) % 24 + 24) % 24;
          const rawDiff = ((target - transition.from) % 24 + 24) % 24;
          const delta = state.lightingMode === 'auto'
            ? (rawDiff <= 12 ? rawDiff : rawDiff - 24)
            : transition.delta;
          const eased = progress * progress * progress * (progress * (progress * 6 - 15) + 10);
          state.lightingTime = ((transition.from + delta * eased) % 24 + 24) % 24;
          if (progress >= 1) state.lightingTransition = null;
        } else if (state.lightingMode === 'auto') {
          state.lightingTime = getDayMinutes(state.gameMinutes) / 60;
        }

        // Update pencahayaan halus & transparansi atap per blok
        updateLighting(state.lightingTime, realDt);
        ambience.updateMix();
        for (let i = 0; i < state.blocks.length; i++) {
          const b = state.blocks[i];
          if (getBlockRoomCount(b) === 0 || !b.roofMat) continue;
          const hasTenant = state.rooms.some((r) => r.blockId === b.id && r.tenant);
          const targetOp = state.roofMode === 'solid' ? 1.0 : state.roofMode === 'hide' ? 0.0 : (hasTenant ? 0.22 : 1.0);
          b.roofMat.opacity += (targetOp - b.roofMat.opacity) * Math.min(1, realDt * 6);
          b.roofMat.depthWrite = b.roofMat.opacity > 0.85;
          if (b.gutterMat) {
            b.gutterMat.opacity = b.roofMat.opacity;
            b.gutterMat.depthWrite = b.roofMat.depthWrite;
          }
        }

        // Debu konstruksi + dispose material agar hemat memori
        for (let i = state.constructionDust.length - 1; i >= 0; i--) {
          const d = state.constructionDust[i];
          d.life -= realDt;
          d.m.position.y += realDt * 1.4;
          d.m.scale.addScalar(realDt * 0.4);
          d.m.material.opacity = Math.max(0, d.life * 0.4);
          if (d.life <= 0) {
            scene.remove(d.m); d.m.material.dispose(); d.m.geometry.dispose();
            state.constructionDust.splice(i, 1);
          }
        }

        // Animasi pintu kamar, kipas AC belakang, LED WiFi
        for (let i = 0; i < state.rooms.length; i++) {
          const rm = state.rooms[i];
          if (rm.doorPivot) {
            if (typeof rm.lastAudioDoorOpen === 'boolean' && rm.lastAudioDoorOpen !== rm.doorOpen) {
              ambience.door(rm.doorOpen);
            }
            rm.lastAudioDoorOpen = Boolean(rm.doorOpen);
            const targetRot = rm.doorOpen ? -1.35 : 0;
            rm.doorPivot.rotation.y += (targetRot - rm.doorPivot.rotation.y) * Math.min(1, realDt * 7);
          }
        }
        for (let i = 0; i < state.acFans.length; i++) {
          const f = state.acFans[i];
          if (f.group.visible) f.mesh.rotation.z += realDt * 14;
        }
        for (let i = 0; i < state.wifiLeds.length; i++) {
          const w = state.wifiLeds[i];
          if (w.group.visible) w.mat.color.setHex(Math.sin(tSec * 6 + i) > 0 ? 0x22c55e : 0x064e3b);
        }

        // Pergerakan kamera: transisi masuk, Mode Jalan WASD, Ikuti NPC, atau Glide Fokus Blok
        if (state.cameraEntryTransition) {
          const transition = state.cameraEntryTransition;
          transition.elapsed = Math.min(transition.duration, transition.elapsed + realDt);
          const progress = transition.elapsed / transition.duration;
          const eased = progress * progress * (3 - 2 * progress);
          camera.position.lerpVectors(transition.startPosition, transition.endPosition, eased);
          controls.target.lerpVectors(transition.startTarget, transition.endTarget, eased);
          if (progress >= 1) {
            camera.position.copy(transition.endPosition);
            controls.target.copy(transition.endTarget);
            const pinnedDistance = getPinnedCameraDistance();
            controls.minDistance = pinnedDistance;
            controls.maxDistance = pinnedDistance;
            state.cameraEntryTransition = null;
            transition.overlay.classList.remove('is-active');
            showGameHUD(true);
          }
        } else if (state.mode === 'walk') {
          const fwd = new THREE.Vector3();
          camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
          const right = new THREE.Vector3().crossVectors(fwd, THREE.Object3D.DEFAULT_UP).normalize();
          const spd = 7.5 * realDt;
          const move = new THREE.Vector3();
          if (keys.KeyW || keys.ArrowUp) move.add(fwd);
          if (keys.KeyS || keys.ArrowDown) move.sub(fwd);
          if (keys.KeyD || keys.ArrowRight) move.add(right);
          if (keys.KeyA || keys.ArrowLeft) move.sub(right);
          if (move.lengthSq() > 0) {
            move.normalize().multiplyScalar(spd);
            camera.position.add(move);
            controls.target.add(move);
          }
        } else if (state.followNpc) {
          const p = state.followNpc.motoGroup ? state.followNpc.motoGroup.position : state.followNpc.mesh.position;
          const desiredTgt = new THREE.Vector3(p.x, p.y + 0.8, p.z);
          const diff = desiredTgt.clone().sub(controls.target);
          controls.target.lerp(desiredTgt, Math.min(1, realDt * 5));
          camera.position.add(diff.multiplyScalar(Math.min(1, realDt * 5)));
        } else if (state.camGoalPos && state.camGoalTarget) {
          camera.position.lerp(state.camGoalPos, Math.min(1, realDt * 5));
          controls.target.lerp(state.camGoalTarget, Math.min(1, realDt * 5));
          if (camera.position.distanceTo(state.camGoalPos) < 0.15) {
            state.camGoalPos = null; state.camGoalTarget = null;
          }
        }

        controls.update();
        updateRainVisual(realDt);
        renderer.render(scene, camera);

        // Auto-save rutin tiap 20 detik saat bermain
        if (!state.menuOpen && state.hasSessionStarted && state.settings.autoSave) {
          state.autoSaveTimer += realDt;
          if (state.autoSaveTimer >= 20) {
            state.autoSaveTimer = 0;
            saveGameNow(false);
          }
        }

        // Update HUD & label kamar dengan interval ringan
        hudTimer += realDt;
        if (hudTimer >= 0.15) {
          hudTimer = 0;
          if (!state.menuOpen) {
            updateHUD();
            updateRoomLabels();
          }
          if (state.blockCardOpen && state.selectedBlockId) {
            const b = state.blocks.find((x) => x.id === state.selectedBlockId);
            if (b && b.building) updateBlockCard(b);
          }
          if (state.selectedPlotId) {
            const p = state.kavlingPlots.find((x) => x.id === state.selectedPlotId);
            if (p && p.status === 'building') updateKavlingCard(p);
          }
        }
      } catch (err) {
        showFatalError(err?.message || err);
      }
    }
