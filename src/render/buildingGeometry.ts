import { BufferGeometry, Color, Float32BufferAttribute } from "three";
import { ZONE_CD, ZONE_CY, ZONE_I, ZONE_O, ZONE_RD, ZONE_RY, type ZoneKind } from "../sim-api/commands";

interface GeometryInput {
  readonly kind: ZoneKind;
  readonly width: number;
  readonly height: number;
  readonly state: number;
  readonly level: number;
}

const FACADE_COLORS: Readonly<Record<ZoneKind, number>> = {
  [ZONE_RD]: 0xc79b71,
  [ZONE_RY]: 0x9daeb2,
  [ZONE_CD]: 0xd18d5b,
  [ZONE_CY]: 0xb8794e,
  [ZONE_I]: 0x8f9a83,
  [ZONE_O]: 0x8ba8b4
};
const WINDOW_COLOR = 0x293e4e;
const CONSTRUCTION_COLOR = 0xb97945;
const ABANDONED_COLOR = 0x62666c;

/** Özgün düşük poligon bina kütlesi; cephe ve çatı yüzleri tek geometride birleşir. */
export function createBuildingGeometry(input: GeometryInput): BufferGeometry {
  const builder = new GeometryBuilder();
  const width = input.width;
  const depth = input.width * (input.kind === ZONE_I ? 0.78 : 0.88);
  const roofed = input.kind === ZONE_RD || input.kind === ZONE_CD || input.kind === ZONE_I;
  const roofHeight = input.kind === ZONE_I ? Math.min(0.28, input.height * 0.18) : roofed ? Math.min(0.32, input.height * 0.24) : 0;
  const bodyHeight = Math.max(0.2, input.height - roofHeight);
  const facade = input.state === 2 ? ABANDONED_COLOR : input.state === 0 ? CONSTRUCTION_COLOR : FACADE_COLORS[input.kind] ?? 0x888888;

  builder.box(0, bodyHeight / 2, 0, width, bodyHeight, depth, facade);
  addWindows(builder, input, width, depth, bodyHeight);
  if (roofHeight > 0) builder.gable(0, bodyHeight, 0, width * 1.06, depth * 1.04, roofHeight, roofColor(facade));
  if (input.kind === ZONE_CD) builder.box(0, bodyHeight * 0.42, -depth * 0.54, width * 1.08, 0.08, 0.13, 0xd5aa68);
  if (input.kind === ZONE_O && input.level > 1) {
    builder.box(width * 0.22, bodyHeight + 0.08, 0, width * 0.36, 0.16, depth * 0.45, 0x718c98);
  }
  if (input.kind === ZONE_I) {
    builder.box(width * 0.29, bodyHeight + roofHeight * 0.22, depth * 0.23, width * 0.12, roofHeight * 0.5, width * 0.12, 0x986b50);
  }
  if (input.state === 0) addScaffold(builder, width, depth, input.height);
  return builder.finish();
}

function addWindows(builder: GeometryBuilder, input: GeometryInput, width: number, depth: number, bodyHeight: number): void {
  if (input.state === 0 || bodyHeight < 0.28) return;
  const floors = Math.min(9, Math.max(1, Math.floor(bodyHeight / 0.32)));
  const columns = Math.max(1, Math.floor(width / 0.3));
  const paneWidth = Math.min(0.12, width / (columns * 2.7));
  const paneHeight = Math.min(0.14, bodyHeight / (floors * 2.6));
  const sideColumns = Math.max(1, Math.floor(depth / 0.3));
  for (let floor = 0; floor < floors; floor++) {
    const y = (floor + 0.65) * bodyHeight / floors;
    for (let column = 0; column < columns; column++) {
      const x = ((column + 1) / (columns + 1) - 0.5) * width * 0.86;
      builder.box(x, y, -depth / 2 - 0.008, paneWidth, paneHeight, 0.018, windowColor(input));
      builder.box(x, y, depth / 2 + 0.008, paneWidth, paneHeight, 0.018, windowColor(input));
    }
    for (let column = 0; column < sideColumns; column++) {
      const z = ((column + 1) / (sideColumns + 1) - 0.5) * depth * 0.82;
      builder.box(-width / 2 - 0.008, y, z, 0.018, paneHeight, paneWidth, windowColor(input));
      builder.box(width / 2 + 0.008, y, z, 0.018, paneHeight, paneWidth, windowColor(input));
    }
  }
}

function windowColor(input: GeometryInput): number {
  return input.state === 2 ? 0x393c40 : input.kind === ZONE_O ? 0xb6c9c2 : WINDOW_COLOR;
}

function roofColor(facade: number): number {
  const color = new Color(facade).multiplyScalar(0.72);
  return color.getHex();
}

function addScaffold(builder: GeometryBuilder, width: number, depth: number, height: number): void {
  const frame = 0.035;
  for (const x of [-width / 2, width / 2]) {
    for (const z of [-depth / 2, depth / 2]) builder.box(x, height / 2, z, frame, height, frame, 0xdec08b);
  }
  for (const y of [height * 0.34, height * 0.68]) {
    builder.box(0, y, -depth / 2, width * 1.08, frame, frame, 0xdec08b);
    builder.box(0, y, depth / 2, width * 1.08, frame, frame, 0xdec08b);
  }
}

type Point = readonly [number, number, number];

class GeometryBuilder {
  private readonly positions: number[] = [];
  private readonly colors: number[] = [];
  private readonly indices: number[] = [];

  box(x: number, y: number, z: number, width: number, height: number, depth: number, color: number): void {
    const x0 = x - width / 2;
    const x1 = x + width / 2;
    const y0 = y - height / 2;
    const y1 = y + height / 2;
    const z0 = z - depth / 2;
    const z1 = z + depth / 2;
    this.quad([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], color);
    this.quad([[x1, y0, z1], [x0, y0, z1], [x0, y1, z1], [x1, y1, z1]], color);
    this.quad([[x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1]], shade(color, 0.82));
    this.quad([[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], shade(color, 0.9));
    this.quad([[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], shade(color, 1.16));
    this.quad([[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0]], shade(color, 0.72));
  }

  gable(x: number, y: number, z: number, width: number, depth: number, height: number, color: number): void {
    const x0 = x - width / 2;
    const x1 = x + width / 2;
    const z0 = z - depth / 2;
    const z1 = z + depth / 2;
    this.quad([[x0, y, z0], [x1, y, z0], [x, y + height, z0]], shade(color, 0.92));
    this.quad([[x1, y, z1], [x0, y, z1], [x, y + height, z1]], shade(color, 0.82));
    this.quad([[x0, y, z0], [x, y + height, z0], [x, y + height, z1], [x0, y, z1]], color);
    this.quad([[x, y + height, z0], [x1, y, z0], [x1, y, z1], [x, y + height, z1]], shade(color, 0.88));
  }

  finish(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute("color", new Float32BufferAttribute(this.colors, 3));
    geometry.setIndex(this.indices);
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return geometry;
  }

  private quad(points: readonly Point[], colorValue: number): void {
    const color = new Color(colorValue);
    const first = this.positions.length / 3;
    for (const point of points) {
      this.positions.push(...point);
      this.colors.push(color.r, color.g, color.b);
    }
    for (let index = 1; index < points.length - 1; index++) this.indices.push(first, first + index + 1, first + index);
  }
}

function shade(color: number, factor: number): number {
  return new Color(color).multiplyScalar(factor).getHex();
}
