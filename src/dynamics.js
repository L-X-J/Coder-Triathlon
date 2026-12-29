// A single-track model on a level road. Axle forces share the tyre's
// friction circle, so cornering leaves less grip for braking and launch.
const gravity=9.80665,airDensity=1.225
export const tick=1/60
const grip=rain=>(rain?.4:.81)*gravity
export const deceleration=(spec,rain)=>Math.min(spec.brake/spec.mass,grip(rain))

export function integrate(spec,v,drive,brake,curvature,rain,dt,limit){
  const speed=Math.abs(v),sign=Math.sign(v)||Math.sign(drive)
  const lateral=speed*speed*curvature
  const available=Math.sqrt(Math.max(0,grip(rain)**2-lateral**2))*spec.mass
  const resistance=spec.mass*gravity*spec.rolling*(rain?1.17:1)+.5*airDensity*spec.drag*speed*speed
  const traction=Math.min(spec.force,spec.power/Math.max(.1,speed))*Math.abs(drive)
  const force=brake?-spec.brake*brake:traction*(rain?.8:1)
  const acceleration=(Math.max(-available,Math.min(available,force))-resistance)/spec.mass
  // A stationary wheel cannot be pulled backwards by drag or a service brake.
  const end=Math.max(0,Math.min(Math.max(limit,speed),speed+acceleration*dt))
  const duration=end===0&&acceleration<0?Math.min(dt,-speed/acceleration):dt
  return {v:sign*end,distance:sign*(speed+end)*.5*duration}
}

// Signed speed at the centre of the chassis. At low speed this is a
// geometric bicycle. At speed the tyres limit the attainable yaw rate.
export function steer(spec,v,input,angle,rain,dt){
  const lock=Math.min(spec.steer,Math.atan(spec.wheelbase*grip(rain)/Math.max(1,v*v)))
  const target=input*lock
  const step=(input?1.24:2.2)*dt
  const wheel=angle+Math.max(-step,Math.min(step,target-angle))
  const slope=Math.tan(wheel)/spec.wheelbase
  const k=slope/Math.hypot(1,slope*spec.wheelbase*.5)
  const bound=grip(rain)*.94/Math.max(1,v*v)
  const curvature=Math.max(-bound,Math.min(bound,k))
  return {wheel,curvature,slip:Math.asin(curvature*spec.wheelbase*.5)}
}
