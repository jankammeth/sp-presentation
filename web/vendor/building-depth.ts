export type Point3 = number[];
export type ScenePrimitive = {
  points: Point3[];
  /** Polygons have a plane normal; line segments do not. */
  normal?: Point3;
  attributes: string;
  opaque?: boolean;
  part?: string;
};
type Plane = {normal: Point3; offset: number};
export type DepthTree = {
  plane: Plane | null;
  coplanar: ScenePrimitive[];
  front: DepthTree | null;
  back: DepthTree | null;
};
const epsilon = 1e-8;
const dot = (a: Point3, b: Point3) => a.reduce((sum, v, i) => sum + v * b[i], 0);

/** Split at a real 3D plane, retaining each fragment's material and winding. */
export function partition(primitive: ScenePrimitive, plane: Plane) {
  const distances = primitive.points.map(p => dot(p, plane.normal) - plane.offset);
  const hasFront = distances.some(d => d > epsilon), hasBack = distances.some(d => d < -epsilon);
  if (!hasFront && !hasBack) return {coplanar: primitive};
  if (!hasBack) return {front: primitive};
  if (!hasFront) return {back: primitive};
  const front: Point3[] = [], back: Point3[] = [];
  const count = primitive.points.length;
  for (let i = 0; i < count; i++) {
    const p = primitive.points[i], d = distances[i];
    if (d >= -epsilon) front.push(p);
    if (d <= epsilon) back.push(p);
    if (!primitive.normal && i === count - 1) break;
    const j = (i + 1) % count, next = distances[j];
    if ((d > epsilon && next < -epsilon) || (d < -epsilon && next > epsilon)) {
      const t = d / (d - next);
      const intersection = p.map((v, axis) => v + t * (primitive.points[j][axis] - v));
      front.push(intersection); back.push(intersection);
    }
  }
  return {front: {...primitive, points: front}, back: {...primitive, points: back}};
}

/** Static architecture is partitioned once. Surface details stay on their wall plane. */
export function buildDepthTree(primitives: ScenePrimitive[]): DepthTree | null {
  if (!primitives.length) return null;
  const splitter = primitives.find(p => p.normal);
  if (!splitter) return {plane: null, coplanar: primitives, front: null, back: null};
  const plane = {normal: splitter.normal!, offset: dot(splitter.points[0], splitter.normal!)};
  const coplanar: ScenePrimitive[] = [], front: ScenePrimitive[] = [], back: ScenePrimitive[] = [];
  for (const primitive of primitives) {
    const pieces = partition(primitive, plane);
    if (pieces.coplanar) coplanar.push(pieces.coplanar);
    if (pieces.front) front.push(pieces.front);
    if (pieces.back) back.push(pieces.back);
  }
  return {plane, coplanar, front: buildDepthTree(front), back: buildDepthTree(back)};
}

/** Exact painter order: far half-space, splitting plane, then near half-space. */
export function depthOrderedScene(tree: DepthTree | null, moving: ScenePrimitive[], direction: Point3): ScenePrimitive[] {
  const ordered: ScenePrimitive[] = [];
  const visit = (node: DepthTree | null, extras: ScenePrimitive[]) => {
    if (!node?.plane) {
      const items = [...(node?.coplanar ?? []), ...extras];
      const extraTree = buildDepthTree(items);
      if (extraTree?.plane) visit(extraTree, []);
      else ordered.push(...items);
      return;
    }
    const coplanar: ScenePrimitive[] = [], front: ScenePrimitive[] = [], back: ScenePrimitive[] = [];
    for (const primitive of extras) {
      const pieces = partition(primitive, node.plane);
      if (pieces.coplanar) coplanar.push(pieces.coplanar);
      if (pieces.front) front.push(pieces.front);
      if (pieces.back) back.push(pieces.back);
    }
    const fromFront = dot(direction, node.plane.normal) >= 0;
    visit(fromFront ? node.back : node.front, fromFront ? back : front);
    for (const primitive of [...node.coplanar, ...coplanar]) {
      if (!primitive.normal || dot(primitive.normal, direction) > epsilon) ordered.push(primitive);
    }
    visit(fromFront ? node.front : node.back, fromFront ? front : back);
  };
  visit(tree, moving);
  return ordered;
}
