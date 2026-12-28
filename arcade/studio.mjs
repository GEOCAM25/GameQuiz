// Shared finish for solid toys. All vectors here are in view space so the
// highlights follow the camera in both perspective and overhead views.
function addSoftbox(shader){
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
  float gqFacing = clamp(dot(normal, geometryViewDir),0.0,1.0);
  float gqEdge = 1.0 - gqFacing;
  vec3 gqReflection = reflect(-geometryViewDir, normal);
  float gqPanel = max(0.0, dot(gqReflection, normalize(vec3(-0.47,0.67,0.57))));
  float gqGloss = 1.0 - roughnessFactor;
  float gqSpark = smoothstep(0.90,0.996,gqPanel);
  vec3 gqRim = mix(vec3(0.36,0.49,1.0),vec3(1.0,0.76,0.42),smoothstep(-0.65,0.75,normal.y));
  outgoingLight += gqRim * gqEdge * gqEdge * (0.04 + 0.30*gqGloss);
  outgoingLight += vec3(1.0,0.94,0.85) * gqSpark*gqSpark * gqGloss*gqGloss * 0.65;
  #include <opaque_fragment>`)
}
export function studioMaterial(T,options){
 const material=new T.MeshStandardMaterial(options)
 material.onBeforeCompile=addSoftbox
 return material
}

// A moving highlight travels along the actual guide. The path and the
// endpoint stay fixed to the trajectory used by each game's physics.
export function guideLight(dots,t,radius,reduced){
 const phase=t*.006
 for(let i=0;i<dots.length;i++){
  const dot=dots[i]
  if(!dot.visible)continue
  const wave=reduced?0:Math.max(0,Math.cos(phase-i*.53))
  const size=radius*(1+.38*wave**4)
  dot.scale.x=dot.scale.z=size
 }
}
