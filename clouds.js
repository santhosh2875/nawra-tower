// The opening: the camera flies out of sunset cloud and the tower appears. Real 3D cloud, drawn in code: each pixel walks through the cloud
// and adds up light. It is drawn small and scaled up (cloud is soft), and gets smaller by itself on a slow computer.
// Clouds.play(ms, onProgress) resolves when the sky is clear. Clouds.pen(canvas) draws single frames (used to check the look).
window.Clouds = (() => {
  const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FRAG = `precision highp float;uniform vec2 r;uniform float t;
  float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
    return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
      mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float big(vec3 p){return .62*n(p)+.38*n(p*2.03+3.1);}
  float shape(vec3 p){return .53*n(p)+.26*n(p*2.03+3.1)+.135*n(p*4.1+7.7)+.075*n(p*8.3+1.9);}
  void main(){
    vec2 uv=(gl_FragCoord.xy-.5*r)/r.y;
    vec3 rd=normalize(vec3(uv*1.25,1.)),ro=vec3(2.3,1.7,1.+5.2*t*(1.2-.35*t));
    vec3 sun=normalize(vec3(.75,.42,.35));
    float open=smoothstep(.14,1.08,t),jit=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
    vec4 c=vec4(0.);
    for(int i=0;i<30;i++){
      if(c.a>.985)break;
      float d=.12+(float(i)+jit)*.15;vec3 p=ro+rd*d;
      float away=length(uv*vec2(.75,1.)*(.5+.5*d));                       // it opens along the way ahead first
      float need=mix(.40,.80,open)+.16*open*(1.-smoothstep(.1,1.1,away))-.03*d*(1.-open);
      float den=(shape(p*1.15)-need)*6.0;
      if(den>0.){
        float lit=clamp((big(p*1.15)-big((p+sun*.42)*1.15))*1.7+.42,0.,1.);
        lit=lit*lit*(3.-2.*lit)*exp(-.32*den)+.1;
        vec3 col=mix(vec3(.47,.37,.45),vec3(1.,.74,.53),smoothstep(.02,.62,lit));
        col=mix(col,vec3(1.,.95,.87),smoothstep(.55,1.,lit));
        col=mix(col,vec3(.93,.72,.62),smoothstep(1.,4.8,d)*.55);          // haze far away
        float a=1.-exp(-min(den,1.6)*.62);
        c.rgb+=(1.-c.a)*a*col;c.a+=(1.-c.a)*a;
      }
    }
    c*=1.-smoothstep(.84,1.,t);
    gl_FragColor=c;
  }`;
  function pen(cv) {
    const gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, preserveDrawingBuffer: true }); if (!gl) return null;
    const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn('clouds:', gl.getProgramInfoLog(pr) || 'did not start'); return null; }
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    const ur = gl.getUniformLocation(pr, 'r'), ut = gl.getUniformLocation(pr, 't');
    return {
      size(long) { const k = long / Math.max(innerWidth, innerHeight); cv.width = Math.round(innerWidth * k); cv.height = Math.round(innerHeight * k); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(ur, cv.width, cv.height); },
      draw(t) { gl.uniform1f(ut, t); gl.drawArrays(gl.TRIANGLES, 0, 3); },
      end() { cv.style.display = 'none'; const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
    };
  }
  function play(ms, step) {
    const p = pen(document.getElementById('clouds'));
    return new Promise(done => {
      if (!p) { step(1); return done(); }
      let long = 520, t0 = 0, last = 0, slow = 0, skip = 0; p.size(long);
      const hurry = () => { skip = skip || performance.now(); };
      addEventListener('pointerdown', hurry); addEventListener('keydown', hurry);
      requestAnimationFrame(function frame(now) {
        t0 = t0 || now;
        if (last && now - last > 30) { if (++slow > 3 && long > 200) { long = Math.round(long * .72); p.size(long); slow = 0; } } last = now;
        let u = (now - t0) / ms; if (skip) u += (now - skip) / 350; u = Math.max(0, Math.min(1, u));
        p.draw(u); step(u);
        if (u < 1) return requestAnimationFrame(frame);
        removeEventListener('pointerdown', hurry); removeEventListener('keydown', hurry); p.end(); done();
      });
    });
  }
  return { play, pen };
})();
