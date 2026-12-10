// Optional WebGL view; simulation state is owned by production.html.
export async function createProductionView(host, onSelect) {
 const T=await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
 const {OrbitControls}=await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js');
 const renderer=new T.WebGLRenderer({antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0x101923);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.1,200);
 camera.position.set(21,19,28);
 const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,0,0);controls.minDistance=10;controls.maxDistance=65;controls.maxPolarAngle=Math.PI/2.05;
 scene.add(new T.HemisphereLight(0xe7f2ff,0x394050,2.4));const light=new T.DirectionalLight(0xffffff,2);light.position.set(4,15,8);light.castShadow=true;light.shadow.mapSize.set(1024,1024);light.shadow.camera.left=-18;light.shadow.camera.right=18;light.shadow.camera.top=12;light.shadow.camera.bottom=-12;scene.add(light);
 const box=(w,h,d,c)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,roughness:.45,metalness:.25}));o.castShadow=true;o.receiveShadow=true;return o};
 const floor=box(29,.25,10,0x929b9f);floor.position.y=-.15;scene.add(floor);const grid=new T.GridHelper(28,28,0x637181,0x394858);grid.position.y=.01;scene.add(grid);grid.visible=false;const wall=box(29,4,.16,0xb9c4c6);wall.position.set(0,2,-5);scene.add(wall);for(let i=0;i<5;i++){const win=box(3.2,1.2,.08,0x6293a8);win.position.set((i-2)*5.5,2.9,-4.9);scene.add(win)}for(const z of [-4.7,4.7]){const beam=box(28,.18,.18,0x526575);beam.position.set(0,4,z);scene.add(beam);for(const x of [-13.5,0,13.5]){const col=box(.18,4,.18,0x526575);col.position.set(x,2,z);scene.add(col)}}
 const machines=[],buffers=[],products=[];
 for(let i=0;i<5;i++){
  const x=(i-2)*5.5,g=new T.Group();g.position.x=x;
  const base=box(3.2,.35,2.8,0x657584);base.position.y=.18;g.add(base);
  const body=box(2.7,1.8,2.4,0x536171);body.position.y=1.25;body.userData.stage=i;g.add(body);
  const top=box(2.4,.18,2.1,0xb6c1cc);top.position.y=2.25;g.add(top);
  const panel=box(.45,.65,.12,0x17202b);panel.position.set(.75,1.55,1.25);g.add(panel);
  const lamp=new T.Mesh(new T.SphereGeometry(.17,12,8),new T.MeshStandardMaterial({color:0x536171,emissive:0x000000}));lamp.position.set(1,2.5,.7);g.add(lamp);
  const detail=(w,h,d,x,y,z,c)=>{const o=box(w,h,d,c);o.position.set(x,y,z);g.add(o);return o};
  for(const xx of [-1.1,1.1])for(const zz of [-.9,.9])detail(.13,.42,.13,xx,.42,zz,0x738896);
  if(i===2){const tank=new T.Mesh(new T.CylinderGeometry(.85,.85,1.7,24),new T.MeshStandardMaterial({color:0xc2ced4,metalness:.55,roughness:.32}));tank.position.set(0,1.6,0);tank.castShadow=true;g.add(tank);body.scale.set(.65,.45,.9);body.position.y=.78;detail(.45,.5,.45,0,2.65,0,0x374955);}
  else if(i===3){body.scale.set(.8,.45,1);body.position.y=.95;for(const xx of [-1,1])for(const zz of [-.95,.95])detail(.12,1.4,.12,xx,1.7,zz,0xa7b8c3);detail(2.3,.2,2.1,0,2.4,0,0xa7b8c3);}
  else if(i===0||i===4){body.scale.set(1,.35,.8);body.position.y=.9;top.position.y=1.3;for(let j=0;j<7;j++)detail(.08,.05,1.8,-1+j*.33,1.42,0,0x526575);}
  else{for(let j=0;j<6;j++)detail(.07,.65,.07,-.9+j*.28,1.5,1.23,0xb0c1ca);}
  g.traverse(o=>{if(o.isMesh)o.userData.stage=i});scene.add(g);machines.push({body,lamp,group:g});
  if(i<4){const belt=box(2.5,.22,1.25,0x596976);belt.position.set(x+2.75,.65,0);scene.add(belt);for(const z of [-.65,.65]){const rail=box(2.5,.12,.08,0xb6c5ce);rail.position.set(x+2.75,.88,z);scene.add(rail)}for(const xx of [x+1.9,x+3.6])for(const z of [-.48,.48]){const leg=box(.1,.6,.1,0x8497a3);leg.position.set(xx,.3,z);scene.add(leg)}
   const stack=[];for(let j=0;j<8;j++){const b=box(.48,.42,.48,0xd9b96d);b.position.set(x+1.9+(j%4)*.53,.98+Math.floor(j/4)*.44,0);b.visible=false;scene.add(b);stack.push(b)}buffers.push(stack);
   const cargo=box(.38,.35,.38,0x57d4ab);cargo.position.set(x+1.7,.94,.38);cargo.visible=false;scene.add(cargo);products.push(cargo);
  }
 }
 const fixedScene=scene.children.filter(o=>o!==light&&!o.isLight);
 let layoutGroup=null,layoutAssets=[],layoutCargo=[],layoutKey=null,layoutSpan=29;
 function disposeGroup(group){if(!group)return;scene.remove(group);group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});}
 function resetCamera(){const span=layoutGroup?layoutSpan:29;camera.position.set(span*.72,span*.66,span*.96);controls.target.set(0,0,0);controls.minDistance=Math.max(2,span*.15);controls.maxDistance=span*3;camera.far=Math.max(200,span*5);camera.updateProjectionMatrix();controls.update();}
 function setLayout(linked){
  if(linked===layoutKey)return;
  layoutKey=linked;disposeGroup(layoutGroup);layoutGroup=null;layoutAssets=[];layoutCargo=[];
  fixedScene.forEach(o=>o.visible=o===grid?false:!linked);
  if(linked){
   layoutGroup=new T.Group();scene.add(layoutGroup);
   const {project,stages}=linked;layoutSpan=Math.max(project.site.width,project.site.depth);
   const slab=box(project.site.width,.2,project.site.depth,0x929b9f);slab.position.y=-.11;layoutGroup.add(slab);
   const byId=new Map(stages.map((a,i)=>[a.equipmentId,i]));
   for(const e of project.equipment){
    const group=new T.Group();group.position.set(e.x,0,e.z);group.rotation.y=-e.rotation*Math.PI/180;
    const body=box(e.w,e.h,e.d,0x536171);body.position.y=e.h/2;group.add(body);
    const idx=byId.get(e.id);body.userData.stage=idx;
    layoutGroup.add(group);layoutAssets.push({body,group,idx});
   }
   for(let i=0;i<stages.length-1;i++){
    const a=stages[i],b=stages[i+1];const y=.15;
    const geom=new T.BufferGeometry().setFromPoints([new T.Vector3(a.x,y,a.z),new T.Vector3(b.x,y,b.z)]);
    layoutGroup.add(new T.Line(geom,new T.LineBasicMaterial({color:0xd9b96d})));
    const cargo=box(.35,.35,.35,0x57d4ab);cargo.visible=false;layoutGroup.add(cargo);layoutCargo.push({cargo,a,b});
   }
  }
  resetCamera();
 }
 let frame=null,scenario=null,restriction=-1, raf=0,visible=false,disposed=false;
 const resize=()=>{if(!visible||disposed)return;const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.render(scene,camera)};
 const observer=new ResizeObserver(resize);observer.observe(host);host.append(renderer.domElement);
 renderer.domElement.style.width='100%';renderer.domElement.style.height='100%';renderer.domElement.setAttribute('aria-label','Vista tridimensional esquemática de cinco estaciones');
 const ray=new T.Raycaster(),pointer=new T.Vector2();
 let down=null;renderer.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});renderer.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects((layoutGroup?layoutAssets:machines).map(m=>m.group),true)[0];if(hit&&Number.isInteger(hit.object.userData.stage))onSelect(hit.object.userData.stage)});
 function loop(t){raf=0;if(!visible||disposed||document.hidden)return;controls.update();if(frame){if(layoutGroup){const q=(t%1200)/1200;layoutCargo.forEach(({cargo,a,b})=>cargo.position.set(a.x+(b.x-a.x)*q,.4,a.z+(b.z-a.z)*q));}else products.forEach((b,i)=>{b.position.x=(i-2)*5.5+1.6+(t%1200)/1200*2.2});}renderer.render(scene,camera);raf=requestAnimationFrame(loop)}
 function start(){if(!raf&&visible&&!document.hidden&&!disposed)raf=requestAnimationFrame(loop)}
 function stop(){if(raf)cancelAnimationFrame(raf);raf=0}
 const visibility=()=>{if(document.hidden)stop();else start()};document.addEventListener('visibilitychange',visibility);
 function update(f,p,r){frame=f;scenario=p;restriction=r;if(layoutGroup){layoutAssets.forEach(({body,idx})=>body.material.color.setHex(idx===r?0xb38a48:Number.isInteger(idx)&&f.work[idx]>1e-9?0x397a69:0x536171));layoutCargo.forEach(({cargo},i)=>cargo.visible=f.work[i]*p.stages[i].yield>1e-9);return;}machines.forEach((m,i)=>{const active=f.work[i]>1e-9;m.body.material.color.setHex(i===r?0xb38a48:active?0x397a69:0x536171);m.lamp.material.color.setHex(active?0x55d9a5:0x536171);m.lamp.material.emissive.setHex(active?0x226644:0x000000)});buffers.forEach((stack,i)=>{const cap=p.stages[i].buffer,ratio=cap>0?Math.min(1,f.queues[i]/cap):0;stack.forEach((b,j)=>b.visible=j<Math.ceil(ratio*stack.length));products[i].visible=f.work[i]*p.stages[i].yield>1e-9})}
 function show(v){visible=v;host.hidden=!v;if(v){resize();start()}else stop()}
 function dispose(){disposed=true;stop();observer.disconnect();document.removeEventListener('visibilitychange',visibility);controls.dispose();scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});renderer.dispose();renderer.domElement.remove()}
 return {update,show,dispose,resetCamera,setLayout};
}
