import { EventEmitter } from 'node:events'
import { createRequire } from 'node:module'

import { afterEach, describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)

/**
 * Nothing here goes over the network. The package that sends and receives is replaced by one that answers like a
 * bridge. The answer is turned into bytes and back, as on a real network.
 */
const requireFromMdns = createRequire(require.resolve('tinkerhub-mdns'))
const multicastDns = requireFromMdns.resolve('multicast-dns')
const dnsPacket = createRequire(multicastDns)('dns-packet')

// Each test has its own bridge, because the package remembers what it has seen
let addresses
let serial = 0x0123ABCD
let network

class FakeNetwork extends EventEmitter {
  query({ questions }, callback) {
    callback()
    // Only the first time, so that no later answer makes an old address new again
    if (!this.answered && questions.some(x => x.name === '_lutron._tcp.local')) {
      this.answered = true
      this.announce()
    }
  }

  announce() {
    const id = serial.toString(16).padStart(8, '0')
    const name = `Lutron Status ${id}._lutron._tcp.local`
    const target = `Lutron-${id}.local`
    const answer = dnsPacket.encode({
      type: 'response',
      answers: [
        {
          type: 'PTR',
          name: '_lutron._tcp.local',
          ttl: 120,
          data: name,
        },
      ],
      additionals: [
        {
          type: 'SRV',
          name,
          ttl: 120,
          data: { target, port: 22 },
        },
        {
          type: 'TXT',
          name,
          ttl: 120,
          data: ['MACADDR=01:23:45:67:89:ab', 'systype=SmartBridge'],
        },
        ...addresses.map(data => ({
          type: data.includes(':')
            ? 'AAAA'
            : 'A',
          name: target,
          ttl: 120,
          flush: true, // this address takes the place of the one before
          data,
        })),
      ],
    })
    this.emit('response', dnsPacket.decode(answer), {})
  }

  destroy() {}
}

require.cache[multicastDns] = {
  id: multicastDns,
  filename: multicastDns,
  loaded: true,
  exports: () => (network = new FakeNetwork()),
}
const { BridgeFinder } = require('@homebridge-plugins/lutron-leap')

let finder

afterEach(() => finder?.destroy())

function find(...hosts) {
  addresses = hosts
  serial++
  finder = new BridgeFinder()
  return new Promise((resolve, reject) => {
    finder.once('discovered', resolve)
    finder.once('failed', reject)
    finder.beginSearching()
  })
}

function choose(...hosts) {
  return new BridgeFinder().extractIp(hosts.map(host => ({ host, port: 8081 })))
}

describe('finding a bridge', () => {
  it('gives the serial number, the address and the type', async () => {
    expect(await find('192.168.1.10')).toEqual({ bridgeid: '0123ABCE', ipAddr: '192.168.1.10', systype: 'SmartBridge' })
  })

  it('uses the ipv4 address when the ipv6 address is only link-local', async () => {
    expect(await find('fe80::1', '192.168.1.10')).toMatchObject({ ipAddr: '192.168.1.10' })
  })

  // A bridge gives itself such an address when it gets none from the router
  it('uses the address of the router, and not the one the bridge made up', async () => {
    expect(await find('169.254.10.20', '192.168.1.10')).toMatchObject({ ipAddr: '192.168.1.10' })
  })

  it('fails when there is no address to use', async () => {
    await expect(find('fe80::1', '169.254.10.20')).rejects.toThrow('could not get a useful address')
  })
})

describe('a bridge that was found before', () => {
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms))

  async function change(...hosts) {
    // A new address only takes the place of one that is older than a second
    await wait(1100)
    const events = []
    finder.on('discovered', x => events.push(x.ipAddr))
    finder.on('failed', x => events.push(x.message))
    addresses = hosts
    network.announce()
    // The package looks for old addresses every second, and waits half a second before it reports a change
    await wait(1700)
    return events
  }

  it('is reported again when it has a new address', async () => {
    await find('192.168.1.10')
    expect(await change('192.168.1.20')).toEqual(['192.168.1.20'])
  })

  it('is reported when it gets an address from the router at last', async () => {
    await expect(find('169.254.10.20')).rejects.toThrow('could not get a useful address')
    expect(await change('192.168.1.10')).toEqual(['192.168.1.10'])
  })

  it('is not reported again when its address stays the same', async () => {
    await find('192.168.1.10')
    expect(await change('192.168.1.10', 'fe80::1')).toEqual([])
  })
})

describe('choosing an address', () => {
  it.each([
    '192.168.1.10',
    '10.0.0.5',
    '2001:db8::1',
    'fd00::1',
    'fd00::1%en0',
    '::ffff:192.168.1.10',
  ])('uses %s', (host) => {
    expect(choose(host)).toBe(host)
  })

  it.each([
    'fe80::1',
    'fe80::1%en0',
    '::1',
    '169.254.10.20',
    '127.0.0.1',
  ])('does not use %s', (host) => {
    expect(choose(host)).toBeUndefined()
    expect(choose(host, '192.168.1.10')).toBe('192.168.1.10')
  })

  // The old ip-address used these
  it.each([
    'fe80:0:0:1::1',
    'febf::1',
    '::ffff:127.0.0.1',
    '010.0.0.1',
    '192.168.001.010',
  ])('does not use %s any more', (host) => {
    expect(choose(host)).toBeUndefined()
  })

  it.each([
    'nonsense',
    'bridge.local',
    '256.1.1.1',
    '1.2.3',
    '',
    undefined,
  ])('goes on after %j', (host) => {
    expect(choose(host)).toBeUndefined()
    expect(choose(host, '192.168.1.10')).toBe('192.168.1.10')
  })
})
