// Screen-space cockpit interior: procedural instrument art, no downloaded textures.
// All displayed flight values come from the same state as the external HUD.
const W=1600,H=900, DEG=Math.PI/180;
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const pad=(v,n=3)=>String(Math.round(v)).padStart(n,'0');
export const COCKPIT_PROFILES={
 hawk:{layout:'trainer',color:'#41494b',accent:'#a9e3a8',name:'HAWK T1',rim:'round'},
 su27:{layout:'analog',color:'#405e60',accent:'#b1efad',name:'SU-27 FLANKER',rim:'round'},
 su37:{layout:'hybrid',color:'#3b5358',accent:'#aaf0b4',name:'SU-37 TERMINATOR',rim:'round'},
 f14:{layout:'analog',color:'#414548',accent:'#c9edb1',name:'F-14 TOMCAT',rim:'round'},
 su57:{layout:'wide',color:'#424b50',accent:'#a9ffb6',name:'SU-57 FELON',rim:'stealth'},
 f22:{layout:'digital',color:'#41494f',accent:'#c4f4b7',name:'F-22 RAPTOR',rim:'stealth'},
 gripen:{layout:'digital',color:'#3d4d52',accent:'#a7efba',name:'JAS 39 GRIPEN',rim:'round'},
 rafale:{layout:'hybrid',color:'#444b50',accent:'#a9f5c2',name:'RAFALE M',rim:'round'},
 b2:{layout:'wide',color:'#414b54',accent:'#a9edca',name:'B-2 SPIRIT',rim:'heavy'},
 concorde:{layout:'airliner',color:'#66605a',accent:'#d7e5b3',name:'CONCORDE',rim:'heavy'},
 sr71:{layout:'analog',color:'#3d434a',accent:'#c6ecad',name:'SR-71 BLACKBIRD',rim:'round'}
};
function path(c,d,fill,stroke,width=1){const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}return p}
function grad(c,x,y,x2,y2,stops){const g=c.createLinearGradient(x,y,x2,y2);for(const [n,col] of stops)g.addColorStop(n,col);return g}
function rect(c,x,y,w,h,r,fill,stroke,width=1){c.beginPath();c.roundRect(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function line(c,x,y,x2,y2,color,width=1){c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=width;c.stroke()}
function circle(c,x,y,r,fill,stroke,width=1){c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function txt(c,s,x,y,size=14,color='#b5c3c4',align='left',weight=500){c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.font=`${weight} ${size}px ui-monospace, Consolas, monospace`;c.fillText(String(s),x,y)}
function screw(c,x,y,r=4){circle(c,x,y,r,'#10171b','#647076',.8);line(c,x-r*.6,y+r*.25,x+r*.6,y-r*.25,'#889297',1)}
function knob(c,x,y,r=8){circle(c,x,y,r+2,'#12191d','#6a7377');circle(c,x,y,r,grad(c,x,y-r,x,y+r,[[0,'#67737a'],[.4,'#303a3e'],[1,'#141a1e']]),'#20272c');for(let i=0;i<8;i++){const a=i*Math.PI/4;line(c,x+Math.cos(a)*r*.77,y+Math.sin(a)*r*.77,x+Math.cos(a)*r,y+Math.sin(a)*r,'#7d888d',.7)}line(c,x,y-r*.65,x,y-r*.25,'#e1e9e9',1.5)}
function bezel(c,x,y,w,h,title){rect(c,x,y,w,h,8,grad(c,x,y,x,y+h,[[0,'#5b6568'],[.06,'#323d42'],[.9,'#171f24'],[1,'#41494b']]),'#11191e',2);rect(c,x+13,y+13,w-26,h-26,3,'#060f12','#606d6c',1.5);for(let i=0;i<5;i++){for(const yy of [y+5,y+h-5])rect(c,x+31+(w-62)*i/4-6,yy-2,12,4,1,'#9baba5');}for(let i=0;i<4;i++){for(const xx of [x+6,x+w-6])rect(c,xx-2,y+26+(h-52)*i/3-6,4,12,1,'#929d99');}txt(c,title,x+w/2,y+21,10,'#87a69a','center',700);return {x:x+23,y:y+32,w:w-46,h:h-56}}
function tape(c,x,y,w,h,value,step,accent,right=false){c.save();c.beginPath();c.rect(x,y,w,h);c.clip();const center=y+h/2,range=step*3;for(let i=-5;i<=5;i++){let v=Math.floor(value/step)*step+i*step,yy=center-(v-value)*h/(range*2);if(v<0)continue;line(c,right?x:x+w-10,yy,right?x+10:x+w,yy,accent);if(i%1===0)txt(c,Math.round(v),right?x+15:x+w-15,yy,11,accent,right?'left':'right');}c.restore();const bx=right?x:x+w-48;rect(c,bx,center-11,48,22,2,'#102521',accent);txt(c,Math.round(value),bx+24,center,13,accent,'center',700)}
function attitude(c,x,y,w,h,s,accent){c.save();c.beginPath();c.rect(x,y,w,h);c.clip();const cx=x+w/2,cy=y+h/2;c.translate(cx,cy);c.rotate(-s.bank);c.translate(0,s.pitch/DEG*2.7);c.fillStyle='#386d92';c.fillRect(-w*2,-h*4,w*4,h*4);c.fillStyle='#79654b';c.fillRect(-w*2,0,w*4,h*4);line(c,-w*2,0,w*2,0,'#edecdc',1.8);for(let n=-30;n<=30;n+=10){if(!n)continue;const yy=-n*2.7;line(c,-20,yy,20,yy,'#e6e9df',1);txt(c,Math.abs(n),-26,yy,9,'#e6e9df','right');txt(c,Math.abs(n),26,yy,9,'#e6e9df')}c.restore();path(c,`M${x+w*.19} ${y+h/2}h22l8 5h12m${w*.62-84} -5h22l-8 5h-12`,null,'#ffde87',2);circle(c,x+w/2,y+h/2,3,null,'#ffde87',2);rect(c,x,y,w,h,0,null,'#92a7a5',1);}
function pfd(c,x,y,w,h,s,accent){const q=bezel(c,x,y,w,h,'PRIMARY FLIGHT DISPLAY');const aw=q.w*.54;attitude(c,q.x+q.w*.23,q.y+8,aw,q.h-28,s,accent);tape(c,q.x,q.y+10,q.w*.21,q.h-30,s.speed*3.6,100,accent);tape(c,q.x+q.w*.79,q.y+10,q.w*.21,q.h-30,s.alt,1000,accent,true);txt(c,'HDG '+pad(s.heading)+'°',x+w/2,y+h-18,12,accent,'center',700);}
function nav(c,x,y,w,h,s,accent,map){const q=bezel(c,x,y,w,h,'NAVIGATION / SITUATION');const size=Math.min(q.w*.58,q.h-17);const mx=q.x+(q.w-size)/2,my=q.y+2;if(map&&map.width){c.imageSmoothingEnabled=false;c.drawImage(map,mx,my,size,size);c.imageSmoothingEnabled=true}else{circle(c,mx+size/2,my+size/2,size*.42,null,'#44785a');circle(c,mx+size/2,my+size/2,size*.23,null,'#44785a');line(c,mx+size/2,my,mx+size/2,my+size,'#345645');}rect(c,mx,my,size,size,2,null,'#688579');txt(c,'N',q.x+5,q.y+8,10,accent);txt(c,'5 KM',q.x+5,q.y+24,10,accent);txt(c,pad(s.heading)+'°',q.x+q.w-4,q.y+9,13,accent,'right');txt(c,s.combat?'TACTICAL':'NAV',q.x+q.w-4,q.y+29,10,accent,'right');txt(c,'ROUTE / LOCAL AREA',x+w/2,y+h-18,10,accent,'center');}
function engine(c,x,y,w,h,s,accent,engines){const q=bezel(c,x,y,w,h,'ENGINE / SYSTEM STATUS');const count=engines||2,sw=(q.w-18)/count;for(let i=0;i<count;i++){const bx=q.x+9+i*sw,barH=q.h-42,by=q.y+15;txt(c,'ENG '+(i+1),bx+sw/2,by-5,10,accent,'center');rect(c,bx+sw*.32,by+8,sw*.36,barH,1,'#122c27','#385849');const level=clamp(s.throttle,0,1);rect(c,bx+sw*.32,by+8+barH*(1-level),sw*.36,barH*level,1,s.boost?'#e7ab67':accent);for(let k=1;k<5;k++)line(c,bx+sw*.7,by+8+barH*k/5,bx+sw*.77,by+8+barH*k/5,'#719586');txt(c,Math.round(level*100)+'%',bx+sw/2,by+barH+20,12,accent,'center',700)}txt(c,'FUEL '+Math.round(s.fuel)+'%  ·  '+(s.boost?'REHEAT':'NORMAL'),x+w/2,y+h-18,10,accent,'center')}
function gauge(c,x,y,r,label,value,max,unit,accent){circle(c,x,y,r+7,'#151c21','#727d80',1);circle(c,x,y,r+3,'#353f43','#11191c',2);circle(c,x,y,r,grad(c,x,y-r,x,y+r,[[0,'#263033'],[.2,'#11191c'],[1,'#080e10']]),'#0a1012');const a0=2.35,a1=7.06;for(let i=0;i<=30;i++){const a=a0+(a1-a0)*i/30,rr=r-(i%5===0?10:5);line(c,x+Math.cos(a)*rr,y+Math.sin(a)*rr,x+Math.cos(a)*(r-3),y+Math.sin(a)*(r-3),'#d0d6ce',i%5===0?1.6:.8);if(r>=58&&i%10===0){txt(c,Math.round(max*i/30),x+Math.cos(a)*(r-19),y+Math.sin(a)*(r-19),9,'#bfc9bf','center')}}const a=a0+(a1-a0)*clamp(value/max,0,1);line(c,x-Math.cos(a)*8,y-Math.sin(a)*8,x+Math.cos(a)*(r-11),y+Math.sin(a)*(r-11),'#f8ead2',2.4);circle(c,x,y,4,'#c4c6b8','#151c21');txt(c,label,x,y-r*.34,10,'#b2bdbb','center',700);rect(c,x-r*.53,y+r*.24,r*1.06,17,2,'#090f12','#3b4746');txt(c,unit==='MACH'?value.toFixed(2):Math.round(value),x,y+r*.24+8.5,12,accent,'center',700);txt(c,unit,x,y+r*.71,8,'#a6b0a7','center');screw(c,x-r-3,y-r-3,3);screw(c,x+r+3,y+r+3,3)}
function switches(c,x,y,w,h,label,values,accent){rect(c,x,y,w,h,5,grad(c,x,y,x,y+h,[[0,'#434d51'],[.16,'#2b363b'],[1,'#171f23']]),'#10191d',2);txt(c,label,x+12,y+13,11,'#b8c5c6','left',700);values.forEach(([name,on],i)=>{const xx=x+22+(i%3)*(w-36)/3,yy=y+35+Math.floor(i/3)*36;rect(c,xx-8,yy-7,17,12,2,on?'#94ce9c':'#303a3a','#0d1416');line(c,xx,yy+12,xx+(on?4:-3),yy+2,'#aeb9b9',3);txt(c,name,xx,yy+24,8,'#c1cece','center')});for(const [xx,yy] of [[x+5,y+5],[x+w-5,y+5],[x+5,y+h-5],[x+w-5,y+h-5]])screw(c,xx,yy,3)}
function interior(c,p,s){
 // Canopy bow/rails: the glass opening stays clear at screen center.
 const frame=grad(c,0,0,0,680,[[0,'#20292f'],[.22,'#4e5b63'],[.5,'#2b373e'],[1,'#10181d']]);
 const l=p.rim==='heavy'?'M0 0 H215 L119 213 87 491 176 669 0 760Z':p.rim==='stealth'?'M0 0H142L92 180 72 420 150 648 0 747Z':'M0 0H190Q78 166 75 366Q68 544 168 663L0 754Z';
 for(const mirror of [false,true]){c.save();if(mirror){c.translate(W,0);c.scale(-1,1)}path(c,l,frame,'#151e23',3);path(c,'M0 0H105Q45 221 52 401Q55 538 128 660L99 694Q8 536 9 383L0 180Z','#10191e','#5e6a71',2);path(c,'M4 578L98 630 209 755 141 900H0Z',grad(c,0,600,0,900,[[0,'#4d585d'],[.09,'#263338'],[1,'#141c20']]),'#10181c',3);line(c,12,607,137,694,'#69767a',3);line(c,12,618,132,700,'#161f24',2);for(let i=0;i<5;i++)screw(c,23+i*22,636+i*15,4);c.restore()}
 if(p.rim==='heavy'){for(const sign of [-1,1]){c.save();c.translate(800,0);c.scale(sign,1);path(c,'M448 0H486L552 668 514 671Z',grad(c,450,0,540,0,[[0,'#151e23'],[.45,'#4e5a5f'],[1,'#20292e']]),'#172126',2);c.restore()}}
 // Faint canopy reflections, not a full-screen dimming effect.
 path(c,'M104 0H139Q62 195 119 407L111 371Q44 186 104 0Z','#e5f4ff11');path(c,'M1496 0H1461Q1538 195 1481 407L1489 371Q1556 186 1496 0Z','#d4eaff0b');
 // Raised anti-glare shield and recessed instrument panel.
 path(c,'M0 690Q195 653 316 640L503 610Q553 593 611 586L637 566Q653 552 686 552H914Q947 552 963 566L989 586Q1047 593 1097 610L1284 640Q1405 653 1600 690V900H0Z',grad(c,0,560,0,900,[[0,'#424d52'],[.04,'#2b363b'],[.19,'#1c252a'],[.32,p.color],[1,'#1b2428']]),'#11191e',3);
 path(c,'M0 693L315 648 503 620Q580 597 633 597L655 575Q666 564 688 564H912Q934 564 945 575L967 597Q1020 597 1097 620L1285 648 1600 693',null,'#758087',3);
 path(c,'M0 710L315 665 505 638Q591 615 642 615L670 595H930L958 615Q1009 615 1095 638L1285 665 1600 710',null,'#070d11',12);
 path(c,'M145 750L335 685 1265 685 1455 750 1505 900H95Z',grad(c,0,684,0,900,[[0,p.color],[.15,'#363e42'],[1,'#1c2529']]),'#10191d',3);
 for(const x of [165,340,505,690,910,1095,1260,1435])screw(c,x,Math.max(635,691-Math.min(x,1600-x)*.065),4);
 // Small backlit system readouts above the switch banks.
 for(const [xx,label,value] of [[118,'THROTTLE / FUEL',Math.round(s.throttle*100)+'%  /  '+Math.round(s.fuel)+'%'],[1262,'VERTICAL SPEED',(s.vertical>=0?'+':'')+Math.round(s.vertical)+' M/S']]){rect(c,xx,711,220,30,4,'#10191c','#56656b',1.4);txt(c,label,xx+9,721,9,'#98a9ac');txt(c,value,xx+210,732,13,p.accent,'right',700);}
 // Side consoles, guarded switches and panel details.
 switches(c,118,748,220,110,'LEFT CONSOLE',[['GEAR',s.gear],['FLAP',s.flaps>0],['BRAKE',s.brake],['FUEL',s.fuel>10],['FCS',true],['BOOST',s.boost]],p.accent);
 switches(c,1262,748,220,110,'RIGHT CONSOLE',[['NAV',true],['TRIM',s.flaps>0],['TVC',s.tvc],['COM',s.combat],['GEAR',s.gear],['WARN',s.stall]],p.accent);
 for(const x of [155,204,252,299,1299,1348,1396,1445])knob(c,x,879,9);
 // Glare-shield annunciators and front-panel identification.
 rect(c,661,615,278,39,4,'#10191d','#56636a',2);txt(c,p.name,800,625,11,'#a9b8ba','center',700);txt(c,s.warning||'FLIGHT SYSTEMS NORMAL',800,643,11,s.warning?'#ffc483':p.accent,'center',700);
}
function hud(c,p,s){const x=800,cy=450,top=238,bottom=565,half=236,ac=p.accent;
 // A transparent combiner with a narrow metal mount, not an opaque panel.
 const shape=`M${x-half+40} ${top}H${x+half-40}L${x+half} ${top+51}L${x+half-22} ${bottom}H${x-half+22}L${x-half} ${top+51}Z`;
 path(c,shape,grad(c,0,top,0,bottom,[[0,'#9bfff30c'],[.5,'#92efc404'],[1,'#71eeb511']]),'#b4e2d966',1.5);
 path(c,`M${x-half+22} ${bottom}l-9 12h${2*half-26}l-9 -12`, '#26363b','#849a9b',2);
 c.save();c.clip(new Path2D(shape));c.strokeStyle=ac;c.fillStyle=ac;c.shadowColor='#70ffb17a';c.shadowBlur=3;
 // Compass tape, fixed aircraft reference, and banked pitch ladder.
 for(let i=-3;i<=3;i++){const hdg=(Math.round(s.heading/10)*10+i*10+360)%360,xx=x+(i*56)-(s.heading-Math.round(s.heading/10)*10)*5.6;line(c,xx,267,xx,275,ac);txt(c,pad(hdg,3),xx,256,13,ac,'center')}
 path(c,'M794 280L800 274L806 280',null,ac,1.5);txt(c,pad(s.heading)+'°',800,294,16,ac,'center',700);
 c.save();c.beginPath();c.rect(x-115,306,230,224);c.clip();c.translate(x,cy);c.rotate(-s.bank);const px=clamp(900/(s.fov||66),7,28);for(let n=-90;n<=90;n+=10){const y=(s.pitch/DEG-n)*px;if(Math.abs(y)>280)continue;if(n===0){line(c,-160,y,-31,y,ac,1.4);line(c,31,y,160,y,ac,1.4)}else{const len=55;for(const sign of [-1,1]){line(c,sign*25,y,sign*(25+len),y,ac,1.25);line(c,sign*(25+len),y,sign*(25+len),y+(n>0?-7:7),ac,1.25);txt(c,Math.abs(n),sign*(len+38),y,12,ac,'center')}}}c.restore();
 // Speed, altitude, Mach and G readouts on the combiner.
 for(const [xx,v,label] of [[x-163,pad(s.speed*3.6),'KM/H'],[x+163,pad(s.alt,4),'ALT M']]){rect(c,xx-45,cy-15,90,30,1,'#08221a2b',ac,1.4);txt(c,v,xx,cy,20,ac,'center',700);txt(c,label,xx,cy+25,11,ac,'center')}
 txt(c,'M '+s.mach.toFixed(2),x-163,cy+48,13,ac,'center');txt(c,s.g.toFixed(1)+' G',x+163,cy+48,13,ac,'center');
 path(c,'M750 450H777L784 456H790 M810 456H816L823 450H850',null,ac,1.7);circle(c,x,cy,3,null,ac,1.3);
 txt(c,s.gear?'GEAR DN':'GEAR UP',x-117,545,11,ac,'center');txt(c,s.flaps?'FLAP '+s.flaps:'CLEAN',x+117,545,11,ac,'center');
 c.restore();
}
export function paintCockpit(canvas,state,aircraft,map){
 if(!canvas||!state||!aircraft)return;const p=COCKPIT_PROFILES[aircraft.id]||COCKPIT_PROFILES.hawk;const box=canvas.getBoundingClientRect();if(!box.width||!box.height)return;const dpr=Math.min(globalThis.devicePixelRatio||1,1.6);const width=Math.round(box.width*dpr),height=Math.round(box.height*dpr);if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}const c=canvas.getContext('2d');c.setTransform(width/W,0,0,height/H,0,0);c.clearRect(0,0,W,H);const s={...state,alt:Math.max(0,state.alt),heading:(state.heading+360)%360};
 interior(c,p,s);const ac=p.accent;const y=677,h=199;
 if(p.layout==='wide'){pfd(c,350,y,445,h,s,ac);nav(c,805,y,445,h,s,ac,map)}
 else if(p.layout==='digital'){pfd(c,350,y,294,h,s,ac);nav(c,653,y,294,h,s,ac,map);engine(c,956,y,294,h,s,ac,aircraft.engines)}
 else if(p.layout==='hybrid'){pfd(c,350,y,335,h,s,ac);gauge(c,748,751,47,'AIRSPEED',s.speed*3.6,Math.round(aircraft.max*3.6),'KM/H',ac);gauge(c,854,751,47,'ALTITUDE',s.alt,aircraft.ceiling||18000,'M',ac);nav(c,917,y,333,h,s,ac,map);txt(c,'M '+s.mach.toFixed(2)+'  /  '+s.g.toFixed(1)+' G',801,829,14,ac,'center')}
 else {const gauges=p.layout==='airliner'?[['AIRSPEED',s.speed*3.6,2200,'KM/H'],['ALTITUDE',s.alt,20000,'M'],['MACH',s.mach,3,'MACH'],['VERT SPD',Math.abs(s.vertical),100,'M/S'],['FUEL',s.fuel,100,'%'],['POWER',s.throttle*100,100,'%']]:[['AIRSPEED',s.speed*3.6,Math.round(aircraft.max*3.6),'KM/H'],['ALTITUDE',s.alt,aircraft.ceiling||18000,'M'],['MACH',s.mach,4,'MACH'],['POWER',s.throttle*100,100,'%']];const gx=p.layout==='airliner'?365:372,cols=p.layout==='airliner'?3:2;for(let i=0;i<gauges.length;i++){const [l,v,max,u]=gauges[i];gauge(c,gx+49+(i%cols)*108,732+Math.floor(i/cols)*99,43,l,v,max,u,ac)}const x0=p.layout==='airliner'?704:598;const w0=p.layout==='airliner'?240:345;rect(c,x0,y,w0,h,6,'#202a2e','#0f171c',2);txt(c,'ATTITUDE / FLIGHT DIRECTOR',x0+w0/2,y+13,10,'#a8b8b8','center');attitude(c,x0+16,y+25,w0-32,135,s,ac);txt(c,'HDG '+pad(s.heading)+'°  V/S '+Math.round(s.vertical),x0+w0/2,y+178,12,ac,'center');nav(c,953,y,297,h,s,ac,map)}
 hud(c,p,s);
}
