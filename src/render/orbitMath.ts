/**
 * Orbit kamera matematiği (FR-CAM-001) — saf, three.js bağımsız, testli.
 * kamera pozisyonu: target + (sinφ·sinθ, cosφ, sinφ·cosθ) · mesafe.
 * İleri yönü (kamera-uyğun manevra): (sinθ, 0, cosθ); sağ: (cosθ, 0, −sinθ).
 */

export interface OrbitView {
  theta: number;
  phi: number;
  distance: number;
  readonly target: { x: number; y: number; z: number };
}

export interface OrbitLimits {
  readonly minPhi: number;
  readonly maxPhi: number;
  readonly minDistance: number;
  readonly maxDistance: number;
}

export const DEFAULT_ORBIT_LIMITS: OrbitLimits = {
  minPhi: 0.18,
  maxPhi: 1.45,
  minDistance: 12,
  maxDistance: 240
};

export function makeOrbitView(
  target: { x: number; y: number; z: number },
  theta = -Math.PI / 4,
  phi = 0.85,
  distance = 36
): OrbitView {
  return { theta, phi, distance, target: { ...target } };
}

export function rotateOrbit(
  view: OrbitView,
  dTheta: number,
  dPhi: number,
  limits: OrbitLimits = DEFAULT_ORBIT_LIMITS
): OrbitView {
  return {
    ...view,
    theta: view.theta + dTheta,
    phi: clamp(view.phi + dPhi, limits.minPhi, limits.maxPhi)
  };
}

export function zoomOrbit(view: OrbitView, scale: number, limits: OrbitLimits = DEFAULT_ORBIT_LIMITS): OrbitView {
  return {
    ...view,
    distance: clamp(view.distance * scale, limits.minDistance, limits.maxDistance)
  };
}

export function panOrbit(view: OrbitView, forwardScale: number, rightScale: number): OrbitView {
  const sinT = Math.sin(view.theta);
  const cosT = Math.cos(view.theta);
  return {
    ...view,
    target: {
      x: view.target.x + cosT * rightScale + sinT * forwardScale,
      y: view.target.y,
      z: view.target.z - sinT * rightScale + cosT * forwardScale
    }
  };
}

export function computeEye(view: OrbitView): { x: number; y: number; z: number } {
  const sinPhi = Math.sin(view.phi);
  return {
    x: view.target.x + view.distance * sinPhi * Math.sin(view.theta),
    y: view.target.y + view.distance * Math.cos(view.phi),
    z: view.target.z + view.distance * sinPhi * Math.cos(view.theta)
  };
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}
