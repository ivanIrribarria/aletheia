// One instance per mounted lab navigation.
export function createDrop(root){
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const tabs=[...root.querySelectorAll('button')]
let index=0
const drop=document.createElementNS('http://www.w3.org/2000/svg','svg')
drop.classList.add('drop')
drop.setAttribute('aria-hidden','true')
drop.innerHTML=`
  <defs>
    <linearGradient id="glass" x2="0" y2="1">
      <stop stop-color="#f6ffff"/><stop offset=".14" stop-color="#b7fbff"/>
      <stop offset=".65" stop-color="#57dff2" stop-opacity=".68"/>
      <stop offset=".92" stop-color="#37cbe1"/><stop offset="1" stop-color="#a8f7ff"/>
    </linearGradient>
    <linearGradient id="rim" x2=".2" y2="1">
      <stop stop-color="white"/><stop offset=".6" stop-color="#ffffff88"/><stop offset="1" stop-color="#088eac99"/>
    </linearGradient>
  </defs>
  <path fill="url(#glass)" stroke="url(#rim)" stroke-width="1.5"/>`
root.prepend(drop)
let contour=[],frame
// A rounded outline sampled in a fixed order so interrupted transitions
// can continue from the exact shape currently on screen.
function outline(button){
  const w=button.offsetWidth,h=button.offsetHeight
  const curve=v=>Math.sign(v)*Math.pow(Math.abs(v),.56)
  return Array.from({length:96},(_,n)=>{
    const angle=n*Math.PI/48
    return [button.offsetLeft+w*(1+curve(Math.cos(angle)))/2,
            button.offsetTop+h*(1+curve(Math.sin(angle)))/2]
  })
}
function draw(points){
  contour=points
  drop.querySelector('path').setAttribute('d','M'+points.map(([x,y])=>x.toFixed(2)+','+y.toFixed(2)).join('L')+'Z')
}
function moveDrop(moving){
  cancelAnimationFrame(frame)
  const end=outline(tabs[index])
  if(!moving||reduced.matches||!contour.length)return draw(end)
  const start=contour
  const center=points=>points.reduce(([x,y],p)=>[x+p[0]/points.length,y+p[1]/points.length],[0,0])
  const [x,y]=center(start),[tx,ty]=center(end)
  const distance=Math.hypot(tx-x,ty-y)
  if(distance<1)return draw(end)
  const ux=(tx-x)/distance,uy=(ty-y)/distance
  const along=start.map(([px,py])=>(px-x)*ux+(py-y)*uy)
  const radius=Math.max(...along.map(Math.abs))
  const stretch=Math.min(.48,74/distance)
  const began=performance.now()
  function morph(now){
    const t=Math.max(0,(now-began)/320)
    if(t>=1)return draw(end)
    draw(start.map(([px,py],n)=>{
      // Lead with the front edge and let the trailing edge flow into it.
      const a=along[n]/radius
      const u=Math.min(1,Math.max(0,(t-stretch*(1-a)/2)/(1-stretch)))
      const blend=u*u*(3-2*u)
      const neck=.58*(1-a*a)*Math.sin(Math.PI*t)**2
      const cross=((py-y)*ux-(px-x)*uy)*neck
      return [px+(end[n][0]-px)*blend+uy*cross,py+(end[n][1]-py)*blend-ux*cross]
    }))
    frame=requestAnimationFrame(morph)
  }
  frame=requestAnimationFrame(morph)
}

const resize=new ResizeObserver(()=>moveDrop(false))
resize.observe(root)
return {
  select(i,moving){index=i;moveDrop(moving)},
  dispose(){cancelAnimationFrame(frame);resize.disconnect();drop.remove()}
}
}
