/** Coordonnées en centimètres de la forme au repos. Les régions suivent le maillage lors de la flexion. */
export const vertexShader = `
attribute vec3 neutral;
attribute float ao;
varying vec3 rest, normalView;
varying float occlusion;
void main(){
 rest=neutral;
 normalView=normalMatrix*normal;
 occlusion=ao;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`
export const fragmentShader = `
uniform float zones[16];
varying vec3 rest, normalView;
varying float occlusion;

// Superellipses et lignes de séparation sur le relief naturel du maillage.
float oval(float a,float b,float w,float h){
 vec2 v=abs(vec2(a/w,b/h));
 return 1.-smoothstep(.85,1.08,dot(v,v));
}
float block(float a,float b,float w,float h){
 vec2 v=abs(vec2(a/w,b/h)); v*=v;
 return 1.-smoothstep(.8,1.2,dot(v,v));
}
float gate(float v,float low,float high){
 return smoothstep(low-.5,low+.5,v)*(1.-smoothstep(high-.5,high+.5,v));
}
void main(){
 float x=abs(rest.x),y=rest.y,z=rest.z;
 float front=smoothstep(1.,4.,z);
 float rear=1.-smoothstep(0.,3.,z);
 float chest=block(x-8.3, y-133.-.19*(x-8.),7.8,6.8-.13*(x-8.))*smoothstep(7.,10.,z);
 float shoulders=oval(x-20.+.18*(y-139.),y-139.,6.2,8.35)*smoothstep(14.,21.,x-.24*(y-139.));
 float arm=oval(x-22.6+.26*(y-126.),y-126.,5.9,10.6);
 float triceps=arm*(1.-smoothstep(1.7,2.4,z));
 float biceps=arm*smoothstep(2.9,4.2,z);
 float absBand=block(x-3.25,y-113.,3.2,14.4)*smoothstep(10.,12.5,z);
 float absMask=absBand*(1.-.52*max(gate(y+.15*x,119.7,120.1),max(gate(y+.08*x,113.8,114.3),gate(y+.07*x,108.,108.3))));
 float obliques=block(x-10.95-.06*(y-112.),y-113.+.9*(10.-x),4.45,12.6)*smoothstep(-2.,4.,z);
 float back=block(x-9.55-.23*(y-123.),y-123.,5.85+.08*(y-123.),14.3)*rear;
 float wing=11.4-.64*abs(y-141.)+.033*(y-141.)+.024*pow(abs(y-141.),2.);
 float upper=gate(x,.2,max(.0,wing))*gate(y,123.+1.68*x-.02*x*x,150.-.62*x)*rear;
 back*=1.-smoothstep(.0,.8,upper);
 float spine=oval(x-3.6,y-114.,3.1,15.)*rear;
 float glutes=block(x-8.75-.16*(y-90.),y-89.7-.25*(x-9.),8.1,8.65)*rear;
 float legX=x-(12.2-.098*(y-78.));
 float quads=max(oval(legX-2.,y-69.,5.65,14.3),oval(legX+2.9-.17*(y-68.),y-65.,3.4,11.8))*smoothstep(.8,5.6,z);
 float ham=oval(legX,y-67.,6.5,15.)*(1.-smoothstep(1.2,2.,z));
 float inner=oval(legX+6.3-.08*(y-73.),y-73.,4.5,10.8)*gate(z,-3.,11.);
 float hip=oval(x-9.85+.22*(y-88.),y-88.,3.3,8.6)*smoothstep(8.,11.,z);
 float calf=oval(x-17.85+.09*(y-34.),y-34.,5.85,13.)*rear;
 float ribs=block(x-8.25,y-122.+.44*(x-8.),7.9,4.65)*smoothstep(-4.,2.,z);
 float masks[16]=float[16](chest,shoulders,triceps,biceps,absMask,obliques,back,upper,spine,glutes,quads,ham,inner,hip,calf,ribs);
 float mainMask=0.,secondary=0.,form=0.;
 for(int i=0;i<16;i++){
   mainMask=max(mainMask,masks[i]*step(.9,zones[i]));
   secondary=max(secondary,masks[i]*step(.3,zones[i]));
   if(i!=13&&i!=15)form=max(form,masks[i]);
 }
 vec3 n=normalize(normalView);
 float key=max(0.,dot(n,normalize(vec3(-.72,.88,.86))));
 float fill=max(0.,dot(n,normalize(vec3(.86,.45,.28))));
 float edge=1.-clamp(n.z,0.,1.);
 float rim=pow(edge,2.1);
 float ao=clamp(occlusion,0.,1.);
 // Lignes des fibres ancrées dans la position de repos. Filtrage à distance par les dérivées.
 float band=x-.12*abs(y-42.)+.24*z;
 if(y>96.)band=x+.21*(y-115.)+.34*z;
 if(x<17. && y>98.)band=x*(1.-.00043*(y-120.)*(y-120.))+.16*z;
 if(y>122.&&y<145.&&x<17.) band=front>.6 ? (y-135.)*(.92+.0018*x*x)-x*.18 : y+.67*x;
 if(y>146.)band=x+.28*z;
 float line=band*7.8;
 float fibers=.6*sin(line)*(1.-smoothstep(1.7,4.8,fwidth(line)));
 fibers+=.4*sin(line*.51)*(1.-smoothstep(3.,8.,fwidth(line)));
 fibers*=1.-smoothstep(148.,158.,y);
 float detail=(.36+.46*key+.18*fill+.15*n.y)*(.24+.76*ao);
 float shape=.15*form+.22*edge+.18*fibers;
 float gleam=pow(max(0.,dot(n,normalize(vec3(-.35,.56,1.)))),15.)*ao;
 vec3 ice=vec3(.028,.21,.31)+vec3(.075,.35,.41)*(detail+shape);
 ice+=vec3(1.18,1.,.96)*rim+vec3(.11,.18,.21)*gleam;
 float opacity=.29+.18*detail+.36*edge+.25*rim+.09*form+.105*fibers;
 vec3 heat=mix(vec3(1.,.51,.39),vec3(1.,.105,.14),mainMask);
 heat*=.68+.46*detail+.1*fibers;
 heat+=vec3(.24,.23,.17)*rim+.16*gleam;
 gl_FragColor=vec4(mix(ice,heat,secondary),mix(opacity,.77+.19*mainMask,secondary));
}
`
