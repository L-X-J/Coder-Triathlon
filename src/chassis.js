// Dimensions follow the game's magnified vehicle meshes. The path planner
// and wheel animation must use the same axle centres and tyre envelopes.
export const carAxles=[-4.65,4.63],halfTrack=3.055,carTyre=1.46
export const wheelbase=carAxles[1]-carAxles[0]
export const frontLimit=34*Math.PI/180
export const minRadius=halfTrack+wheelbase/Math.tan(frontLimit)
export const bikeRim=1.083,bikeTube=.26
export const bikeWheels=[[3.43,0],[-3.1,0]]
