import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,rent} from '../src/economy.js'
import {roads,signalClock} from '../src/world.js'
import {pointAt} from '../src/lanes.js'
import {contact,driver,motor} from '../src/physics.js'
import {autopilot,drive,newDrive} from '../src/simulation.js'

// A pre-passing save on 教工路. The scooter is partway into a turn and
// a car is already leaving the intersection. Both used to wait forever.
for(const auto of [false,true])test('教工路交叉车流能解锁 · '+(auto?'智驾':'手动'),()=>{
  const s=fresh({money:9000,living:3000,car:0,mortgage:0,rate:30,level:1})
  rent(s,0,1)
  const e=roads[74],d=newDrive()
  s.vehicle=0
  s.camera='follow'
  s.minute=491.465
  s.weather='雨'
  s.player={...pointAt(e,-1,380.74884),angle:Math.atan2(-e.dy,-e.dx)}
  s.turn={node:50,from:74,to:75,side:22.2,exit:22.2}
  const car={id:1,edge:73,dir:-1,u:17.47098,lane:1,v:0,max:9.2,next:72,wait:105,
    turn:{node:50,from:76,to:73,side:13.9,exit:13.9}}
  s.flow={seed:1,cars:[car],nextId:2,refill:300}
  if(auto){s.waypoint=0;autopilot(d,s);assert.ok(d.auto)}
  else d.keys.KeyW=true
  for(let i=0;i<100&&s.ridden<80;i++){
    d.yaw=s.player.angle+Math.PI/2
    drive(d,s,signalClock(s),1/30)
    s.minute+=d.seconds/60
    assert.equal(contact(driver(s),[motor(car)]),null)
  }
  assert.ok(s.ridden>=80)
  assert.ok(car.u>18||car.edge!==73)
  assert.equal(s.crashes,0)
})
