/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import type { PatrolUniforms } from './uniforms';
import { FLIGHT_HEIGHT, ROW_GAP, ROWS, PANEL_Y, TILT, LENGTH, WIDTH, panelX } from './mission.ts';
import { BEAM_SLOPE, RIM_TRAVEL } from './scan.ts';

// 沿视线积分扫描光锥的密度，在倾斜组件或地面处截断光束。
export function scanner(uniforms: PatrolUniforms): T.Mesh {
  const height = FLIGHT_HEIGHT + 0.3;
  const geometry = new T.ConeGeometry(height * BEAM_SLOPE * 1.035, height, 72, 1, true);
  geometry.translate(0, -height / 2, 0);
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 world;void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
    fragmentShader: `uniform vec3 sensor;uniform float missionTime;uniform int latestPacket;
      uniform highp sampler2D packetTable;varying vec3 world;
      const float slope=${BEAM_SLOPE.toFixed(4)};
      const float travel=${RIM_TRAVEL.toFixed(8)};
      const float shell=slope*1.035;
      float band(vec3 p,vec4 packet,vec2 velocity) {
        float depth=packet.y-p.y;
        float r=max(.02,depth*slope);
        vec2 center=packet.xz+velocity*depth*travel;
        float edge=(length(p.xz-center)/r-.83)/.17;
        float slice=(depth-(missionTime-packet.w)/travel)/(.062+.024*depth);
        return exp(-slice*slice-edge*edge)*smoothstep(.6,4.5,depth);
      }
      float opaqueDistance(vec3 origin,vec3 ray){
        float limit=ray.y<-.001?-origin.y/ray.y:100.;
        for(int i=-1;i<=1;i++){
          float row=floor(-sensor.z/${ROW_GAP.toFixed(4)}+.5)+float(i);
          if(row<0. || row>=${ROWS.toFixed(1)})continue;
          float rz=-row*${ROW_GAP.toFixed(4)}, tilt=${Math.tan(TILT).toFixed(6)};
          float den=ray.y+tilt*ray.z;
          if(abs(den)<.0001)continue;
          float t=(${PANEL_Y.toFixed(4)}-origin.y-tilt*(origin.z-rz))/den;
          vec3 hit=origin+t*ray;
          float left=${panelX(0).toFixed(4)}, pitch=${(panelX(1) - panelX(0)).toFixed(4)}, rack=${(panelX(4) - panelX(0)).toFixed(4)};
          float block=clamp(floor((hit.x-left+pitch*.5)/rack),0.,3.);
          float col=clamp(floor((hit.x-left-block*rack)/pitch+.5),0.,3.);
          float cx=left+block*rack+col*pitch;
          if(t>0. && abs(hit.x-cx)<${(WIDTH / 2).toFixed(4)} && abs(hit.z-rz)<${((Math.cos(TILT) * LENGTH) / 2).toFixed(4)})limit=min(limit,t);
        }
        return limit;
      }
      void main(){
        vec3 ray=normalize(world-cameraPosition);
        vec3 start=world-sensor;
        float a=dot(ray.xz,ray.xz)-shell*shell*ray.y*ray.y;
        float b=dot(start.xz,ray.xz)-shell*shell*start.y*ray.y;
        float exitDistance=a>.0001 ? max(.001,-2.*b/a) : 18.;
        float stepSize=min(opaqueDistance(world,ray),exitDistance)/24.;
        vec4 current=texelFetch(packetTable,ivec2(0,latestPacket),0);
        vec2 velocity=texelFetch(packetTable,ivec2(1,latestPacket),0).xy;
        int prev=max(0,latestPacket-1);
        vec4 previous=texelFetch(packetTable,ivec2(0,prev),0);
        vec2 prevVelocity=texelFetch(packetTable,ivec2(1,prev),0).xy;
        float haze=0.,light=0.;
        for(int i=0;i<24;i++){
          vec3 p=world+ray*(float(i)+.5)*stepSize;
          float depth=sensor.y-p.y;
          if(depth<=.015 || p.y<0.)continue;
          float r=length(p.xz-sensor.xz)/(depth*slope);
          float edge=1.-smoothstep(.92,1.025,r);
          float density=(.50+.60*smoothstep(.6,.96,r))*edge;
          haze+=stepSize*density/max(.24,depth*slope);
          light+=stepSize*max(band(p,current,velocity),band(p,previous,prevVelocity));
        }
        float veil=1.-exp(-.135*haze),shine=1.-exp(-.83*light);
        float alpha=veil+shine*(1.-veil);
        vec3 rgb=mix(vec3(.32,.54,.67),vec3(.65,.84,.96),shine/max(.001,alpha));
        gl_FragColor=vec4(rgb,alpha);
        #include <colorspace_fragment>
      }`,
  });
  const beam = new T.Mesh(geometry, material);
  beam.renderOrder = 4;
  return beam;
}
