// The two shaders: WALL paints the room behind everything, OBJF relights the pre-rendered objects.
// Every object is a set of pictures: lit warm, lit cool, alpha + normals, own colour, and for some a depth map.
export const VS = `#version 300 es
uniform vec2 res,pos,half_,piv;uniform vec2 rs;uniform float fx,grow;uniform vec4 sub;out vec2 uv;void main(){vec2 q=(vec2(gl_VertexID&1,gl_VertexID>>1)-.5)*grow+.5;uv=sub.xy+q*sub.zw;vec2 v=(q-piv)*2.*half_;v.x*=fx;v=vec2(v.x*rs.x-v.y*rs.y,v.x*rs.y+v.y*rs.x)+pos;gl_Position=vec4(v.x/res.x*2.-1.,1.-v.y/res.y*2.,0,1);}`;
const COMMON = `#version 300 es
precision highp float;out vec4 o;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.2;}
vec3 fc(vec3 v){return clamp((v*(2.51*v+.03))/(v*(2.43*v+.59)+.14),0.,1.);}
uniform vec3 lc;uniform vec4 lk,lo;
float beam(float d){return lk.w*(smoothstep(.215,.165,d)*(.62+.38*exp(-d*d*70.))+.10*exp(-d*d*9.));}
vec3 tone(vec3 x){float p=max(max(x.r,x.g),x.b)+1e-6;vec3 h=x/p*fc(vec3(p)).x;h+=(1.-h)*clamp((p-3.)/14.,0.,1.)*.6;return pow(h*.7+fc(x)*.3,vec3(1./2.2));}
`;
export const WALL =
  COMMON +
  `uniform vec2 res;uniform float warm,cool,time,p,ci,ls;uniform vec2 lamp,cur;
float pane(vec2 q){vec2 g=abs(q);float s=.018;float f=smoothstep(.62+s,.62-s,g.x)*smoothstep(.92+s,.92-s,g.y);f*=smoothstep(.022-s*.6,.022+s,abs(q.x));f*=smoothstep(.022-s*.6,.022+s,abs(abs(q.y)-.31));return f;}
void main(){vec2 f=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/res.y,c=res/res.y*.5;float pl=.86+.22*fbm(f*7.+vec2(0,p*.5))+.05*vn(f*90.);
vec2 q=f-c-vec2(-.18,-.02-p*.05+floor(p/11.)*0.);q.y+=q.x*.10;q.x+=q.y*.06;float w=pane(q)*(p<3.?1.:0.);vec2 q2=f-c-vec2(-.25,.05-(p-8.9)*.35);q2.y+=q2.x*.22;q2.x-=q2.y*.25;w+=pane(q2*.86)*smoothstep(7.8,8.1,p)*smoothstep(10.3,9.9,p)*.8;
vec3 x=vec3(.05,.085,.19)*(.10+w*.95)*cool;
vec2 d=(f-lamp)/max(ls,.3);float r2=dot(d,d);x+=vec3(1.,.40,.115)*warm*(.085/(r2+.16)+.020)*mix(.55,1.,ls);
vec2 e=f-cur;float cd=dot(e,e);x+=lc*ci*(lk.x*.0105/(cd+lk.y)+lk.z*.0006/(cd+.0012)+.17*beam(sqrt(cd)));
x*=pl;vec2 v=gl_FragCoord.xy/res-.5;x*=1.-dot(v,v)*.75;vec3 y=tone(x);y+=(h21(gl_FragCoord.xy+fract(time*.37)*97.)-.5)*.02;o=vec4(y,1);}`;
export const OBJF =
  COMMON +
  `in vec2 uv;uniform sampler2D W,C,X,D,La,Lb;uniform vec2 res,cur,lampd,px;uniform float warm,cool,ci,gain,blur,op,spin,lm,time,flipd;uniform int kind;
vec3 dec(vec3 e){e*=e;return e/max(1.-e,.004);}
uniform highp sampler2D Z;uniform vec4 cr;uniform vec2 tn;uniform vec3 Lc,H0,H1,H2;uniform float foc,gls,fe;
float zat(ivec2 i){ivec2 s=textureSize(Z,0);vec3 z=texelFetch(Z,clamp(i,ivec2(0),s-1),0).rgb*255.+.5;return (floor(z.r)*16.+floor(z.g/16.))/4095.*1.1+.35;}
float zlin(vec2 u){vec2 q=u*vec2(textureSize(Z,0))-.5,f=fract(q);ivec2 i=ivec2(floor(q));return mix(mix(zat(i),zat(i+ivec2(1,0)),f.x),mix(zat(i+ivec2(0,1)),zat(i+1),f.x),f.y);}
vec3 cam(vec2 u,float d){vec2 g=cr.xy+u*cr.zw;return vec3((g.x*2.-1.)*tn.x*d,(1.-2.*g.y)*tn.y*d,-d);}
vec2 scr(vec3 P){vec2 g=vec2(P.x/-P.z/tn.x*.5+.5,.5-P.y/-P.z/tn.y*.5);return (g-cr.xy)/cr.zw;}
// real light on the board: position from depth, a soft-edged lamp, marched shadows, blurred like the lens blurs
vec3 lantern(vec2 u,vec2 px){float d0=zlin(u),coc=foc*abs(d0-.60)/d0,j=fract(52.9829189*fract(dot(floor(px),vec2(.06711056,.00583715)))),t0;vec3 sum=vec3(0);
int m_=kind==5?8:12;for(int k=0;k<m_;k++){float an=2.39996*float(k)+6.2832*j,rr=sqrt((float(k)+.5)/float(m_));vec2 di=vec2(cos(an),sin(an));vec2 v=clamp(u+di*rr*coc*vec2(1.,1.7778)/cr.zw,vec2(.001),vec2(.999));
vec3 x=textureLod(X,v,0.).rgb,al=textureLod(D,v,0.).rgb;if(x.r<.2)continue;al*=al;vec2 n2=x.gb*2.-1.;vec3 N=vec3(n2,sqrt(max(.02,1.-dot(n2,n2))));vec3 P=cam(v,zlin(v)),T=Lc+vec3(di.yx*rr*(kind==5?.024:.009),0),d=T-P;float r2=dot(d,d);vec3 l=d/sqrt(r2);float nl=max(dot(N,l)*.93+.07,0.);if(nl<=0.)continue;
vec3 A=P+N*.0026;float o=1.;int n_=kind==5?26:14;for(int i=0;i<n_;i++){float t=(float(i)+fract(j+float(k)*.618))/float(n_);t*=t*.5+.5;vec3 Q=mix(A,T,t);vec2 q=scr(Q);if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)break;float dz=-Q.z-zat(ivec2(q*vec2(textureSize(Z,0))));o=min(o,1.-smoothstep(.002,.007,dz)*step(dz,.075));}
vec3 h=normalize(l+normalize(-P));sum+=(al*nl+pow(max(dot(N,h),0.),42.)*.09)*o/(r2+.0018);}
return lc*sum/float(m_)*.0125;}
uniform vec2 pos0;uniform float size0;
float groove(vec2 q,vec2 T,vec2 r,vec2 C,float h){vec3 L=vec3(C-q,h);float d2=dot(L,L);L/=sqrt(d2);vec3 Hh=normalize(L+vec3(0,0,1));float t=dot(Hh.xy,T),u=dot(Hh.xy,r);return (exp(-t*t*260.)+.16*exp(-t*t*24.))*exp(-u*u*2.2)*max(L.z,.0)*h/(d2);}
float ins(vec2 u){vec2 e=smoothstep(vec2(-.03),vec2(.0),u)*smoothstep(vec2(1.03),vec2(1.),u);return e.x*e.y;}
void main(){if(kind==1){float a=0.;for(int i=0;i<20;i++){float t=float(i)*2.4,r=sqrt(float(i)/20.);vec2 u=uv+vec2(cos(t),sin(t))*r*px*blur;a+=textureLod(X,u,3.).r*ins(u);}o=vec4(0,0,0,a/20.*op);return;}
if(kind==3){vec2 q=uv;float up=1.-q.y;float w=.06+.20*up,x=q.x-.5+(vn(vec2(up*3.-time*.35,time*.08))-.5)*.4*up;float s=smoothstep(w,0.,abs(x))*fbm(vec2(x*7.,up*4.-time*.5));vec3 k=(vec3(1.,.62,.36)*warm+vec3(.25,.4,.8)*cool*.4);float a=s*s*smoothstep(0.,.15,up)*(1.-up)*(1.-up)*.9*op;o=vec4(k*a,a*.5);return;}
vec4 w=vec4(0);vec3 c=vec3(0),al=vec3(0);vec2 nn=vec2(0);if(blur>0.){for(int i=0;i<28;i++){float t=float(i)*2.4,r=sqrt((float(i)+.5)/28.);vec2 u=uv+vec2(cos(t),sin(t))*r*px*blur;float I=ins(u);vec3 x=textureLod(X,u,2.).rgb;w+=I*vec4(dec(textureLod(W,u,2.).rgb),x.r);c+=I*dec(textureLod(C,u,2.).rgb);nn+=x.gb;al+=textureLod(D,u,1.).rgb;}w/=28.;c/=28.;nn/=28.;al/=28.;}else{vec3 x=texture(X,uv).rgb;w=vec4(dec(texture(W,uv).rgb),x.r);c=dec(texture(C,uv).rgb);nn=x.gb;al=texture(D,uv).rgb;}
float A=w.a;if(A<.004)discard;al*=al;vec2 n2=nn*2.-1.;vec3 N=vec3(n2.x*flipd,n2.y,sqrt(max(.02,1.-dot(n2,n2))));
vec3 k=vec3(1),add=vec3(0);
if(kind==2){vec2 q=(uv-.5)*vec2(1.,-1.);float R=length(q),aa=fwidth(R)*1.2+1e-5;vec2 r=q/max(R,1e-4);float s=sin(spin),cc=cos(spin);vec2 v=vec2(cc*q.x-s*q.y,s*q.x+cc*q.y)/.3236;v.x*=flipd;vec2 z=clamp(vec2(v.x+.5,.5-v.y),0.,1.);
float onL=smoothstep(.1625+aa,.1625-aa,R);vec3 lk=pow(mix(texture(La,z).rgb,texture(Lb,z).rgb,lm),vec3(2.2));lk*=1.-.30*smoothstep(.0055,0.,abs(R-.098))-.35*smoothstep(.006,.0,.1625-R);
vec3 base=max(w.rgb,vec3(0));k=mix(k,lk*1.6,onL);al=mix(al,vec3(.6),onL);
// grooves are circles: a lamp only glints where its light, the groove and your eye line up, a streak through the centre
float grooved=smoothstep(.1625,.168,R)*smoothstep(.4815,.478,R),dead=smoothstep(.20,.192,R);float g=mix(.72+.28*sin(R*900.)+.30*(vn(vec2(R*260.,3.))-.5),.55,dead);float an=atan(q.y,q.x)+spin;float gp=min(min(abs(R-.2115),abs(R-.2821)),min(abs(R-.3462),abs(R-.4135)));float gap=smoothstep(.0062,.0036,gp);g*=mix(1.,.10,gap);g*=1.+.07*sin(an*2.)+.05*sin(an*5.+1.);
vec2 T=vec2(-r.y,r.x);vec2 Cc=(cur-pos0)/size0*vec2(1,-1),Cl=lampd/size0*vec2(1,-1);
add+=lc*ci*groove(q,T,r,Cc,.17)*g*.050;add+=vec3(1.,.50,.21)*warm*groove(q,T,r,Cl,.75)*g*.62;add+=vec3(.22,.36,.85)*cool*groove(q,T,r,vec2(-1.5,1.5),1.1)*g*1.1;add+=(vec3(.9,.8,.7)*(warm*.020+cool*.010)*smoothstep(.0012,.0004,abs(gp-.0045)))*(1.-gap*.8);add*=grooved;
// the metal pin through the middle
float pin=smoothstep(.0135+aa,.0135-aa,R);vec2 pn=q/.0135;float pz=sqrt(max(0.,1.-dot(pn,pn)));vec3 n=normalize(vec3(pn,pz+.25));float hi=pow(max(dot(n,normalize(vec3(normalize(Cl+1e-4)*.7,.8))),0.),10.),hm=pow(max(dot(n,normalize(vec3(-.6,.6,.8))),0.),10.);k*=1.-.75*smoothstep(.026,.0135,R)*onL;k=mix(k,vec3(.30),pin);add+=pin*(vec3(1.,.62,.34)*warm*hi*.9+vec3(.4,.6,1.)*cool*hm*.5);}
if(kind==5){vec3 g=vec3(uv,1.),q=vec3(dot(H0,g),dot(H1,g),dot(H2,g));vec2 L=q.xy/q.z/.0505;float R=length(L),aa=min(fwidth(R)*1.2,.06),s=sin(spin),cc=cos(spin);vec2 v=vec2(cc*L.x-s*L.y,s*L.x+cc*L.y)*.5;vec2 z=clamp(vec2(v.x+.5,.5-v.y),0.,1.);vec3 t=pow(mix(texture(La,z).rgb,texture(Lb,z).rgb,lm),vec3(2.2));float on=step(q.z,0.)*0.+smoothstep(1.+aa,1.-aa,R);k=mix(k,t*.95*smoothstep(.045,.075,R),on);al=mix(al,t,on);float gr=smoothstep(1.02,1.06,R)*smoothstep(2.96,2.9,R),an=atan(L.y,L.x)+spin;k*=1.+gr*(.16*sin(an*2.)+.10*sin(an*5.+1.));}
vec3 x=(w.rgb*warm*gain+c*vec3(.75,.95,1.25)*cool)*k+add*A;
vec2 fp=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);float bm=beam(length(cur-fp)/res.y);if(ci<.002){}else if(kind>=4)x+=lantern(uv,gl_FragCoord.xy)*ci*A*mix(lo.x,bm*3.4,step(.5,lk.w))*(kind==5?k*4.5:vec3(1));else if(gls>0.){vec2 dv=(cur-fp)/res.y*vec2(1,-1);float d2=dot(dv,dv),at=1./(1.+d2*11.);vec2 g2=textureLod(X,uv,1.6).gb*2.-1.;vec3 Ng=normalize(vec3(g2,sqrt(max(.03,1.-dot(g2,g2)))));float cg=fe;vec2 wv=vec2(vn(uv*5.+3.),vn(uv*5.+19.))-.5;Ng=normalize(Ng+vec3(wv*.55*cg,0.));float th=pow(1.-abs(2.*vn(uv*vec2(4.,3.)+dv*2.5+wv*2.)-1.),4.)*cg*exp(-d2*9.);vec3 L=normalize(vec3(dv,.20)),V=vec3(0,0,1);float fr=.06+.94*pow(1.-Ng.z,3.5);
// reflection: a small hard glint and a wide soft one; Prism spreads the glint by colour
vec3 sp_;for(int i=0;i<3;i++){vec3 Hh=normalize(L+V+vec3(dv*(gls-1.)*(float(i)-1.)*.75,0.));float nh=max(dot(Ng,Hh),0.);sp_[i]=pow(nh,170.)*1.5+pow(nh,22.)*.13;}
// refraction: what enters on the near side gathers on the far side
float far_=max(dot(Ng.xy,-normalize(dv+1e-4))*smoothstep(.0,.06,sqrt(d2)),0.),ga=pow(far_,3.)*(1.-Ng.z*.55);vec3 tint=al/max(max(al.r,al.g),max(al.b,.05));vec3 thr=mix(vec3(1.),.55+.45*cos(6.283*(far_*1.6+vec3(0.,.33,.67))),(gls-1.)*.95);
if(cg>0.)tint=mix(vec3(1.,.50,.16),tint,.25);x+=ci*A*(mix(vec3(1.,.60,.26),thr*1.3,(gls-1.)*.8)*th*.24+vec3(1.,.72,.46)*sp_*(.45+fr)*at*1.9+lc*mix(tint,vec3(.9),(gls-1.)*.45)*thr*ga*at*mix(.85,1.3,gls-1.)+lc*tint*exp(-d2*22.)*.42*(.4+Ng.z)+vec3(1.,.66,.38)*fr*at*.34);x+=c*vec3(.75,.95,1.25)*cool*fr*.5*k;}
else{vec3 l=vec3((cur-fp)/res.y*vec2(1,-1),lo.y);float d2=dot(l,l);x+=lc*ci*al*k*A*max(dot(N,l/sqrt(d2)),0.)*(lo.x*.05/(d2+lo.z)*(1.-lk.w)+bm*1.5);}
vec3 y=tone(x/A);y+=(h21(gl_FragCoord.xy+fract(time*.37)*97.)-.5)*.02;if(kind==5)A*=smoothstep(0.,fe,uv.y)*smoothstep(0.,fe*.5,1.-uv.y);o=vec4(y*A,A)*op;}`;
