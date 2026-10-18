/**
 * Paylaşımlı saf doğrulama (D-013): hem ana iş parçacığı ön-onayı hem sim nihai
 * kararı bu modülü kullanır; sonuç çelişirse sim kazanır. State yoktur.
 * Bu dosya çekirdek katmanındadır ve hiçbir katmanı import etmez; komutların
 * fizik sınırları CommandBounds ile çağırandan alınır (core config'e erişemez).
 */

export interface RawCommand {
  readonly id: string;
  readonly tick: number;
  readonly type: string;
  readonly payload: unknown;
}

export type ValidationOk = { readonly ok: true; readonly command: ValidatedCommand };
export type ValidationErr = {
  readonly ok: false;
  readonly commandId: string;
  readonly code: "bad_shape" | "unknown_command" | "bad_payload";
  readonly detail: string;
};
export type Validation = ValidationOk | ValidationErr;

export interface ValidatedSetSpeed {
  readonly id: string;
  readonly tick: number;
  readonly type: "SET_SPEED";
  readonly payload: { readonly speed: 0 | 1 | 2 | 3 };
}

export interface ValidatedBuildRoad {
  readonly id: string;
  readonly tick: number;
  readonly type: "BUILD_ROAD";
  readonly payload: { readonly cells: number[]; readonly kind: 1 | 2 };
}

export interface ValidatedRemoveRoad {
  readonly id: string;
  readonly tick: number;
  readonly type: "REMOVE_ROAD";
  readonly payload: { readonly cells: number[] };
}

export type ValidatedZone = {
  readonly id: string;
  readonly tick: number;
  readonly type: "ZONE";
  readonly payload: { readonly cells: number[]; readonly kind: 1 | 2 | 3 | 4 | 5 | 6 };
};

export type ValidatedClearZone = {
  readonly id: string;
  readonly tick: number;
  readonly type: "CLEAR_ZONE";
  readonly payload: { readonly cells: number[] };
};

export type ValidatedBulldoze = {
  readonly id: string;
  readonly tick: number;
  readonly type: "BULLDOZE";
  readonly payload: { readonly cells: number[] };
};

export type ValidatedBuildService = {
  readonly id: string;
  readonly tick: number;
  readonly type: "BUILD_SERVICE";
  readonly payload: { readonly cells: number[]; readonly kind: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 };
};

export type ValidatedCommand =
  | ValidatedSetSpeed
  | ValidatedBuildRoad
  | ValidatedRemoveRoad
  | ValidatedZone
  | ValidatedClearZone
  | ValidatedBulldoze
  | ValidatedBuildService;

/** Hücre komutlarının fizik sınırları; sim-api/config değerlerinden türetilir. */
export interface CommandBounds {
  /** Haritadaki toplam hücre sayısı (tiles * tiles). */
  readonly cellCount: number;
  /** Yol komutlarında tek komutta en fazla hücre (MAX_ROAD_CELLS). */
  readonly maxRoadCells: number;
  /** Zon/bykdoz komutlarında tek komutta en fazla hücre (MAX_ZONE_CELLS). */
  readonly maxZoneCells: number;
}

export function validateCommand(input: unknown, bounds?: CommandBounds): Validation {
  if (typeof input !== "object" || input === null) {
    return err("?", "bad_shape", "komut nesne değil");
  }
  const cmd = input as Record<string, unknown>;
  const id = cmd["id"];
  const tick = cmd["tick"];
  const type = cmd["type"];
  if (typeof id !== "string" || id.length === 0) {
    return err("?", "bad_shape", "id eksik/geçersiz");
  }
  if (typeof tick !== "number" || !Number.isInteger(tick) || tick < 0) {
    return err(id, "bad_shape", "tick eksik/geçersiz");
  }
  const payload = cmd["payload"];
  switch (type) {
    case "SET_SPEED": {
      if (typeof payload !== "object" || payload === null) {
        return err(id, "bad_payload", "payload eksik");
      }
      const speed = (payload as Record<string, unknown>)["speed"];
      if (speed !== 0 && speed !== 1 && speed !== 2 && speed !== 3) {
        return err(id, "bad_payload", `speed dış aralık: ${String(speed)}`);
      }
      return ok({ id, tick, type: "SET_SPEED", payload: { speed } });
    }
    case "BUILD_ROAD": {
      const fields = payloadFields(payload);
      if (fields === null) {
        return err(id, "bad_payload", "payload eksik");
      }
      if (bounds === undefined) {
        return err(id, "bad_payload", "harita sınırları iletilmedi");
      }
      const kind = fields["kind"];
      if (kind !== 1 && kind !== 2) {
        return err(id, "bad_payload", `kind dış aralık: ${String(kind)}`);
      }
      const cells = validateCells(fields["cells"], bounds, bounds.maxRoadCells);
      if (cells.ok) {
        return ok({ id, tick, type: "BUILD_ROAD", payload: { cells: cells.list, kind } });
      }
      return err(id, cells.code, cells.detail);
    }
    case "ZONE": {
      const fields = payloadFields(payload);
      if (fields === null) {
        return err(id, "bad_payload", "payload eksik");
      }
      if (bounds === undefined) {
        return err(id, "bad_payload", "harita sınırları iletilmedi");
      }
      const kind = fields["kind"];
      if (kind !== 1 && kind !== 2 && kind !== 3 && kind !== 4 && kind !== 5 && kind !== 6) {
        return err(id, "bad_payload", `zon kind dış aralık: ${String(kind)}`);
      }
      const cells = validateCells(fields["cells"], bounds, bounds.maxZoneCells);
      if (cells.ok) {
        return ok({ id, tick, type: "ZONE", payload: { cells: cells.list, kind } });
      }
      return err(id, cells.code, cells.detail);
    }
    case "CLEAR_ZONE": {
      const fields = payloadFields(payload);
      if (fields === null) {
        return err(id, "bad_payload", "payload eksik");
      }
      if (bounds === undefined) {
        return err(id, "bad_payload", "harita sınırları iletilmedi");
      }
      const cells = validateCells(fields["cells"], bounds, bounds.maxZoneCells);
      if (cells.ok) {
        return ok({ id, tick, type: "CLEAR_ZONE", payload: { cells: cells.list } });
      }
      return err(id, cells.code, cells.detail);
    }
    case "BULLDOZE": {
      const fields = payloadFields(payload);
      if (fields === null) {
        return err(id, "bad_payload", "payload eksik");
      }
      if (bounds === undefined) {
        return err(id, "bad_payload", "harita sınırları iletilmedi");
      }
      const cells = validateCells(fields["cells"], bounds, bounds.maxZoneCells);
      if (cells.ok) {
        return ok({ id, tick, type: "BULLDOZE", payload: { cells: cells.list } });
      }
      return err(id, cells.code, cells.detail);
    }
    case "BUILD_SERVICE": {
      const fields = payloadFields(payload);
      if (fields === null) {
        return err(id, "bad_payload", "payload eksik");
      }
      if (bounds === undefined) {
        return err(id, "bad_payload", "harita sınırları iletilmedi");
      }
      const kind = fields["kind"];
      if (
        kind !== 1 && kind !== 2 && kind !== 3 && kind !== 4 &&
        kind !== 5 && kind !== 6 && kind !== 7 && kind !== 8
      ) {
        return err(id, "bad_payload", `hizmet kind dış aralık: ${String(kind)}`);
      }
      const rawCells = fields["cells"];
      if (!Array.isArray(rawCells) || rawCells.length !== 1) {
        const size = Array.isArray(rawCells) ? rawCells.length : "?";
        return err(id, "bad_payload", `hizmet yerleşimi tek hücre gerektirir: ${size}`);
      }
      const cells = validateCells(rawCells, bounds, 1);
      if (cells.ok) {
        return ok({ id, tick, type: "BUILD_SERVICE", payload: { cells: cells.list, kind } });
      }
      return err(id, cells.code, cells.detail);
    }
    case "REMOVE_ROAD": {
      const fields = payloadFields(payload);
      if (fields === null) {
        return err(id, "bad_payload", "payload eksik");
      }
      if (bounds === undefined) {
        return err(id, "bad_payload", "harita sınırları iletilmedi");
      }
      const cells = validateCells(fields["cells"], bounds, bounds.maxRoadCells);
      if (cells.ok) {
        return ok({ id, tick, type: "REMOVE_ROAD", payload: { cells: cells.list } });
      }
      return err(id, cells.code, cells.detail);
    }
    default:
      return err(id, "unknown_command", `bilinmeyen komut: ${String(type)}`);
  }
}

/** Hücre listesi: dizi, boş değil, üst sınır içinde, her hücre haritada, tekrarsız. */
function validateCells(
  cells: unknown,
  bounds: CommandBounds,
  maxCells: number
): { readonly ok: true; readonly list: number[] } | {
  readonly ok: false;
  readonly code: ValidationErr["code"];
  readonly detail: string;
} {
  if (!Array.isArray(cells)) {
    return { ok: false, code: "bad_payload", detail: "hücre listesi dizi değil" };
  }
  if (cells.length === 0) {
    return { ok: false, code: "bad_payload", detail: "hücre listesi boş" };
  }
  if (cells.length > maxCells) {
    return {
      ok: false,
      code: "bad_payload",
      detail: `hücre sayısı üst sınır aşıyor: ${cells.length} > ${bounds.maxRoadCells}`
    };
  }
  const list: number[] = [];
  const seen = new Set<number>();
  for (const raw of cells) {
    if (typeof raw !== "number" || !Number.isInteger(raw) || raw < 0 || raw >= bounds.cellCount) {
      return { ok: false, code: "bad_payload", detail: `hücre dış aralık: ${String(raw)}` };
    }
    if (seen.has(raw)) {
      return { ok: false, code: "bad_payload", detail: `hücre listesi tekrarlı: ${raw}` };
    }
    seen.add(raw);
    list.push(raw);
  }
  return { ok: true, list };
}

function payloadFields(payload: unknown): Record<string, unknown> | null {
  if (typeof payload !== "object" || payload === null) {
    return null;
  }
  return payload as Record<string, unknown>;
}

function ok(command: ValidatedCommand): ValidationOk {
  return { ok: true, command };
}

function err(commandId: string, code: ValidationErr["code"], detail: string): ValidationErr {
  return { ok: false, commandId, code, detail };
}

/**
 * 4-komşu yol cep kontrolü (SYSTEM_SPEC §6: zon yalnız yol-cep hücresinde
 * kurulur; FR-ROAD-005 peşinden no_road_access açıklamasını taşır). width
 * harita kenarıdır; core config'e erişemez, çağıran verir. Yol değeri
 * komut şemasındaki kodlamadır (1 sokak, 2 cadde).
 */
export function cellsRoadFronted(roads: Uint8Array, cells: readonly number[], width: number): boolean {
  for (const cell of cells) {
    const rowIndex = cell % width;
    if (
      (rowIndex > 0 && roads[cell - 1]! !== 0) ||
      (rowIndex < width - 1 && roads[cell + 1]! !== 0) ||
      (cell >= width && roads[cell - width]! !== 0) ||
      (cell < roads.length - width && roads[cell + width]! !== 0)
    ) {
      continue;
    }
    return false;
  }
  return true;
}
