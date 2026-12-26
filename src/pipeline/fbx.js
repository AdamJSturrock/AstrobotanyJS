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
 */
export function buildFBX(d, { name = d.genome?.name?.common || 'Plant', rig = null, unwrapped = null, textures = null } = {}) {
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
  const geoId = uid(), meshModelId = uid(), matId = uid(), skinId = rig ? uid() : 0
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
  if (unwrapped) {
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
  lines.push('      MappingInformationType: "AllSame"')
  lines.push('      ReferenceInformationType: "IndexToDirect"')
  lines.push('      Materials: *1 {')
  lines.push('        a: 0')
  lines.push('      }')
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
  if (unwrapped) {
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
  lines.push(`  Material: ${matId}, "Material::${asset}_Mat", "" {`)
  lines.push('    Version: 102')
  lines.push('    ShadingModel: "phong"')
  lines.push('    Properties70:  {')
  lines.push('      P: "DiffuseColor", "Color", "", "A",1,1,1')
  lines.push(`      P: "EmissiveFactor", "Number", "", "A",${texIds.emissive ? 1 : 0}`)
  lines.push('      P: "SpecularFactor", "Number", "", "A",0.2')
  lines.push('      P: "Shininess", "Number", "", "A",18')
  lines.push('    }')
  lines.push('  }')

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

  lines.push('}')

  // Connections
  lines.push('Connections:  {')
  lines.push(`  C: "OO",${meshModelId},0`)
  lines.push(`  C: "OO",${geoId},${meshModelId}`)
  lines.push(`  C: "OO",${matId},${meshModelId}`)
  if (texIds.baseColor) {
    lines.push(`  C: "OO",${texIds.baseColor.vid},${texIds.baseColor.tex}`)
    lines.push(`  C: "OP",${texIds.baseColor.tex},${matId},"DiffuseColor"`)
  }
  if (texIds.emissive) {
    lines.push(`  C: "OO",${texIds.emissive.vid},${texIds.emissive.tex}`)
    lines.push(`  C: "OP",${texIds.emissive.tex},${matId},"EmissiveColor"`)
  }
  if (texIds.normal) {
    lines.push(`  C: "OO",${texIds.normal.vid},${texIds.normal.tex}`)
    lines.push(`  C: "OP",${texIds.normal.tex},${matId},"NormalMap"`)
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
  lines.push('}')
  // Indented with tabs, as Autodesk writes it. three's FBXLoader reads nothing else, and trips over certain letters at certain places in
  // the first lines, so read a file back when changing those (test/rigs.test.mjs does).
  return lines.map(l => l.replace(/^(?: {2})+/, m => '\t'.repeat(m.length / 2))).join('\n') + '\n'
}
