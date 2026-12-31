import { Buffer } from 'node:buffer'
import { createRequire } from 'node:module'
import tls from 'node:tls'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const { Association, LeapClient, PairingClient, SmartBridge } = require('@homebridge-plugins/lutron-leap')

/**
 * Nobody here has a Lutron bridge. So this talks to a small server on this computer, which wants a certificate and
 * answers like a bridge.
 */
const { assocCACert: ca, assocCert: cert, assocKey: key } = Association
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const DEVICES = [
  {
    href: '/device/2',
    Name: 'Lamp',
    FullyQualifiedName: ['Kitchen', 'Lamp'],
    SerialNumber: 12345678,
    DeviceType: 'WallDimmer',
  },
]

let server
let received
let sockets

function answer(socket, message) {
  const { Url, ClientTag } = message.Header
  if (Url === '/pair') {
    socket.write(`${JSON.stringify({
      Header: { StatusCode: '200 OK', ClientTag },
      Body: {
        SigningResult: { Certificate: 'signed', RootCertificate: 'root' },
      },
    })}\r\n`)
    return
  }
  const body = {
    '/device': [
      'MultipleDeviceDefinition',
      { Devices: DEVICES },
    ],
    '/zone/1/status': [
      'OneZoneStatus',
      {
        ZoneStatus: {
          href: '/zone/1/status',
          Level: 40,
          Zone: { href: '/zone/1' },
        },
      },
    ],
  }[Url]
  socket.write(`${JSON.stringify({
    CommuniqueType: message.CommuniqueType.replace('Request', 'Response'),
    Header: {
      ClientTag,
      Url,
      StatusCode: body ? '200 OK' : '204 NoContent',
      ...(body && { MessageBodyType: body[0] }),
    },
    ...(body && { Body: body[1] }),
  })}\r\n`)
}

beforeEach(async () => {
  received = []
  sockets = []
  server = tls.createServer({
    ca,
    cert,
    key,
    requestCert: true,
    rejectUnauthorized: true,
  }, (socket) => {
    sockets.push(socket)
    let text = ''
    socket.on('error', () => {})
    socket.on('data', (data) => {
      text += Buffer.from(data).toString()
      const lines = text.split('\n')
      text = lines.pop()
      lines.map(x => JSON.parse(x)).forEach((message) => {
        received.push(message)
        answer(socket, message)
      })
    })
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
})

afterEach(async () => {
  sockets.forEach(x => x.destroy())
  await new Promise(resolve => server.close(resolve))
})

describe('a paired bridge', () => {
  let client

  beforeEach(() => {
    client = new LeapClient('127.0.0.1', server.address().port, ca, key, cert)
  })

  afterEach(() => client.drain())

  it('gives every question its own tag, and the right answer', async () => {
    const [devices, zone] = await Promise.all([
      client.request('ReadRequest', '/device'),
      client.request('ReadRequest', '/zone/1/status'),
    ])
    expect(devices.Body.Devices[0].SerialNumber).toBe(12345678)
    expect(zone.Body.ZoneStatus.Level).toBe(40)

    const tags = received.map(x => x.Header.ClientTag)
    expect(new Set(tags).size).toBe(2)
    tags.forEach(x => expect(x).toMatch(UUID))
  })

  it('passes on the changes of a light', async () => {
    const changes = []
    const { tag } = await client.subscribe('/zone/1/status', x => changes.push(x.Body.ZoneStatus.Level))
    expect(tag).toMatch(UUID)
    answer(sockets[0], received[0])
    await expect.poll(() => changes).toEqual([40])
  })

  // The serial number is what gives a device its place in HomeKit
  it('keeps the serial numbers of the devices as they are', async () => {
    const bridge = new SmartBridge('0123ABCD', client)
    const devices = await bridge.getDeviceInfo()
    bridge.close()
    expect(devices).toEqual(DEVICES)
  })

  it('is not used when it is another bridge than the one that was paired', async () => {
    const other = new LeapClient('127.0.0.1', server.address().port, tls.rootCertificates[0], key, cert)
    await expect(other.request('ReadRequest', '/device')).rejects.toThrow(/certificate/)
    expect(received).toEqual([])
  })

  it('is not reached without a certificate', async () => {
    const stranger = tls.connect({
      port: server.address().port,
      host: '127.0.0.1',
      rejectUnauthorized: false,
      maxVersion: 'TLSv1.2',
    })
    await expect(new Promise((resolve, reject) => stranger.once('secureConnect', resolve).once('error', reject))).rejects.toThrow()
  })
})

describe('a new bridge', () => {
  it('can be paired', async () => {
    const client = new PairingClient('127.0.0.1', server.address().port)
    const reply = new Promise(resolve => client.once('message', resolve))
    await client.requestPair('a request for a certificate')
    expect(await reply).toMatchObject({
      Body: {
        SigningResult: { Certificate: 'signed', RootCertificate: 'root' },
      },
    })
    expect(received[0].Body.Parameters.CSR).toBe('a request for a certificate')
  })
})
