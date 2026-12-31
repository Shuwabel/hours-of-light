import { createServer, type Socket } from 'node:net'
import { TLSSocket, type SecureContextOptions } from 'node:tls'
import type { AddressInfo } from 'node:net'
import { PGlite } from '@electric-sql/pglite'

const SSL_REQUEST = 80877103

/** The embedded Postgres behind a real network port, to try the code that talks to a hosted one. One client at a time. */
export async function serve(tls?: SecureContextOptions, port = 0) {
  const pg = await PGlite.create()
  const frame = (type: string, body: Buffer) => {
    const head = Buffer.alloc(5)
    head.write(type)
    head.writeInt32BE(body.length + 4, 1)
    return Buffer.concat([head, body])
  }
  const welcome = Buffer.concat([
    frame('R', Buffer.alloc(4)), frame('S', Buffer.from('client_encoding\0UTF8\0')), frame('Z', Buffer.from('I')),
  ])

  function talk(socket: Socket, started = false) {
    let data = Buffer.alloc(0)
    let batch: Buffer[] = []
    let queue = Promise.resolve()
    socket.on('error', () => {})
    socket.on('data', (chunk: Buffer) => {
      data = Buffer.concat([data, chunk])
      for (;;) {
        const at = started ? 1 : 0
        if (data.length < at + 4) return
        const size = at + data.readInt32BE(at)
        if (data.length < size) return
        const message = data.subarray(0, size)
        data = data.subarray(size)
        if (!started) {
          if (message.readInt32BE(4) === SSL_REQUEST) {
            socket.write(tls ? 'S' : 'N')
            if (!tls) continue
            socket.removeAllListeners('data')
            return talk(new TLSSocket(socket, { isServer: true, ...tls }))
          }
          started = true
          socket.write(welcome)
          continue
        }
        const type = String.fromCharCode(message[0])
        if (type === 'X') return void socket.end()
        batch.push(message)
        // Only Query and Sync ask for an answer.
        if (type !== 'Q' && type !== 'S') continue
        const all = Buffer.concat(batch)
        batch = []
        queue = queue.then(async () => { socket.write(await pg.execProtocolRaw(all)) })
      }
    })
  }

  const server = createServer((socket) => talk(socket))
  await new Promise<void>((ready) => server.listen(port, '127.0.0.1', ready))
  return {
    pg,
    url: `postgres://postgres:x@localhost:${(server.address() as AddressInfo).port}/postgres`,
    async close() {
      server.close()
      await pg.close()
    },
  }
}
