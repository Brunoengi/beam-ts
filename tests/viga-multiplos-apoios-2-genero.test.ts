import { Node } from "../src/node.ts";
import { Element } from "../src/element.ts";
import { System } from "../src/system.ts";

const expectVectorClose = (received: number[], expected: number[], digits = 10): void => {
  expect(received).toHaveLength(expected.length);
  expected.forEach((value, index) => {
    expect(received[index]).toBeCloseTo(value, digits);
  });
};

describe("vigas com 3 ou mais apoios de 2º gênero", () => {
  beforeEach(() => {
    Node.resetDofCounter();
  });

  it.each([
    { L1: 300, L2: 250, q: 0.08, E: 21000, A: 100, I: 8000 },
    { L1: 240, L2: 320, q: 0.05, E: 19500, A: 90, I: 7600 },
  ])(
    "viga contínua com 3 apoios (q uniforme): L1=$L1, L2=$L2",
    ({ L1, L2, q, E, A, I }) => {
      const n1 = new Node({ x: 0, y: 0 }, "A", {}, { ux: 0, uy: 0 });
      const n2 = new Node({ x: L1, y: 0 }, "B", {}, { uy: 0 });
      const n3 = new Node({ x: L1 + L2, y: 0 }, "C", {}, { uy: 0 });

      const el1 = new Element(n1, n2, E, A, I, q);
      const el2 = new Element(n2, n3, E, A, I, q);
      const system = new System([el1, el2]);

      const expected = [
        0,
        (q * L1) / 2,
        (q * L1 * L1) / 12,
        0,
        (q * L1) / 2 + (q * L2) / 2,
        (-q * L1 * L1) / 12 + (q * L2 * L2) / 12,
        0,
        (q * L2) / 2,
        (-q * L2 * L2) / 12,
      ];

      expect(system.K).toHaveLength(9);
      expectVectorClose(system.F, expected);

      expect(system.prescribedDofs.size).toBe(4);
      expect(system.prescribedDofs.get(0)).toBe(0);
      expect(system.prescribedDofs.get(1)).toBe(0);
      expect(system.prescribedDofs.get(4)).toBe(0);
      expect(system.prescribedDofs.get(7)).toBe(0);

      expect(system.F[1] + system.F[4] + system.F[7]).toBeCloseTo(q * (L1 + L2), 10);
    }
  );

  it("viga contínua com 4 apoios: combina q por trecho e carga pontual no apoio interno", () => {
    const L1 = 200;
    const L2 = 220;
    const L3 = 180;
    const q1 = 0.06;
    const q2 = 0.04;
    const q3 = 0.08;
    const E = 21000;
    const A = 110;
    const I = 9000;

    const n1 = new Node({ x: 0, y: 0 }, "A", {}, { ux: 0, uy: 0 });
    const n2 = new Node({ x: L1, y: 0 }, "B", { fx: 6 }, { uy: 0 });
    const n3 = new Node({ x: L1 + L2, y: 0 }, "C", { fy: -15, mz: 4 }, { uy: 0 });
    const n4 = new Node({ x: L1 + L2 + L3, y: 0 }, "D", {}, { uy: 0 });

    const el1 = new Element(n1, n2, E, A, I, q1);
    const el2 = new Element(n2, n3, E, A, I, q2);
    const el3 = new Element(n3, n4, E, A, I, q3);
    const system = new System([el1, el2, el3]);

    const expected = [
      0,
      (q1 * L1) / 2,
      (q1 * L1 * L1) / 12,
      6,
      (q1 * L1) / 2 + (q2 * L2) / 2,
      (-q1 * L1 * L1) / 12 + (q2 * L2 * L2) / 12,
      0,
      -15 + (q2 * L2) / 2 + (q3 * L3) / 2,
      4 + (-q2 * L2 * L2) / 12 + (q3 * L3 * L3) / 12,
      0,
      (q3 * L3) / 2,
      (-q3 * L3 * L3) / 12,
    ];

    expect(system.K).toHaveLength(12);
    expectVectorClose(system.F, expected);

    expect(system.prescribedDofs.size).toBe(5);
    expect(system.prescribedDofs.get(0)).toBe(0);
    expect(system.prescribedDofs.get(1)).toBe(0);
    expect(system.prescribedDofs.get(4)).toBe(0);
    expect(system.prescribedDofs.get(7)).toBe(0);
    expect(system.prescribedDofs.get(10)).toBe(0);

    const totalDistributed = q1 * L1 + q2 * L2 + q3 * L3;
    expect(system.F[1] + system.F[4] + system.F[7] + system.F[10]).toBeCloseTo(totalDistributed - 15, 10);
  });

  it.each([
    { L1: 240, L2: 210, L3: 160, q1: 0.06, q2: 0.04, q3: 0.08, E: 21000, A: 100, I: 8200 },
    { L1: 280, L2: 180, L3: 140, q1: 0.05, q2: 0.07, q3: 0.03, E: 19500, A: 95, I: 7600 },
  ])(
    "viga contínua com 3 apoios e região em balanço (L1=$L1, L2=$L2, L3=$L3)",
    ({ L1, L2, L3, q1, q2, q3, E, A, I }) => {
      const n1 = new Node({ x: 0, y: 0 }, "A", {}, { ux: 0, uy: 0 });
      const n2 = new Node({ x: L1, y: 0 }, "B", {}, { uy: 0 });
      const n3 = new Node({ x: L1 + L2, y: 0 }, "C", {}, { uy: 0 });
      const n4 = new Node({ x: L1 + L2 + L3, y: 0 }, "D", {}, {});

      const el1 = new Element(n1, n2, E, A, I, q1);
      const el2 = new Element(n2, n3, E, A, I, q2);
      const el3 = new Element(n3, n4, E, A, I, q3);
      const system = new System([el1, el2, el3]);

      const expected = [
        0,
        (q1 * L1) / 2,
        (q1 * L1 * L1) / 12,
        0,
        (q1 * L1) / 2 + (q2 * L2) / 2,
        (-q1 * L1 * L1) / 12 + (q2 * L2 * L2) / 12,
        0,
        (q2 * L2) / 2 + (q3 * L3) / 2,
        (-q2 * L2 * L2) / 12 + (q3 * L3 * L3) / 12,
        0,
        (q3 * L3) / 2,
        (-q3 * L3 * L3) / 12,
      ];

      expect(system.K).toHaveLength(12);
      expectVectorClose(system.F, expected);

      expect(system.prescribedDofs.size).toBe(4);
      expect(system.prescribedDofs.get(0)).toBe(0);
      expect(system.prescribedDofs.get(1)).toBe(0);
      expect(system.prescribedDofs.get(4)).toBe(0);
      expect(system.prescribedDofs.get(7)).toBe(0);

      const totalDistributed = q1 * L1 + q2 * L2 + q3 * L3;
      expect(system.F[1] + system.F[4] + system.F[7] + system.F[10]).toBeCloseTo(totalDistributed, 10);
    }
  );

  it.each([
    { L1: 260, L2: 220, L3: 150, E: 20500, A: 98, I: 7800, fy: -10, mz: 3 },
    { L1: 300, L2: 200, L3: 120, E: 21500, A: 115, I: 8600, fy: -16, mz: -4 },
  ])(
    "viga contínua com 3 apoios e balanço com carga pontual na ponta (fy=$fy, mz=$mz)",
    ({ L1, L2, L3, E, A, I, fy, mz }) => {
      const n1 = new Node({ x: 0, y: 0 }, "A", {}, { ux: 0, uy: 0 });
      const n2 = new Node({ x: L1, y: 0 }, "B", {}, { uy: 0 });
      const n3 = new Node({ x: L1 + L2, y: 0 }, "C", {}, { uy: 0 });
      const n4 = new Node({ x: L1 + L2 + L3, y: 0 }, "D", { fy, mz }, {});

      const el1 = new Element(n1, n2, E, A, I, 0);
      const el2 = new Element(n2, n3, E, A, I, 0);
      const el3 = new Element(n3, n4, E, A, I, 0);
      const system = new System([el1, el2, el3]);

      expect(system.F).toEqual([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, fy, mz]);
      expect(system.prescribedDofs.size).toBe(4);
      expect(system.prescribedDofs.get(0)).toBe(0);
      expect(system.prescribedDofs.get(1)).toBe(0);
      expect(system.prescribedDofs.get(4)).toBe(0);
      expect(system.prescribedDofs.get(7)).toBe(0);
    }
  );

  it.each([
    {
      L1: 250, L2: 210,
      q1: 0.05, q2: 0.09,
      E1: 21000, A1: 100, I1: 8200,
      E2: 18500, A2: 88, I2: 6900,
    },
    {
      L1: 280, L2: 190,
      q1: 0.07, q2: 0.04,
      E1: 19500, A1: 92, I1: 7600,
      E2: 23000, A2: 120, I2: 9800,
    },
  ])(
    "3 apoios com propriedades diferentes por vão",
    ({ L1, L2, q1, q2, E1, A1, I1, E2, A2, I2 }) => {
      const n1 = new Node({ x: 0, y: 0 }, "A", {}, { ux: 0, uy: 0 });
      const n2 = new Node({ x: L1, y: 0 }, "B", {}, { uy: 0 });
      const n3 = new Node({ x: L1 + L2, y: 0 }, "C", {}, { uy: 0 });

      const el1 = new Element(n1, n2, E1, A1, I1, q1);
      const el2 = new Element(n2, n3, E2, A2, I2, q2);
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

      expect(system.K).toHaveLength(9);
      expectVectorClose(system.F, expected);
      expect(system.K[0][0]).toBeCloseTo((E1 * A1) / L1, 10);
      expect(system.K[6][6]).toBeCloseTo((E2 * A2) / L2, 10);
    }
  );

  it.each([
    {
      L1: 220, L2: 200, L3: 140,
      q1: 0.06, q2: 0.03, q3: 0.08,
      E1: 20500, A1: 96, I1: 7800,
      E2: 19000, A2: 90, I2: 7200,
      E3: 24000, A3: 130, I3: 11000,
      fy: -12, mz: 2,
    },
    {
      L1: 260, L2: 180, L3: 160,
      q1: 0.04, q2: 0.09, q3: 0.05,
      E1: 18000, A1: 85, I1: 6800,
      E2: 22500, A2: 118, I2: 9600,
      E3: 20000, A3: 102, I3: 8400,
      fy: -9, mz: -3,
    },
  ])(
    "3 apoios + balanço com E/A/I diferentes por trecho",
    ({ L1, L2, L3, q1, q2, q3, E1, A1, I1, E2, A2, I2, E3, A3, I3, fy, mz }) => {
      const n1 = new Node({ x: 0, y: 0 }, "A", {}, { ux: 0, uy: 0 });
      const n2 = new Node({ x: L1, y: 0 }, "B", {}, { uy: 0 });
      const n3 = new Node({ x: L1 + L2, y: 0 }, "C", {}, { uy: 0 });
      const n4 = new Node({ x: L1 + L2 + L3, y: 0 }, "D", { fy, mz }, {});

      const el1 = new Element(n1, n2, E1, A1, I1, q1);
      const el2 = new Element(n2, n3, E2, A2, I2, q2);
      const el3 = new Element(n3, n4, E3, A3, I3, q3);
      const system = new System([el1, el2, el3]);

      const expected = [
        0,
        (q1 * L1) / 2,
        (q1 * L1 * L1) / 12,
        0,
        (q1 * L1) / 2 + (q2 * L2) / 2,
        (-q1 * L1 * L1) / 12 + (q2 * L2 * L2) / 12,
        0,
        (q2 * L2) / 2 + (q3 * L3) / 2,
        (-q2 * L2 * L2) / 12 + (q3 * L3 * L3) / 12,
        0,
        fy + (q3 * L3) / 2,
        mz + (-q3 * L3 * L3) / 12,
      ];

      expect(system.K).toHaveLength(12);
      expectVectorClose(system.F, expected);
      expect(system.K[0][0]).toBeCloseTo((E1 * A1) / L1, 10);
      expect(system.K[6][6]).toBeGreaterThan(0);
      expect(system.K[9][9]).toBeCloseTo((E3 * A3) / L3, 10);
    }
  );
});
