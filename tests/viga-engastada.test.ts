import { Node } from "../src/node.ts";
import { Element } from "../src/element.ts";
import { System } from "../src/system.ts";

const expectVectorClose = (received: number[], expected: number[], digits = 10): void => {
  expect(received).toHaveLength(expected.length);
  expected.forEach((value, index) => {
    expect(received[index]).toBeCloseTo(value, digits);
  });
};

describe("viga engastada", () => {
  beforeEach(() => {
    Node.resetDofCounter();
  });

  it.each([
    { L: 300, q: 0.1, E: 21000, A: 100, I: 8000 },
    { L: 240, q: 0.06, E: 19000, A: 95, I: 7500 },
  ])("carga distribuída uniforme (L=$L, q=$q)", ({ L, q, E, A, I }) => {
    const n1 = new Node({ x: 0, y: 0 }, "A", {}, { ux: 0, uy: 0, rz: 0 });
    const n2 = new Node({ x: L, y: 0 }, "B", {}, {});

    const system = new System([new Element(n1, n2, E, A, I, q)]);

    const fy = (q * L) / 2;
    const mz = (q * L * L) / 12;

    expectVectorClose(system.F, [0, fy, mz, 0, fy, -mz]);
    expect(system.F[1] + system.F[4]).toBeCloseTo(q * L, 10);
  });

  it.each([
    { L: 250, E: 20000, A: 90, I: 7000, actions: { fy: -25, mz: 40 }, expected: [0, 0, 0, 0, -25, 40] },
    { L: 280, E: 21500, A: 110, I: 9000, actions: { fx: 8, fy: -12, mz: -5 }, expected: [0, 0, 0, 8, -12, -5] },
  ])("carga pontual no nó livre entra no vetor global", ({ L, E, A, I, actions, expected }) => {
    const n1 = new Node({ x: 0, y: 0 }, "A", {}, { ux: 0, uy: 0, rz: 0 });
    const n2 = new Node({ x: L, y: 0 }, "B", actions, {});

    const system = new System([new Element(n1, n2, E, A, I, 0)]);
    expect(system.F).toEqual(expected);
  });

  it.each([
    { L: 400, E: 20000, A: 100, I: 6000 },
    { L: 360, E: 26000, A: 140, I: 7500 },
  ])("termos de rigidez seguem formulações analíticas (E=$E, A=$A)", ({ L, E, A, I }) => {
    const n1 = new Node({ x: 0, y: 0 }, "A", {}, { ux: 0, uy: 0, rz: 0 });
    const n2 = new Node({ x: L, y: 0 }, "B", {}, {});
    const system = new System([new Element(n1, n2, E, A, I, 0)]);

    expect(system.K[0][0]).toBeCloseTo((E * A) / L, 10);
    expect(system.K[1][1]).toBeCloseTo((12 * E * I) / (L ** 3), 10);
  });
});
