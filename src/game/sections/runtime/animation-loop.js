    /* =====================================================================
     * 17. LOOP UTAMA ANIMASI
     * ===================================================================== */
    let lastTime = performance.now();
    let hudTimer = 0;
    let shadowTimer = 0;
    const _camFwd = new THREE.Vector3();
    const _camRight = new THREE.Vector3();
    const _camMove = new THREE.Vector3();
    const _camFollowTgt = new THREE.Vector3();
    let lastHouseholdActivityDay = -1;
    let lastHouseholdActivityHour = -1;

    let animationFrameId = null;
    let lastFrameWallMs = Date.now();
    let loopWatchdogId = null;

    function ensureAnimationLoopRunning({ resetTime = true } = {}) {
      if (state.menuOpen) return;
      if (resetTime) lastTime = performance.now();
      lastFrameWallMs = Date.now();
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
      animationFrameId = requestAnimationFrame(animate);
    }

    if (!loopWatchdogId && typeof setInterval === 'function') {
      loopWatchdogId = setInterval(() => {
        if (document.hidden || state.menuOpen || !state.hasSessionStarted) return;
        if (Date.now() - lastFrameWallMs > 1800) {
          if (typeof handleAppReturnForeground === 'function') {
            handleAppReturnForeground({ fromWatchdog: true });
          } else {
            ensureAnimationLoopRunning({ resetTime: true });
          }
        }
      }, 2000);
    }

    function animate(now) {
      animationFrameId = null;
      const frameNow = Number.isFinite(now) ? now : performance.now();
      if (state.menuOpen) {
        lastTime = frameNow;
        return;
      }
      lastFrameWallMs = Date.now();
      animationFrameId = requestAnimationFrame(animate);
      try {
        const rawDeltaSec = (frameNow - lastTime) / 1000;
        const realDt = Number.isFinite(rawDeltaSec) ? Math.min(0.05, Math.max(0.001, rawDeltaSec)) : 0.016;
        lastTime = frameNow;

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
          movementTokenClockSec += realDt;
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
            generateDailyRentBills(newDay);
            ensureDailyMissionBoard();
            updateDailyMissionProgress();
            checkMonthRollover(newDay);
            processLoanDay(newDay);
            updateRandomKosEvents();
            const cEl = document.getElementById('hud-clock');
            if (cEl) { cEl.classList.remove('clock-pulse'); void cEl.offsetWidth; cEl.classList.add('clock-pulse'); }
          }
          updateWeddingRentalClock();
          updateWeddingTentVisuals(realDt, tSec);
          updateTrashPickupEvent(realDt);
          updateSecurityPostEffects(tSec);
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
              updateBlockConstructionVisuals(b, realDt, tSec);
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
            } else if (n.isPreman) {
              updatePremanBehavior(n, realDt);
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
                  if (dist < 0.08 || moveNpcTowardPoint(n, tgt, realDt, n.speed)) {
                    n.walkQueue.shift();
                    n.stuckTimer = 0;
                  } else {
                    n.stuckTimer = (n.stuckTimer || 0) + realDt;
                    if (n.stuckTimer >= 1.8) {
                      tryRerouteNpcWithoutTeleport(n, tgt);
                      n.stuckTimer = 0;
                    }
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
                  if (dist < 0.08 || moveNpcTowardPoint(n, tgt, realDt, 2.4)) {
                    n.walkQueue.shift();
                    n.stuckTimer = 0;
                  } else {
                    n.stuckTimer = (n.stuckTimer || 0) + realDt;
                    if (n.stuckTimer >= 1.8) {
                      tryRerouteNpcWithoutTeleport(n, tgt);
                      n.stuckTimer = 0;
                    }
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
            } else if (n.isTrashCrew || n.isConstructionWorker) {
              // Gerakan dan animasi tim sampah & tukang bangunan diatur di fungsi khususnya.
            } else if (!n.isVillager && !n.isStaff && !n.isWeddingCrew && n.role !== 'Pengendara Jalan Raya' && n.role !== 'Pengendara Motor Kampung') {
              animateHuman(n, realDt);
            }
          }

          // Hitung status pintu kamar satu kali per frame dari semua aktor di dekat pintu (anti-jitter suara/animasi)
          for (let i = 0; i < state.rooms.length; i++) {
            const rm = state.rooms[i];
            const doorX = rm.cx - 0.55;
            const nearDoor = (actor) => {
              if (!actor?.mesh) return false;
              const p = actor.mesh.position;
              return Math.abs(p.z - rm.doorZ) < 1.25 && Math.abs(p.x - doorX) < 1.05 && actor.activity === 'walk';
            };
            rm.doorOpen = nearDoor(rm.tenant)
              || nearDoor(rm.coTenant)
              || nearDoor(rm.guestNpc)
              || state.evictingNPCs.some((ev) => nearDoor(ev));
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
            const riderSpeed = Number.isFinite(kr.speed) && kr.speed > 0 ? kr.speed : 4.2;
            const riderToken = syncMovementTokenProgress(kr, {
              kind: 'vehicle',
              actorKey: 'rider',
              nowSec: movementTokenClockSec,
              pos: kr.mesh.position,
              minProgress: 0.18,
              onExpire: () => {
                kr.tokenBypassUntil = movementTokenClockSec + 1.4;
              }
            });
            const riderBypassActive = movementTokenClockSec < (kr.tokenBypassUntil || 0);
            let remaining = riderSpeed * realDt;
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
              const dirX = dx / distance;
              const dirZ = dz / distance;
              const nextX = kr.mesh.position.x + dirX * step;
              const nextZ = kr.mesh.position.z + dirZ * step;
              let blocked = false;
              let otherFwdX = 0;
              let otherFwdZ = 0;
              const wouldOverlap = (other, minGap) => {
                const effectiveGap = riderBypassActive ? Math.min(minGap, 0.85) : minGap;
                const currentGap = Math.hypot(kr.mesh.position.x - other.x, kr.mesh.position.z - other.z);
                const nextGap = Math.hypot(nextX - other.x, nextZ - other.z);
                if (nextGap >= effectiveGap || nextGap >= currentGap) return false;
                // Motor berpapasan beda lajur (jarak pusat 1.56m) tidak boleh deadlock permanen.
                if (otherFwdX || otherFwdZ) {
                  const dot = dirX * otherFwdX + dirZ * otherFwdZ;
                  if (dot < -0.5) return nextGap < 1.15;
                }
                return true;
              };
              for (const vehicle of state.vehicles) {
                otherFwdX = vehicle.dir; otherFwdZ = 0;
                if (wouldOverlap(vehicle.mesh.position, vehicle.isCar ? 3.1 : 1.8)) { blocked = true; break; }
              }
              otherFwdX = 0; otherFwdZ = 0;
              if (!blocked && state.trashTruckMesh) {
                if (wouldOverlap(state.trashTruckMesh.position, 3.3)) blocked = true;
              }
              if (!blocked) {
                for (let otherIndex = 0; otherIndex < state.kampungRiders.length; otherIndex++) {
                  if (otherIndex === i) continue;
                  const other = state.kampungRiders[otherIndex];
                  const oTgt = other.pathPoints[other.pathIndex];
                  const oDx = oTgt.x - other.mesh.position.x;
                  const oDz = oTgt.z - other.mesh.position.z;
                  const oLen = Math.hypot(oDx, oDz) || 1;
                  otherFwdX = oDx / oLen; otherFwdZ = oDz / oLen;
                  if (wouldOverlap(other.mesh.position, 1.8)) { blocked = true; break; }
                }
              }
              if (blocked) {
                if (riderToken.regenerated && distance < 0.35) {
                  kr.pathIndex = (kr.pathIndex + 1) % kr.pathPoints.length;
                }
                break;
              }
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
            const vehicleSpeed = Number.isFinite(v.speed) && v.speed > 0 ? v.speed : 5.0;
            const vehicleToken = syncMovementTokenProgress(v, {
              kind: 'vehicle',
              actorKey: 'vehicle',
              nowSec: movementTokenClockSec,
              pos: v.mesh.position,
              minProgress: 0.2,
              onExpire: () => {
                v.tokenBypassUntil = movementTokenClockSec + 1.5;
              }
            });
            const vehicleBypassActive = movementTokenClockSec < (v.tokenBypassUntil || 0);
            let travel = vehicleSpeed * realDt;
            for (let j = 0; j < state.vehicles.length; j++) {
              if (j === i) continue;
              const other = state.vehicles[j];
              if (other.dir !== v.dir) continue;
              const otherHalfWidth = other.isCar ? 0.88 : 0.43;
              if (Math.abs(v.mesh.position.z - other.mesh.position.z) >= halfWidth + otherHalfWidth + 0.08) continue;
              const gapAhead = (other.mesh.position.x - previousX) * v.dir;
              if (gapAhead < 0) continue;
              const safeGap = getRoadTrafficSafeGap(v, other);
              travel = Math.min(travel, Math.max(0, gapAhead - safeGap));
            }
            if (!vehicleBypassActive) {
              for (const rider of state.kampungRiders) {
                if (Math.abs(v.mesh.position.z - rider.mesh.position.z) >= halfWidth + 0.5) continue;
                const gapAhead = (rider.mesh.position.x - previousX) * v.dir;
                if (gapAhead < 0) continue;
                const safeGap = getRoadTrafficSafeGap(v, false);
                travel = Math.min(travel, Math.max(0, gapAhead - safeGap));
              }
            }
            if (state.trashTruckMesh) {
              const tp = state.trashTruckMesh.position;
              if (tp.z > 13.5 && tp.z < 20.5 && Math.abs(v.mesh.position.z - tp.z) < halfWidth + 1.15) {
                const gapAhead = (tp.x - previousX) * v.dir;
                if (gapAhead >= 0) {
                  const safeGap = getRoadTrafficSafeGap(v, true) + 0.6;
                  travel = Math.min(travel, Math.max(0, gapAhead - safeGap));
                }
              }
            }
            const nextX = previousX + v.dir * travel;
            const wrapped = (v.dir === 1 && nextX > 73) || (v.dir === -1 && nextX < -73);
            let wheelTravel = travel;
            if (wrapped) {
              const entryX = v.dir === 1 ? -73 : 73;
              const blockedAtEntry = !isRoadTrafficEntryClear(v, entryX, state.vehicles, state.kampungRiders);
              const allowWrapBypass = blockedAtEntry && vehicleToken.regenerated && (v.movementToken?.regenerations || 0) >= 2;
              v.mesh.position.x = blockedAtEntry && !allowWrapBypass ? (v.dir === 1 ? 73 : -73) : entryX;
              if (blockedAtEntry && !allowWrapBypass) wheelTravel = Math.max(0, (v.mesh.position.x - previousX) * v.dir);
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

        // Pergerakan kamera: Mode Jalan WASD, Ikuti NPC, atau Glide Fokus Blok (exponential smoothing stabil di semua FPS)
        const camSmooth = 1 - Math.exp(-7.5 * realDt);
        if (state.mode === 'walk') {
          camera.getWorldDirection(_camFwd); _camFwd.y = 0; _camFwd.normalize();
          _camRight.crossVectors(_camFwd, THREE.Object3D.DEFAULT_UP).normalize();
          const spd = 7.5 * realDt;
          _camMove.set(0, 0, 0);
          if (keys.KeyW || keys.ArrowUp) _camMove.add(_camFwd);
          if (keys.KeyS || keys.ArrowDown) _camMove.sub(_camFwd);
          if (keys.KeyD || keys.ArrowRight) _camMove.add(_camRight);
          if (keys.KeyA || keys.ArrowLeft) _camMove.sub(_camRight);
          if (_camMove.lengthSq() > 0) {
            _camMove.normalize().multiplyScalar(spd);
            camera.position.add(_camMove);
            controls.target.add(_camMove);
          }
        } else if (state.followNpc) {
          const p = state.followNpc.motoGroup ? state.followNpc.motoGroup.position : state.followNpc.mesh.position;
          _camFollowTgt.set(p.x, p.y + 0.8, p.z);
          const prevTargetX = controls.target.x;
          const prevTargetY = controls.target.y;
          const prevTargetZ = controls.target.z;
          controls.target.lerp(_camFollowTgt, camSmooth);
          camera.position.x += controls.target.x - prevTargetX;
          camera.position.y += controls.target.y - prevTargetY;
          camera.position.z += controls.target.z - prevTargetZ;
        } else if (state.camGoalPos && state.camGoalTarget) {
          camera.position.lerp(state.camGoalPos, camSmooth);
          controls.target.lerp(state.camGoalTarget, camSmooth);
          if (camera.position.distanceTo(state.camGoalPos) < 0.06 && controls.target.distanceTo(state.camGoalTarget) < 0.06) {
            camera.position.copy(state.camGoalPos);
            controls.target.copy(state.camGoalTarget);
            state.camGoalPos = null; state.camGoalTarget = null;
          }
        }

        controls.update();
        updateNightLightVisibility(camera);
        updateRainVisual(realDt);
        // Adaptive FPS Governor: pertahankan ketajaman Ultra High selama FPS lancar,
        // lalu turunkan resolusi bertahap secara halus bila perangkat mulai berat agar motion bebas patah.
        if (!state.menuOpen && !document.hidden) {
          if (_adaptiveGfx.warmupFrames > 0) {
            _adaptiveGfx.warmupFrames -= 1;
          } else {
            _adaptiveGfx.avgDt += (realDt - _adaptiveGfx.avgDt) * 0.08;
            _adaptiveGfx.sampleTime += realDt;
            if (_adaptiveGfx.cooldown > 0) _adaptiveGfx.cooldown -= realDt;
            if (_adaptiveGfx.cooldown <= 0 && _adaptiveGfx.sampleTime >= 2.2) {
              const graphicsQuality = state.settings?.graphicsQuality || 'ultra';
              const maxDpr = getTargetPixelRatio(graphicsQuality);
              let nextDpr = _adaptiveGfx.currentDpr;
              if (graphicsQuality === 'ultra') {
                nextDpr = maxDpr;
              } else {
                const minDpr = isCompactDevice() ? 0.85 : 1.0;
                if (_adaptiveGfx.avgDt > 0.0265 && nextDpr > minDpr + 0.02) {
                  nextDpr = Math.max(minDpr, Math.round((nextDpr - 0.15) * 100) / 100);
                } else if (_adaptiveGfx.avgDt < 0.0185 && nextDpr < maxDpr - 0.02) {
                  nextDpr = Math.min(maxDpr, Math.round((nextDpr + 0.1) * 100) / 100);
                }
              }
              if (Math.abs(nextDpr - _adaptiveGfx.currentDpr) >= 0.08) {
                _adaptiveGfx.currentDpr = nextDpr;
                renderer.setPixelRatio(nextDpr);
                renderer.setSize(window.innerWidth, window.innerHeight, false);
                _adaptiveGfx.cooldown = 3.2;
              }
              _adaptiveGfx.sampleTime = 0;
            }
          }
        }
        shadowTimer += _curLight.night > 0.65 ? realDt * 0.4 : realDt;
        const shadowInterval = isCompactDevice() ? 0.22 : 0.14;
        if (shadowTimer >= shadowInterval) {
          shadowTimer = 0;
          renderer.shadowMap.needsUpdate = true;
        }
        renderer.render(scene, camera);

        // Sinkronkan label kamar setiap frame agar tidak tertinggal/patah-patah saat kamera digeser.
        if (!state.menuOpen) updateRoomLabels();

        // Auto-save rutin tiap 20 detik saat bermain
        if (!state.menuOpen && state.hasSessionStarted && state.settings.autoSave) {
          state.autoSaveTimer += realDt;
          if (state.autoSaveTimer >= 20) {
            state.autoSaveTimer = 0;
            saveGameNow(false);
          }
        }

        // Update HUD dengan interval ringan
        hudTimer += realDt;
        if (hudTimer >= 0.15) {
          hudTimer = 0;
          if (!state.menuOpen) {
            updateHUD();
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
