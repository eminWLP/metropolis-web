/**
 * Sahne kurulumu (ARCHITECTURE §7): WebGL2 render, sRGB + ACESFilmic
 * renk yönetimi, gökyüzü/sis güncellemesi ve boyut değişimi de yeniden ölç.
 * Post zinciri (FXAA/SSAO/bloom) M3'te ölçümle değerlendirilir.
 */

import { ACESFilmicToneMapping, Color, Fog, PerspectiveCamera, Scene, SRGBColorSpace, WebGLRenderer } from "three";

const NIGHT_COLOR = new Color(0x0b1026);
const DAWN_COLOR = new Color(0xd8a26a);
const DAY_COLOR = new Color(0x9ec9ee);
const DAWN_END = 0.35;

export interface Stage {
  readonly renderer: WebGLRenderer;
  readonly scene: Scene;
  readonly camera: PerspectiveCamera;
  /** 0..1 gün parlamasına göre gökyüzü + sis rengi. */
  setSkyFor(daylight: number): void;
  resize(): void;
  dispose(): void;
}

export function createStage(container: HTMLElement, tiles: number): Stage {
  const renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  container.appendChild(renderer.domElement);

  const skyColor = new Color(0x0b1026);
  const scene = new Scene();
  scene.background = skyColor;
  scene.fog = new Fog(skyColor.getHex(), tiles * 2.2, tiles * 7.5);

  const camera = new PerspectiveCamera(52, 1, 0.5, tiles * 9);

  return {
    renderer,
    scene,
    camera,
    setSkyFor(daylight: number): void {
      if (daylight < DAWN_END) {
        skyColor.copy(NIGHT_COLOR).lerp(DAWN_COLOR, daylight / DAWN_END);
      } else {
        skyColor.copy(DAWN_COLOR).lerp(DAY_COLOR, (daylight - DAWN_END) / (1 - DAWN_END));
      }
      if (scene.fog instanceof Fog) {
        scene.fog.color.copy(skyColor);
      }
    },
    resize(): void {
      const width = container.clientWidth;
      const height = container.clientHeight;
      renderer.setSize(width, height, false);
      camera.aspect = width / Math.max(height, 1);
      camera.updateProjectionMatrix();
    },
    dispose(): void {
      renderer.dispose();
      renderer.domElement.remove();
    }
  };
}
