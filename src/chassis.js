// Mesh coordinates are local to each artist's model. All physics quantities
// outside the mesh builders are in metres, seconds, kilograms and newtons.
export const carAxles=[-4.65,4.63],halfTrack=3.055,carTyre=1.46
export const bikeRim=1.083,bikeTube=.26
export const bikeWheels=[[3.43,0],[-3.1,0]]
export const trikeWheels=[[3.43,0],[-5.96,-2.25],[-5.96,2.25]]
export const carScale=[.305,.266,.26],bikeScale=.193,trikeScale=.195
export const wheelbase=(carAxles[1]-carAxles[0])*carScale[0]
export const frontLimit=34*Math.PI/180
export const minRadius=halfTrack*carScale[2]+wheelbase/Math.tan(frontLimit)

// Representative running masses (including driver), wheel power, launch
// force, drag area, rolling coefficient and brake force. Game tuning values.
const car={scale:carScale,half:7.56*carScale[0],width:3.55*carScale[2],wheelbase,steer:frontLimit,
  mass:1580,power:64000,force:4550,drag:.64,rolling:.012,brake:11900,reverse:4}
function compact(length,height,width,mass){
  const scale=[carScale[0]*length,carScale[1]*height,carScale[2]*width]
  return {...car,scale,half:car.half*length,width:car.width*width,wheelbase:wheelbase*length,mass}
}
const cars={used:compact(.91,.95,.94,1340),compact:compact(.95,.97,.96,1420),crossover:{...car,mass:1810,drag:.79}}
function cycle(scale,wheels,length,width){
  return {half:length*scale/2,width:width*scale/2,wheelbase:(wheels[0][0]-wheels[1][0])*scale,steer:.64}
}
const scooter={...cycle(bikeScale,bikeWheels,10.8,4.5),mass:135,power:1800,force:285,
  drag:.56,rolling:.016,brake:700,reverse:1.15}
const trike={...cycle(trikeScale,trikeWheels,14.3,6.1),mass:365,power:2400,force:535,
  drag:1.17,rolling:.02,brake:1610,reverse:1.65}
export const chassis=(k,model)=>k===2?cars[model]??car:k===1?trike:scooter
