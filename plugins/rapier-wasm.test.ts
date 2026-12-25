// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { extractWasm } from './rapier-wasm.ts'

describe('extraction du WebAssembly de Rapier', () => {
  it('le trouve dans la version installée du paquet, identique au binaire livré', () => {
    const dir = 'node_modules/@dimforge/rapier3d-compat'
    const result = extractWasm(readFileSync(`${dir}/rapier.mjs`, 'utf8'), '"/x.wasm"')

    expect(result).not.toBeNull()
    expect(result!.wasm.equals(readFileSync(`${dir}/rapier_wasm3d_bg.wasm`))).toBe(true)
    expect(result!.code).toContain('({module_or_path:loadWasm("/x.wasm")})')
    expect(result!.code).toMatch(/^import\{loadWasm\}from".+\/src\/loadWasm\.ts";/)
    expect(result!.code).not.toContain('AGFzbQ')
  })

  it('signale un paquet dont la forme a changé', () => {
    expect(extractWasm('export const init = () => {}', '""')).toBeNull()
  })
})
