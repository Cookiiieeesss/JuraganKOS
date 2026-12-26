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
      getLoanScheduleSummary,
      getNextLandRentalOfferDay,
      getBankAnnualRate,
      getBankLoanUnlockStatus,
      isUrgentSaleExpired,
      planLoanForeclosure
    } from '/src/features/finance/loan-system.mjs';
    import { calculateKosMonthlyTax } from '/src/features/tax/kos-umkm-tax.mjs';
    import {
      applyMissionEvent,
      createDailyMissionBoard,
      DAILY_MISSION_BOARD_VERSION,
      getLevelProgress,
      getLevelUpRewardAmount,
      getPlayerLevel,
      getUnlockedBusinessSlots,
      XP_PER_LEVEL,
      sanitizeProgression,
      calculateLevelUpRewardTotal,
      updateMissionProgress
    } from '/src/features/progression/progression-system.mjs';
    import { getRoadTrafficSafeGap, isRoadTrafficEntryClear } from '/src/features/traffic/vehicle-spacing.mjs';
    import { getTargetRenderPixelRatio } from '/src/features/rendering/graphics-quality.mjs';
    import { segmentCrossesGatePortal } from '/src/features/traffic/gate-navigation.mjs';
    import { buildOjolSecurityRoute, buildOjolDepartureRoute } from '/src/features/traffic/delivery-route.mjs';
    import { getElapsedGameDays, getOfflineGameMinuteAdvance } from '/src/features/simulation/offline-clock.mjs';
    import {
      chooseWeddingRenterName,
      getWeddingRentalPhase,
      getWeddingRentalWindow,
      getWeddingSetupProgress,
      isWithinWeddingRentalWindow
    } from '/src/features/events/wedding-renter.mjs';
    import { isRoomDoorwayTransit } from '/src/features/navigation/doorway-clearance.mjs';
    import { createVehicleFootprint, vehicleFootprintIntersectsAabb, vehicleFootprintsOverlap } from '/src/features/traffic/vehicle-collision.mjs';
    import {
      DEFAULT_MOVEMENT_TOKEN_TTLS,
      isMovementTokenExpired,
      issueMovementToken,
      regenerateMovementToken,
      syncMovementTokenProgress
    } from '/src/features/traffic/movement-token.mjs';
    import {
      compactSaveForStorage,
      createSerialOperationQueue,
      isSuspiciousProgressReset,
      shouldPreferIncomingSave
    } from '/src/features/save/save-support.mjs';
    import { disposeOwnedSceneResources } from '/src/features/rendering/dispose-owned-resources.mjs';
    import {
      appendConversationMessage,
      getConversationCategory,
      markAllConversationsRead,
      markConversationRead,
      normalizeConversationHistory,
      sortConversationsByLatest
    } from '/src/features/chat/conversation-ledger.mjs';
    import {
      getNextRoomUpgradeTier,
      getRoomAssetComfortPoints,
      getRoomAssetLevel,
      getRoomAssetSatisfactionBonus,
      getRoomUpgradeTier,
      MAX_ROOM_UPGRADE_LEVEL
    } from '/src/features/upgrades/room-upgrades.mjs';
    import {
      addPnlDetailAmount,
      buildPnlSectionRows,
      classifyPnlTransaction,
      createEmptyPnlDetails,
      sanitizePnlDetails
    } from '/src/features/monthly/pnl-breakdown.mjs';
