export interface Actions {
  fx?: number;
  fy?: number;
  mz?: number;
}

export interface Displacements {
  ux?: number | null;
  uy?: number | null;
  rz?: number | null;
}

export interface Position {
  x: number;
  y: number;
}

export class Node {
  private static globalDofCounter = 0;

  public x: number;
  public y: number;
  public label: string;
  public actions: Actions;
  public displacements: Displacements;
  public dofs: [number, number, number];

  constructor(
    position: Position,
    label: string,
    actions: Actions = {},
    displacements: Displacements = {}
  ) {
    this.x = position.x;
    this.y = position.y;
    this.label = label;
    this.actions = actions;
    this.displacements = displacements;

    this.dofs = Node.generateDofs();
  }

  private static generateDofs(): [number, number, number] {
    this.globalDofCounter += 3;

    return [
      this.globalDofCounter - 2,
      this.globalDofCounter - 1,
      this.globalDofCounter,
    ];
  }

  public static resetDofCounter(): void {
    this.globalDofCounter = 0;
  }
}