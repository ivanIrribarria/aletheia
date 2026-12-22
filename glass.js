// Bend the backdrop near a rounded edge. The browser composites the label above the lens.
;(()=>{
  const ns='http://www.w3.org/2000/svg'
  const quiet=matchMedia('(prefers-reduced-motion: reduce)')
  const solid=matchMedia('(prefers-reduced-transparency: reduce), (forced-colors: active)')
  const surfaces='header nav,.controls,.languages,#tabs,#suites,.apiHead .switches,.hero .cta'
  const filters=new Map()
  const svg=document.createElementNS(ns,'svg')
  svg.setAttribute('aria-hidden','true')
  svg.style.cssText='position:absolute;width:0;height:0;pointer-events:none'
  document.body.append(svg)
  function displacement(w,h,radius){
    const c=document.createElement('canvas')
    c.width=w
    c.height=h
    const ctx=c.getContext('2d')
    const pixels=ctx.createImageData(w,h)
    const r=Math.min(w/2,h/2,radius)
    const rim=Math.min(r*.85,14)
    // Red and green hold the signed horizontal and vertical offsets.
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const dx=x+.5-w/2,dy=y+.5-h/2
      const u=Math.abs(dx)-w/2+r,v=Math.abs(dy)-h/2+r
      const a=Math.max(0,u),b=Math.max(0,v)
      const length=Math.hypot(a,b)
      const depth=r-length-Math.min(0,Math.max(u,v))
      const weight=Math.max(0,1-Math.max(0,depth)/rim)**2
      const i=4*(y*w+x)
      pixels.data[i]=128-125*weight*Math.sign(dx)*(a/(length||1))
      pixels.data[i+1]=128-125*weight*Math.sign(dy)*(b/(length||1))
      pixels.data[i+3]=255
    }
    ctx.putImageData(pixels,0,0)
    return c.toDataURL()
  }
  function fit(el){
    const w=el.offsetWidth,h=el.offsetHeight
    if(!w||!h||solid.matches)return
    if(el.matches('.switches,.languages')){
      const active=el.querySelector('[aria-pressed=true]')
      if(active){
        for(const [prop,value] of Object.entries({left:active.offsetLeft,top:active.offsetTop,width:active.offsetWidth,height:active.offsetHeight}))
          el.style.setProperty('--pill-'+prop,value+'px')
        el.classList.add('sliding')
      }
    }
    const radius=parseFloat(getComputedStyle(el).borderTopLeftRadius)
    const key=[w,h,radius].join('-')
    if(!window.SVGFEDisplacementMapElement||el.dataset.lens===key||w*h>260000)return
    const filter=filters.get(el)
    const map=filter.querySelector('feImage')
    map.setAttribute('width',w)
    map.setAttribute('height',h)
    map.setAttribute('href',displacement(w,h,radius))
    el.dataset.lens=key
    el.style.setProperty('--optics','url(#'+filter.id+')')
  }
  let sequence=0
  const observer=new ResizeObserver(entries=>entries.forEach(({target})=>fit(target)))
  function mount(){
    for(const [el,filter] of filters)if(!el.isConnected){
      observer.unobserve(el)
      filter.remove()
      filters.delete(el)
    }
    for(const el of document.querySelectorAll(surfaces)){
      if(!filters.has(el)){
        const filter=document.createElementNS(ns,'filter')
        filter.id='lens-'+(++sequence)
        filter.setAttribute('color-interpolation-filters','sRGB')
        filter.innerHTML='<feImage x="0" y="0" preserveAspectRatio="none" result="map"/><feDisplacementMap in="SourceGraphic" in2="map" scale="33" xChannelSelector="R" yChannelSelector="G"/>'
        filter.setAttribute('x','0')
        filter.setAttribute('y','0')
        filter.setAttribute('width','100%')
        filter.setAttribute('height','100%')
        svg.append(filter)
        filters.set(el,filter)
        observer.observe(el)
        el.classList.add('lens')
      }
      fit(el)
    }
  }
  let frame
  function schedule(){
    cancelAnimationFrame(frame)
    frame=requestAnimationFrame(mount)
  }
  const changes=new MutationObserver(schedule)
  for(const el of document.querySelectorAll('#booking,#suites,.languages'))
    changes.observe(el,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-pressed']})
  solid.addEventListener('change',schedule)
  document.fonts.ready.then(schedule)
  mount()
  let previous,pending
  document.addEventListener('pointermove',e=>{
    if(quiet.matches||solid.matches||e.pointerType==='touch')return
    const el=e.target.closest('.lens,.apiMenu button,.apiPath button,.cards>div')
    if(previous&&previous!==el)previous.style.removeProperty('--glint')
    previous=el
    if(!el)return
    cancelAnimationFrame(pending)
    pending=requestAnimationFrame(()=>{
      if(previous!==el)return
      const rect=el.getBoundingClientRect()
      el.style.setProperty('--glint',(e.clientX-rect.left)+'px '+(e.clientY-rect.top)+'px')
    })
  },{passive:true})
})()
