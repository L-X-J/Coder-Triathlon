import {TAU} from './shapes.js'

// Ackermann steering. Each contact patch follows its own circle about the
// common centre on the rear axle. All lengths use scaled model coordinates.
export function rollWheels(wheels,scale,tyreRadius,wheelbase,distance,curvature){
  for(const wheel of wheels){
    const forward=1-wheel.position.z*scale.z*curvature
    const lateral=wheel.position.x>0?wheelbase*scale.x*curvature:0
    const steer=Math.atan2(lateral,forward)
    const roll=distance*Math.hypot(forward,lateral)/(tyreRadius*scale.y)
    wheel.rotation.set(0,-steer,(wheel.rotation.z-roll)%TAU,'YXZ')
  }
}
