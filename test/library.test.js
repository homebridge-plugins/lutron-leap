import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

import { describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const NAME = '@homebridge-plugins/lutron-leap'

describe('the copy', () => {
  // What homebridge-lutron uses
  it.each([
    'BridgeFinder',
    'ExceptionDetail',
    'LeapClient',
    'PairingClient',
    'Response',
    'SmartBridge',
  ])('has %s', (name) => {
    expect(require(NAME)[name]).toBeTypeOf('function')
  })

  it('uses the port of the bridge', () => {
    expect(require(NAME).LEAP_PORT).toBe(8081)
  })
})

describe('the packages it needs', () => {
  const { packages } = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'))
  const { dependencies } = require(`${NAME}/package.json`)

  // The first versions without known security problems. Users get what the range allows, so the range must start there.
  it.each([
    [
      'ip-address',
      [10, 7, 4],
    ],
    [
      'uuid',
      [11, 1, 1],
    ],
  ])('has a safe version of %s', (name, safe) => {
    const lowest = dependencies[name].replace('^', '').split('.').map(Number)
    const difference = lowest.map((x, i) => x - safe[i]).find(x => x !== 0) ?? 0
    expect(difference).toBeGreaterThanOrEqual(0)
  })

  // New npm versions refuse a package that has to come from somewhere else
  it('gets every package from npm', () => {
    const elsewhere = Object.values(packages).filter(x => x.resolved && !x.resolved.startsWith('https://registry.npmjs.org/'))
    expect(elsewhere).toEqual([])
  })
})
