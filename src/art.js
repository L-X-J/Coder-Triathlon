const cream='#ffedbd'
export function brush(c) {
  return (x,y,w,h,color)=>{
    c.fillStyle=color
    c.fillRect(Math.round(x),Math.round(y),w,h)
  }
}
export function label(c,title,x,y,size=12,color=cream,align='center'){
  c.font='600 '+size+'px "PingFang SC","Microsoft YaHei",sans-serif'
  c.textAlign=align;c.fillStyle=color;c.textBaseline='middle'
  c.fillText(title,Math.round(x),Math.round(y))
}
