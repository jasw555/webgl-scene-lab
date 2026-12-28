// 在局部东、北、天坐标中投射海平面，按视距衰减细浪，避免地平线闪烁。
float hash21(vec2 p) {
    vec3 q = fract(p.xyx * vec3(.1031, .1030, .0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
}
float swell(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = fract(p);
    f = f*f*(3.-2.*f);
    return mix(mix(hash21(cell), hash21(cell+vec2(1.,0.)),f.x),
               mix(hash21(cell+vec2(0.,1.)), hash21(cell+1.),f.x), f.y);
}
float waves(vec2 p, float detail) {
    vec2 drift = vec2(clockTime*.4, clockTime*.57);
    p = mat2(.86,-.51,.51,.86)*p;
    p.y *= 3.1;
    float a = swell(p*.041+drift*.18);
    float b = swell(p*.19-drift*.37+a*2.);
    float c = swell(p*.43+drift*.72+vec2(a,b)*2.5);
    float d = swell(p*1.26-drift+vec2(b,c)*3.);
    return .28*a+.26*b+.24*c+.22*mix(.5,d,detail);
}
vec3 horizon(vec3 rd, float glow) {
    float v = max(rd.z,0.);
    vec2 p = rd.xy / (.1+v);
    p.x += clockTime*.002;
    float cloud = .62*swell(p*vec2(1.1,3.4))+.25*swell(p*6.)+.13*swell(p*15.);
    vec3 low = mix(vec3(.9,.69,.69), vec3(.93,.79,.72), glow);
    vec3 sky = mix(low, vec3(.22,.41,.6), smoothstep(0.,.27,v));
    sky += (cloud-.5)*vec3(.32,.29,.28);
    sky += glow * .04;
    vec3 dusk = mix(vec3(.16,.32,.47), vec3(.015,.042,.117), smoothstep(0.,.27,v));
    return mix(sky, dusk+cloud*.04, nightMix);
}
vec3 waterColor(vec3 rd, float glow, float alignment) {
    float depth = -rd.z;
    float range = (cameraLocal.z + 30.*seabed) / max(.0001, depth);
    vec2 p = cameraLocal.xy + range * rd.xy;
    if (seabed > .5) {
        float silt = swell(p*.009)*.48+swell(p*.032)*.26+swell(p*.085)*.16+swell(p*.28)*.10;
        vec2 g = abs(fract(p/50.+.5)-.5)/max(fwidth(p/50.),vec2(.001));
        float grid = 1.-min(1.,min(g.x,g.y));
        return vec3(.012,.084,.13)+vec3(.038,.16,.24)*silt+grid*vec3(.023,.043,.051);
    }
    float detail = 1.-smoothstep(160.,900.,range);
    float wave = (waves(p,detail)-.5)*(.28+.72*smoothstep(.008,.22,depth))*(.54+.46*detail);
    float haze = exp(-depth*7.);
    float sparkle = smoothstep(.125,.31,wave);
    float broad = mix(.54,swell(p*.011+wave*.77),smoothstep(.045,.23,depth));
    vec3 deep = vec3(.037,.231,.31);
    vec3 mid = mix(vec3(.135,.36,.5),vec3(.74,.48,.57),smoothstep(.2,.85,broad));
    vec3 rgb = mix(deep, mid, exp(-3.7*depth+wave*.7));
    rgb = mix(rgb, vec3(.91,.82,.807), haze);
    rgb += (1.-haze)*(wave*.54 + sparkle*.23);
    float shine = exp(-alignment*19.)*exp(-depth*3.58);
    float streak = exp(-alignment*650.)*exp(-depth*3.7)*smoothstep(.015,.12,depth);
    rgb = mix(rgb, vec3(1.,.88,.71), min(1., shine*1.19));
    rgb += vec3(1.,.94,.76)*(shine*(.07+wave*1.07)+streak*(.55+wave*2.6)+sparkle*glow*.33);
    vec3 dark = vec3(.012,.084,.14)+haze*vec3(.11,.19,.27)+wave*vec3(.06,.17,.22);
    dark += vec3(.28,.57,.79)*(shine*(.22+wave)+streak*(.46+wave*2.));
    rgb = mix(rgb, dark, nightMix);

    // 反射视线与各排塔筒相交，波面扰动映像，塔底叠加白色浪花。
    float row = clamp(floor(p.y/179.+.5),0.,3.);
    vec2 offset = vec2(mod(p.x-36.*mod(row,2.)+94.,188.)-94.,p.y-row*179.);
    float foam = (1.-smoothstep(2.,9.,length(offset)+wave*7.))*step(abs(p.x-36.*mod(row,2.)),460.);
    rgb += foam * vec3(.23,.32,.34)*(.58+wave*3.);
    if (abs(rd.y)>.08 && range<1800.) {
        for (int i=0; i<4; i++) {
            float dist = (float(i)*179.-p.y)/rd.y;
            float h = dist*depth;
            float x = p.x+dist*rd.x-36.*mod(float(i),2.);
            float gap = abs(mod(x+94.,188.)-94.+wave*(6.+h*.76));
            float tower = (1.-smoothstep(1.,2.42,gap))*step(abs(x),442.)*step(0.,h)*(1.-smoothstep(23.,58.,h));
            vec3 paint = mix(vec3(.84,.56,.18), vec3(.71,.85,.95),step(6.,h));
            rgb = mix(rgb,paint,tower*(.29+wave*.74)*(1.-nightMix*.62));
        }
    }
    return rgb;
}
czm_material czm_getMaterial(czm_materialInput surface) {
    czm_material result = czm_getDefaultMaterial(surface);
    vec3 rd = normalize(mat3(czm_inverseModelView) * (-surface.positionToEyeEC));
    vec3 sun = normalize(vec3(-.38,.925,.027));
    float alignment = 1.-dot(rd.xy/max(.0001,length(rd.xy)),sun.xy);
    float glow = exp(-alignment*8.);
    vec3 sky = horizon(rd,glow);
    sky = clamp(sky + vec3(.21,.135,.073)*exp(-length(rd-sun)*28.),0.,.987);
    sky = mix(sky, vec3(1.,1.,.949),1.-smoothstep(.010,.012,length(rd-sun)));
    vec3 col = rd.z<0. ? waterColor(rd,glow,alignment) : sky;
    result.diffuse = mix(col, sky, smoothstep(-.022,0.,rd.z));
    result.alpha = 1.;
    return result;
}
