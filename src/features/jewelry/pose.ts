import type { PiecePose } from "./types";

type Turn = PiecePose["rotation"];
type Matrix = number[][];

const times = (a: Matrix, b: Matrix): Matrix => a.map((row) => [0, 1, 2].map((j) => row.reduce((sum, value, k) => sum + value * b[k][j], 0)));

function about(axis: 0 | 1 | 2, angle: number): Matrix {
  const [u, v] = [(axis + 1) % 3, (axis + 2) % 3];
  const matrix: Matrix = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  matrix[u][u] = matrix[v][v] = Math.cos(angle);
  matrix[v][u] = Math.sin(angle);
  matrix[u][v] = -matrix[v][u];
  return matrix;
}

/** Углы Эйлера XYZ, как у THREE.Euler. */
const euler = (m: Matrix): Turn => [Math.atan2(-m[1][2], m[2][2]), Math.asin(Math.max(-1, Math.min(1, m[0][2]))), Math.atan2(-m[0][1], m[0][0])];

/** Все кольца стоят одинаково: верх к зрителю сверху, отверстие видно на три четверти. */
const RING = times(about(0, 0.7), about(1, -0.6));

/**
 * Кольцо в общем ракурсе. up — как модель лежит в файле: "y", если верх кольца смотрит по Y, "z", если по Z.
 * back показывает кольцо с другой стороны, spin доворачивает его вокруг пальца, в градусах.
 */
export function ring(up: "y" | "z", { back = false, spin = 0 } = {}): Turn {
  const axis = up === "y" ? 2 : 1;
  let stand = up === "y" ? RING : times(RING, about(0, -Math.PI / 2));
  if (back) stand = times(stand, about(up === "y" ? 1 : 2, Math.PI));
  return euler(times(stand, about(axis, (spin * Math.PI) / 180)));
}

/** Все серьги висят парой, лицом к зрителю с небольшим поворотом. */
export const EARRINGS: Turn = [0.14, -0.35, 0];
