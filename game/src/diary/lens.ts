// One shared offscreen WebGL context. Nothing runs between exposures.
type Point = [number, number, number]
type Face = { points: Point[]; color: number[] }
const film = document.createElement('canvas')
film.width = 480
film.height = 320
function camera() {
  const gl = film.getContext('webgl', { alpha: false, antialias: true })
  if (!gl) return
  const program = gl.createProgram()!
  function shader(type: number, code: string) {
    const sh = gl!.createShader(type)!
    gl!.shaderSource(sh, code)
    gl!.compileShader(sh)
    gl!.attachShader(program, sh)
  }
  shader(
    gl.VERTEX_SHADER,
    'attribute vec3 p,c; varying lowp vec3 tint; void main(){gl_Position=vec4(p,1.);tint=c;}',
  )
  shader(gl.FRAGMENT_SHADER, 'varying lowp vec3 tint; void main(){gl_FragColor=vec4(tint,1.);}')
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
  gl.useProgram(program)
  gl.enable(gl.DEPTH_TEST)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  for (const [offset, name] of ['p', 'c'].entries()) {
    const id = gl.getAttribLocation(program, name)
    gl.enableVertexAttribArray(id)
    gl.vertexAttribPointer(id, 3, gl.FLOAT, false, 24, 12 * offset)
  }
  return gl
}
let device: WebGLRenderingContext | null | undefined
const rgb = (n: number, k = 1) => [n >> 16, (n >> 8) & 255, n & 255].map((v) => (v * k) / 255)

export function lens(
  target: HTMLCanvasElement,
  sky: number,
  center: Point,
  width: number,
  yaw: number,
  pitch: number,
) {
  const faces: Face[] = []
  const a = Math.cos(yaw),
    b = Math.sin(yaw),
    c = Math.cos(pitch),
    d = Math.sin(pitch)
  function project(x: number, y: number, z: number): Point {
    x -= center[0]
    y -= center[1]
    z -= center[2]
    const forward = x * b + z * a
    return [
      (2 * (x * a - z * b)) / width,
      (3 * (y * c - forward * d)) / width,
      -(forward * c + y * d) / 80,
    ]
  }
  function box(x: number, y: number, z: number, w: number, h: number, l: number, color: number) {
    const left = x - w / 2,
      right = x + w / 2,
      near = z + l / 2,
      far = z - l / 2,
      top = y + h
    const A = project(left, top, near),
      B = project(right, top, near),
      C = project(right, top, far)
    const E = project(right, y, near)
    function face(k: number, ...points: Point[]) {
      faces.push({ points, color: rgb(color, k) })
    }
    face(0.88, A, B, E, project(left, y, near))
    face(0.67, B, C, project(right, y, far), E)
    face(1, A, B, C, project(left, top, far))
  }
  function expose() {
    const ctx = target.getContext('2d')!
    if (device === undefined) device = camera() ?? null
    const gl = device
    if (gl && !gl.isContextLost()) {
      const vertices = []
      for (const f of faces)
        for (const i of [0, 1, 2, 0, 2, 3]) vertices.push(...f.points[i], ...f.color)
      const [r, g, b] = rgb(sky)
      gl.clearColor(r, g, b, 1)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STREAM_DRAW)
      gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 6)
      ctx.drawImage(film, 0, 0)
    } else {
      // Same geometry on machines with GPU access disabled.
      const pixels = ctx.createImageData(480, 320)
      const depth = new Float32Array(480 * 320).fill(Infinity)
      const fill = new Uint32Array(pixels.data.buffer)
      const pack = ([r, g, b]: number[]) =>
        0xff000000 | (Math.round(b * 255) << 16) | (Math.round(g * 255) << 8) | Math.round(r * 255)
      fill.fill(pack(rgb(sky)))
      // Each projected face is a parallelogram. Interpolate depth along its two edges.
      for (const f of faces) {
        const points = f.points.map(([x, y, z]) => [240 + 240 * x, 160 - 160 * y, z])
        const [[x, y, z], [a, b, c], , [d, e, h]] = points
        const det = (a - x) * (e - y) - (b - y) * (d - x)
        if (!det) continue
        const xs = points.map((p) => p[0]),
          ys = points.map((p) => p[1])
        const right = Math.min(480, Math.max(...xs)),
          bottom = Math.min(320, Math.max(...ys))
        const color = pack(f.color)
        const left = Math.max(0, Math.ceil(Math.min(...xs)))
        for (let j = Math.max(0, Math.ceil(Math.min(...ys))); j < bottom; j++)
          for (let i = left; i < right; i++) {
            const u = ((i - x) * (e - y) - (j - y) * (d - x)) / det
            const v = ((j - y) * (a - x) - (i - x) * (b - y)) / det
            if (u < 0 || u > 1 || v < 0 || v > 1) continue
            const k = j * 480 + i,
              distance = z + u * (c - z) + v * (h - z)
            if (distance < depth[k]) {
              depth[k] = distance
              fill[k] = color
            }
          }
      }
      ctx.putImageData(pixels, 0, 0)
    }
    return ctx
  }
  return { box, expose }
}
