// Pure-JS ASCII FBX 7.4 exporter with full support for geometry, normals, UVs, vertex colours,
// PBR texture references, and skeletal rigging (LimbNode hierarchy + Skin + Cluster weights).
// Opens cleanly in Blender, Unity, Unreal Engine, Maya and Godot.

const fmt = n => Number.isFinite(n) ? (Math.abs(n) < 1e-7 ? '0' : +n.toFixed(5)) : 0
const safeName = s => String(s || 'Plant').replace(/[^A-Za-z0-9_ -]/g, '').trim() || 'Plant'

function arrStr(arr, fn = fmt) {
  const out = new Array(arr.length)
  for (let i = 0; i < arr.length; i++) out[i] = fn(arr[i])
  return out.join(',')
}

/**
 * buildFBX(meshData, options) -> string (ASCII FBX 7.4).
 * options:
 *   name: asset name
 *   rig: optional result from buildRig()
 *   unwrapped: optional result from unwrapUVs() (enables UVs & texture filenames)
 *   textures: optional { baseColor, emissive, orm, normal } filenames relative to the FBX
 *   more: optional { materials: [{ name, opacity, emissive, metalness, roughness }], materialOf(t) -> its number, clip (bakeRigAnimation()'s),
 *     acts (bakeActs()'s, as blend shapes), parts: [{ name, view, at, bone, local }] with a view like unwrapUVs()'s,
 *     nodes: [{ name, data, at, bone, local }], empties: [{ name, at, bone, local, dir }] }
 */
export function buildFBX(d, { name = d.genome?.name?.common || 'Plant', rig = null, unwrapped = null, textures = null, more = null } = {}) {
  const asset = safeName(name)
  const VM = unwrapped?.vertexMap ?? null
  const count = unwrapped ? unwrapped.count : d.count
  const I = unwrapped ? unwrapped.index : d.index
  const triCount = I.length / 3

  // Gather remapped vertex positions, normals, vertex colours (RGBA 0..1), and polygon indices.
  const pos = new Float32Array(count * 3)
  const nor = new Float32Array(count * 3)
  const col = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) {
    const s = VM ? VM[i] : i
    pos[i * 3] = d.position[s * 3]; pos[i * 3 + 1] = d.position[s * 3 + 1]; pos[i * 3 + 2] = d.position[s * 3 + 2]
    const nx = d.normal[s * 3], ny = d.normal[s * 3 + 1], nz = d.normal[s * 3 + 2]
    const nl = Math.hypot(nx, ny, nz) || 1
    nor[i * 3] = nx / nl; nor[i * 3 + 1] = ny / nl; nor[i * 3 + 2] = nz / nl
    const ao = 0.45 + 0.55 * (d.ink[s * 4 + 3] / 255)
    col[i * 4] = (d.ink[s * 4] / 255) ** 2 * ao
    col[i * 4 + 1] = (d.ink[s * 4 + 1] / 255) ** 2 * ao
    col[i * 4 + 2] = (d.ink[s * 4 + 2] / 255) ** 2 * ao
    col[i * 4 + 3] = 1
  }

  // FBX polygon index encoding: last index of each face is bitwise-inverted (-idx - 1).
  const polyIdx = new Int32Array(I.length)
  for (let t = 0; t < triCount; t++) {
    polyIdx[t * 3] = I[t * 3]
    polyIdx[t * 3 + 1] = I[t * 3 + 1]
    polyIdx[t * 3 + 2] = -(I[t * 3 + 2] + 1)
  }

  // Assign deterministic 64-bit-safe numeric IDs.
  let nextId = 100000
  const uid = () => (nextId += 13)
  const geoId = uid(), meshModelId = uid(), matId = uid(), skinId = rig ? uid() : 0, mats = more?.materials ?? null, matIds = mats ? mats.map((_, i) => i ? uid() : matId) : [matId]
  const texIds = {}
  if (textures) {
    for (const k of ['baseColor', 'emissive', 'orm', 'normal']) {
      if (textures[k]) texIds[k] = { tex: uid(), vid: uid(), file: textures[k] }
    }
  }

  // Build per-bone clusters if rigged.
  const boneEntries = rig ? rig.bones.map(b => ({
    bone: b,
    attrId: uid(),
    modelId: uid(),
    clusterId: uid(),
    indices: [],
    weights: [],
  })) : []

  if (rig) {
    for (let i = 0; i < count; i++) {
      const s = VM ? VM[i] : i
      const o = s * 4
      for (let k = 0; k < 4; k++) {
        const w = rig.skinWeight[o + k]
        if (w > 1e-4) {
          const bi = rig.skinIndex[o + k]
          if (boneEntries[bi]) {
            boneEntries[bi].indices.push(i)
            boneEntries[bi].weights.push(w)
          }
        }
      }
    }
  }

  const lines = []
  lines.push('; FBX 7.4.0 project file')
  lines.push('; Made by AstrobotanyJS')
  lines.push('FBXHeaderExtension:  {')
  lines.push('  FBXHeaderVersion: 1003')
  lines.push('  FBXVersion: 7400')
  lines.push('  Creator: "AstrobotanyJS"')
  lines.push('}')
  lines.push('GlobalSettings:  {')
  lines.push('  Version: 1000')
  lines.push('  Properties70:  {')
  lines.push('    P: "UpAxis", "int", "Integer", "",1')
  lines.push('    P: "UpAxisSign", "int", "Integer", "",1')
  lines.push('    P: "FrontAxis", "int", "Integer", "",2')
  lines.push('    P: "FrontAxisSign", "int", "Integer", "",1')
  lines.push('    P: "CoordAxis", "int", "Integer", "",0')
  lines.push('    P: "CoordAxisSign", "int", "Integer", "",1')
  lines.push('    P: "UnitScaleFactor", "double", "Number", "",100')
  lines.push('  }')
  lines.push('}')

  lines.push('Objects:  {')

  // Geometry
  lines.push(`  Geometry: ${geoId}, "Geometry::${asset}_Geo", "Mesh" {`)
  lines.push(`    Vertices: *${pos.length} {`)
  lines.push(`      a: ${arrStr(pos)}`)
  lines.push('    }')
  lines.push(`    PolygonVertexIndex: *${polyIdx.length} {`)
  lines.push(`      a: ${arrStr(polyIdx, v => v)}`)
  lines.push('    }')
  lines.push('    GeometryVersion: 124')
  lines.push('    LayerElementNormal: 0 {')
  lines.push('      Version: 101')
  lines.push('      Name: ""')
  lines.push('      MappingInformationType: "ByVertice"')
  lines.push('      ReferenceInformationType: "Direct"')
  lines.push(`      Normals: *${nor.length} {`)
  lines.push(`        a: ${arrStr(nor)}`)
  lines.push('      }')
  lines.push('    }')
  lines.push('    LayerElementColor: 0 {')
  lines.push('      Version: 101')
  lines.push('      Name: "VertexColor"')
  lines.push('      MappingInformationType: "ByVertice"')
  lines.push('      ReferenceInformationType: "Direct"')
  lines.push(`      Colors: *${col.length} {`)
  lines.push(`        a: ${arrStr(col)}`)
  lines.push('      }')
  lines.push('    }')
  if (unwrapped?.uv) {
    lines.push('    LayerElementUV: 0 {')
    lines.push('      Version: 101')
    lines.push('      Name: "UVMap"')
    lines.push('      MappingInformationType: "ByVertice"')
    lines.push('      ReferenceInformationType: "Direct"')
    lines.push(`      UV: *${unwrapped.uv.length} {`)
    lines.push(`        a: ${arrStr(unwrapped.uv)}`)
    lines.push('      }')
    lines.push('    }')
  }
  lines.push('    LayerElementMaterial: 0 {')
  lines.push('      Version: 101')
  lines.push('      Name: ""')
  if (mats) {
    lines.push('      MappingInformationType: "ByPolygon"')
    lines.push('      ReferenceInformationType: "IndexToDirect"')
    lines.push(`      Materials: *${triCount} {`)
    lines.push(`        a: ${Array.from({ length: triCount }, (_, t) => more.materialOf(unwrapped?.from ? unwrapped.from[t] : t * 3)).join(',')}`)
    lines.push('      }')
  } else {
  lines.push('      MappingInformationType: "AllSame"')
  lines.push('      ReferenceInformationType: "IndexToDirect"')
  lines.push('      Materials: *1 {')
  lines.push('        a: 0')
  lines.push('      }')
  }
  lines.push('    }')
  lines.push('    Layer: 0 {')
  lines.push('      Version: 100')
  lines.push('      LayerElement:  {')
  lines.push('        Type: "LayerElementNormal"')
  lines.push('        TypedIndex: 0')
  lines.push('      }')
  lines.push('      LayerElement:  {')
  lines.push('        Type: "LayerElementColor"')
  lines.push('        TypedIndex: 0')
  lines.push('      }')
  if (unwrapped?.uv) {
    lines.push('      LayerElement:  {')
    lines.push('        Type: "LayerElementUV"')
    lines.push('        TypedIndex: 0')
    lines.push('      }')
  }
  lines.push('      LayerElement:  {')
  lines.push('        Type: "LayerElementMaterial"')
  lines.push('        TypedIndex: 0')
  lines.push('      }')
  lines.push('    }')
  lines.push('  }')

  // Mesh Model
  lines.push(`  Model: ${meshModelId}, "Model::${asset}", "Mesh" {`)
  lines.push('    Version: 232')
  lines.push('    Properties70:  {')
  lines.push('      P: "Lcl Translation", "Lcl Translation", "", "A",0,0,0')
  lines.push('      P: "Lcl Rotation", "Lcl Rotation", "", "A",0,0,0')
  lines.push('      P: "Lcl Scaling", "Lcl Scaling", "", "A",1,1,1')
  lines.push('    }')
  lines.push('    Shading: T')
  lines.push('    Culling: "CullingOff"')
  lines.push('  }')

  // Material
  if (mats) mats.forEach((m, i) => lines.push(`  Material: ${matIds[i]}, "Material::${safeName(m.name)}", "" {`, '    Version: 102', '    ShadingModel: "phong"', '    Properties70:  {',
    '      P: "DiffuseColor", "Color", "", "A",1,1,1', `      P: "EmissiveColor", "Color", "", "A",${texIds.emissive ? '1,1,1' : m.emissive.map(fmt).join(',')}`, `      P: "EmissiveFactor", "Number", "", "A",${texIds.emissive || m.emissive.some(x => x > 0) ? 1 : 0}`,
    ...(m.opacity < 1 ? ['      P: "TransparentColor", "Color", "", "A",1,1,1', `      P: "TransparencyFactor", "Number", "", "A",${fmt(1 - m.opacity)}`, `      P: "Opacity", "double", "Number", "",${fmt(m.opacity)}`] : []),
    `      P: "SpecularFactor", "Number", "", "A",${fmt(0.2 + 0.6 * (1 - m.roughness))}`, `      P: "Shininess", "Number", "", "A",${fmt(2 + 98 * (1 - m.roughness) ** 2)}`, `      P: "ReflectionFactor", "Number", "", "A",${fmt(m.metalness)}`, '    }', '  }'))
  else lines.push(`  Material: ${matId}, "Material::${asset}_Mat", "" {`, '    Version: 102', '    ShadingModel: "phong"', '    Properties70:  {', '      P: "DiffuseColor", "Color", "", "A",1,1,1',
    `      P: "EmissiveFactor", "Number", "", "A",${texIds.emissive ? 1 : 0}`, '      P: "SpecularFactor", "Number", "", "A",0.2', '      P: "Shininess", "Number", "", "A",18', '    }', '  }')

  // Textures & Videos
  for (const [k, info] of Object.entries(texIds)) {
    lines.push(`  Video: ${info.vid}, "Video::${k}", "Clip" {`)
    lines.push('    Type: "Clip"')
    lines.push(`    FileName: "${info.file}"`)
    lines.push(`    RelativeFilename: "${info.file}"`)
    lines.push('  }')
    lines.push(`  Texture: ${info.tex}, "Texture::${k}", "" {`)
    lines.push('    Type: "TextureVideoClip"')
    lines.push('    Version: 202')
    lines.push(`    TextureName: "Texture::${k}"`)
    lines.push(`    FileName: "${info.file}"`)
    lines.push(`    RelativeFilename: "${info.file}"`)
    lines.push('    ModelUVTranslation: 0,0')
    lines.push('    ModelUVScaling: 1,1')
    lines.push('    Texture_Alpha_Source: "None"')
    lines.push('  }')
  }

  // Skeleton bones & Skin Deformer
  if (rig) {
    for (const e of boneEntries) {
      const b = e.bone
      const [lx, ly, lz] = b.localPos
      lines.push(`  NodeAttribute: ${e.attrId}, "NodeAttribute::${b.name}", "LimbNode" {`)
      lines.push('    TypeFlags: "Skeleton"')
      lines.push('  }')
      lines.push(`  Model: ${e.modelId}, "Model::${b.name}", "LimbNode" {`)
      lines.push('    Version: 232')
      lines.push('    Properties70:  {')
      lines.push(`      P: "Lcl Translation", "Lcl Translation", "", "A",${fmt(lx)},${fmt(ly)},${fmt(lz)}`)
      lines.push('      P: "Lcl Rotation", "Lcl Rotation", "", "A",0,0,0')
      lines.push('      P: "Lcl Scaling", "Lcl Scaling", "", "A",1,1,1')
      lines.push('    }')
      lines.push('  }')
    }

    lines.push(`  Deformer: ${skinId}, "Deformer::${asset}_Skin", "Skin" {`)
    lines.push('    Version: 101')
    lines.push('    Link_DeformAcuracy: 50')
    lines.push('  }')

    for (const e of boneEntries) {
      const b = e.bone
      // TransformLink = world matrix of bone in bind pose (identity rotation, translate(head)).
      // Transform = inverse of TransformLink = translate(-head) (mesh is at origin).
      const [hx, hy, hz] = b.head
      const invMat = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -hx, -hy, -hz, 1]
      const linkMat = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, hx, hy, hz, 1]
      lines.push(`  Deformer: ${e.clusterId}, "SubDeformer::Cluster_${b.name}", "Cluster" {`)
      lines.push('    Version: 100')
      lines.push('    UserData: "", ""')
      if (e.indices.length) {
        lines.push(`    Indexes: *${e.indices.length} {`)
        lines.push(`      a: ${arrStr(e.indices, v => v)}`)
        lines.push('    }')
        lines.push(`    Weights: *${e.weights.length} {`)
        lines.push(`      a: ${arrStr(e.weights)}`)
        lines.push('    }')
      }
      lines.push('    Transform: *16 {')
      lines.push(`      a: ${arrStr(invMat)}`)
      lines.push('    }')
      lines.push('    TransformLink: *16 {')
      lines.push(`      a: ${arrStr(linkMat)}`)
      lines.push('    }')
      lines.push('  }')
    }

    // BindPose
    const poseId = uid()
    lines.push(`  Pose: ${poseId}, "Pose::BindPose", "BindPose" {`)
    lines.push('    Type: "BindPose"')
    lines.push('    Version: 100')
    lines.push(`    NbPoseNodes: ${boneEntries.length + 1}`)
    lines.push('    PoseNode:  {')
    lines.push(`      Node: ${meshModelId}`)
    lines.push('      Matrix: *16 {')
    lines.push('        a: 1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1')
    lines.push('      }')
    lines.push('    }')
    for (const e of boneEntries) {
      const [hx, hy, hz] = e.bone.head
      lines.push('    PoseNode:  {')
      lines.push(`      Node: ${e.modelId}`)
      lines.push('      Matrix: *16 {')
      lines.push(`        a: 1,0,0,0,0,1,0,0,0,0,1,0,${fmt(hx)},${fmt(hy)},${fmt(hz)},1`)
      lines.push('      }')
      lines.push('    }')
    }
    lines.push('  }')
  }

  const extra = more ? moreObjects(d, { more, rig, asset, uid, matIds, geoId, unwrapped, boneEntries, lines }) : []
  lines.push('}')

  // Connections
  lines.push('Connections:  {')
  lines.push(`  C: "OO",${meshModelId},0`)
  lines.push(`  C: "OO",${geoId},${meshModelId}`)
  for (const id of matIds) lines.push(`  C: "OO",${id},${meshModelId}`)
  if (texIds.baseColor) {
    lines.push(`  C: "OO",${texIds.baseColor.vid},${texIds.baseColor.tex}`)
    for (const id of matIds) lines.push(`  C: "OP",${texIds.baseColor.tex},${id},"DiffuseColor"`)
  }
  if (texIds.emissive) {
    lines.push(`  C: "OO",${texIds.emissive.vid},${texIds.emissive.tex}`)
    for (const id of matIds) lines.push(`  C: "OP",${texIds.emissive.tex},${id},"EmissiveColor"`)
  }
  // No Phong slot takes this picture, but one left loose stops three's FBXLoader reading the file at all.
  if (texIds.orm) lines.push(`  C: "OO",${texIds.orm.vid},${texIds.orm.tex}`)
  if (texIds.normal) {
    lines.push(`  C: "OO",${texIds.normal.vid},${texIds.normal.tex}`)
    for (const id of matIds) lines.push(`  C: "OP",${texIds.normal.tex},${id},"NormalMap"`)
  }
  if (rig) {
    lines.push(`  C: "OO",${skinId},${geoId}`)
    for (const e of boneEntries) {
      const parentModelId = e.bone.parent < 0 ? 0 : boneEntries[e.bone.parent].modelId
      lines.push(`  C: "OO",${e.attrId},${e.modelId}`)
      lines.push(`  C: "OO",${e.modelId},${parentModelId}`)
      lines.push(`  C: "OO",${e.clusterId},${skinId}`)
      lines.push(`  C: "OO",${e.modelId},${e.clusterId}`)
    }
  }
  if (more?.cutout && texIds.baseColor) for (const id of matIds) lines.push(`  C: "OP",${texIds.baseColor.tex},${id},"TransparentColor"`) // its alpha cuts the cards out
  for (const [a, b, slot] of extra) lines.push(`  C: "${slot ? 'OP' : 'OO'}",${a},${b}${slot ? `,"${slot}"` : ''}`)
  lines.push('}')
  // Indented with tabs, as Autodesk writes it. three's FBXLoader reads nothing else, and trips over certain letters at certain places in
  // the first lines, so read a file back when changing those (test/rigs.test.mjs does).
  return lines.map(l => l.replace(/^(?: {2})+/, m => '\t'.repeat(m.length / 2))).join('\n') + '\n'
}

const TICKS = 46186158000 // FBX counts time in these, so many to a second
const deg = x => x * 180 / Math.PI
/** Quaternions as the turns about x, then y, then z that FBX keeps, in degrees, without jumps from one key to the next. */
function eulers(Q) {
  const n = Q.length / 4, out = [new Array(n), new Array(n), new Array(n)]
  for (let i = 0; i < n; i++) {
    const [x, y, z, w] = [Q[i * 4], Q[i * 4 + 1], Q[i * 4 + 2], Q[i * 4 + 3]], e = [Math.atan2(2 * (y * z + x * w), 1 - 2 * (x * x + y * y)), Math.asin(Math.max(-1, Math.min(1, -2 * (x * z - y * w)))), Math.atan2(2 * (x * y + z * w), 1 - 2 * (y * y + z * z))].map(deg)
    for (let k = 0; k < 3; k++) { let a = e[k]; if (i) while (a - out[k][i - 1] > 180) a -= 360; if (i) while (a - out[k][i - 1] < -180) a += 360; out[k][i] = a }
  }
  return out
}
/** Clips, blend shapes, separate objects and empties: pushed to `lines`; the answer is the connections they need, [child, parent, slot]. */
function moreObjects(d, { more, rig, asset, uid, matIds, geoId, unwrapped, boneEntries, lines }) {
  const links = [], arr = (key, a, fn = fmt) => lines.push(`    ${key}: *${a.length} {`, `      a: ${arrStr(a, fn)}`, '    }'), int = v => v, boneOf = on => rig && on.bone ? boneEntries.find(e => e.bone.name === on.bone) : null
  const model = (name, kind, on, turn = [0, 0, 0]) => { const id = uid(), b = boneOf(on), p = b ? on.local : on.at; lines.push(`  Model: ${id}, "Model::${safeName(name)}", "${kind}" {`, '    Version: 232', '    Properties70:  {', `      P: "Lcl Translation", "Lcl Translation", "", "A",${p.map(fmt).join(',')}`, `      P: "Lcl Rotation", "Lcl Rotation", "", "A",${turn.map(fmt).join(',')}`, '      P: "Lcl Scaling", "Lcl Scaling", "", "A",1,1,1', '    }', '    Shading: T', '    Culling: "CullingOff"', '  }'); links.push([id, b ? b.modelId : 0]); return id }
  /** A mesh of its own: a part of the plant, or a fruit half. */
  const geometry = (name, e, view, at, slots) => {
    const id = uid(), VM = view?.vertexMap, n = view ? view.count : e.count, I = view ? view.index : e.index, P = [], N = [], C = []
    for (let i = 0; i < n; i++) { const s = VM ? VM[i] : i, l = Math.hypot(e.normal[s * 3], e.normal[s * 3 + 1], e.normal[s * 3 + 2]) || 1, ao = 0.45 + 0.55 * e.ink[s * 4 + 3] / 255; for (let k = 0; k < 3; k++) { P.push(e.position[s * 3 + k] - at[k]); N.push(e.normal[s * 3 + k] / l); C.push((e.ink[s * 4 + k] / 255) ** 2 * ao) } C.push(1) }
    lines.push(`  Geometry: ${id}, "Geometry::${safeName(name)}", "Mesh" {`); arr('Vertices', P); arr('PolygonVertexIndex', Array.from(I, (v, i) => i % 3 === 2 ? -v - 1 : v), int); lines.push('    GeometryVersion: 124')
    const layer = (type, title, ref, key, a, fn, map = 'ByVertice') => lines.push(`    ${type}: 0 {`, '      Version: 101', `      Name: "${title}"`, `      MappingInformationType: "${map}"`, `      ReferenceInformationType: "${ref}"`, `      ${key}: *${a.length} {`, `        a: ${arrStr(a, fn)}`, '      }', '    }')
    layer('LayerElementNormal', '', 'Direct', 'Normals', N); layer('LayerElementColor', 'VertexColor', 'Direct', 'Colors', C); if (view?.uv) layer('LayerElementUV', 'UVMap', 'Direct', 'UV', view.uv); layer('LayerElementMaterial', '', 'IndexToDirect', 'Materials', slots, int, 'ByPolygon')
    lines.push('    Layer: 0 {', '      Version: 100', ...['Normal', 'Color', ...(view?.uv ? ['UV'] : []), 'Material'].flatMap(t => ['      LayerElement:  {', `        Type: "LayerElement${t}"`, '        TypedIndex: 0', '      }']), '    }', '  }'); return id
  }
  const shaped = [[geoId, unwrapped, asset]]
  for (const p of more.parts ?? []) { const g = geometry(p.name, d, p.view, p.at, p.view.from.map(more.materialOf)), m = model(p.name, 'Mesh', p); links.push([g, m]); for (const id of matIds) links.push([id, m]); shaped.push([g, p.view, p.name]) }
  for (const n of more.nodes ?? []) {
    const own = n.materials.map(m => { const id = uid(); lines.push(`  Material: ${id}, "Material::${safeName(`${n.name} ${m.name}`)}", "" {`, '    Version: 102', '    ShadingModel: "phong"', '    Properties70:  {', '      P: "DiffuseColor", "Color", "", "A",1,1,1', `      P: "EmissiveColor", "Color", "", "A",${m.emissive.map(fmt).join(',')}`, `      P: "TransparencyFactor", "Number", "", "A",${fmt(1 - m.opacity)}`, '    }', '  }'); return id })
    const g = geometry(n.name, n.data, null, [0, 0, 0], Array.from({ length: n.data.index.length / 3 }, (_, t) => n.materialOf(t * 3))), m = model(n.name, 'Mesh', n); links.push([g, m]); for (const id of own) links.push([id, m])
  }
  // An empty's +Z looks along its direction.
  for (const e of more.empties ?? []) { const [x, y, z] = e.dir, id = uid(); lines.push(`  NodeAttribute: ${id}, "NodeAttribute::${e.name}", "Null" {`, '    TypeFlags: "Null"', '  }'); links.push([id, model(e.name, 'Null', e, [deg(Math.asin(Math.max(-1, Math.min(1, -y)))), deg(Math.atan2(x, z)), 0])]) }

  const channels = [] // of each act, of each frame, the ids of its channels on every mesh
  for (const act of more.acts ?? []) channels.push(act.frames.map(() => []))
  if (more.acts?.length) for (const [g, view, name] of shaped) {
    const blend = uid(); lines.push(`  Deformer: ${blend}, "Deformer::${safeName(name)}_Shapes", "BlendShape" {`, '    Version: 100', '  }'); links.push([blend, g])
    more.acts.forEach((act, a) => act.frames.forEach((D, f) => {
      const ch = uid(), sh = uid(), at = [], P = [], n = view ? view.count : d.count; for (let i = 0; i < n; i++) { const s = view ? view.vertexMap[i] : i, v = [D[s * 3], D[s * 3 + 1], D[s * 3 + 2]]; if (Math.abs(v[0]) + Math.abs(v[1]) + Math.abs(v[2]) > d.height * 1e-5) { at.push(i); P.push(...v) } }
      if (!at.length) { at.push(0); P.push(0, 0, 0) }
      lines.push(`  Geometry: ${sh}, "Geometry::${act.id}_${f}", "Shape" {`, '    Version: 100'); arr('Indexes', at, int); arr('Vertices', P); arr('Normals', new Array(P.length).fill(0), int); lines.push('  }')
      lines.push(`  Deformer: ${ch}, "SubDeformer::${act.id}_${f}", "BlendShapeChannel" {`, '    Version: 100', '    DeformPercent: 0', '    FullWeights: *1 {', '      a: 100', '    }', '  }'); links.push([ch, blend], [sh, ch]); channels[a][f].push(ch)
    }))
  }
  const curve = (times, values) => { const id = uid(); lines.push(`  AnimationCurve: ${id}, "AnimCurve::", "" {`, `    Default: ${fmt(values[0])}`, '    KeyVer: 4009'); arr('KeyTime', times, t => Math.round(t * TICKS)); arr('KeyValueFloat', values); arr('KeyAttrFlags', [4], int); arr('KeyAttrDataFloat', [0, 0, 0, 0], int); arr('KeyAttrRefCount', [times.length], int); lines.push('  }'); return id }
  const node = (kind, slots, layer, owner, prop) => { const id = uid(); lines.push(`  AnimationCurveNode: ${id}, "AnimCurveNode::${kind}", "" {`, '    Properties70:  {', ...slots.map(([k, , v]) => `      P: "d|${k}", "Number", "", "A",${fmt(v[0])}`), '    }', '  }'); links.push([id, layer], [id, owner, prop]); for (const [k, times, v] of slots) links.push([curve(times, v), id, `d|${k}`]) }
  const stack = (name, seconds) => { const id = uid(), layer = uid(), end = Math.round(seconds * TICKS); lines.push(`  AnimationStack: ${id}, "AnimStack::${name}", "" {`, '    Properties70:  {', '      P: "LocalStart", "KTime", "Time", "",0', `      P: "LocalStop", "KTime", "Time", "",${end}`, '      P: "ReferenceStart", "KTime", "Time", "",0', `      P: "ReferenceStop", "KTime", "Time", "",${end}`, '    }', '  }', `  AnimationLayer: ${layer}, "AnimLayer::${name}", "" {`, '  }'); links.push([id, 0], [layer, id]); return layer }
  if (more.clip && rig) {
    const layer = stack(more.clip.name, more.clip.duration)
    for (const t of more.clip.tracks) { const own = boneEntries[t.boneIndex].modelId, e = eulers(t.values); node('R', ['X', 'Y', 'Z'].map((k, i) => [k, t.times, e[i]]), layer, own, 'Lcl Rotation'); if (t.positions) node('T', ['X', 'Y', 'Z'].map((k, i) => [k, t.times, Array.from(t.times, (_, j) => t.positions[j * 3 + i])]), layer, own, 'Lcl Translation') }
  }
  (more.acts ?? []).forEach((act, a) => { const layer = stack(act.name, act.seconds), times = act.keys.map(k => k[0]); channels[a].forEach((list, f) => { for (const ch of list) node('DeformPercent', [['DeformPercent', times, act.keys.map(k => k[1] === f ? 100 : 0)]], layer, ch, 'DeformPercent') }) })
  return links
}
