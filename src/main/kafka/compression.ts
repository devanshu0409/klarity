import kafkajs from 'kafkajs'
import SnappyCodec from 'kafkajs-snappy'
import lz4js from 'lz4js'
import { promisify } from 'node:util'
import { zstdCompress as zstdCompressCb, zstdDecompress as zstdDecompressCb } from 'node:zlib'
import { logger } from '../util/log'

const zstdCompress = promisify(zstdCompressCb)
const zstdDecompress = promisify(zstdDecompressCb)
const log = logger('compression')
const { CompressionCodecs, CompressionTypes } = kafkajs

/**
 * kafkajs only ships gzip. Everything else throws
 * `KafkaJSNotImplemented: <x> compression not implemented` mid-fetch, which
 * crashes the consumer rather than skipping the batch — a browser that cannot
 * read a Snappy topic is broken for most real clusters.
 *
 * Both codecs here are pure JavaScript on purpose: a native addon would drag
 * node-gyp and per-platform rebuilds into packaging.
 *
 * zstd uses Node's built-in zlib implementation (no extra dependency).
 */
export function registerCompressionCodecs(): void {
  // kafkajs expects a *factory* that returns the codec. `kafkajs-snappy`
  // already exports that factory, so it is assigned directly — wrapping it in
  // another arrow hands kafkajs a function where it expects `{ decompress }`.
  CompressionCodecs[CompressionTypes.Snappy] = SnappyCodec

  CompressionCodecs[CompressionTypes.LZ4] = () => ({
    compress: (encoder: { buffer: Buffer }) =>
      Promise.resolve(Buffer.from(lz4js.compress(encoder.buffer))),
    decompress: (buffer: Buffer) => Promise.resolve(Buffer.from(lz4js.decompress(buffer)))
  })

  CompressionCodecs[CompressionTypes.ZSTD] = () => ({
    compress: (encoder: { buffer: Buffer }) => zstdCompress(encoder.buffer),
    decompress: (buffer: Buffer) => zstdDecompress(buffer)
  })

  log.info('Registered snappy, lz4 and zstd compression codecs')
}
