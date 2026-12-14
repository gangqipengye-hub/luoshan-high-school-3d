import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { Logger, NodeIO, PropertyType } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { dedup, getBounds, prune, quantize, reorder, weld } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer/encoder';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
import validator from 'gltf-validator';

// This is a distribution copy. The original GLB and Blender scene are never
// overwritten. Keep every building, stair, desk, material name and image.
// Meshopt reduces transfer size; it does not by itself raise the frame rate.
const studio = path.dirname(fileURLToPath(import.meta.url));
const precision = { position: 16, normal: 12, texcoord: 16, color: 8 };

function options() {
  const result = {
    source: path.resolve(studio, '../罗山高中·新校区/罗山高中_教学楼.glb'),
    output: path.join(studio, 'build/campus-web.glb'),
    report: path.join(studio, 'build/model-optimization.json'),
  };
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i += 2) {
    const key = args[i].replace(/^--/, '');
    if (!(key in result) || !args[i + 1]) {
      throw new Error('Usage: node optimize-model.mjs [--source file.glb] [--output file.glb] [--report file.json]');
    }
    result[key] = path.resolve(args[i + 1]);
  }
  assert.notEqual(result.source, result.output, 'The source model must remain unchanged.');
  assert.notEqual(result.source, result.report, 'The report cannot overwrite the source model.');
  assert.notEqual(result.output, result.report, 'The output and report need different paths.');
  return result;
}

const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const round = (n) => Number(n.toFixed(10));
const indexedCount = (primitive) => primitive.getIndices()?.getCount() ?? primitive.getAttribute('POSITION').getCount();

function materialSignature(material) {
  const texture = (slot) => {
    const value = material['get' + slot + 'Texture']();
    if (!value) return null;
    const info = material['get' + slot + 'TextureInfo']();
    return {
      image: hash(value.getImage()),
      texCoord: info.getTexCoord(),
      minFilter: info.getMinFilter(), magFilter: info.getMagFilter(),
      wrapS: info.getWrapS(), wrapT: info.getWrapT(),
    };
  };
  return {
    name: material.getName(),
    baseColor: material.getBaseColorFactor(), emissive: material.getEmissiveFactor(),
    metallic: material.getMetallicFactor(), roughness: material.getRoughnessFactor(),
    alphaMode: material.getAlphaMode(), alphaCutoff: material.getAlphaCutoff(),
    doubleSided: material.getDoubleSided(), normalScale: material.getNormalScale(),
    occlusionStrength: material.getOcclusionStrength(),
    textures: Object.fromEntries(['BaseColor', 'Normal', 'MetallicRoughness', 'Emissive', 'Occlusion']
      .map((slot) => [slot, texture(slot)])),
  };
}

function snapshot(document) {
  const root = document.getRoot();
  const meshes = root.listMeshes().map((mesh) => ({
    name: mesh.getName(),
    primitives: mesh.listPrimitives().map((primitive) => {
      assert.equal(primitive.getMode(), 4, 'Only triangle meshes are expected in this campus export.');
      const count = indexedCount(primitive);
      assert.equal(count % 3, 0, 'Triangle index count must be divisible by three.');
      return {
        material: primitive.getMaterial()?.getName() ?? null,
        semantics: primitive.listSemantics().sort(), triangles: count / 3,
      };
    }),
  }));
  const meshIndex = new Map(root.listMeshes().map((mesh, i) => [mesh, i]));
  const meshTriangles = meshes.map((mesh) => mesh.primitives.reduce((sum, p) => sum + p.triangles, 0));
  const nodes = root.listNodes().map((node) => ({
    name: node.getName(),
    parent: node.getParentNode()?.getName() ?? null,
    children: node.listChildren().map((child) => child.getName()),
    mesh: node.getMesh() ? meshIndex.get(node.getMesh()) : null,
    bounds: node.getMesh() ? getBounds(node) : null,
  }));
  assert.equal(new Set(nodes.map((node) => node.name)).size, nodes.length, 'The audit requires unique node names.');
  const images = root.listTextures().map((texture) => ({
    name: texture.getName(), mimeType: texture.getMimeType(),
    bytes: texture.getImage().byteLength, sha256: hash(texture.getImage()),
  }));
  return {
    counts: {
      nodes: nodes.length, meshes: meshes.length,
      primitives: meshes.reduce((sum, mesh) => sum + mesh.primitives.length, 0),
      materials: root.listMaterials().length, images: images.length,
      uniqueTriangles: meshTriangles.reduce((sum, n) => sum + n, 0),
      instanceTriangles: nodes.reduce((sum, node) => sum + (node.mesh === null ? 0 : meshTriangles[node.mesh]), 0),
      uploadedVertices: root.listMeshes().reduce((sum, mesh) => sum + mesh.listPrimitives()
        .reduce((total, primitive) => total + primitive.getAttribute('POSITION').getCount(), 0), 0),
    },
    meshes, nodes, images,
    materials: root.listMaterials().map(materialSignature),
    bounds: getBounds(root.getDefaultScene()),
  };
}

function positionErrorLimits(document) {
  const result = new Map();
  for (const node of document.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const primitive of mesh.listPrimitives()) {
      const accessor = primitive.getAttribute('POSITION');
      const lo = accessor.getMinNormalized([]), hi = accessor.getMaxNormalized([]);
      for (let axis = 0; axis < 3; axis++) {
        min[axis] = Math.min(min[axis], lo[axis]); max[axis] = Math.max(max[axis], hi[axis]);
      }
    }
    const span = Math.max(...max.map((value, axis) => value - min[axis]));
    const matrix = node.getWorldMatrix();
    const worldFactor = Math.max(...[0, 1, 2].map((row) => Math.abs(matrix[row])
      + Math.abs(matrix[row + 4]) + Math.abs(matrix[row + 8])));
    // Signed normalized POSITION uses [-32767,32767]. The mathematical
    // half-step is span/131068; allow a full step plus float rounding here.
    result.set(node.getName(), span / 65534 * worldFactor + 0.00002);
  }
  return result;
}

function compare(before, after, limits) {
  for (const key of ['nodes', 'meshes', 'primitives', 'materials', 'images', 'uniqueTriangles', 'instanceTriangles']) {
    assert.equal(after.counts[key], before.counts[key], key + ' changed during compression.');
  }
  assert.deepEqual(after.meshes, before.meshes, 'Mesh names, triangle counts or material bindings changed.');
  assert.deepEqual(after.materials, before.materials, 'Material properties or texture sampling changed.');
  assert.deepEqual(after.images, before.images, 'Embedded image bytes changed.');
  const bounds = [];
  for (let i = 0; i < before.nodes.length; i++) {
    const { bounds: a, ...original } = before.nodes[i];
    const { bounds: b, ...decoded } = after.nodes[i];
    assert.deepEqual(decoded, original, 'Named node hierarchy or shared mesh reference changed.');
    if (!a) continue;
    const difference = Math.max(...['min', 'max'].flatMap((edge) => a[edge].map((value, axis) => Math.abs(value - b[edge][axis]))));
    const tolerance = limits.get(original.name);
    assert.ok(difference <= tolerance, original.name + ': world-space bounds exceed the quantization tolerance.');
    bounds.push({ node: original.name, maximumBoundsDeltaMeters: round(difference), allowedDeltaMeters: round(tolerance) });
  }
  bounds.sort((a, b) => b.maximumBoundsDeltaMeters - a.maximumBoundsDeltaMeters);
  return {
    nodeHierarchyAndSharedMeshesPreserved: true,
    primitiveMaterialBindingsPreserved: true,
    materialPropertiesPreserved: true,
    imageBytesIdentical: true,
    triangleCountsPreserved: true,
    checkedMeshNodes: bounds.length,
    maximumBoundsDeltaMeters: bounds[0]?.maximumBoundsDeltaMeters ?? 0,
    conservativeMaximumPositionErrorMeters: round(Math.max(...limits.values())),
    worstBounds: bounds.slice(0, 8),
    note: 'Position precision is checked using per-node world-space bounds and a conservative quantization-grid bound; this is not a real-world surveying accuracy claim.',
  };
}

async function validate(bytes, uri) {
  const { issues } = await validator.validateBytes(bytes, { uri, maxIssues: 100 });
  assert.equal(issues.numErrors, 0, uri + ': glTF validation failed: ' + JSON.stringify(issues.messages.slice(0, 5)));
  return { errors: issues.numErrors, warnings: issues.numWarnings, infos: issues.numInfos, hints: issues.numHints,
    messages: issues.messages.slice(0, 12) };
}

async function main() {
  const files = options();
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
  let preservedTilingUVAccessors = 0;
  const logger = new Logger(Logger.Verbosity.WARN), warn = logger.warn.bind(logger);
  logger.warn = (message) => {
    // Repeating textures intentionally have UVs beyond [0,1]. Keep those
    // float UVs intact and summarize the expected notice instead of flooding
    // the build log once per primitive. All other warnings stay visible.
    if (/^quantize: Skipping TEXCOORD_\d+; out of \[0,1\] range\.$/.test(message)) preservedTilingUVAccessors++;
    else warn(message);
  };
  const io = new NodeIO().setLogger(logger)
    .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
  const source = new Uint8Array(await readFile(files.source));
  const document = await io.readBinary(source);
  const before = snapshot(document), limits = positionErrorLimits(document);
  console.log('Compressing ' + before.counts.uniqueTriangles.toLocaleString('en-US') + ' triangles; retaining all embedded images.');
  await document.transform(
    weld(),
    reorder({ encoder: MeshoptEncoder, target: 'size', cleanup: false }),
    quantize({ quantizePosition: precision.position, quantizeNormal: precision.normal,
      quantizeTexcoord: precision.texcoord, quantizeColor: precision.color,
      quantizationVolume: 'mesh', cleanup: false }),
    // Restrict cleanup to data arrays. Material names drive the viewer shaders.
    dedup({ propertyTypes: [PropertyType.ACCESSOR] }),
    prune({ propertyTypes: [PropertyType.ACCESSOR], keepAttributes: true, keepIndices: true }),
  );
  document.createExtension(EXTMeshoptCompression).setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const compressed = await io.writeBinary(document);
  const decoded = await io.readBinary(compressed);
  const after = snapshot(decoded);
  const checks = compare(before, after, limits);
  const compressedValidation = await validate(compressed, 'campus-web.glb');
  // The installed Khronos validator does not decode meshopt. Validate the
  // decoded geometry too, so unsupported-extension notices cannot hide errors.
  decoded.getRoot().listExtensionsUsed().find((extension) => extension.extensionName === 'EXT_meshopt_compression').dispose();
  const decodedValidation = await validate(await io.writeBinary(decoded), 'campus-web-decoded.glb');
  assert.ok(compressed.byteLength < source.byteLength, 'Compression did not reduce the model size.');
  const sourceGzipBytes = gzipSync(source, { level: 7 }).byteLength;
  const gzipBytes = gzipSync(compressed, { level: 7 }).byteLength;
  const report = {
    schema: 1,
    source: { file: path.relative(studio, files.source).split(path.sep).join('/'), bytes: source.byteLength,
      gzipBytes: sourceGzipBytes, sha256: hash(source), ...before.counts },
    output: { file: path.relative(studio, files.output).split(path.sep).join('/'), bytes: compressed.byteLength,
      gzipBytes, sha256: hash(compressed), ...after.counts },
    reductionPercent: round((1 - compressed.byteLength / source.byteLength) * 100),
    gzipReductionPercent: round((1 - gzipBytes / sourceGzipBytes) * 100),
    method: { encoding: 'EXT_meshopt_compression', positionQuantization: 'KHR_mesh_quantization',
      precisionBits: precision, simplification: false, textureRecompression: false,
      preservedTilingUVAccessors,
      operations: ['bitwise vertex weld', 'index reorder', 'high-precision attribute quantization', 'accessor deduplication', 'meshopt encoding'] },
    checks, bounds: { source: before.bounds, output: after.bounds },
    validation: { compressed: compressedValidation, decoded: decodedValidation },
    limitations: ['Transfer size and duplicate vertices are reduced; triangle count is unchanged.',
      'Compression checks do not replace browser rendering or physical-device performance tests.'],
  };
  await Promise.all([mkdir(path.dirname(files.output), { recursive: true }), mkdir(path.dirname(files.report), { recursive: true })]);
  await writeFile(files.output, compressed);
  await writeFile(files.report, JSON.stringify(report, null, 2) + '\n');
  if (preservedTilingUVAccessors) console.log('Retained ' + preservedTilingUVAccessors + ' tiling UV accessors at their original precision.');
  console.log(JSON.stringify({ sourceBytes: source.byteLength, outputBytes: compressed.byteLength, gzipBytes,
    reductionPercent: report.reductionPercent, imageBytesIdentical: checks.imageBytesIdentical,
    maximumBoundsDeltaMeters: checks.maximumBoundsDeltaMeters,
    validationErrors: compressedValidation.errors + decodedValidation.errors }));
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
