// Girişteki düğüm: kütüphanesiz WebGL2. Bir torus düğümü (p, q) boyunca çizilen tüp.
// Sadece hareket varken çizer; durunca GPU kullanmaz.
(() => {
  const host = document.querySelector('#knot');
  const nextButton = document.querySelector('#knot-next');
  const KNOTS = [[2, 3], [3, 4], [2, 5], [3, 5]];
  const RADIUS = [0.36, 0.25, 0.27, 0.21];
  const SAMPLES = 96, ALONG = 640, AROUND = 40;
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  const canvas = document.createElement('canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'A ribbed blue knot. Drag to rotate.');
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true });

  const fallback = () => {
    host.replaceChildren(Object.assign(new Image(), { src: 'assets/knot.webp', alt: '' }));
    nextButton.hidden = true;
  };
  if (!gl) return fallback();

  const VERTEX = `#version 300 es
  precision highp float;
  layout(location = 0) in vec2 uv;
  uniform vec2 pq; uniform float radius, grow, aspect, fit; uniform mat3 turn;
  uniform vec3 path[${SAMPLES}];
  uniform vec3 light;
  out vec3 vNormal, vAround, vView; out float vAngle, vShade, vOpen;
  const float TAU = 6.2831853;
  vec3 curve(float t) {
    float a = t * TAU;
    return vec3((2. + cos(pq.y * a)) * cos(pq.x * a), (2. + cos(pq.y * a)) * sin(pq.x * a), 1.25 * sin(pq.y * a)) * .62;
  }
  void main() {
    float t = uv.x * grow, a = uv.y * TAU;
    vec3 c = curve(t), d = curve(t + .0015);
    vec3 T = normalize(d - c), B = normalize(cross(T, c + d)), N = cross(B, T);
    // Çizilirken uçlar yuvarlak kapanır
    float edge = min(t, grow - t) * 60.;
    float r = radius * (grow > .999 ? 1. : sqrt(clamp(1. - pow(1. - min(edge, 1.), 2.), 0., 1.)));
    vec3 n = cos(a) * N + sin(a) * B;
    vec3 p = c + n * r;
    // Diğer kolların gölgesi ve temas karartması
    float shadow = 0., open = 1.;
    for (int i = 0; i < ${SAMPLES}; i++) {
      if (float(i) / ${SAMPLES}. > grow) break;
      vec3 v = path[i] - p; float dist = length(v), along = dot(v, light);
      float off = length(v - along * light);
      shadow = max(shadow, smoothstep(radius * 1.25, radius * .55, off) * smoothstep(radius, radius * 1.8, along));
      open -= max(dot(n, v / dist), 0.) * .055 * radius * radius / (dist * dist) * 3.;
    }
    vNormal = turn * n; vAround = turn * (cos(a) * B - sin(a) * N);
    vAngle = a + t * TAU * 2.; vShade = 1. - shadow; vOpen = clamp(open, .25, 1.);
    vec3 q = turn * p; vView = vec3(0, 0, 9.) - q;
    float w = 9. - q.z;
    gl_Position = vec4(q.x * fit / aspect * 9., q.y * fit * 9., (w - 9.) / 4. * w, w);
  }`;

  const FRAGMENT = `#version 300 es
  precision highp float;
  in vec3 vNormal, vAround, vView; in float vAngle, vShade, vOpen;
  uniform vec3 lightView;
  out vec4 color;
  void main() {
    float ribs = vAngle * 22.;
    float soft = 1. - smoothstep(.8, 2.6, fwidth(ribs));
    vec3 n = normalize(normalize(vNormal) + normalize(vAround) * sin(ribs) * .55 * soft);
    vec3 v = normalize(vView), h = normalize(lightView + v);
    float shade = mix(.06, 1., vShade);
    float diffuse = max(dot(n, lightView) * .85 + .15, 0.) * shade;
    float spec = pow(max(dot(n, h), 0.), 38.) * shade;
    float rim = pow(1. - max(dot(normalize(vNormal), v), 0.), 3.) * max(n.y * .5 + .5, 0.);
    float groove = 1. - .28 * soft * (.5 - .5 * cos(ribs));
    vec3 base = vec3(.05, .24, 1.);
    vec3 c = base * (diffuse * 1.12 + .035) * groove * vOpen + vec3(.55, .78, 1.) * spec * .4 + base * rim * .16;
    color = vec4(pow(c / (1. + c * .18), vec3(1. / 2.2)), 1.);
  }`;

  const compile = (type, source) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, source); gl.compileShader(s);
    return s;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return fallback();
  gl.useProgram(program);
  const at = name => gl.getUniformLocation(program, name);
  const U = Object.fromEntries(['pq', 'radius', 'grow', 'aspect', 'fit', 'turn', 'path', 'light', 'lightView'].map(n => [n, at(n)]));

  const uv = new Float32Array((ALONG + 1) * (AROUND + 1) * 2);
  const index = new Uint16Array(ALONG * AROUND * 6);
  for (let i = 0, k = 0, m = 0; i <= ALONG; i++) for (let j = 0; j <= AROUND; j++) {
    uv[k++] = i / ALONG; uv[k++] = j / AROUND;
    if (i < ALONG && j < AROUND) {
      const a = i * (AROUND + 1) + j, b = a + AROUND + 1;
      index.set([a, b, a + 1, b, b + 1, a + 1], m); m += 6;
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);

  // Dönüş matrisi (sütun öncelikli)
  const multiply = (a, b) => {
    const o = new Array(9);
    for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++)
      o[c * 3 + r] = a[r] * b[c * 3] + a[3 + r] * b[c * 3 + 1] + a[6 + r] * b[c * 3 + 2];
    return o;
  };
  const rotate = (x, y) => {
    const cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y);
    return multiply([1, 0, 0, 0, cx, sx, 0, -sx, cx], [cy, 0, -sy, 0, 1, 0, sy, 0, cy]);
  };
  const LIGHT = (v => v.map(n => n / Math.hypot(...v)))([-0.45, 0.75, 0.62]);

  let knot = 0, turn = rotate(-0.35, still.matches ? 0.4 : -0.65), vx = 0, vy = 0;
  let grow = still.matches ? 1 : 0, phase = still.matches ? 'rest' : 'draw';
  let clock = 0, last = 0, frame = 0, visible = true, dragging = false;

  function setKnot(i) {
    knot = i;
    const [p, q] = KNOTS[i], points = new Float32Array(SAMPLES * 3);
    for (let s = 0; s < SAMPLES; s++) {
      const a = s / SAMPLES * Math.PI * 2, r = 2 + Math.cos(q * a);
      points.set([r * Math.cos(p * a) * .62, r * Math.sin(p * a) * .62, 1.25 * Math.sin(q * a) * .62], s * 3);
    }
    gl.uniform3fv(U.path, points);
    gl.uniform2f(U.pq, p, q);
    gl.uniform1f(U.radius, RADIUS[i]);
  }

  function draw(now) {
    frame = 0;
    const dt = Math.min((now - last) / 1000 || 0.016, 0.1);
    last = now;
    if (phase === 'draw') {
      clock = Math.min(clock + dt / 1.9, 1);
      grow = 1 - Math.pow(1 - clock, 3);
      turn = multiply(rotate(0, dt * 1.1 * (1 - clock)), turn);
      if (clock === 1) { grow = 1; phase = 'rest'; }
    } else if (phase === 'undo') {
      clock = Math.max(clock - dt / 0.45, 0);
      grow = clock * clock;
      if (clock === 0) { turn = rotate(-0.35, -0.65); vx = vy = 0; setKnot((knot + 1) % KNOTS.length); phase = 'draw'; }
    }
    if (!dragging && (vx || vy)) {
      turn = multiply(rotate(vx * dt, vy * dt), turn);
      const keep = Math.exp(-dt * 2.2);
      vx *= keep; vy *= keep;
      if (Math.hypot(vx, vy) < 0.02) vx = vy = 0;
    }
    const { width, height } = canvas;
    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const aspect = width / height;
    gl.uniform1f(U.aspect, aspect);
    gl.uniform1f(U.fit, 0.345 * Math.min(aspect, 1));
    gl.uniform1f(U.grow, Math.max(grow, 0.0001));
    gl.uniformMatrix3fv(U.turn, false, turn);
    gl.uniform3fv(U.lightView, LIGHT);
    // Işığı nesne uzayına çevir (devrik matris)
    gl.uniform3fv(U.light, [0, 1, 2].map(c => turn[c * 3] * LIGHT[0] + turn[c * 3 + 1] * LIGHT[1] + turn[c * 3 + 2] * LIGHT[2]));
    gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0);
    if (phase !== 'rest' || (!dragging && (vx || vy))) wake();
  }
  function wake() {
    if (!frame && visible) frame = requestAnimationFrame(draw);
  }

  let px = 0, py = 0, pt = 0;
  canvas.addEventListener('pointerdown', event => {
    if (event.button) return;
    dragging = true; vx = vy = 0;
    px = event.clientX; py = event.clientY; pt = event.timeStamp;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (!dragging) return;
    const dx = (event.clientX - px) * 0.008, dy = (event.clientY - py) * 0.008;
    const dt = Math.max((event.timeStamp - pt) / 1000, 0.008);
    turn = multiply(rotate(dy, dx), turn);
    vx = Math.max(-6, Math.min(6, dy / dt)); vy = Math.max(-6, Math.min(6, dx / dt));
    px = event.clientX; py = event.clientY; pt = event.timeStamp;
    wake();
  });
  const release = event => {
    if (!dragging) return;
    dragging = false;
    if (still.matches || event.timeStamp - pt > 80) vx = vy = 0;
    wake();
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  nextButton.addEventListener('click', () => {
    if (still.matches) { setKnot((knot + 1) % KNOTS.length); return wake(); }
    phase = 'undo'; wake();
  });

  new ResizeObserver(() => {
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(host.clientWidth * scale));
    canvas.height = Math.max(1, Math.round(host.clientHeight * scale));
    if (frame) cancelAnimationFrame(frame);
    draw(performance.now());
  }).observe(host);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    last = performance.now();
    if (visible) wake();
  }).observe(host);
  canvas.addEventListener('webglcontextlost', () => { visible = false; fallback(); });

  setKnot(0);
  host.replaceChildren(canvas);
  nextButton.hidden = false;
})();
