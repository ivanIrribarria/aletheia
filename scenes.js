// Illustrated scenes share an isometric base, ink and glass finishes.
export function scene(i){
  const repeat=(n,draw)=>Array.from({length:n},(_,k)=>draw(k)).join('')
  const at=(x,y,s,art)=>'<g transform="translate('+x+' '+y+') scale('+s+')">'+art+'</g>'
  const path=(d,fill='none',extra='')=>'<path d="'+d+'" fill="'+fill+'" '+extra+'/>'
  const ink='#073e58',white='#efffff',aqua='#3aebeb',glass='url(#glassFace'+i+')'
  const dot=(x,y,r=4,c=aqua)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
  const box=(x,y,w,h,r,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>'
  const check=dot(0,0,23,aqua)+path('M-11 0l8 8 15-17','none','stroke-width="5" pathLength="100" class="tick"')
  const plane=path('M-100 0 0 48 100 0V12L0 61 -100 12Z',glass)+path('M-100 0 0-48 100 0 0 48Z',white)+path('M0 48V61')
  const wire=(d,delay=0)=>path(d,'none','stroke-width="3"')+path(d,'none','stroke="#fff" pathLength="100" stroke-dasharray="9 110" class="signal" style="animation-delay:'+delay+'s"')
  const rack=path('M-85 0V30L0 71 85 30V0Z',glass)+path('M0 41V71L85 30V0Z',ink)+
    path('M-85 0 0-41 85 0 0 41Z',white)+dot(-69,22,4)+dot(-56,28,4,white)+
    repeat(8,n=>path('M'+(15+n*8)+' '+(46-n*4)+'v11','none','stroke="#6cf5f4"'))
  const server=repeat(3,n=>at(0,-n*38,1,rack+'<circle class="led" style="animation-delay:'+(.36*n)+'s" cx="-69" cy="22" r="3" fill="#008396" stroke="none"/>'))+path('M-34-76 0-92 34-76 0-60Z',aqua)
  const db=repeat(3,n=>at(0,-n*22,1,path('M-46 0v21a46 15 0 0 0 92 0V0Z',glass)+'<ellipse rx="46" ry="15" fill="#efffff"/>'+dot(28,24,3)))
  const page=box(0,0,91,120,9,white)+box(12,13,39,10,3,aqua)+repeat(5,n=>path('M13 '+(40+n*14)+'h'+(n%2?42:64)))
  const screen=box(-103,-67,206,134,12,ink)+box(-98,-69,196,128,10,white)+path('M-97-45H97')+repeat(3,n=>dot(-83+n*13,-57,3))
  const phone=box(-48,-89,93,182,16,ink)+box(-42,-93,92,181,16,glass)+box(-31,-69,70,130,6,white)+path('M-8-81H17M-4 75H13')
  const chart=path('M-80 32V-28M-80 32H79')+path('M-80 22l25-13 13 8 28-34 20 17 20-9 12 7 39-35V32H-80Z',glass)
  const mail=box(-38,-24,76,48,5,white)+path('M-37-22 0 6 37-22',aqua)
  const shield=path('M0-78Q32-50 70-52Q77 46 0 87Q-77 46-70-52Q-32-50 0-78Z',glass)
  const pulse=path('M-70 0H-35L-17-41 4 41 22-18 33 0H70','none','stroke-width="6"')
  const dial=dot(0,0,92,ink)+dot(0,-5,87,white)+repeat(23,n=>'<g transform="rotate('+(n*11-121)+')">'+path('M0-77v'+(n%2?8:14),'none','stroke-width="4"')+'</g>')+
    path('M-55-29A62 62 0 0 1 55-29','none','stroke="#00bfce" stroke-width="9"')+
    path('M-7-7 48-49 7 7Z',ink,'class="needle"')+dot(0,0,10)+repeat(6,n=>box(-35+n*13,47-n*4,7,9+n*4,2,aqua))
  const scenes=[
    ()=>at(234,177,1.14,server)+at(92,218,.77,plane)+at(367,221,.67,plane)+wire('M115 231l62 31 53-26 52 26 65-32')+at(92,196,.9,db)+at(364,189,.78,mail)+at(346,92,.88,check),
    ()=>at(118,90,1.33,page)+at(245,65,1.33,page)+wire('M165 177H310')+at(233,175,1.42,check),
    ()=>at(220,154,1.14,dial)+at(336,225,.7,rack)+at(101,214,.52,db),
    ()=>wire('M65 190l155-78 158 78-158 77Z')+at(220,133,.78,server)+at(85,185,.93,mail)+at(355,185,.93,mail)+at(220,254,.72,check),
    ()=>'<g transform="translate(216 151) rotate(-12)">'+at(0,0,1.27,phone)+at(4,-25,.82,check)+path('M-22 24h52M-22 40h36')+'<circle class="touch" cx="4" cy="-25" r="20" stroke="#009dab" opacity="0"/></g>'+at(315,191,.87,mail)+at(116,109,.52,db),
    ()=>at(175,133,.96,screen)+at(166,141,.73,chart)+at(306,181,.99,phone)+at(310,169,.7,check)+wire('M127 204v39h143'),
    ()=>at(220,150,1.37,screen)+at(221,168,1,chart+path('M-80 22l25-13 13 8 28-34 20 17 20-9 12 7 39-35','none','class="signal" stroke="#00c4d2" stroke-width="5" pathLength="100" stroke-dasharray="12 110"'))+path('M140 246l-25 23h221l-26-23Z',glass)+at(342,87,.9,check),
    ()=>repeat(8,n=>{const x=220+142*Math.cos(n*Math.PI/4),y=153+108*Math.sin(n*Math.PI/4);return wire('M220 153L'+x+' '+y,n*.65)+dot(x,y,13,white)+'<circle class="node" style="animation-delay:'+n*.65+'s" cx="'+x+'" cy="'+y+'" r="5" fill="'+aqua+'"/>'})+at(220,149,.9,plane)+at(220,131,.9,plane)+'<image href="aletheia.svg" x="179" y="67" width="82" height="82"/>',
    ()=>at(105,107,1.05,page)+at(252,107,1.05,page)+at(178,57,1.45,page+path('M10 31H81','none','class="scan" stroke="#00b6c8" opacity="0"'))+at(248,192,1.55,check),
    ()=>wire('M70 208L220 281 370 208')+at(119,193,.72,server)+at(321,193,.72,'<g class="recovery">'+server+'</g>')+at(220,75,.9,pulse+path('M-70 0H-35L-17-41 4 41 22-18 33 0H70','none','class="signal" stroke="#00b7c9" stroke-width="6" pathLength="100" stroke-dasharray="18 110"'))+at(220,237,.85,check),
    ()=>at(121,175,.93,db)+at(324,186,.93,db)+at(220,145,1.26,shield+'<g class="guard">'+shield+'</g>')+path('M201 140v-16a19 19 0 0 1 38 0v16','none','stroke-width="8"')+box(190,138,60,48,8,white)+dot(220,158,6,ink)+path('M220 158v11'),
    ()=>at(220,146,1.42,screen+box(-79,-24,73,55,7,glass)+box(6,-24,73,55,7,white)+path('M0-51V52','none','stroke-width="4"')+dot(0,4,12,aqua)+path('M-65 11l20-13 13 9 10-6M18 11l20-13 13 9 10-6','none','class="signal" pathLength="100"'))+at(342,196,1.25,check),
    ()=>at(183,153,1.52,screen+chart)+path('M284 186L346 249','none','stroke-width="24"')+dot(257,152,62,glass)+at(257,152,1.65,check)+wire('M104 237L166 269 224 238'),
    ()=>at(220,162,1.35,box(-93,-70,186,140,17,glass)+repeat(3,n=>path('M-70 '+(n*42-42)+'h140','none','stroke-width="6"')+dot([25,-32,45][n],n*42-42,14,white)+dot([25,-32,45][n],n*42-42,6)))+wire('M98 260L176 298 310 234')
  ]
  return '<svg aria-hidden="true" viewBox="0 0 440 330" fill="none" stroke="'+ink+'" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">'+
    '<defs><linearGradient id="glassFace'+i+'" x2=".95" y2=".35"><stop stop-color="#fff"/><stop offset=".48" stop-color="#60f5f0"/><stop offset="1" stop-color="#00aecf"/></linearGradient></defs>'+
    '<g opacity=".35" stroke-width="1">'+repeat(9,n=>path('M'+(34+24*n)+' '+(207-12*n)+'l180 90M'+(406-24*n)+' '+(207-12*n)+'l-180 90'))+'</g>'+
    '<g stroke-width="2">'+path('M72 91h16m-8-8v16M363 64h12m-6-6v12M57 154h8m-4-4v8')+dot(131,49,4,white)+dot(387,124,5)+'</g>'+scenes[i]()+'</svg>'
}
