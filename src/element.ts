import { Node } from "./node.js";

export class Element {
  public node_i: Node;
  public node_j: Node;

  public E: number;
  public A: number;
  public I: number;
  public q: number;

  public L: number;
  public theta: number;

  public dofs: number[];
  public ke_global: number[][];

  constructor(
    node_i: Node,
    node_j: Node,
    E: number,
    A: number,
    I: number,
    q: number = 0
  ) {
    this.node_i = node_i;
    this.node_j = node_j;

    this.E = E;
    this.A = A;
    this.I = I;
    this.q = q;

    this.L = this.length();
    this.theta = this.angle();

    this.dofs = [...node_i.dofs, ...node_j.dofs];

    const ke_local = this.localStiffness();
    const T = this.transformationMatrix();

    this.ke_global = this.multiplyMatrices(
      this.transpose(T),
      this.multiplyMatrices(ke_local, T)
    );
  }

  private length(): number {
    const dx = this.node_j.x - this.node_i.x;
    const dy = this.node_j.y - this.node_i.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  private angle(): number {
    const dx = this.node_j.x - this.node_i.x;
    const dy = this.node_j.y - this.node_i.y;
    return Math.atan2(dy, dx);
  }

  private localStiffness(): number[][] {
    const { E, A, I, L } = this;

    return [
      [E*A/L, 0, 0, -E*A/L, 0, 0],
      [0, 12*E*I/L**3, 6*E*I/L**2, 0, -12*E*I/L**3, 6*E*I/L**2],
      [0, 6*E*I/L**2, 4*E*I/L, 0, -6*E*I/L**2, 2*E*I/L],
      [-E*A/L, 0, 0, E*A/L, 0, 0],
      [0, -12*E*I/L**3, -6*E*I/L**2, 0, 12*E*I/L**3, -6*E*I/L**2],
      [0, 6*E*I/L**2, 2*E*I/L, 0, -6*E*I/L**2, 4*E*I/L]
    ];
  }

  private transformationMatrix(): number[][] {
    const c = Math.cos(this.theta);
    const s = Math.sin(this.theta);

    return [
      [c, -s, 0, 0, 0, 0],
      [s,  c, 0, 0, 0, 0],
      [0,  0, 1, 0, 0, 0],
      [0,  0, 0, c, -s, 0],
      [0,  0, 0, s,  c, 0],
      [0,  0, 0, 0,  0, 1],
    ];
  }

  public equivalentNodalLoadGlobal(): number[] {
    const L = this.L;
    const q = this.q;

    const f_local = [
      0,
      q * L / 2,
      q * L**2 / 12,
      0,
      q * L / 2,
      -q * L**2 / 12
    ];

    const T = this.transformationMatrix();

    return this.multiplyMatrixVector(this.transpose(T), f_local);
  }

  // ---------------------------
  // Matrix helpers
  // ---------------------------

  private multiplyMatrices(A: number[][], B: number[][]): number[][] {
    if (A.length === 0 || B.length === 0) {
      return [];
    }

    const columns = B[0]?.length ?? 0;
    const result: number[][] = Array(A.length)
      .fill(0)
      .map(() => Array(columns).fill(0));

    for (let i = 0; i < A.length; i++) {
      for (let j = 0; j < columns; j++) {
        for (let k = 0; k < B.length; k++) {
          result[i]![j]! += (A[i]?.[k] ?? 0) * (B[k]?.[j] ?? 0);
        }
      }
    }

    return result;
  }

  private multiplyMatrixVector(A: number[][], v: number[]): number[] {
    return A.map(row =>
      row.reduce((sum, value, i) => sum + value * (v[i] ?? 0), 0)
    );
  }

  private transpose(A: number[][]): number[][] {
    if (A.length === 0) {
      return [];
    }

    const columns = A[0]?.length ?? 0;
    return Array.from({ length: columns }, (_, i) => A.map(row => row[i] ?? 0));
  }
}