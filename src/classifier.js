// Recognises waste in a photo, on this device. Nothing is uploaded.
// 1. MobileNetV3, a free model by Google, describes the photo with 1,280 numbers.
// 2. Our own small model turns those numbers into one of ten kinds of waste. See scripts/photo-model.
import wasmLoaderPath from '@mediapipe/tasks-vision/vision_wasm_internal.js?url'
import wasmBinaryPath from '@mediapipe/tasks-vision/vision_wasm_internal.wasm?url'
import modelAssetPath from './assets/mobilenet_v3_large.tflite?url'
import waste from './assets/waste-photo-model.json'
import { kindChances } from './waste.js'

const weights = new Float32Array(Uint8Array.from(atob(waste.weights), (c) => c.charCodeAt(0)).buffer)

let ready
const start = () => (ready ??= import('@mediapipe/tasks-vision').then(({ ImageEmbedder }) =>
  ImageEmbedder.createFromOptions({ wasmLoaderPath, wasmBinaryPath }, { baseOptions: { modelAssetPath }, runningMode: 'IMAGE', l2Normalize: true }),
))

/** Returns [{ kind, score }] for an image address, most likely first. */
export async function recognise(src) {
  const image = new Image()
  image.src = src
  await image.decode()
  let embedder
  try {
    embedder = await start()
  } catch (error) {
    ready = undefined // so that the next photo tries again
    throw error
  }
  return kindChances(embedder.embed(image).embeddings[0].floatEmbedding, waste.kinds, weights)
}
