const API_BASE_URL = window.Capacitor?.isNativePlatform?.()
      ? 'https://juragan-kos-hazel.vercel.app'
      : '';
    const apiEndpoint = (path) => `${API_BASE_URL}${path}`;
    const createGameRunId = () => globalThis.crypto?.randomUUID?.()
      || `run-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    import * as THREE from 'three';
    import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
    import { createBuiltFacilityMeshFactory } from '/src/game/world/facilities.js';
    import { createKampungBusinessWalkway, createNpcObstacleDetourPlanner } from '/src/game/npc/walkway.js';
    import {
      calculateMonthlyInstallment,
      createPinjolTerms,
      expireUrgentSale,
      getBankAnnualRate,
      isUrgentSaleExpired,
      planLoanForeclosure
    } from '/src/features/finance/loan-system.mjs';
    import { calculateKosMonthlyTax } from '/src/features/tax/kos-umkm-tax.mjs';
    import {
      applyMissionEvent,
      createDailyMissionBoard,
      getLevelProgress,
      getPlayerLevel,
      getUnlockedBusinessSlots,
      XP_PER_LEVEL,
      sanitizeProgression,
      updateMissionProgress
    } from '/src/features/progression/progression-system.mjs';
    import { getRoadTrafficSafeGap, isRoadTrafficEntryClear } from '/src/features/traffic/vehicle-spacing.mjs';
    import {
      appendConversationMessage,
      getConversationCategory,
      markConversationRead,
      normalizeConversationHistory,
      sortConversationsByLatest
    } from '/src/features/chat/conversation-ledger.mjs';
