import { Node } from "../src/node.ts";
import { Element } from "../src/element.ts";
import { System } from "../src/system.ts";

describe("viga biapoiada", () => {
  beforeEach(() => {
    Node.resetDofCounter();
  });

  it.each([
    { L: 500, q: 0.08, E: 21000, A: 120, I: 9000 },
    { L: 420, q: 0.05, E: 19500, A: 100, I: 7800 },
  ])("carga distribuída uniforme em um vão (L=$L, q=$q)", ({ L, q, E, A, I }) => {
    const n1 = new Node({ x: 0, y: 0 }, "A", {}, { ux: 0, uy: 0 });
    const n2 = new Node({ x: L, y: 0 }, "B", {}, { uy: 0 });

    const system = new System([new Element(n1, n2, E, A, I, q)]);

    const fyEach = (q * L) / 2;
    const endMoment = (q * L * L) / 12;

    expect(system.F).toEqual([0, fyEach, endMoment, 0, fyEach, -endMoment]);
    expect(system.F[1] + system.F[4]).toBeCloseTo(q * L, 10);
  });

  it.each([
    { L: 600, E: 20000, A: 110, I: 8500, fy: -10 },
    { L: 500, E: 21500, A: 105, I: 8200, fy: -18 },
  ])("carga pontual no nó intermediário com dois elementos (fy=$fy)", ({ L, E, A, I, fy }) => {
    const n1 = new Node({ x: 0, y: 0 }, "A", {}, { ux: 0, uy: 0 });
    const n2 = new Node({ x: L / 2, y: 0 }, "M", { fy }, {});
    const n3 = new Node({ x: L, y: 0 }, "B", {}, { uy: 0 });

    const el1 = new Element(n1, n2, E, A, I, 0);
    const el2 = new Element(n2, n3, E, A, I, 0);
    const system = new System([el1, el2]);

    expect(system.F).toHaveLength(9);
    expect(system.F[4]).toBeCloseTo(fy, 10);
    expect(system.F.reduce((sum, value) => sum + value, 0)).toBeCloseTo(fy, 10);
  });

  it.each([
    { L: 450, E: 18000, A: 80, I: 10000 },
    { L: 450, E: 24000, A: 120, I: 10000 },
    { L: 360, E: 22000, A: 95, I: 9200 },
  ])("termo axial de K segue EA/L (E=$E, A=$A)", ({ L, E, A, I }) => {
    const n1 = new Node({ x: 0, y: 0 }, "A", {}, { ux: 0, uy: 0 });
    const n2 = new Node({ x: L, y: 0 }, "B", {}, { uy: 0 });
    const system = new System([new Element(n1, n2, E, A, I, 0)]);

    expect(system.K[0][0]).toBeCloseTo((E * A) / L, 10);
  });
});
