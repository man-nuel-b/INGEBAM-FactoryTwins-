// Optional WebGL view; simulation state is owned by production.html.
export async function createProductionView(host, onSelect) {
 const T=await import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js');
 const {OrbitControls}=await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js');
 const renderer=new T.WebGLRenderer({antialias:true});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0x101923);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.1,200);
 camera.position.set(21,19,28);
 const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,0,0);controls.minDistance=10;controls.maxDistance=65;controls.maxPolarAngle=Math.PI/2.05;
 scene.add(new T.HemisphereLight(0xe7f2ff,0x394050,2.4));const light=new T.DirectionalLight(0xffffff,2);light.position.set(4,15,8);scene.add(light);
 const box=(w,h,d,c)=>new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:c,roughness:.55}));
 const floor=box(29,.25,10,0x263544);floor.position.y=-.15;scene.add(floor);const grid=new T.GridHelper(28,28,0x637181,0x394858);grid.position.y=.01;scene.add(grid);
 const machines=[],buffers=[],products=[];
 for(let i=0;i<5;i++){
  const x=(i-2)*5.5,g=new T.Group();g.position.x=x;
  const base=box(3.2,.35,2.8,0x657584);base.position.y=.18;g.add(base);
  const body=box(2.7,1.8,2.4,0x536171);body.position.y=1.25;body.userData.stage=i;g.add(body);
  const top=box(2.4,.18,2.1,0xb6c1cc);top.position.y=2.25;g.add(top);
  const panel=box(.45,.65,.12,0x17202b);panel.position.set(.75,1.55,1.25);g.add(panel);
  const lamp=new T.Mesh(new T.SphereGeometry(.17,12,8),new T.MeshStandardMaterial({color:0x536171,emissive:0x000000}));lamp.position.set(1,2.5,.7);g.add(lamp);
  scene.add(g);machines.push({body,lamp});
  if(i<4){const belt=box(2.5,.22,1.25,0x596976);belt.position.set(x+2.75,.65,0);scene.add(belt);
   const stack=[];for(let j=0;j<8;j++){const b=box(.48,.42,.48,0xd9b96d);b.position.set(x+1.9+(j%4)*.53,.98+Math.floor(j/4)*.44,0);b.visible=false;scene.add(b);stack.push(b)}buffers.push(stack);
   const cargo=box(.38,.35,.38,0x57d4ab);cargo.position.set(x+1.7,.94,.38);cargo.visible=false;scene.add(cargo);products.push(cargo);
  }
 }
 let frame=null,scenario=null,restriction=-1, raf=0,visible=false,disposed=false;
 const resize=()=>{if(!visible||disposed)return;const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.render(scene,camera)};
 const observer=new ResizeObserver(resize);observer.observe(host);host.append(renderer.domElement);
 renderer.domElement.style.width='100%';renderer.domElement.style.height='100%';renderer.domElement.setAttribute('aria-label','Vista tridimensional esquemática de cinco estaciones');
 const ray=new T.Raycaster(),pointer=new T.Vector2();
 let down=null;renderer.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});renderer.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects(machines.map(m=>m.body))[0];if(hit)onSelect(hit.object.userData.stage)});
 function loop(t){raf=0;if(!visible||disposed||document.hidden)return;controls.update();if(frame)products.forEach((b,i)=>{b.position.x=(i-2)*5.5+1.6+(t%1200)/1200*2.2});renderer.render(scene,camera);raf=requestAnimationFrame(loop)}
 function start(){if(!raf&&visible&&!document.hidden&&!disposed)raf=requestAnimationFrame(loop)}
 function stop(){if(raf)cancelAnimationFrame(raf);raf=0}
 const visibility=()=>{if(document.hidden)stop();else start()};document.addEventListener('visibilitychange',visibility);
 function update(f,p,r){frame=f;scenario=p;restriction=r;machines.forEach((m,i)=>{const active=f.work[i]>1e-9;m.body.material.color.setHex(i===r?0xb38a48:active?0x397a69:0x536171);m.lamp.material.color.setHex(active?0x55d9a5:0x536171);m.lamp.material.emissive.setHex(active?0x226644:0x000000)});buffers.forEach((stack,i)=>{const cap=p.stages[i].buffer,ratio=cap>0?Math.min(1,f.queues[i]/cap):0;stack.forEach((b,j)=>b.visible=j<Math.ceil(ratio*stack.length));products[i].visible=f.work[i]*p.stages[i].yield>1e-9})}
 function show(v){visible=v;host.hidden=!v;if(v){resize();start()}else stop()}
 function dispose(){disposed=true;stop();observer.disconnect();document.removeEventListener('visibilitychange',visibility);controls.dispose();scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});renderer.dispose();renderer.domElement.remove()}
 return {update,show,dispose,resetCamera(){camera.position.set(21,19,28);controls.target.set(0,0,0);controls.update()}};
}
