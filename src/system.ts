import { Element } from "./element.js";
import { Node } from "./node.js";

export class System {
  public elements: Element[];
  public nodes: Node[];
  public ndof: number;

  public K: number[][];
  public F: number[];
  public prescribedDofs: Map<number, number>;

  constructor(elements: Element[]) {
    this.elements = elements;
    this.nodes = this.collectNodes(elements);
    this.ndof = this.totalDofs();

    this.K = this.assembleStiffness();
    this.F = this.assembleForceVector();
    this.prescribedDofs = this.assemblePrescribedDofs();
  }

  private collectNodes(elements: Element[]): Node[] {
    const nodes: Node[] = [];

    elements.forEach(el => {
      if (!nodes.includes(el.node_i)) nodes.push(el.node_i);
      if (!nodes.includes(el.node_j)) nodes.push(el.node_j);
    });

    return nodes;
  }

  private totalDofs(): number {
    return Math.max(...this.nodes.flatMap(n => n.dofs));
  }

  private assembleStiffness(): number[][] {
    const K = Array(this.ndof)
      .fill(0)
      .map(() => Array(this.ndof).fill(0));

    this.elements.forEach(el => {
      const dofs = el.dofs.map((d: number) => d - 1) as [number, number, number, number, number, number];

      dofs.forEach((dofI, i) => {
        const rowK = K[dofI]!;
        const rowEl = el.ke_global[i]!;

        dofs.forEach((dofJ, j) => {
          rowK[dofJ] += rowEl[j]!;
        });
      });
    });

    return K;
  }

  private assembleForceVector(): number[] {
    const F = Array(this.ndof).fill(0);

    this.nodes.forEach(node => {
      const dofs = node.dofs.map((d: number) => d - 1) as [number, number, number];

      F[dofs[0]] += node.actions.fx ?? 0;
      F[dofs[1]] += node.actions.fy ?? 0;
      F[dofs[2]] += node.actions.mz ?? 0;
    });

    this.elements.forEach(el => {
      const fe = el.equivalentNodalLoadGlobal();
      const dofs = el.dofs.map((d: number) => d - 1) as [number, number, number, number, number, number];

      dofs.forEach((dofI, i) => {
        F[dofI] += fe[i]!;
      });
    });

    return F;
  }

  private assemblePrescribedDofs(): Map<number, number> {
    const prescribed = new Map<number, number>();

    this.nodes.forEach(node => {
      const dofs = node.dofs.map((d: number) => d - 1) as [number, number, number];

      if (node.displacements.ux != null)
        prescribed.set(dofs[0], node.displacements.ux);

      if (node.displacements.uy != null)
        prescribed.set(dofs[1], node.displacements.uy);

      if (node.displacements.rz != null)
        prescribed.set(dofs[2], node.displacements.rz);
    });

    return prescribed;
  }
}