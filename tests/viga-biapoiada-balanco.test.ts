import { Node } from "../src/node.ts";
import { Element } from "../src/element.ts";
import { System } from "../src/system.ts";

const expectVectorClose = (received: number[], expected: number[], digits = 10): void => {
  expect(received).toHaveLength(expected.length);
  expected.forEach((value, index) => {
    expect(received[index]).toBeCloseTo(value, digits);
  });
};

describe("viga biapoiada em balanço", () => {
  beforeEach(() => {
    Node.resetDofCounter();
  });

  it.each([
    { L1: 300, L2: 150, q1: 0.1, q2: 0.06, E: 21000, A: 100, I: 8000 },
    { L1: 260, L2: 140, q1: 0.07, q2: 0.04, E: 19500, A: 95, I: 7600 },
  ])("cargas distribuídas em cada trecho (q1=$q1, q2=$q2)", ({ L1, L2, q1, q2, E, A, I }) => {
    const n1 = new Node({ x: 0, y: 0 }, "A", {}, { ux: 0, uy: 0 });
    const n2 = new Node({ x: L1, y: 0 }, "B", {}, { uy: 0 });
    const n3 = new Node({ x: L1 + L2, y: 0 }, "C", {}, {});

    const el1 = new Element(n1, n2, E, A, I, q1);
    const el2 = new Element(n2, n3, E, A, I, q2);
    const system = new System([el1, el2]);

    const expected = [
      0,
      (q1 * L1) / 2,
      (q1 * L1 * L1) / 12,
      0,
      (q1 * L1) / 2 + (q2 * L2) / 2,
      (-q1 * L1 * L1) / 12 + (q2 * L2 * L2) / 12,
      0,
      (q2 * L2) / 2,
      (-q2 * L2 * L2) / 12,
    ];

    expectVectorClose(system.F, expected);
    expect(system.F[1] + system.F[4] + system.F[7]).toBeCloseTo(q1 * L1 + q2 * L2, 10);
  });

  it.each([
    { L1: 280, L2: 120, E: 20500, A: 95, I: 7600, fy: -12, mz: 3 },
    { L1: 300, L2: 100, E: 22000, A: 120, I: 8200, fy: -8, mz: -2 },
  ])("carga pontual na extremidade em balanço (fy=$fy, mz=$mz)", ({ L1, L2, E, A, I, fy, mz }) => {
    const n1 = new Node({ x: 0, y: 0 }, "A", {}, { ux: 0, uy: 0 });
    const n2 = new Node({ x: L1, y: 0 }, "B", {}, { uy: 0 });
    const n3 = new Node({ x: L1 + L2, y: 0 }, "C", { fy, mz }, {});

    const el1 = new Element(n1, n2, E, A, I, 0);
    const el2 = new Element(n2, n3, E, A, I, 0);
    const system = new System([el1, el2]);

    expect(system.F).toEqual([0, 0, 0, 0, 0, 0, 0, fy, mz]);
  });

  it.each([
    { L1: 300, L2: 150, I: 8200, baseE2: 21000, baseA2: 100, changedE2: 26000, changedA2: 150 },
    { L1: 260, L2: 130, I: 7600, baseE2: 20000, baseA2: 90, changedE2: 24000, changedA2: 130 },
  ])("aumentar E e A no trecho em balanço aumenta rigidez local", ({ L1, L2, I, baseE2, baseA2, changedE2, changedA2 }) => {
    const buildSystem = (E2: number, A2: number): System => {
      Node.resetDofCounter();

      const n1 = new Node({ x: 0, y: 0 }, "A", {}, { ux: 0, uy: 0 });
      const n2 = new Node({ x: L1, y: 0 }, "B", {}, { uy: 0 });
      const n3 = new Node({ x: L1 + L2, y: 0 }, "C", {}, {});

      const el1 = new Element(n1, n2, 21000, 100, I, 0);
      const el2 = new Element(n2, n3, E2, A2, I, 0);

      return new System([el1, el2]);
    };

    const base = buildSystem(baseE2, baseA2);
    const changed = buildSystem(changedE2, changedA2);

    expect(changed.K[6][6]).toBeGreaterThan(base.K[6][6]);
    expect(changed.K[7][7]).toBeGreaterThan(base.K[7][7]);
  });
});
