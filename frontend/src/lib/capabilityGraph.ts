export type GraphUnit = {
  id: string
  title: string
  order_hint: number
  prereq_ids: string[]
}

export type GraphNode<T extends GraphUnit = GraphUnit> = {
  unit: T
  index: number
  layer: number
  row: number
  x: number
  y: number
}

export type GraphEdge = {
  from: string
  to: string
  path: string
}

export type CapabilityGraph<T extends GraphUnit = GraphUnit> = {
  width: number
  height: number
  nodeWidth: number
  nodeHeight: number
  nodes: GraphNode<T>[]
  edges: GraphEdge[]
  layerCount: number
  edgeCount: number
}

export const MAP_WIDTH = 1150
export const MAP_HEIGHT = 500
export const MAP_NODE_WIDTH = 136
export const MAP_NODE_HEIGHT = 64
const COLUMN_STEP = 163
const ROW_GAP = 86
const LEFT_PAD = 8

/**
 * Xếp node thành các cột theo đường tiên quyết dài nhất (longest path).
 * Cạnh đi từ unit gốc sang unit phụ thuộc, dùng đúng prereq_ids từ backend.
 */
export function buildCapabilityGraph<T extends GraphUnit>(
  units: T[],
): CapabilityGraph<T> {
  const sorted = [...units].sort(
    (a, b) => a.order_hint - b.order_hint || a.id.localeCompare(b.id),
  )
  const byId = new Map(sorted.map((unit) => [unit.id, unit]))

  const depthMemo = new Map<string, number>()
  const depthOf = (id: string, visiting: Set<string>): number => {
    const cached = depthMemo.get(id)
    if (cached !== undefined) return cached
    if (visiting.has(id)) return 0
    visiting.add(id)
    const unit = byId.get(id)
    const parents = (unit?.prereq_ids ?? []).filter((pid) => byId.has(pid))
    const depth = parents.length
      ? 1 + Math.max(...parents.map((pid) => depthOf(pid, visiting)))
      : 0
    visiting.delete(id)
    depthMemo.set(id, depth)
    return depth
  }

  const layered = sorted.map((unit, index) => ({
    unit,
    index,
    layer: depthOf(unit.id, new Set()),
    row: 0,
    x: 0,
    y: 0,
  }))

  const layerCount = layered.reduce((max, node) => Math.max(max, node.layer + 1), 0)
  const nodes: GraphNode<T>[] = []

  for (let layer = 0; layer < layerCount; layer += 1) {
    const column = layered.filter((node) => node.layer === layer)
    const totalHeight = (column.length - 1) * ROW_GAP
    const top = (MAP_HEIGHT - totalHeight - MAP_NODE_HEIGHT) / 2
    column.forEach((node, row) => {
      nodes.push({
        ...node,
        row,
        x: LEFT_PAD + layer * COLUMN_STEP,
        y: top + row * ROW_GAP,
      })
    })
  }

  nodes.sort((a, b) => a.index - b.index)

  const edges: GraphEdge[] = []
  for (const node of nodes) {
    for (const prereqId of node.unit.prereq_ids) {
      const from = nodes.find((candidate) => candidate.unit.id === prereqId)
      if (!from) continue
      const x1 = from.x + MAP_NODE_WIDTH
      const y1 = from.y + MAP_NODE_HEIGHT / 2
      const x2 = node.x - 5
      const y2 = node.y + MAP_NODE_HEIGHT / 2
      const bend = Math.max(22, (x2 - x1) * 0.5)
      edges.push({
        from: from.unit.id,
        to: node.unit.id,
        path: `M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`,
      })
    }
  }

  return {
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    nodeWidth: MAP_NODE_WIDTH,
    nodeHeight: MAP_NODE_HEIGHT,
    nodes,
    edges,
    layerCount,
    edgeCount: edges.length,
  }
}

export function pct(value: number, total: number): string {
  return `${((value / total) * 100).toFixed(3)}%`
}

export function formatUnitIndex(value: number): string {
  return String(value).padStart(2, '0')
}
