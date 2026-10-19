/**
 * Gün/gece ışıklandırması (FR-CAM-001, DESIGN_LANGUAGE kalite stratejisi).
 * Tek Güneş + 2048 gölge haritası; gece düşük yoğunluk. Gölge maliyeti
 * ölçümü dev HUD üzerinden M2 çıkışında raporlanır (TESTING §7).
 */

import { AmbientLight, Color, DirectionalLight, HemisphereLight, MathUtils, Vector3 } from "three";

export interface LightingRig {
  readonly hemi: HemisphereLight;
  readonly ambient: AmbientLight;
  readonly sun: DirectionalLight;
  /** f: 0..1 gün düşeks; dönen değer 0..1 gün parlaması (gökyüzü rengi için). */
  updateForDayFraction(fraction: number): number;
  dispose(): void;
}

const SUN_COLOR_DAWN = new Color(0xffb46b);
const SUN_COLOR_NOON = new Color(0xfff4e0);
const HEMI_SKY_NIGHT = new Color(0x34445f);
const HEMI_SKY_DAY = new Color(0xbcd8ff);
const HEMI_GROUND = new Color(0x746b58);

export function createLighting(tiles: number): LightingRig {
  const hemi = new HemisphereLight(HEMI_SKY_DAY, HEMI_GROUND, 0.95);
  const ambient = new AmbientLight(new Color(0x555363), 0.78);

  const sun = new DirectionalLight(0xfff4e0, 2.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const extent = tiles * 1.35;
  sun.shadow.camera.left = -extent;
  sun.shadow.camera.right = extent;
  sun.shadow.camera.top = extent;
  sun.shadow.camera.bottom = -extent;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = tiles * 6;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  sun.shadow.camera.updateProjectionMatrix();

  const sunDirection = new Vector3();
  const sunColor = new Color();

  return {
    hemi,
    ambient,
    sun,
    updateForDayFraction(fraction: number): number {
      const angle = (fraction - 0.25) * Math.PI * 2;
      const elevation = Math.sin(angle);
      sunDirection.set(Math.cos(angle), Math.max(elevation, 0.12), 0.45);
      sunDirection.normalize();
      sun.position.copy(sunDirection).multiplyScalar(tiles * 4);

      const daylight = MathUtils.smoothstep(elevation, -0.08, 0.35);
      sun.intensity = 0.12 + 2.1 * daylight;
      sunColor.copy(SUN_COLOR_DAWN).lerp(SUN_COLOR_NOON, MathUtils.clamp(daylight * 1.4, 0, 1));
      sun.color.copy(sunColor);

      hemi.color.copy(HEMI_SKY_NIGHT).lerp(HEMI_SKY_DAY, daylight);
      hemi.intensity = 0.95 + 0.35 * daylight;
      ambient.intensity = 0.78 + 0.12 * daylight;
      return daylight;
    },
    dispose(): void {
      sun.dispose();
      hemi.dispose();
      ambient.dispose();
    }
  };
}
