// ANGLE on Apple uses disjoint timer queries. Poll results on later animation
// frames. Do not call gl.finish or wait for the most recent submission.
export function meter({fixed,interval}){
  let renderer,scene,gl,ext,queue=[],samples=[],timeline=[],firstDraw,compile=0,initial,started,last,memStart
  const now=()=>performance.now()
  const heap=()=>performance.memory?.usedJSHeapSize
  const dimensions=()=>[gl.drawingBufferWidth,gl.drawingBufferHeight].join('x')
  function memory(){
    const buffers=new Set(),textures=new Set(),materials=new Set()
    let geometry=0,texture=0
    const add=a=>{
      const b=a?.array?.buffer
      if(b&&!buffers.has(b)){buffers.add(b);geometry+=b.byteLength}
    }
    const image=m=>{
      const t=m?.value??m
      if(!t?.isTexture||textures.has(t))return
      textures.add(t)
      const size=t.source.data,src=Array.isArray(size)?size[0]:size
      if(!src)return
      const bytes=t.type===1016?8:t.type===1015?16:t.format===1028?1:4
      texture+=(src.width||0)*(src.height||0)*bytes*(t.isCubeTexture?6:1)*(t.generateMipmaps?4/3:1)
    }
    function inspect(o){
      if(!o.geometry)return
      for(const a of Object.values(o.geometry.attributes))add(a)
      add(o.geometry.index);add(o.instanceMatrix);add(o.instanceColor)
      for(const m of Array.isArray(o.material)?o.material:[o.material]){
        if(!m||materials.has(m))continue
        materials.add(m)
        Object.values(m).forEach(image)
        Object.values(renderer.properties.get(m).uniforms||{}).forEach(image)
      }
    }
    scene.traverse(inspect)
    scene.userData.cells.forEach(inspect)
    image(scene.environment)
    return {heap:heap(),geometry,texture,...renderer.info.memory}
  }
  function poll(){
    if(!ext)return
    if(gl.getParameter(ext.GPU_DISJOINT_EXT)){
      queue.forEach(([q])=>gl.deleteQuery(q));queue=[]
      return
    }
    while(queue.length&&gl.getQueryParameter(queue[0][0],gl.QUERY_RESULT_AVAILABLE)){
      const [q,row]=queue.shift()
      const time=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6
      if(time>0)row.gpu=time
      gl.deleteQuery(q)
    }
  }
  window.measure={
    fixed,install(r,sc){
      renderer=r;scene=sc;gl=r.getContext()
      ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
      renderer.info.autoReset=false
      const fn=r.compile.bind(r)
      r.compile=(...args)=>{const a=now(),result=fn(...args);compile+=now()-a;return result}
    },
    wrap(draw){return (...args)=>{
      renderer.info.reset()
      const row={}
      const q=ext&&queue.length<12&&(!firstDraw||started&&samples.length%interval===0)?gl.createQuery():null
      if(q)gl.beginQuery(ext.TIME_ELAPSED_EXT,q)
      const a=now()
      draw(...args)
      row.render=now()-a
      if(q){gl.endQuery(ext.TIME_ELAPSED_EXT);queue.push([q,row])}
      if(!firstDraw)firstDraw={...row,row,compile,ready:now(),load:now()-window.enteredAt,size:dimensions(),programs:renderer.info.programs.length}
      window.measure.row=row
    }},
    begin(){
      memStart=memory()
      started=now();last=null
    },
    complete(s,d){
      const a=now(),m=window.measure
      poll()
      if(!started)return
      const size=dimensions()
      if(timeline.at(-1)?.size!==size)timeline.push({ms:a-started,size})
      if(last){
        const {calls,triangles}=renderer.info.render
        samples.push(Object.assign(m.row,{dt:a-last,cpu:a-m.cpuStart,calls,triangles,programs:renderer.info.programs.length,kmh:d.kmh,edge:s.player.edge}))
      }else initial={travel:d.travel,crashes:s.crashes}
      last=a
      m.elapsed=a-started;m.travel=d.travel-initial.travel;m.auto=d.auto;m.crashes=s.crashes-initial.crashes
    },
    result(){
      started=null
      const debug=gl.getExtension('WEBGL_debug_renderer_info')
      return {interval,gpu:debug&&gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),timer:!!ext,
        viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,screen:[screen.width,screen.height],firstDraw,
        initial:memStart,final:memory(),timeline,samples,elapsed:this.elapsed,travel:this.travel,auto:this.auto,crashes:this.crashes}
    }
  }
}
