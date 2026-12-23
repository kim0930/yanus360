(() => {
  const tour = document.getElementById('tour');
  if (!tour) return;

  const canvas = tour.querySelector('canvas');
  const zoomIn = tour.querySelector('[data-zoom="in"]');
  const zoomOut = tour.querySelector('[data-zoom="out"]');
  const photo = new Image();
  const rad = Math.PI / 180;
  let yaw = -75, pitch = 0, fov = 70;
  let render, frame, drag;

  // Project each camera ray onto the longitude and latitude of the photo.
  function panorama(gl) {
    const program = gl.createProgram();
    function shader(type, source) {
      const part = gl.createShader(type);
      gl.shaderSource(part, '#version 300 es\n' + source);
      gl.compileShader(part);
      gl.attachShader(program, part);
      gl.deleteShader(part);
    }
    shader(gl.VERTEX_SHADER, `
      out vec2 point;
      void main() {
        point = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
        gl_Position = vec4(point, 0.0, 1.0);
      }`);
    shader(gl.FRAGMENT_SHADER, `
      precision highp float;
      in vec2 point;
      uniform sampler2D photo;
      uniform vec4 camera;
      out vec4 color;
      void main() {
        vec3 ray = normalize(vec3(point * camera.xy, 1.0));
        float c = cos(camera.w), s = sin(camera.w);
        float y = ray.y * c + ray.z * s;
        float z = ray.z * c - ray.y * s;
        vec2 uv = vec2(atan(ray.x, z) + camera.z, -asin(clamp(y, -1.0, 1.0)));
        color = texture(photo, 0.5 + uv / vec2(6.2831853, 3.1415927));
      }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return flatView;
    gl.useProgram(program);
    const camera = gl.getUniformLocation(program, 'camera');
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, photo);
    return (w, h) => {
      const scale = Math.tan(fov * rad / 2);
      gl.viewport(0, 0, w, h);
      gl.uniform4f(camera, scale * w / h, scale, yaw * rad, pitch * rad);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }

  // Keep horizontal wrapping and zoom available without GPU support.
  function flatView(w, h) {
    const height = Math.max(h, w / 2) * 180 / fov;
    const x = w / 2 - height * (1 + yaw / 180);
    const y = Math.max(h - height, Math.min(0, h / 2 - height * (0.5 - pitch / 180)));
    canvas.style.background = `url("${photo.src}") ${x}px ${y}px / ${2 * height}px ${height}px repeat-x`;
  }

  function draw() {
    frame = null;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    if (!photo.src) {
      photo.src = tour.dataset.url;
      return;
    }
    if (!render) return;
    if (render === flatView) return flatView(w, h);
    const ratio = Math.min(2, window.devicePixelRatio);
    if (canvas.width !== Math.round(w * ratio)) canvas.width = Math.round(w * ratio);
    if (canvas.height !== Math.round(h * ratio)) canvas.height = Math.round(h * ratio);
    render(canvas.width, canvas.height);
  }

  function update(dx = 0, dy = 0, zoom = 0) {
    yaw = (yaw + dx) % 360;
    pitch = Math.max(-75, Math.min(75, pitch + dy));
    fov = Math.max(40, Math.min(90, fov + zoom));
    zoomIn.disabled = fov === 40;
    zoomOut.disabled = fov === 90;
    if (!frame) frame = requestAnimationFrame(draw);
  }

  photo.onload = () => {
    const gl = canvas.getContext('webgl2', { antialias: false, depth: false });
    render = gl ? panorama(gl) : flatView;
    update();
  };
  canvas.addEventListener('webglcontextlost', () => {
    render = flatView;
    update();
  });
  new ResizeObserver(() => update()).observe(canvas);

  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary) return;
    canvas.setPointerCapture(e.pointerId);
    drag = e;
  });
  canvas.addEventListener('pointermove', e => {
    if (drag?.pointerId !== e.pointerId || !canvas.clientHeight) return;
    const step = fov / canvas.clientHeight;
    update((drag.clientX - e.clientX) * step, (e.clientY - drag.clientY) * step);
    drag = e;
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });

  zoomIn.onclick = () => update(0, 0, -10);
  zoomOut.onclick = () => update(0, 0, 10);
  canvas.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const actions = {
      ArrowLeft: [-5], ArrowRight: [5], ArrowUp: [0, 5], ArrowDown: [0, -5],
      '+': [0, 0, -10], '=': [0, 0, -10], '-': [0, 0, 10],
    };
    if (!actions[e.key]) return;
    e.preventDefault();
    update(...actions[e.key]);
  });
})();
