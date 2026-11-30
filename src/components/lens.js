// Magnifying glass on the presentation cover, drawn with WebGL over the photo pile.
// The pile is painted into a 2D canvas from the same CSS variables layoutPile() sets, so the canvas
// lines up with the real wall; a fragment shader then traces each pixel through a thick glass lens
// and lights the metal rim and handle. The title stays HTML on top (.lens-wrap).
// Without WebGL 2 nothing happens here and the plain CSS lens shows instead.

const settings = {
  rim: 0.085, thickness: 0.2, edge: 0.06, bevel: 0.05, bevelWidth: 0.06, ior: [1.516, 1.52, 1.525],
  // wash: how much the glass whitens the photos behind the title (raised for contrast on a projector)
  wash: 0.78, soft: 1.3, shadowStrength: 0.75, zoom: 1.75, shadow: [0.05, 0.13], shadowBlur: 0.055,
  rimColor: [0.86, 0.87, 0.88], rimMetal: 1, rimLips: 0,
  gripColor: [0.035, 0.036, 0.04], gripRidges: 1, gripGloss: 0.6
};

const fragmentShader = `#version 300 es
precision highp float;
uniform sampler2D uWall;
uniform vec2 uView;          // CSS px
uniform float uDpr;
uniform vec2 uCenter;        // lens center, CSS px
uniform float uRo, uRim;     // outer radius of the rim, rim width
uniform float uT0, uTe, uBevel, uBevelW, uHover;  // glass thickness at center and edge, edge bevel, height above the photos
uniform vec3 uIor;           // index of refraction for red, green, blue
uniform vec2 uShadowOff;
uniform float uShadowBlur, uShadowStrength;
uniform float uWash, uSoft;
uniform vec3 uRimColor;
uniform float uRimMetal, uRimLips;
uniform vec3 uGripColor;
uniform float uGripRidges, uGripGloss;
uniform vec2 uHandleDir;
uniform float uBackdrop;    // 1: paint the photos as well, 0: only the lens and its shadow
out vec4 outColor;

// Screen x right, y down, z toward the viewer. Key light (a softbox) from the upper left.
const vec3 KEY = vec3(-0.3, -0.72, 0.63);
const vec3 VIEW = vec3(0.0, 0.0, -1.0);

float hash(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
float noise(float x) {
  float i = floor(x), f = fract(x);
  float a = fract(sin(i * 12.9898) * 43758.5453), b = fract(sin((i + 1.0) * 12.9898) * 43758.5453);
  return mix(a, b, f * f * (3.0 - 2.0 * f));
}
float noise2(vec2 x) {
  vec2 i = floor(x), f = fract(x), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float box(vec2 a, vec2 halfSize, float soft) { vec2 d = abs(a) - halfSize; return 1.0 - smoothstep(-soft, soft, max(d.x, d.y)); }
// Highlights roll off instead of clipping flat
vec3 knee(vec3 x) { return mix(x, 1.0 - 0.2 * exp(-(x - 0.8) / 0.2), step(0.8, x)); }

// The room the glass and metal reflect: dark floor, darker far wall at the horizon, bright ceiling,
// a big softbox (key), a four-pane window nearly overhead and a cool strip light on the right
vec3 environment(vec3 R) {
  float up = R.z;
  vec3 c = mix(vec3(0.09, 0.085, 0.08), vec3(0.42, 0.44, 0.47), smoothstep(-0.4, 0.4, up));
  c = mix(c, vec3(0.78, 0.79, 0.81), smoothstep(0.4, 0.85, up));
  c *= 1.0 - 0.6 * exp(-pow((up - 0.1) / 0.09, 2.0));
  // the camera and the photographer, straight overhead
  c *= 1.0 - 0.7 * smoothstep(0.985, 0.995, up);
  vec3 key = normalize(KEY);
  vec3 kx = normalize(cross(vec3(0.0, 0.0, 1.0), key)), ky = cross(key, kx);
  float kd = dot(R, key);
  if (kd > 0.0) c += box(vec2(dot(R, kx), dot(R, ky)) / kd, vec2(0.6, 0.35), 0.25) * vec3(3.4, 3.35, 3.2);
  vec3 w = normalize(vec3(-0.12, -0.15, 1.0));
  vec3 wx = normalize(cross(vec3(0.0, 1.0, 0.0), w)), wy = cross(w, wx);
  float wd = dot(R, w);
  if (wd > 0.0) {
    vec2 a = vec2(dot(R, wx), dot(R, wy)) / wd;
    float bars = smoothstep(0.003, 0.006, abs(a.x)) * smoothstep(0.003, 0.006, abs(a.y));
    c += box(a, vec2(0.07, 0.095), 0.006) * bars * vec3(5.5, 5.7, 6.0);
  }
  c += smoothstep(0.93, 0.99, dot(R, normalize(vec3(0.9, 0.1, 0.35)))) * vec3(0.8, 0.9, 1.1);
  return c;
}

// Handle radius along its axis, both in units of the lens radius; a = 0 at the outside of the rim
float handleWidth(float a) {
  if (a < -0.08 || a > 1.6) return 0.0;
  float w = mix(0.058, 0.036, smoothstep(0.015, 0.035, a));    // boss where the stem enters the rim, then the stem
  w = mix(w, 0.08, smoothstep(0.1, 0.115, a));                 // ferrule
  float ring = abs(fract((a - 0.125) / 0.032) - 0.5) * 0.032;  // turned grooves in the ferrule
  w -= 0.005 * (1.0 - smoothstep(0.002, 0.005, ring)) * step(0.125, a) * step(a, 0.22);
  w = mix(w, 0.1 + 0.01 * sin(clamp((a - 0.25) / 1.3, 0.0, 1.0) * 3.1416), smoothstep(0.232, 0.25, a));  // grip
  return w * sqrt(max(0.0, 1.0 - pow(max(0.0, a - 1.54) / 0.06, 2.0)));
}

// Light reaching a point on the photos: the rim and handle block it, the glass pulls it into a
// bright spot in the middle of its shadow and leaves a darker ring around that
float lightAt(vec2 q) {
  vec2 d = q - uCenter - uShadowOff;
  float r = length(d), b = uShadowBlur, Rg = uRo - uRim;
  float rimShadow = smoothstep(-b, b, r - Rg) * (1.0 - smoothstep(-b, b, r - uRo));
  float inGlass = 1.0 - smoothstep(-b, b, r - Rg);
  float caustic = 1.0 - smoothstep(Rg * 0.12, Rg * 0.6, r);
  float direct = (1.0 - rimShadow) * mix(1.0, mix(0.5, 1.4, caustic), inGlass);
  vec2 hd = normalize(uHandleDir), hp = vec2(-hd.y, hd.x);
  float a = (dot(d, hd) - uRo) / uRo, v = dot(d, hp) / uRo;
  if (a > -0.02) direct *= smoothstep(-b, b, (abs(v) - handleWidth(a)) * uRo);
  // the glass hangs close above the photos, so it also takes a little of the room's light
  float ao = 1.0 - 0.12 * (1.0 - smoothstep(-uRo * 0.1, uRo * 0.3, length(q - uCenter - uShadowOff * 0.5) - uRo));
  return (1.0 - uShadowStrength * (1.0 - direct)) * ao;
}
vec3 lit(vec3 c, float light) { return c * light * mix(vec3(0.9, 0.94, 1.0), vec3(1.0), smoothstep(0.45, 1.0, light)); }

// Photos seen through the glass, softened
vec3 softWall(vec2 q, float lod) {
  float o = 0.9 * exp2(lod) / uDpr;
  vec3 c = textureLod(uWall, q / uView, lod).rgb * 0.36;
  c += textureLod(uWall, (q + vec2(o, 0.4 * o)) / uView, lod).rgb * 0.16;
  c += textureLod(uWall, (q + vec2(-0.4 * o, o)) / uView, lod).rgb * 0.16;
  c += textureLod(uWall, (q + vec2(-o, -0.4 * o)) / uView, lod).rgb * 0.16;
  c += textureLod(uWall, (q + vec2(0.4 * o, -o)) / uView, lod).rgb * 0.16;
  return c;
}

// Follows a ray from the eye (straight down) through both faces of the glass to the photos.
// Returns the point it lands on, or flags total internal reflection.
vec2 throughGlass(vec2 p, vec3 top, vec3 bottom, float t, float ior, out float reflected) {
  vec3 inside = refract(VIEW, top, 1.0 / ior);
  vec2 q = p + inside.xy / -inside.z * t;
  vec3 out_ = refract(inside, bottom, ior);
  reflected = dot(out_, out_) < 1e-6 ? 1.0 : 0.0;
  if (reflected > 0.0) return q;
  return q + out_.xy / -out_.z * (uHover - 0.5 * t);
}

// Lens surface at radius r: thickness, and the normals of the top and bottom faces
float surface(float r, float Rg, vec2 dir, out vec3 top, out vec3 bottom) {
  float rho = r / Rg;
  float bev = max(0.0, (rho - (1.0 - uBevelW)) / uBevelW);
  float slope = (-2.0 * (uT0 - uTe) * rho - 2.0 * uBevel * bev / uBevelW) / Rg;  // dt/dr
  top = normalize(vec3(-0.5 * slope * dir, 1.0));
  bottom = normalize(vec3(0.5 * slope * dir, 1.0));
  return uTe + (uT0 - uTe) * (1.0 - rho * rho) - uBevel * bev * bev;
}

vec3 glass(vec2 p, vec2 dir, float r, float Rg) {
  float rho = r / Rg;
  vec3 top, bottom;
  float t = surface(r, Rg, dir, top, bottom);
  float tr, tg, tb;
  vec2 qr = throughGlass(p, top, bottom, t, uIor.r, tr);
  vec2 qg = throughGlass(p, top, bottom, t, uIor.g, tg);
  vec2 qb = throughGlass(p, top, bottom, t, uIor.b, tb);
  // Blur by how far the landing point moves between neighboring pixels, so the steep edge smears
  // the photos instead of sparkling
  vec3 nextTop, nextBottom;
  float px = 1.0 / uDpr, ignore;
  float nextT = surface(r + px, Rg, dir, nextTop, nextBottom);
  float stretch = length(throughGlass(p + dir * px, nextTop, nextBottom, nextT, uIor.g, ignore) - qg) * uDpr;
  float lod = clamp(max(uSoft, uSoft * 0.5 + log2(max(stretch, 1e-3))), 0.0, 7.0);
  vec3 col = vec3(softWall(qr, lod).r, softWall(qg, lod).g, softWall(qb, lod).b);
  col = lit(col, lightAt(qg));
  col *= mix(vec3(1.0), vec3(0.9, 0.96, 0.94), clamp(t / uT0, 0.0, 1.0) * 0.35);  // green of thick crown glass
  col *= 1.0 - 0.12 * smoothstep(0.75, 1.0, rho);
  // Haze toward the middle keeps the words readable; faint smudges keep it from looking airbrushed
  vec2 at = (p - uCenter) / uRo;
  float smudge = noise2(at * 4.0 + 7.0) * 0.6 + noise2(at * 11.0 - 3.0) * 0.4 - 0.5;
  col = mix(col, vec3(0.955, 0.962, 0.975), uWash * (1.0 - 0.45 * smoothstep(0.5, 0.98, rho)) * (1.0 + 0.12 * smudge));
  // Where the bevel is too steep the light can't get out: it mirrors the dark rim instead
  float tir = (tr + tg + tb) / 3.0;
  col = mix(col, vec3(0.12, 0.13, 0.15) + 0.3 * environment(reflect(VIEW, vec3(-top.xy, top.z))), tir);
  float fresnel = 0.04 + 0.96 * pow(1.0 - top.z, 5.0);
  col = col * (1.0 - fresnel) + fresnel * environment(reflect(VIEW, top));
  // Back face reflection: a fainter, upside-down copy of the room
  col += 0.35 * fresnel * environment(reflect(VIEW, vec3(-top.xy, top.z)));
  // Glass edge catching the light right inside the rim, bright on the lit side
  float side = dot(dir, -normalize(KEY.xy));
  float edge = exp(-pow((r - (Rg - 2.0)) / 1.3, 2.0));
  col += edge * (0.55 * pow(max(side, 0.0), 2.0) + 0.18 * pow(max(-side, 0.0), 2.0));
  return knee(col);
}

vec3 metal(vec3 n) { return knee(environment(reflect(VIEW, n)) * uRimColor); }
vec3 steel(vec3 n) { return knee(environment(reflect(VIEW, n)) * vec3(0.84, 0.85, 0.86)); }
vec3 coated(vec3 n, vec3 base, float gloss) {
  float fresnel = 0.04 + 0.96 * pow(1.0 - n.z, 5.0);
  vec3 diffuse = base * (0.22 + 0.9 * max(dot(n, normalize(KEY)), 0.0));
  // clearcoat: the room in the varnish, plus a tight glint of the softbox
  vec3 R = reflect(VIEW, n);
  float glint = pow(max(dot(R, normalize(KEY)), 0.0), 60.0);
  return knee(diffuse * (1.0 - fresnel) + fresnel * gloss * environment(R) + gloss * 0.9 * glint);
}

// Rim: rounded band (superellipse cross-section) with a turned groove and lathe marks
vec3 rim(vec2 dir, float r, float Rg) {
  float half_ = uRim * 0.5;
  float u = (r - (Rg + half_)) / half_;
  float au = min(abs(u), 0.985);
  float g = (u + 0.3) / 0.07;
  // height 0.8 * (1 - |u|^2.4)^(1/2.4): a rounded top with steep sides
  float dh = -0.8 * sign(u) * pow(au, 1.4) * pow(1.0 - pow(au, 2.4), 1.0 / 2.4 - 1.0) + 0.02 * 2.0 * g / 0.07 * exp(-g * g);
  vec2 tilt = -dh * dir + dir * (noise(r * 0.45 + 13.0) - 0.5) * 0.035;
  vec3 n = normalize(vec3(tilt, 1.0));
  vec3 col = mix(coated(n, uRimColor, 1.0), metal(n), uRimMetal);
  col = mix(col, steel(n), uRimLips * smoothstep(0.74, 0.8, au));
  col *= 0.5 + 0.5 * smoothstep(-1.0, -0.82, u);  // crevice where the glass sits
  col *= 1.0 - 0.12 * exp(-g * g);
  return col;
}

vec3 handle(vec2 p, out float cover) {
  vec2 hd = normalize(uHandleDir), hp = vec2(-hd.y, hd.x);
  vec2 d = p - uCenter;
  float a = (dot(d, hd) - uRo) / uRo, v = dot(d, hp) / uRo;
  float w = handleWidth(a);
  cover = clamp((w - abs(v)) * uRo * uDpr + 0.5, 0.0, 1.0);
  if (cover <= 0.0) return vec3(0.0);
  float e = 0.002;
  float wSlope = (handleWidth(a + e) - handleWidth(a - e)) / (2.0 * e);
  float vv = clamp(v, -w * 0.995, w * 0.995);
  float hz = sqrt(max(w * w - vv * vv, 1e-7));
  vec2 tilt = (vv / hz) * hp - (w * wSlope / hz) * hd;
  if (a < 0.24) {
    tilt += hd * (noise(a * uRo * 0.45) - 0.5) * 0.035;
    return steel(normalize(vec3(tilt, 1.0)));
  }
  float around = asin(vv / w);
  tilt += hp * 0.22 * sin(around * 18.0) * uGripRidges;
  return coated(normalize(vec3(tilt, 1.0)), uGripColor, uGripGloss);
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, uView.y * uDpr - gl_FragCoord.y) / uDpr;
  ivec2 texel = ivec2(gl_FragCoord.x, uView.y * uDpr - gl_FragCoord.y);
  // Premultiplied output. With uBackdrop = 1 the canvas paints the photos too; with 0 (while the
  // lens moves on or off the cover) only the lens, the handle and their shadow, over the real wall.
  float light = lightAt(p);
  vec4 result = mix(vec4(0.0, 0.0, 0.0, 1.0 - light), vec4(lit(texelFetch(uWall, texel, 0).rgb, light), 1.0), uBackdrop);
  float cover;
  vec3 h = handle(p, cover);
  if (cover > 0.0) {
    // four samples per pixel, weighted by how much of each the handle covers
    float c1, c2, c3, c4, q = 0.3 / uDpr;
    vec3 h1 = handle(p + vec2(q, 0.1 * q), c1), h2 = handle(p - vec2(q, 0.1 * q), c2);
    vec3 h3 = handle(p + vec2(-0.1 * q, q), c3), h4 = handle(p - vec2(-0.1 * q, q), c4);
    float total = c1 + c2 + c3 + c4;
    h = (h1 * c1 + h2 * c2 + h3 * c3 + h4 * c4) / max(total, 1e-4);
    cover = 0.25 * total;
  }
  result = mix(result, vec4(h, 1.0), cover);
  vec2 d = p - uCenter;
  float r = length(d);
  if (r < uRo + 2.0) {
    vec2 dir = d / max(r, 1e-4);
    float Rg = uRo - uRim;
    float px = 1.0 / uDpr;
    // four samples across the rim: its steep sides would otherwise sparkle
    vec3 lens = 0.25 * (rim(dir, r - 0.375 * px, Rg) + rim(dir, r - 0.125 * px, Rg) + rim(dir, r + 0.125 * px, Rg) + rim(dir, r + 0.375 * px, Rg));
    if (r < Rg + 2.0) lens = mix(lens, glass(p, dir, r, Rg), clamp((Rg - r) / px + 0.5, 0.0, 1.0));
    result = mix(result, vec4(lens, 1.0), clamp((uRo - r) / px + 0.5, 0.0, 1.0));
  }
  result.rgb += (hash(gl_FragCoord.xy) - 0.5) * 0.022 * result.a;  // film grain, so the render sits in the photo
  outColor = result;
}
`;

const vertexShader = "#version 300 es\nin vec2 position; void main() { gl_Position = vec4(position, 0.0, 1.0); }";

// Returns {ready, remove}: `ready` resolves once the photos are painted into the lens (right away
// without WebGL), so a loading screen can wait for it; `remove` takes the lens away again.
export function magnifyingGlass(wall, cover, wrap) {
  const noLens = (canvas) => ({ready: Promise.resolve(), remove: () => canvas.remove()});
  let markReady;
  const ready = new Promise((resolve) => (markReady = resolve));
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = document.createElement("canvas");
  canvas.className = "lens-gl";
  canvas.setAttribute("aria-hidden", "true");
  canvas.hidden = true;
  wall.after(canvas);
  const gl = canvas.getContext("webgl2", {antialias: false, preserveDrawingBuffer: true});
  if (!gl) return noLens(canvas);

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  const program = gl.createProgram();
  try {
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexShader));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentShader));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  } catch (error) {
    console.warn("Lens shader failed, keeping the CSS lens", error);
    return noLens(canvas);
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "position");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const uniform = (name) => gl.getUniformLocation(program, name);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const paint = document.createElement("canvas");
  const context = paint.getContext("2d");
  let width = 0, height = 0, scale = 1, painted = false, disposed = false, paintedLayout = "";

  // Same box, border, shadow and brightness as the .story-wall img rule
  async function paintWall() {
    await Promise.all([...wall.querySelectorAll("img")].map((photo) => photo.decode().catch(() => {})));
    // Read the layout only after the wait: the pile may have been laid out again meanwhile
    const photos = [...wall.querySelectorAll("img")];
    const photoHeight = parseFloat(wall.style.getPropertyValue("--photo-height"));
    if (!photoHeight || disposed) return false;
    // layoutPile() rewrites the same values on every chart refit; repainting then would stall
    // the lens mid-animation for nothing
    const layout = `${innerWidth}x${innerHeight}:${photoHeight}:${photos.length}:${devicePixelRatio}`;
    if (layout === paintedLayout) return true;
    paintedLayout = layout;
    const box = wall.getBoundingClientRect();
    width = box.width;
    height = box.height;
    const largest = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    scale = Math.min(devicePixelRatio || 1, largest / width, largest / height);
    paint.width = canvas.width = Math.round(width * scale);
    paint.height = canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    context.fillStyle = getComputedStyle(document.body).backgroundColor;
    context.fillRect(0, 0, width, height);
    const contentWidth = photoHeight * 0.75;
    const padding = photoHeight * 0.025;
    const stacked = photos.map((photo, order) => ({photo, order})).sort((a, b) => a.photo.style.zIndex - b.photo.style.zIndex || a.order - b.order);
    for (const {photo} of stacked) {
      const size = parseFloat(photo.style.getPropertyValue("--s"));
      context.save();
      context.translate(width / 2 + parseFloat(photo.style.getPropertyValue("--x")), height / 2 + parseFloat(photo.style.getPropertyValue("--y")));
      context.rotate((parseFloat(photo.style.getPropertyValue("--r")) * Math.PI) / 180);
      context.scale(size, size);
      context.filter = `brightness(${Math.min(1, 0.3 + 0.7 * size)})`;
      context.shadowColor = `rgb(0 0 0 / ${Math.max(0, 0.4 * size - 0.08)})`;
      context.shadowBlur = 19.2 * size * scale;
      context.shadowOffsetY = 6.4 * size * scale;
      context.fillStyle = "#fff";
      context.fillRect(-contentWidth / 2 - padding, -photoHeight / 2 - padding, contentWidth + 2 * padding, photoHeight + 2 * padding);
      context.shadowColor = "transparent";
      if (photo.naturalWidth) {
        // object-fit: cover
        const fit = Math.max(contentWidth / photo.naturalWidth, photoHeight / photo.naturalHeight);
        const sourceWidth = contentWidth / fit, sourceHeight = photoHeight / fit;
        context.drawImage(photo, (photo.naturalWidth - sourceWidth) / 2, (photo.naturalHeight - sourceHeight) / 2, sourceWidth, sourceHeight, -contentWidth / 2, -photoHeight / 2, contentWidth, photoHeight);
      }
      context.restore();
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, paint);
    gl.generateMipmap(gl.TEXTURE_2D);
    return true;
  }

  // backdrop 1: the canvas paints the photos too (the lens at rest); 0: only the lens and its
  // shadow, so the real wall shows (and fades) around it while the lens moves on or off
  let backdrop = 1;
  function render() {
    if (!painted || canvas.hidden) return;
    const box = wrap.getBoundingClientRect();
    // offsetWidth, not the box: a rotated lens has a bigger bounding box
    const outer = wrap.offsetWidth / 2;
    const centerX = box.left + box.width / 2, centerY = box.top + box.height / 2;
    const glassRadius = outer * (1 - settings.rim);
    const center = settings.thickness * glassRadius, edge = settings.edge * glassRadius;
    // Thin-lens focal length of the two faces; the hover height that gives the asked-for zoom
    const focal = (glassRadius * glassRadius) / (2 * (center - edge) * (settings.ior[1] - 1));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(uniform("uView"), width, height);
    gl.uniform1f(uniform("uDpr"), scale);
    gl.uniform2f(uniform("uCenter"), centerX, centerY);
    gl.uniform1f(uniform("uRo"), outer);
    gl.uniform1f(uniform("uRim"), outer * settings.rim);
    gl.uniform1f(uniform("uT0"), center);
    gl.uniform1f(uniform("uTe"), edge);
    gl.uniform1f(uniform("uBevel"), settings.bevel * glassRadius);
    gl.uniform1f(uniform("uBevelW"), settings.bevelWidth);
    gl.uniform1f(uniform("uHover"), focal * (1 - 1 / settings.zoom));
    gl.uniform3fv(uniform("uIor"), settings.ior);
    gl.uniform2f(uniform("uShadowOff"), settings.shadow[0] * outer, settings.shadow[1] * outer);
    gl.uniform1f(uniform("uShadowBlur"), settings.shadowBlur * outer);
    gl.uniform1f(uniform("uShadowStrength"), settings.shadowStrength);
    gl.uniform1f(uniform("uWash"), settings.wash);
    gl.uniform1f(uniform("uSoft"), settings.soft);
    gl.uniform3fv(uniform("uRimColor"), settings.rimColor);
    gl.uniform1f(uniform("uRimMetal"), settings.rimMetal);
    gl.uniform1f(uniform("uRimLips"), settings.rimLips);
    gl.uniform3fv(uniform("uGripColor"), settings.gripColor);
    gl.uniform1f(uniform("uGripRidges"), settings.gripRidges);
    gl.uniform1f(uniform("uGripGloss"), settings.gripGloss);
    gl.uniform2f(uniform("uHandleDir"), ...rotate([1, 1], angle));
    gl.uniform1f(uniform("uBackdrop"), backdrop);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // The lens moves as if held by its grip: a pose is where the hand is (offset from rest, in px)
  // and how far the wrist has turned (degrees, clockwise). The glass swings around the grip, so
  // turning the wrist while the hand moves draws an arc. The title turns with the glass.
  const gripReach = 1.9;  // grip center, in lens radii from the lens center along the handle
  let angle = 0;
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const rotate = ([x, y], degrees) => {
    const cos = Math.cos(radians(degrees)), sin = Math.sin(radians(degrees));
    return [x * cos - y * sin, x * sin + y * cos];
  };
  function place({hand: [handX, handY], turn}) {
    angle = turn;
    const reach = (wrap.offsetWidth / 2) * gripReach * Math.SQRT1_2;
    // Lens center relative to the grip, at rest and turned
    const [restX, restY] = [-reach, -reach];
    const [turnedX, turnedY] = rotate([restX, restY], turn);
    const offsetX = handX + turnedX - restX, offsetY = handY + turnedY - restY;
    wrap.style.transform = offsetX || offsetY || turn ? `translate(${offsetX}px, ${offsetY}px) rotate(${turn}deg)` : "";
  }
  const atRest = {hand: [0, 0], turn: 0};
  // Hand far enough down that the whole lens is off screen
  const offscreen = (handX, turn) => {
    const box = wrap.getBoundingClientRect(), radius = wrap.offsetWidth / 2;
    const restCenterY = box.top + box.height / 2;  // measured at rest
    const [, turnedY] = rotate([-radius * gripReach * Math.SQRT1_2, -radius * gripReach * Math.SQRT1_2], turn);
    return {hand: [handX, innerHeight + radius * 1.1 - restCenterY - turnedY - radius * gripReach * Math.SQRT1_2], turn};
  };

  // Animates between two poses. A timer lands the end pose even if animation frames stall
  // (background tab).
  let moving = null;
  // The title only shows once the lens is (nearly) all on screen, so it never appears cut off at
  // the screen edge: titleShown maps the animation's progress to the title's opacity
  const title = wrap.querySelector(".lens");
  const smoothstep = (edge0, edge1, x) => {
    const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  };
  const fadeIn = (progress) => smoothstep(0.6, 1, progress);
  const fadeOut = (progress) => 1 - smoothstep(0, 0.3, progress);
  // `after`: a promise to wait for before the delay starts counting; until then the lens stays hidden
  function move({from, to, duration, delay = 0, after, handEasing, turnEasing = handEasing, titleShown = () => 1, done}) {
    if (moving) moving.cancel();
    let start = Infinity;
    let frame, timer, cancelled = false;
    const between = (a, b, t) => a + (b - a) * t;
    function step() {
      if (cancelled) return;
      const progress = Math.min(1, Math.max(0, (performance.now() - start) / duration));
      const hand = handEasing(progress), turn = turnEasing(progress);
      place({hand: [between(from.hand[0], to.hand[0], hand), between(from.hand[1], to.hand[1], hand)], turn: between(from.turn, to.turn, turn)});
      const waiting = performance.now() < start;
      wrap.style.opacity = waiting ? 0 : "";
      title.style.opacity = titleShown(progress);
      canvas.hidden = waiting;
      render();
      if (progress < 1) frame = requestAnimationFrame(step);
      else finish();
    }
    function finish() {
      if (cancelled) return;
      cancelled = true;
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      place(to);
      wrap.style.opacity = "";
      title.style.opacity = titleShown(1);
      canvas.hidden = false;
      moving = null;
      done?.();
      render();
    }
    moving = {cancel: () => ((cancelled = true), cancelAnimationFrame(frame), clearTimeout(timer), (title.style.opacity = ""))};
    const begin = () => {
      if (cancelled) return;
      start = performance.now() + delay;
      timer = setTimeout(finish, delay + duration + 150);
    };
    if (after) after.then(begin);
    else begin();
    step();
  }
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeIn = (t) => t * t * t;
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  // Off the bottom, wrist turned: the way out, and the way back
  const awayPose = () => offscreen(innerWidth * 0.12, -38);

  // First time: once the photos have landed, the hand brings the lens up from the lower right,
  // the wrist straightening as it arrives.
  // It waits on the photos' own drop animations rather than a timer: the canvas paints the landed
  // pile behind the glass, so a lens that came in early would cover the photos still falling. The
  // drops are held behind the loading screen, and the browser can stall for a moment when they
  // start (drawing every photo for the first time), so a clock of our own would drift from them.
  function enterFirst() {
    canvas.hidden = !cover.classList.contains("active");
    // Opened on a later step: nothing to show until the talk comes back to the cover
    if (canvas.hidden || reduceMotion.matches) return render();
    backdrop = 1;
    const from = {hand: [innerWidth * 0.32, innerHeight * 0.45], turn: 28};
    // A drop cut short (the pile laid out again) counts as landed
    const landed = Promise.all(wall.getAnimations({subtree: true}).map((drop) => drop.finished.catch(() => {})));
    move({from, to: atRest, duration: 850, delay: 50, after: landed, handEasing: easeOut, turnEasing: easeInOut, titleShown: fadeIn});
  }
  // Leaving the cover: the hand drops away and the wrist turns, so the lens swings down in an arc
  // and off the bottom. .leaving keeps the cover's title on screen until it is gone.
  function leave() {
    if (reduceMotion.matches) return (canvas.hidden = true);
    backdrop = 0;
    cover.classList.add("leaving");
    move({from: atRest, to: awayPose(), duration: 550, handEasing: easeIn, turnEasing: easeInOut, titleShown: fadeOut, done: () => {
      title.style.opacity = "";
      cover.classList.remove("leaving");
      canvas.hidden = true;
    }});
  }
  // Coming back: the same arc in reverse, over the real wall, which is still fading back in
  function returnToCover() {
    cover.classList.remove("leaving");
    canvas.hidden = false;
    if (reduceMotion.matches) {
      backdrop = 1;
      place(atRest);
      return render();
    }
    backdrop = 0;
    place(atRest);
    move({from: awayPose(), to: atRest, duration: 600, handEasing: easeOut, turnEasing: easeInOut, titleShown: fadeIn, done: () => (backdrop = 1)});
  }

  let pending = false, running = Promise.resolve();
  // One paint at a time, so an older layout can't land after a newer one
  const rebuild = () => (running = running.then(paintAndRender));
  async function paintAndRender() {
    pending = false;
    if (!(await paintWall())) return;
    const first = !painted;
    painted = true;
    wrap.classList.add("gl");
    if (first) {
      markReady();
      return enterFirst();
    }
    render();
  }
  // A timer, not a frame: frames can stall (background tab) and a missed repaint would leave the
  // canvas stretched after a resize
  const schedule = () => {
    if (!pending && !disposed) setTimeout(rebuild, 30);
    pending = true;
  };
  // layoutPile() rewrites the pile's variables on load and on every resize
  const wallObserver = new MutationObserver(schedule);
  wallObserver.observe(wall, {subtree: true, childList: true, attributes: true, attributeFilter: ["style"]});
  addEventListener("resize", schedule);
  document.fonts.ready.then(schedule);
  let wasActive = cover.classList.contains("active");
  const coverObserver = new MutationObserver(() => {
    const active = cover.classList.contains("active");
    if (active === wasActive || !painted) return void (wasActive = active);
    wasActive = active;
    if (active) returnToCover();
    else leave();
  });
  coverObserver.observe(cover, {attributes: true, attributeFilter: ["class"]});
  const onContextLost = () => {
    canvas.hidden = true;
    wrap.classList.remove("gl");
  };
  canvas.addEventListener("webglcontextlost", onContextLost);
  schedule();

  const remove = () => {
    disposed = true;
    moving?.cancel();
    wallObserver.disconnect();
    coverObserver.disconnect();
    removeEventListener("resize", schedule);
    canvas.remove();
    cover.classList.remove("leaving");
    wrap.classList.remove("gl");
    wrap.style.transform = wrap.style.opacity = title.style.opacity = "";
    angle = 0;
  };
  return {ready, remove};
}
