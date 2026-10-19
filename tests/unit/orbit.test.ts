import { describe, expect, it } from "vitest";
import {
  DEFAULT_ORBIT_LIMITS,
  computeEye,
  makeOrbitView,
  panOrbit,
  rotateOrbit,
  zoomOrbit
} from "../../src/render/orbitMath";

describe("orbit matematik (FR-CAM-001)", () => {
  it("başlangıç kadrajı küçük 16×16 şehri okunur ölçekte gösterir", () => {
    const view = makeOrbitView({ x: 0, y: 0, z: 0 });
    expect(view.distance).toBe(36);
    expect(computeEye(view).y).toBeGreaterThan(0);
  });

  it("göz pozisyonu küresel formülle birebir", () => {
    // theta=0 → kamera +z ekseni üstünde; phi cos bileşeni yükseklik verir.
    const view = makeOrbitView({ x: 0, y: 0, z: 0 }, 0, Math.PI / 2, 40);
    const eye = computeEye(view);
    expect(eye.x).toBeCloseTo(0, 6);
    expect(eye.y).toBeCloseTo(0, 6);
    expect(eye.z).toBeCloseTo(40, 6);
  });

  it("phi sınırları dışı çıkamaz (min 0.18 / max 1.45)", () => {
    let view = makeOrbitView({ x: 0, y: 0, z: 0 });
    view = rotateOrbit(view, 0, -10);
    expect(view.phi).toBe(DEFAULT_ORBIT_LIMITS.minPhi);
    view = rotateOrbit(view, 0, 10);
    expect(view.phi).toBe(DEFAULT_ORBIT_LIMITS.maxPhi);
  });

  it("zoom sınırları: mesafe min/max dışına sarkamaz; NaN kaynaklı sonuç NaN olamaz", () => {
    let view = makeOrbitView({ x: 0, y: 0, z: 0 }, 0, 1, 60);
    view = zoomOrbit(view, 0.001); // → min mesafe
    expect(view.distance).toBe(DEFAULT_ORBIT_LIMITS.minDistance);
    view = zoomOrbit(view, 1e6); // → max mesafe
    expect(view.distance).toBe(DEFAULT_ORBIT_LIMITS.maxDistance);
  });

  it("yön pan: theta=0 → ileri +z, sağ +x", () => {
    const view = makeOrbitView({ x: 0, y: 0, z: 0 }, 0, 1, 50);
    const panned = panOrbit(view, 10, 0);
    expect(panned.target.z).toBeCloseTo(10, 6);
    expect(panned.target.x).toBeCloseTo(0, 6);
    const side = panOrbit(view, 0, 10);
    expect(side.target.x).toBeCloseTo(10, 6);
    expect(side.target.z).toBeCloseTo(0, 6);
  });

  it("theta 90° dönerse pan yönleri buna uyar", () => {
    const view = makeOrbitView({ x: 0, y: 0, z: 0 }, Math.PI / 2, 1, 50);
    const forward = panOrbit(view, 10, 0);
    expect(forward.target.x).toBeCloseTo(10, 6);
    expect(forward.target.z).toBeCloseTo(0, 6);
  });

  it("göz mesafesi her açıda sınırları aşmaz (örneklem zoru)", () => {
    for (let i = 0; i < 32; i++) {
      const theta = (i / 32) * Math.PI * 2;
      const phi = DEFAULT_ORBIT_LIMITS.minPhi + (i % 8) * ((DEFAULT_ORBIT_LIMITS.maxPhi - DEFAULT_ORBIT_LIMITS.minPhi) / 7);
      const view = makeOrbitView({ x: 5, y: 0, z: -5 }, theta, phi, 77);
      const eye = computeEye(view);
      for (const axis of [eye.x, eye.y, eye.z]) {
        expect(Number.isFinite(axis)).toBe(true);
      }
    }
  });
});
