import { describe, expect, it } from 'vitest'
import { CATALOG_UNITS } from '../test/catalogFixture'
import {
  MAP_HEIGHT,
  MAP_NODE_HEIGHT,
  MAP_NODE_WIDTH,
  MAP_WIDTH,
  buildCapabilityGraph,
  formatUnitIndex,
  pct,
} from './capabilityGraph'

describe('buildCapabilityGraph', () => {
  it('dựng đủ node và cạnh từ prereq_ids thật của catalog', () => {
    const graph = buildCapabilityGraph(CATALOG_UNITS)
    const expectedEdges = CATALOG_UNITS.reduce(
      (total, unit) =>
        total +
        unit.prereq_ids.filter((id) => CATALOG_UNITS.some((item) => item.id === id)).length,
      0,
    )

    expect(graph.nodes.length).toBe(15)
    expect(graph.nodes.length).toBe(CATALOG_UNITS.length)
    expect(graph.edgeCount).toBe(expectedEdges)
    expect(graph.edges.length).toBe(expectedEdges)
    expect(graph.layerCount).toBe(7)

    for (const edge of graph.edges) {
      const target = CATALOG_UNITS.find((unit) => unit.id === edge.to)
      expect(target?.prereq_ids).toContain(edge.from)
    }
  })

  it('xếp node theo lớp tiên quyết và giữ trong khung bản đồ', () => {
    const graph = buildCapabilityGraph(CATALOG_UNITS)
    expect(graph.width).toBe(MAP_WIDTH)
    expect(graph.height).toBe(MAP_HEIGHT)
    expect(graph.nodeWidth).toBe(MAP_NODE_WIDTH)
    expect(graph.nodeHeight).toBe(MAP_NODE_HEIGHT)

    const layerX = new Map<number, number>()
    for (const node of graph.nodes) {
      expect(node.x).toBeGreaterThanOrEqual(0)
      expect(node.y).toBeGreaterThanOrEqual(0)
      expect(node.x + MAP_NODE_WIDTH).toBeLessThanOrEqual(MAP_WIDTH)
      expect(node.y + MAP_NODE_HEIGHT).toBeLessThanOrEqual(MAP_HEIGHT)
      if (layerX.has(node.layer)) {
        expect(node.x).toBe(layerX.get(node.layer))
      } else {
        layerX.set(node.layer, node.x)
      }
    }

    const byId = new Map(graph.nodes.map((node) => [node.unit.id, node]))
    for (const node of graph.nodes) {
      for (const prereqId of node.unit.prereq_ids) {
        const prereq = byId.get(prereqId)
        if (!prereq) continue
        expect(prereq.layer).toBeLessThan(node.layer)
        expect(prereq.x).toBeLessThan(node.x)
      }
    }

    // Thứ tự node giữ theo order_hint của catalog.
    expect(graph.nodes.map((node) => node.unit.id)).toEqual(
      CATALOG_UNITS.map((unit) => unit.id),
    )
  })

  it('chịu được prereq không tồn tại và vòng lặp tiên quyết', () => {
    const graph = buildCapabilityGraph([
      { id: 'a', title: 'A', order_hint: 1, prereq_ids: ['missing', 'b'] },
      { id: 'b', title: 'B', order_hint: 2, prereq_ids: ['a'] },
      { id: 'c', title: 'C', order_hint: 3, prereq_ids: ['a'] },
    ])

    expect(graph.nodes.length).toBe(3)
    expect(graph.edgeCount).toBe(3)
    expect(graph.nodes.every((node) => Number.isFinite(node.x) && Number.isFinite(node.y))).toBe(
      true,
    )
  })
})

describe('formatUnitIndex và pct', () => {
  it('đệm số thứ tự thành 2 chữ số', () => {
    expect(formatUnitIndex(1)).toBe('01')
    expect(formatUnitIndex(12)).toBe('12')
    expect(formatUnitIndex(123)).toBe('123')
  })

  it('đổi toạ độ sang phần trăm', () => {
    expect(pct(0, 100)).toBe('0.000%')
    expect(pct(50, 200)).toBe('25.000%')
  })
})
