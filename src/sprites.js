import {brush} from './art.js'
const black='#15172c',white='#fff5d6',yellow='#ffbf29',shade='#975329',steel='#768397'
const bike=[
 '             ######          ',
 '           ##yyyyyy##        ',
 '          #ywyyyyooyo#       ',
 '          #yyyyyyyyyy###     ',
 '          #oo#######o###     ',
 '          #kkk#ff#bb#        ',
 '           #kk#ff##f#        ',
 '            ###fffs#         ',
 '           #yy#####     ##   ',
 '  #########yyoo#       #ww#  ',
 ' #yyyyyyyy#y#yyo#      ###   ',
 ' #oooooooo#yy#yyo#      #    ',
 ' #yy#byyyy#yyb#yy##### #y#   ',
 ' #y#bbbyyy#yyyb#ssff###yw#   ',
 ' #yyybyyyy#ooooy####k#yyw#   ',
 ' #yyyyyyyy#bbbbbbb# #yyyo#   ',
 '  ########k####bbk#  #yyo#   ',
 ' #rr#yyyyyyy# #bbk#  #yyo#   ',
 '  ##yyyyyooo# #bbk###yyyo##  ',
 ' #oo#####ooo##kwffww#y####o# ',
 '  ##kkkkk#oooo######y#kkkk#  ',
 '  #kk###kk#yyyyyyyyy#kk###k# ',
 '  #kk#a#kk###########kk#a#k# ',
 '  #kk###kk#         #kk###k# ',
 '   #kkkkk#           #kkkk#  ',
 '    #####             ####   ']
const colors={'#':black,y:yellow,o:'#ee8626',f:'#ffc590',s:'#d27548',a:steel,k:'#3a3853',w:white,b:'#2c4564',r:'#ff5154'}
function pixels(r,rows,x,y,palette){
  rows.forEach((line,j)=>{
    for(let i=0;i<line.length;i++)if(line[i]!==' ')r(x+i,y+j,1,1,palette[line[i]])
  })
}
export function person(r,x,y,shirt,pants,t,role=''){
  const guard=role==='police'||role==='guard'
  r(x-5,y-2,11,3,'#18183355')
  const leg=Math.sin(t)>0?1:0
  r(x-3,y-6,3,5+leg,black);r(x+1,y-6,3,6-leg,black)
  r(x-3,y-7,6,4,pants)
  r(x-4,y-13,9,8,black);r(x-3,y-12,7,6,shirt)
  r(x-5,y-11,2,5,shirt);r(x+4,y-11,2,5,shirt)
  r(x-5,y-7,2,2,'#efaa79');r(x+4,y-7,2,2,'#efaa79')
  r(x-4,y-19,9,7,black);r(x-3,y-16,7,4,'#ffbc83')
  r(x-2,y-16,1,2,black);r(x+2,y-16,1,2,black)
  r(x-3,y-20,7,2,guard?white:black)
  if(guard){
    r(x-5,y-19,11,2,role==='police'?white:'#51749a')
    r(x-4,y-17,10,1,black);r(x,y-19,1,1,yellow)
    r(x-2,y-12,1,6,white);r(x+2,y-12,1,6,white)
  }
}
export function car(c,x,y,dir,paint,main=false){
  const r=brush(c)
  c.save();c.translate(Math.round(x),Math.round(y))
  if(dir==='left')c.scale(-1,1)
  if(dir==='up'||dir==='down'){
    if(dir==='up')c.scale(1,-1)
    r(-10,-14,22,31,'#18244355')
    r(-9,-14,18,28,black);r(-8,-16,16,32,black)
    r(-8,-13,16,26,paint);r(-7,-15,14,30,paint)
    r(-7,-9,14,17,black);r(-6,-8,12,15,'#447196');r(-6,-7,2,14,'#9bdae2')
    r(-6,-5,12,7,paint);r(-5,-5,10,1,white)
    for(const i of [-7,3]){
      r(i,12,4,2,white);r(i,-14,4,2,'#ef5758');r(i<0?-11:8,4,3,2,black)
    }
    r(-3,14,6,1,black)
    if(main){r(-4,-3,8,3,black);r(-3,-3,6,2,'#45efb6')}
  }else{
    r(-15,5,33,5,'#18182766');r(-17,-4,34,11,black)
    r(-14,-7,26,5,black);r(-11,-10,21,4,black)
    r(-10,-11,18,3,black);r(-11,-8,21,6,paint)
    r(-9,-10,17,2,paint);r(-10,-8,19,6,black)
    r(-9,-7,7,4,'#6da6c7');r(0,-7,8,4,'#79aecc');r(1,-7,2,4,'#b5e1e0')
    r(-16,-3,32,8,paint);r(-14,-3,29,1,white)
    r(-16,3,32,2,'#34344855');r(-16,-1,3,3,'#ff6350');r(13,-2,3,3,white)
    r(-1,-2,1,6,'#34344888');r(1,0,3,1,black)
    for(const i of [-10,10]){
      r(i-4,3,8,5,black);r(i-3,2,6,7,black)
      r(i-2,4,4,3,steel);r(i-1,4,2,2,white)
    }
    if(main){r(-5,-14,9,4,black);r(-4,-13,7,2,'#71ffd7')}
  }
  c.restore()
}
export function rider(c,p,k,t,move){
  const r=brush(c)
  const x=Math.round(p.x),y=Math.round(p.y)
  c.save();c.translate(x,y)
  if(k===2)car(c,0,0,p.dir,'#36c9aa',true)
  else{
    if(p.dir==='left')c.scale(-1,1)
    r(-13,4,29,4,'#14182a70')
    const up=p.dir==='up',turn=up||p.dir==='down'
    const bob=move&&Math.sin(t*20)>.35?1:0
    if(!turn){
      pixels(r,bike,-15,-19+bob,k===0?colors:{...colors,y:'#5db7ff',o:'#3470b0'})
      if(k===1){
        r(-22,-11,15,14,black);r(-21,-10,13,11,'#417abe')
        r(-20,-9,11,3,white);r(-18,-5,7,5,'#ffba6d');r(-15,-5,2,2,'#a16143')
        r(-21,2,8,5,black);r(-19,3,4,3,steel)
      }
    }else{
      const col=k===1?'#68bfff':yellow
      r(-8,-11,16,15,black);r(-3,1,6,7,black)
      r(-7,-10,14,11,col)
      for(const u of [-9,6]){
        r(u,-10,3,14,black);r(u,-9,3,5,col);r(u,-4,3,2,'#e59c6a')
        r(u,-14,1,6,black);r(u-1,-15,3,2,white)
      }
      r(-6,-20+bob,12,11,black);r(-5,-21+bob,10,10,black)
      r(-5,-19+bob,10,6,col);r(-4,-20+bob,8,1,col);r(-4,-19+bob,4,1,white)
      if(up){
        r(-5,-14,10,2,shade);r(-7,-9,14,12,black);r(-6,-8,12,10,col)
        r(-6,-7,12,1,shade);r(-1,-5,3,2,black);r(-2,-3,3,2,black);r(-2,3,4,2,'#fc4546')
      }else{
        r(-4,-13+bob,8,4,'#fcb882');r(-4,-13+bob,8,2,black)
        r(-5,-6,10,9,black);r(-4,-5,8,7,col);r(-3,-5,6,3,white)
        r(-1,3,2,3,steel)
      }
      if(k===1)for(const u of [-12,9])r(u,-3,4,8,black)
    }
  }
  c.restore()
}
