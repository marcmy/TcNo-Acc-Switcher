import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'

const pluginUrl = import.meta.resolve('@sveltejs/vite-plugin-svelte')
const pluginRequire = createRequire(pluginUrl)
const { merge } = await import(new URL('./utils/options.js', pluginUrl).href)

describe('Svelte plugin configuration merge', () => {
  const poisoned = () => JSON.parse('{"__proto__":{"inheritedFlag":true}}')
  function safe(result: Record<string, unknown>) {
    expect(Object.getPrototypeOf(result)).toBe(Object.prototype)
    expect(result.inheritedFlag).toBeUndefined()
    expect(({} as Record<string, unknown>).inheritedFlag).toBeUndefined()
  }

  it('does not depend on the vulnerable deepmerge package', () => {
    expect(() => pluginRequire.resolve('deepmerge')).toThrow()
  })

  it('keeps prototype keys inert in each source and nested objects', () => {
    for (const [target, source] of [
      [poisoned(), {}],
      [Object.create(null), poisoned()],
      [poisoned(), poisoned()],
    ]) {
      const result = merge(target, source)
      safe(result)
      expect(Object.hasOwn(result, '__proto__')).toBe(true)
      expect(result.__proto__).toEqual({ inheritedFlag: true })
    }
    const result = merge({ nested: poisoned() }, { nested: {} })
    safe(result.nested)
  })

  it('preserves nested merging, symbol keys and array replacement', () => {
    const symbol = Symbol('option')
    const result = merge({ nested: { a: 1 }, preprocess: [1], [symbol]: 1 },
      { nested: { b: 2 }, preprocess: [2], [symbol]: 2 })
    expect(result.nested).toEqual({ a: 1, b: 2 })
    expect(result.preprocess).toEqual([2])
    expect(result[symbol]).toBe(2)
  })
})
