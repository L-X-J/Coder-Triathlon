import * as T from 'three'
import {bevel} from './motors.js'
import {box,drum,bar,ball,bake} from './shapes.js'
const ink=0x152138,steel=0xaabbc1,white=0xfff7d9,skin=0xe8a366

export function person(police=false,shirt=0x529bb5){
  const g=new T.Group(),skeleton=new T.Group()
  const vest=police?0xd2e637:shirt
  const jacket=police?0x303f56:shirt
  const dark=0x203142
  const hair=shirt===0xcf4643||shirt===0xf8deb3?0x512f28:0x202b36
  const tallHair=shirt===0x7f58ab||shirt===0xcf4643
  const limb=(parts,name,x,y,z)=>{
    const m=bake(parts)
    m.name=name
    m.position.set(x,y,z)
    skeleton.add(m)
    m.castShadow=true
  }
  for(const sign of [-1,1]){
    const leg=new T.Group()
    bar(leg,dark,[0,0,0],[.1,-1.51,0],.424)
    ball(leg,dark,.1,-1.53,0,.39,.4,.39,8)
    bar(leg,dark,[.1,-1.54,0],[0,-2.89,0],.358)
    bevel(leg,ink,.2,-2.87,0,1.16,.56,.78,.21)
    bevel(leg,police?0x28323c:white,.19,-3.09,0,1.22,.18,.82,.084)
    limb(leg,'leg'+sign,0,3.21,sign*.457)
    const arm=new T.Group(),wave=police&&sign===1&&shirt!==0x354763
    const elbow=wave?[.85,.21,.11]:[-.18,-.89,.17*sign]
    const wrist=wave?[1.48,1.27,.15]:[.27,-1.78,.17*sign]
    ball(arm,jacket,0,0,0,.37,.43,.365,9)
    bar(arm,jacket,[0,0,0],elbow,.35)
    ball(arm,jacket,...elbow,.345,.345,.345,9)
    bar(arm,jacket,elbow,wrist,.27)
    ball(arm,skin,...wrist,.296,.376,.313,10)
    limb(arm,'arm'+sign,0,5.01,sign*1.008)
  }
  bevel(g,vest,0,4.18,0,1.26,2.43,1.995,.38)
  drum(g,skin,0,5.49,0,.424,.447,.78,10)
  drum(g,jacket,0,5.34,0,.59,.65,.28,12)
  ball(g,skin,.07,6.41,0,.93,1.044,.977,14)
  ball(g,hair,-.18,6.72,0,.957,.966,1.05,14)
  if(tallHair)ball(g,hair,-.77,6.12,0,.46,1.21,.974,10)
  for(const i of [-1,1]){
    ball(g,skin,0,6.31,i*.953,.166,.274,.144,9)
    ball(g,ink,.935,6.407,i*.36,.085,.117,.089,8)
    bar(g,hair,[.93,6.68,i*.45],[.942,6.66,i*.244],.033)
  }
  ball(g,skin,1.017,6.221,0,.09,.1,.095,8)
  bar(g,0x9e4736,[.926,6.01,-.13],[.927,6.01,.13],.033)
  if(police){
    const cap=shirt===0x354763?ink:0xf4f0df
    drum(g,cap,.055,7.29,0,1.079,.992,.64,15)
    drum(g,ink,.063,7.031,0,1.054,1.01,.24,16)
    ball(g,ink,.91,6.958,0,.56,.12,.952)
    bevel(g,ink,0,3.32,0,1.31,.374,2.04,.118)
    box(g,steel,.68,3.32,0,.09,.27,.41)
    ball(g,0xebbe59,1.134,7.31,0,.08,.247,.189,9)
    for(const i of [-1,1])box(g,white,.629,4.37,i*.661,.07,1.52,.17)
    bevel(g,white,0,4.033,0,1.32,.18,2.06,.056)
    box(g,0x18334b,.679,4.79,-.214,.15,.5,.527)
    bar(g,dark,[.71,5.02,-.41],[.7,5.34,-.41],.035)
  }else{
    ball(g,hair,.24,7.055,.23,.719,.54,.83,10)
    if(!tallHair){
      bevel(g,0x2e4454,-.796,4.221,0,.74,1.94,1.53,.26)
      for(const i of [-1,1])bar(g,dark,[.5,5.19,i*.659],[.569,3.77,i*.839],.086)
    }
  }
  const torso=bake(g)
  torso.castShadow=true
  skeleton.add(torso)
  return skeleton
}

export function walk(person,phase){
  const swing=Math.sin(phase)*.39
  for(let i=0;i<4;i++)person.children[i].rotation.z=(i===0||i===3?swing:-swing)
}
