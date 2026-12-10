const VERTEX_SHADER = `#version 300 es
precision highp float;
void main() {
  vec2 p = gl_VertexID == 0 ? vec2(-1.0, -1.0) :
           gl_VertexID == 1 ? vec2(3.0, -1.0) : vec2(-1.0, 3.0);
  gl_Position = vec4(p, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
uniform vec2 u_resolution;
uniform float u_time;
uniform float u_strength;
uniform float u_pixelRatio;
out vec4 fragColor;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float cssY = gl_FragCoord.y / max(u_pixelRatio, 1.0);
  float scan = smoothstep(0.78, 1.0, fract(cssY * 0.5));
  float grain = hash21(floor(gl_FragCoord.xy / max(u_pixelRatio, 1.0)) + floor(u_time * 24.0));
  float rollY = fract(u_time * 0.16 + 0.06);
  float roll = 1.0 - smoothstep(0.0, 0.012, abs(uv.y - rollY));
  float row = floor(uv.y * 220.0);
  float tearPick = hash21(vec2(row, floor(u_time * 10.0)));
  float tear = step(0.988, tearPick);
  float band = max(roll, tear);
  float alpha = u_strength * (0.018 + scan * 0.105 + (grain - 0.5) * 0.035 + band * 0.24);
  alpha = clamp(alpha, 0.0, 0.52);
  vec3 cyan = vec3(0.14, 0.86, 0.93);
  vec3 magenta = vec3(0.95, 0.22, 0.47);
  float tintMix = step(0.5, fract(uv.x * 1.7 + u_time * 0.035));
  fragColor = vec4(mix(cyan, magenta, tintMix), alpha);
}`;

type CRTShaderOptions = {
  screen: HTMLElement;
  overlay: HTMLElement;
  canvas: HTMLCanvasElement;
};

/** Crisp transparent CRT/VHS overlay. Gracefully falls back to CSS scanlines. */
export class CRTShader {
  private readonly screen: HTMLElement;
  private readonly overlay: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly gl: WebGL2RenderingContext | null;
  private readonly reducedMotion: boolean;
  private program: WebGLProgram | null = null;
  private uResolution: WebGLUniformLocation | null = null;
  private uTime: WebGLUniformLocation | null = null;
  private uStrength: WebGLUniformLocation | null = null;
  private uPixelRatio: WebGLUniformLocation | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private phaseObserver: MutationObserver | null = null;
  private frame = 0;
  private lastFrame = 0;
  private previousFrame = 0;
  private pixelRatio = 1;
  private strength = 0.24;
  private targetStrength = 0.24;
  private destroyed = false;

  constructor({ screen, overlay, canvas }: CRTShaderOptions) {
    this.screen = screen;
    this.overlay = overlay;
    this.canvas = canvas;
    this.gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      powerPreference: 'low-power',
    });
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!this.gl) {
      this.useCSSFallback();
      return;
    }

    try {
      this.program = this.createProgram(VERTEX_SHADER, FRAGMENT_SHADER);
      this.uResolution = this.gl.getUniformLocation(this.program, 'u_resolution');
      this.uTime = this.gl.getUniformLocation(this.program, 'u_time');
      this.uStrength = this.gl.getUniformLocation(this.program, 'u_strength');
      this.uPixelRatio = this.gl.getUniformLocation(this.program, 'u_pixelRatio');
      this.gl.useProgram(this.program);
      this.gl.enable(this.gl.BLEND);
      this.gl.blendFunc(this.gl.SRC_ALPHA, this.gl.ONE_MINUS_SRC_ALPHA);
      this.screen.classList.add('crt-webgl-ready');
      this.resizeObserver = new ResizeObserver(this.resize);
      this.resizeObserver.observe(this.screen);
      this.phaseObserver = new MutationObserver(this.syncPhase);
      this.phaseObserver.observe(this.overlay, { attributes: true, attributeFilter: ['class'] });
      window.addEventListener('resize', this.resize, { passive: true });
      this.resize();
      this.syncPhase();
      this.frame = requestAnimationFrame(this.render);
    } catch (error) {
      console.warn('Baked CRT shader unavailable; using CSS scanlines.', error);
      this.screen.classList.remove('crt-webgl-ready');
      this.useCSSFallback();
    }
  }

  private useCSSFallback(): void {
    this.screen.classList.add('crt-css-fallback');
    this.canvas.hidden = true;
  }

  private compile(type: number, source: string): WebGLShader {
    const gl = this.gl;
    if (!gl) throw new Error('WebGL2 is unavailable');
    const shader = gl.createShader(type);
    if (!shader) throw new Error('Could not create WebGL shader');
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const message = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(message || 'Shader compilation failed');
    }
    return shader;
  }

  private createProgram(vertexSource: string, fragmentSource: string): WebGLProgram {
    const gl = this.gl;
    if (!gl) throw new Error('WebGL2 is unavailable');
    const vertex = this.compile(gl.VERTEX_SHADER, vertexSource);
    const fragment = this.compile(gl.FRAGMENT_SHADER, fragmentSource);
    const program = gl.createProgram();
    if (!program) throw new Error('Could not create WebGL program');
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      const message = gl.getProgramInfoLog(program);
      gl.deleteProgram(program);
      throw new Error(message || 'Shader link failed');
    }
    return program;
  }

  private resize = (): void => {
    if (!this.gl || this.destroyed) return;
    const rect = this.screen.getBoundingClientRect();
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(rect.width * this.pixelRatio));
    const height = Math.max(1, Math.round(rect.height * this.pixelRatio));
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
      this.gl.viewport(0, 0, width, height);
    }
  };

  private syncPhase = (): void => {
    if (!this.gl) return;
    const tearing = this.overlay.classList.contains('phase-1') || this.overlay.classList.contains('phase-2');
    this.screen.classList.toggle('vhs-tracking', tearing);
    this.targetStrength = tearing ? 1.65 : this.overlay.classList.contains('active') ? 0.82 : 0.24;
    if (this.reducedMotion) this.targetStrength = Math.min(this.targetStrength, 0.42);
  };

  private render = (timestamp: number): void => {
    if (this.destroyed || !this.gl || !this.program) return;
    this.frame = requestAnimationFrame(this.render);
    if (document.hidden || timestamp - this.lastFrame < 1000 / 30) return;
    this.lastFrame = timestamp;
    const gl = this.gl;
    const delta = Math.min(0.1, (timestamp - (this.previousFrame || timestamp)) / 1000);
    this.previousFrame = timestamp;
    this.strength += (this.targetStrength - this.strength) * (1 - Math.exp(-delta * 9));
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.program);
    gl.uniform2f(this.uResolution, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.uTime, this.reducedMotion ? 0 : timestamp / 1000);
    gl.uniform1f(this.uStrength, this.strength);
    gl.uniform1f(this.uPixelRatio, this.pixelRatio);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  destroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.frame);
    this.resizeObserver?.disconnect();
    this.phaseObserver?.disconnect();
    window.removeEventListener('resize', this.resize);
    this.screen.classList.remove('vhs-tracking', 'crt-webgl-ready', 'crt-css-fallback');
    if (this.gl && this.program) this.gl.deleteProgram(this.program);
  }
}
