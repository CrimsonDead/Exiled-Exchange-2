import { createGlobalState } from "@vueuse/core";
import { readonly, shallowRef, watch } from "vue";
import { Host } from "@/web/background/IPC";
import { AppConfig } from "@/web/Config";
import { ClientLogEvent } from "@ipc/types";
import {
  CHARACTER_IDENTITY_PREFIX,
  ClientLogInfoType,
  getClientLogParseVersion,
  parseClientLogText,
} from "./client-log-parser";

const LogRegex =
  /^(?<datetime>\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}:\d{2}) (?<millis>\d+) (?<source>[a-f0-9]+) \[\S+ \S+ \S+\] (?<text>.*)$/;

export const useClientLog = createGlobalState(() => {
  const areaLevel = shallowRef<number>(1);
  const zoneName = shallowRef<string>("G1_1"); // default to riverbank
  const playerLevel = shallowRef<number>(1);
  const lastCharacter = shallowRef<string>("");
  const guideZone = shallowRef<{ id: string; sequence: number } | null>(null);
  const activeCharacter = shallowRef<string | null>(null);
  const lastEvent = shallowRef<ClientLogEvent | null>(null);
  let guideZoneSequence = 0;
  let identityToken: string | null = null;
  let gameStartMillis = 0;
  let logParseVersion = 0; // UPDATE ME IF GAME LOG FORMAT CHANGES, so the default is correct for current game version

  let currentDateTime = 0;

  function requestIdentity() {
    if (!AppConfig().actsGuideExtended || activeCharacter.value) return;
    identityToken ??= `${CHARACTER_IDENTITY_PREFIX}${crypto.randomUUID()}`;
    Host.sendEvent({
      name: "CLIENT->MAIN::user-action",
      payload: { action: "identify-character", text: identityToken },
    });
  }

  function cancelIdentityRequest() {
    if (!identityToken) return;
    Host.sendEvent({
      name: "CLIENT->MAIN::user-action",
      payload: { action: "cancel-identify-character", text: identityToken },
    });
    identityToken = null;
  }

  function handleLine(line: string) {
    const wholeLineMatch = line.match(LogRegex);
    if (!wholeLineMatch) return;
    const { text, datetime, millis } = wholeLineMatch.groups!;
    const millisNum = Number.parseInt(millis, 10);

    const data = parseClientLogText(text, datetime, millisNum, logParseVersion);
    updateRefsFromData(data);
    lastEvent.value = data;
    if (data.ts < currentDateTime) {
      console.warn(`time just went backwards: ${data.ts} < ${currentDateTime}`);
    }
    currentDateTime = data.ts;

    if (data.type !== ClientLogInfoType.Log) {
      // skip everything we dont care about
      Host.sendEvent({
        name: "CLIENT->MAIN::write-data",
        payload: {
          action: "client-log-event",
          data,
          close: false,
        },
      });
    }
  }

  function updateRefsFromData(data: ClientLogEvent) {
    if (data.type === ClientLogInfoType.GameStart) {
      gameStartMillis = data.ms;
    } else if (data.type === ClientLogInfoType.LoadingComplete) {
      requestIdentity();
    } else if (data.type === ClientLogInfoType.LoadZone) {
      guideZone.value = { id: data.zone, sequence: ++guideZoneSequence };
      // ignore town/hideout for purpose of level tracking
      if (!(data.zone.includes("town") || data.zone.includes("hideout"))) {
        if (data.zone === "g1_1") {
          // can only be on riverbank if new character
          playerLevel.value = 1;
        }

        areaLevel.value = data.areaLevel;
        zoneName.value = data.zone;
      }
    } else if (data.type === ClientLogInfoType.LevelUp) {
      playerLevel.value = data.level;
      lastCharacter.value = data.charName;
    } else if (data.type === ClientLogInfoType.GameVersion) {
      logParseVersion = getClientLogParseVersion(data.version);
    } else if (
      data.type === ClientLogInfoType.MapNav &&
      data.mapName === "(unknown)"
    ) {
      activeCharacter.value = null;
      cancelIdentityRequest();
    } else if (data.type === ClientLogInfoType.CharacterIdentity) {
      if (AppConfig().actsGuideExtended && data.token === identityToken) {
        activeCharacter.value = data.charName;
        identityToken = null;
      }
    }

    if (
      AppConfig().actsGuideExtended &&
      (data.type === ClientLogInfoType.LevelUp ||
        data.type === ClientLogInfoType.PermanentBonus ||
        data.type === ClientLogInfoType.PlayerDeath)
    ) {
      const characterName = data.charName.trim().replace(/^:\s*/, "");
      if (characterName) {
        cancelIdentityRequest();
        activeCharacter.value = characterName;
      }
    }

    if (data.ms < gameStartMillis) {
      console.warn("Millis rolled over");
    }
  }

  if (AppConfig().readClientLog) requestIdentity();
  watch(
    () => AppConfig().readClientLog,
    (enabled) => {
      if (enabled) requestIdentity();
    },
  );
  watch(
    () => AppConfig().actsGuideExtended,
    (enabled) => {
      if (enabled) {
        if (AppConfig().readClientLog) requestIdentity();
      } else {
        activeCharacter.value = null;
        cancelIdentityRequest();
      }
    },
  );

  function setPlayerLevel(level: number | "") {
    if (level === "") {
      return;
    }
    playerLevel.value = level;
  }

  function testOnlyResetGameMillis() {
    gameStartMillis = 0;
    guideZoneSequence = 0;
    guideZone.value = null;
    activeCharacter.value = null;
    identityToken = null;
  }

  return {
    handleLine,
    playerLevel: readonly(playerLevel),
    areaLevel: readonly(areaLevel),
    zoneName: readonly(zoneName),
    guideZone: readonly(guideZone),
    activeCharacter: readonly(activeCharacter),
    lastEvent: readonly(lastEvent),
    setPlayerLevel,
    testOnlyResetGameMillis,
  };
});
