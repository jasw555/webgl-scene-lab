// 环面的参数方向分别闭合一周。重算切向量，使波纹同时改变轮廓、折射和高光。
export const glassVertex = /* glsl */ `
  uniform float clockTime, strength;
  uniform vec3 pointer;
  varying vec3 vNormal, vEye;
  varying vec4 vClip;

  vec3 surface(vec2 angles) {
    float a = angles.x, b = angles.y;
    vec3 radial = vec3(cos(a), sin(a), 0.);
    vec3 n = radial * cos(b) + vec3(0., 0., sin(b));
    vec3 p = 1.34 * radial + 0.42 * n;
    float d = distance(p, pointer);
    float wave = 0.032 * sin(4. * a + clockTime) * cos(2. * b - clockTime * 0.7)
               + 0.012 * cos(7. * a - b - 1.4 * clockTime)
               + 0.086 * strength * cos(13. * d - 6. * clockTime) * exp(-1.9 * d * d);
    return p + wave * n;
  }

  void main() {
    vec2 a = uv * 6.28318530718;
    vec3 p = surface(a);
    vec2 eps = vec2(.003, 0.);
    vec3 tangent = surface(a + eps.xy) - surface(a - eps.xy);
    vec3 bitangent = surface(a + eps.yx) - surface(a - eps.yx);
    vNormal = normalMatrix * normalize(cross(tangent, bitangent));
    vec4 eyePos = modelViewMatrix * vec4(p, 1.);
    vEye = -eyePos.xyz;
    vClip = projectionMatrix * eyePos;
    gl_Position = vClip;
  }
`;

// 在离屏方阵上按波长分开采样。展台的条形软灯用反射向量直接求值。
export const glassFragment = /* glsl */ `
  uniform sampler2D sceneImage;
  uniform float dispersion, aspect;
  varying vec3 vNormal, vEye;
  varying vec4 vClip;

  float strip(float x, float width) {
    return 1. - smoothstep(width * .48, width, abs(x));
  }

  void main() {
    vec3 n = normalize(vNormal), eye = normalize(vEye);
    vec3 r = reflect(-eye, n);
    vec3 t = refract(-eye, n, 1. / 1.48);
    float edge = 1. - max(0., dot(n, eye));
    float fresnel = .05 + .95 * pow(edge, 3.);
    vec2 st = .5 + .5 * vClip.xy / vClip.w;
    vec2 offset = (t.xy + eye.xy) * vec2(1. / aspect, 1.) * (.24 + .12 * edge);
    vec3 glass = vec3(
      texture2D(sceneImage, st + offset * (1. + dispersion)).r,
      texture2D(sceneImage, st + offset).g,
      texture2D(sceneImage, st + offset * (1. - dispersion)).b
    );
    vec3 prism = .5 + .5 * cos(6.28318 * (edge * 2. + r.x * .4 + vec3(0., .33, .67)));
    vec3 reflection = vec3(.04, .10, .21) + .38 * prism;
    reflection += vec3(.14, .87, 1.) * pow(max(0., -r.x), 4.);
    reflection += vec3(1., .35, .17) * pow(max(0., r.x), 6.);
    float film = strip(r.y + r.x * .25 - .64, .3) + strip(r.y - r.x * .32 + .72, .2);
    vec3 result = mix(glass * vec3(.79, .94, 1.) + vec3(.012, .036, .068), reflection, fresnel);
    result += film * (.12 + prism * .68) * (.32 + edge);
    result += vec3(.64, .96, 1.) * strip(r.y + .25 * r.x - .62, .072);
    result += vec3(1., .8, .69) * strip(r.x + .39 * r.z - .56, .035);
    result += 1.25 * prism * pow(edge, 8.);
    gl_FragColor = vec4(result, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export const backdropFragment = /* glsl */ `
  varying vec2 pos;
  void main() {
    vec3 c = vec3(.004, .008, .024);
    c += vec3(.025, .20, .34) * exp(-2.4 * distance(pos, vec2(-.35, .2)));
    c += vec3(.17, .045, .28) * exp(-2.8 * distance(pos, vec2(.42, -.25)));
    gl_FragColor = vec4(c, 1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
