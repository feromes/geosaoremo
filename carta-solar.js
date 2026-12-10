// Polar sky chart. Its selected point always corresponds to a local date and civil time.
(()=>{
 const section=document.querySelector('[data-viewer="shade"]');
 if(!section)return;
 const controls=section.querySelector('.solar-controls');
 const [date,time]=controls.querySelectorAll('input');
 const chart=document.createElement('figure');
 chart.className='sun-chart';
 chart.innerHTML='<svg viewBox="-119 -119 238 238" role="img" aria-label="Carta solar da São Remo. Norte acima e leste à direita. A curva destacada é a trajetória do dia selecionado."></svg><figcaption>Arraste o sol na carta. A curva dourada acompanha o dia selecionado.</figcaption>';
 controls.before(chart);
 const svg=chart.querySelector('svg'),r=98,degree=Math.PI/180,conv=.70*degree;
 function project(dateString,minute){
  const [x,y,z]=Shade.sunAt(dateString,minute);
  const east=x*Math.cos(conv)+y*Math.sin(conv),north=y*Math.cos(conv)-x*Math.sin(conv);
  const alt=Math.asin(z)/degree,k=r*(1-alt/90)/(Math.hypot(east,north)||1);
  return [k*east,-k*north,alt];
 }
 function path(points){let d='',visible=false;
  for(const [x,y,alt] of points){if(alt<0){visible=false;continue;}d+=(visible?'L':'M')+x.toFixed(2)+' '+y.toFixed(2);visible=true;}
  return d;
 }
 const step=5,minutes=Array.from({length:289},(_,i)=>i*step);
 const iso=dt=>dt.toISOString().slice(0,10);
 let year=0,dates=[],dayPaths=[],candidates=[],marker,trajectory,activeDate='',pointer=null,frame=0,latest;
 function prepare(y){
  if(year===y)return;year=y;dates=[];dayPaths=[];candidates=[];activeDate='';
  for(let ms=Date.UTC(y,0,1);new Date(ms).getUTCFullYear()===y;ms+=86400000)dates.push(iso(new Date(ms)));
  const hours=new Map([6,8,10,12,14,16,18].map(h=>[h,[]]));
  for(let day=0;day<dates.length;day++){
   const points=minutes.map(m=>project(dates[day],m));dayPaths.push(path(points));
   points.forEach(([x,y,alt],i)=>{if(alt>=0)candidates.push([x,y,day,i*step]);});
   if(day%4===0)hours.forEach((line,h)=>line.push(points[h*60/step]));
  }
  const line=(d,cls)=>'<path class="'+cls+'" d="'+d+'"/>';
  const label=(x,y,s)=>'<text x="'+x+'" y="'+y+'">'+s+'</text>';
  svg.innerHTML='<g class="sc-grid">'+[r,r*2/3,r/3].map(n=>'<circle r="'+n+'"/>').join('')+'<path d="M-98 0H98 M0 -98V98"/></g>'+
   [...hours.values()].map(p=>line(path(p),'sc-hour')).join('')+
   ['06-21','03-20','12-21'].map(d=>line(dayPaths[dates.indexOf(y+'-'+d)],'sc-season')).join('')+
   '<path class="sc-day"/>'+label(0,-106,'N')+label(111,3,'L')+label(0,114,'S')+label(-111,3,'O')+
   '<circle class="sc-sun" r="5"/>';
  trajectory=svg.querySelector('.sc-day');marker=svg.querySelector('.sc-sun');
 }
 function sync(){
  if(!date.value)return;
  prepare(Number(date.value.slice(0,4)));
  if(activeDate!==date.value){activeDate=date.value;trajectory.setAttribute('d',dayPaths[dates.indexOf(activeDate)]||'');}
  const [x,y,alt]=project(activeDate,+time.value);
  marker.setAttribute('visibility',alt>=0?'visible':'hidden');marker.setAttribute('cx',x);marker.setAttribute('cy',y);
 }
 function choose(){
  frame=0;if(!latest)return;
  const [x,y]=latest;latest=null;
  const before=dates.indexOf(date.value);let best=Infinity,closest=null;
  for(const p of candidates){
   // Resolve the two seasons with similar declination in favor of the current date.
   const delta=Math.abs(p[2]-before),days=Math.min(delta,dates.length-delta);
   const dist=(p[0]-x)**2+(p[1]-y)**2+(days/180)**2*.18;
   if(dist<best){best=dist;closest=p;}
  }
  if(!closest)return;
  const next=dates[closest[2]],m=closest[3];if(date.value===next&&Number(time.value)===m)return;
  date.value=next;time.value=m;time.dispatchEvent(new Event('input',{bubbles:true}));
 }
 function move(e){const mat=svg.getScreenCTM();if(!mat)return;
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(mat.inverse());latest=[p.x,p.y];if(!frame)frame=requestAnimationFrame(choose);}
 svg.onpointerdown=e=>{if(pointer!==null||e.button!==0)return;sync();pointer=e.pointerId;svg.setPointerCapture(pointer);move(e);};
 svg.onpointermove=e=>{if(pointer===e.pointerId)move(e);};
 svg.onpointerup=e=>{if(pointer===e.pointerId){move(e);pointer=null;}};
 svg.onpointercancel=svg.onlostpointercapture=()=>{pointer=null;};
 controls.addEventListener('input',sync);
 const observer=new IntersectionObserver(entries=>{if(entries[0].isIntersecting){sync();observer.disconnect();}});observer.observe(section);
})();
