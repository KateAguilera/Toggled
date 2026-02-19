export type TemplateNode = {
  id: string;
  type?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  children?: TemplateNode[];
  [key: string]: any;
};

export type TemplateJson = {
  layers?: TemplateNode[];
  overlays?: {
    variants?: Record<string, { layers?: TemplateNode[] }>;
  };
  [key: string]: any;
};

const flattenLayerList = (nodes: TemplateNode[] = []): TemplateNode[] => {
  const flattened: TemplateNode[] = [];
  nodes.forEach((node) => {
    flattened.push(node);
    if (node.children?.length) {
      flattened.push(...flattenLayerList(node.children));
    }
  });
  return flattened;
};

export function flattenNodes(templateJson: TemplateJson): TemplateNode[] {
  const baseLayers = flattenLayerList(templateJson.layers ?? []);
  const overlayVariants = templateJson.overlays?.variants ?? {};
  const overlayLayers = Object.values(overlayVariants).flatMap((variant) =>
    flattenLayerList(variant.layers ?? []),
  );
  return [...baseLayers, ...overlayLayers];
}

export function findNodeById(templateJson: TemplateJson, id: string): TemplateNode | null {
  const nodes = flattenNodes(templateJson);
  return nodes.find((node) => node.id === id) ?? null;
}

const updateNodeList = (
  nodes: TemplateNode[] = [],
  id: string,
  patch: Partial<TemplateNode>,
): { nodes: TemplateNode[]; updated: boolean } => {
  let updated = false;
  const nextNodes = nodes.map((node) => {
    if (node.id === id) {
      updated = true;
      return { ...node, ...patch };
    }
    if (node.children?.length) {
      const result = updateNodeList(node.children, id, patch);
      if (result.updated) {
        updated = true;
        return { ...node, children: result.nodes };
      }
    }
    return node;
  });
  return { nodes: updated ? nextNodes : nodes, updated };
};

export function updateNodeById<T extends TemplateJson>(templateJson: T, id: string, patch: Partial<TemplateNode>): T {
  const baseUpdate = updateNodeList(templateJson.layers ?? [], id, patch);
  let updated = baseUpdate.updated;
  const next: TemplateJson = updated ? { ...templateJson, layers: baseUpdate.nodes } : templateJson;

  const overlayVariants = templateJson.overlays?.variants;
  if (overlayVariants) {
    const nextVariants: Record<string, { layers?: TemplateNode[] }> = {};
    let overlayUpdated = false;
    Object.entries(overlayVariants).forEach(([variantKey, variantValue]) => {
      const variantUpdate = updateNodeList(variantValue.layers ?? [], id, patch);
      if (variantUpdate.updated) {
        overlayUpdated = true;
        nextVariants[variantKey] = { ...variantValue, layers: variantUpdate.nodes };
      } else {
        nextVariants[variantKey] = variantValue;
      }
    });
    if (overlayUpdated) {
      updated = true;
      next.overlays = { ...(templateJson.overlays ?? {}), variants: nextVariants };
    }
  }

  return (updated ? next : templateJson) as T;
}

const deleteFromNodes = (
  nodes: TemplateNode[] = [],
  id: string,
): { nodes: TemplateNode[]; deleted: boolean } => {
  let deleted = false;
  const nextNodes: TemplateNode[] = [];
  nodes.forEach((node) => {
    if (node.id === id) {
      deleted = true;
      return;
    }
    if (node.children?.length) {
      const result = deleteFromNodes(node.children, id);
      if (result.deleted) {
        deleted = true;
        nextNodes.push({ ...node, children: result.nodes });
        return;
      }
    }
    nextNodes.push(node);
  });
  return { nodes: deleted ? nextNodes : nodes, deleted };
};

export function deleteNodeById<T extends TemplateJson>(templateJson: T, id: string): T {
  const baseDelete = deleteFromNodes(templateJson.layers ?? [], id);
  let deleted = baseDelete.deleted;
  const next: TemplateJson = deleted ? { ...templateJson, layers: baseDelete.nodes } : templateJson;

  const overlayVariants = templateJson.overlays?.variants;
  if (overlayVariants) {
    const nextVariants: Record<string, { layers?: TemplateNode[] }> = {};
    let overlayDeleted = false;
    Object.entries(overlayVariants).forEach(([variantKey, variantValue]) => {
      const variantDelete = deleteFromNodes(variantValue.layers ?? [], id);
      if (variantDelete.deleted) {
        overlayDeleted = true;
        nextVariants[variantKey] = { ...variantValue, layers: variantDelete.nodes };
      } else {
        nextVariants[variantKey] = variantValue;
      }
    });
    if (overlayDeleted) {
      deleted = true;
      next.overlays = { ...(templateJson.overlays ?? {}), variants: nextVariants };
    }
  }

  return (deleted ? next : templateJson) as T;
}

export function applySnap(value: number, gridSize: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(gridSize) || gridSize <= 0) return value;
  return Math.round(value / gridSize) * gridSize;
}
