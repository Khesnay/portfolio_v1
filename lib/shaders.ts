// Shader sources copied verbatim from the approved prototype.

export const VERTEX = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

export const BACKGROUND_FS = `precision mediump float;uniform vec2 uRes;uniform float uT,uAng;uniform vec3 uA,uB,uC;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.02+vec2(3.1,1.7);a*=.5;}return v;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
void main(){vec2 uv=gl_FragCoord.xy/uRes;float A=uRes.x/uRes.y;vec2 c=vec2(.5);float t=uT*.035;
vec2 dir=vec2(cos(uAng),sin(uAng));
float gpos=clamp(dot((uv-c)*vec2(A,1.),dir)/(.5*(abs(dir.x)*A+abs(dir.y)))*.5+.5,0.,1.);
vec3 col=mix(uB,uA,gpos);
vec2 p=rot(t*.9)*((uv-c)*vec2(A,1.));
vec2 o1=vec2(sin(t*1.7),cos(t*1.3))*.9,o2=vec2(cos(t*1.1),sin(t*1.9))*.9;
vec2 q=vec2(fbm(p*1.1+o1),fbm(p*1.1+vec2(5.2,1.3)+o2));
float f=fbm(rot(-t*.6)*p*1.4+q*2.+vec2(sin(t*.8),cos(t*.7)));
vec2 w=vec2(.1*sin(uT*.05),.1*cos(uT*.043));
vec2 c1=c+dir*vec2(.34,.3)+w,c2=c-dir*vec2(.36,.32)-w*.8;
float g1=smoothstep(.95,0.,distance(uv,c1)*1.25);float g2=smoothstep(.8,0.,distance(uv,c2)*1.4);
col+=uC*(g1*.42+g1*f*.35)+uC*g2*.12*f;
col+=uA*smoothstep(.5,.95,f)*.55;
float v=smoothstep(1.2,.3,distance(uv,vec2(.5,.55)));col*=mix(.6,1.,v);
col+=(h(floor(gl_FragCoord.xy)+fract(uT*13.)*61.)-.5)*.05;
gl_FragColor=vec4(col,1.);}`;

export const HALFTONE_FS = `precision highp float;uniform vec2 uRes;uniform float uTime,uDot,uChroma,uEdge,uRound,uBend,uRefl,uScale;
float sdBox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*noise(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
vec3 flow(vec2 p,float t){vec2 q=vec2(fbm(p*.55+vec2(0.,t*.32)),fbm(p*.55+vec2(5.2,-t*.27)));vec2 r=vec2(fbm(p*.7+1.3*q+vec2(1.7,9.2)+t*.22),fbm(p*.7+1.3*q+vec2(8.3,2.8)-t*.19));float v=fbm(p*.65+1.4*r+vec2(t*.12,-t*.1));v=(v-.3)*2.1;return vec3(v,r-.5);}
float rimLight(vec2 p,float d,float t){return exp(-abs(d)*9.)*(.35+.65*fbm(p*2.2+vec2(-t*.4,t*.3)));}
float light(float v,vec2 p,float d,float t){float band=smoothstep(.02,.78,v);float sweep=smoothstep(.38,.82,fbm(p*.5+vec2(t*.42,-t*.36)+11.)*1.3-.05);float sweep2=smoothstep(.38,.82,fbm(p*.45+vec2(-t*.33,t*.47)+27.)*1.3-.05);band=max(band,max(sweep,sweep2)*.8);return clamp(band*.95+rimLight(p,d,t)*uEdge*.8,0.,1.);}
void main(){vec2 frag=gl_FragCoord.xy;float A=uRes.x/uRes.y;vec2 p=(frag/uRes)*2.-1.;p.y=-p.y;p.x*=A;vec2 BX=vec2(A+.1,1.1);float t=uTime;
float d=sdBox(p,BX,uRound);float mask=smoothstep(.1,-.07,d);float s=uDot*uScale;float e=.02;vec3 f0=flow(p,t);
vec2 g=vec2(flow(p+vec2(e,0.),t).x-f0.x,-(flow(p+vec2(0.,e),t).x-f0.x))/e;float gl=length(g);vec2 gn=g/max(gl,1e-4);
vec2 warp=(g*.12+f0.yz*vec2(1.,-1.)*1.6)*uBend*s*smoothstep(.12,-.1,d);vec2 fw=frag+warp;
float c30=.8660254,s30=.5;vec2 q=mat2(c30,-s30,s30,c30)*fw/s;vec2 r=vec2(1.,1.7320508);vec2 h=r*.5;vec2 a=mod(q,r)-h,b=mod(q-h,r)-h;vec2 gv=dot(a,a)<dot(b,b)?a:b;vec2 id=q-gv;
vec2 cellPx=mat2(c30,s30,-s30,c30)*id*s;vec2 cp=(cellPx/uRes)*2.-1.;cp.y=-cp.y;cp.x*=A;
float dc=sdBox(cp,BX,uRound);float vc=flow(cp,t).x;float L=light(vc,cp,dc,t)*smoothstep(.1,-.07,dc);
float rad=.52*sqrt(L);vec2 ln=mat2(c30,-s30,s30,c30)*gn;float squash=1.+uBend*min(gl*.5,1.5)*.25;vec2 gvs=gv+ln*dot(gv,ln)*(squash-1.);float dist=length(gvs);float aa=1.2/s;float dotA=smoothstep(rad+aa,rad-aa,dist);
float k=mod(floor(id.x+2.*id.y+.5),3.);vec3 sub=k<.5?vec3(1.,.45,.55):k<1.5?vec3(.45,1.,.6):vec3(.55,.55,1.);float hue=t*.35+dot(cp,vec2(1.3,.8))+hash(id)*.6;vec3 drift=.5+.5*cos(6.2831*(hue+vec3(0.,.33,.67)));
vec3 fc=flow(cp,t+7.);vec3 blue=vec3(.55,.72,1.),gold=vec3(1.,.82,.5),violet=vec3(.82,.62,1.);vec3 lightCol=mix(mix(blue,gold,smoothstep(-.12,.12,fc.y)),violet,smoothstep(-.05,.2,fc.z));
vec3 tint=mix(lightCol,mix(sub,drift,.5),.3);float wash=smoothstep(.5,1.,L);vec3 dotCol=mix(vec3(.92),tint,uChroma*(1.-wash*.45));
float rimW=clamp(rimLight(cp,dc,t)*uEdge*1.1,0.,1.);dotCol=mix(dotCol,vec3(.96,.97,1.),rimW);float bright=.24+.76*L;
float side=clamp(dot(normalize(gvs+1e-5),ln)*.5+.5,0.,1.);float hl=pow(side,3.)*smoothstep(rad,rad*.15,dist)*min(gl*.3,1.);float glint=pow(max(0.,1.-abs(vc-.8)*5.),3.)*smoothstep(.1,-.07,dc);
dotCol+=uRefl*(hl*.35+glint*.25);bright+=uRefl*glint*.2;gl_FragColor=vec4(dotCol*bright,dotA*mask);}`;
