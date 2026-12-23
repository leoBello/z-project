import { describe, expect, it } from 'vitest'
import { BoxGeometry, DodecahedronGeometry, SphereGeometry } from 'three'
import { creasedShell, outlineMaterial } from './Outlines'

describe('coques des contours', () => {
  it('partage la coque de deux pièces identiques', () => {
    const first = new SphereGeometry(0.4, 16, 14)
    const shell = creasedShell(first)
    expect(creasedShell(first)).toBe(shell)
    expect(creasedShell(new SphereGeometry(0.4, 16, 14))).toBe(shell)
  })

  it('distingue deux tailles, et une pièce déplacée après coup', () => {
    const shell = creasedShell(new BoxGeometry(1, 1, 1))
    expect(creasedShell(new BoxGeometry(1, 2, 1))).not.toBe(shell)
    expect(creasedShell(new BoxGeometry(1, 1, 1).translate(1, 0, 0))).not.toBe(shell)
  })

  it('lisse sur place chaque pièce sans index, que son contour éclaire aussi', () => {
    const first = new DodecahedronGeometry(0.15)
    const second = new DodecahedronGeometry(0.15)
    expect(creasedShell(first)).toBe(first)
    expect(creasedShell(second)).toBe(second)
    expect(second.attributes.normal.array).toEqual(first.attributes.normal.array)
  })
})

describe('matériau des contours', () => {
  it('ne dépend que de l’épaisseur, de la couleur et de l’unité', () => {
    const material = outlineMaterial(0.03, '#20160f', false)
    expect(outlineMaterial(0.03, '#20160f', false)).toBe(material)
    expect(outlineMaterial(0.02, '#20160f', false)).not.toBe(material)
    expect(outlineMaterial(0.03, '#000000', false)).not.toBe(material)
    expect(outlineMaterial(0.03, '#20160f', true)).not.toBe(material)
  })
})
