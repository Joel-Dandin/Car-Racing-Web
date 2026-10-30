'use strict';
for (const f of ['config','math','tracks', 'cars','circuit','physics','ai']) require('../js/' + f + '.js');
const A = globalThis.Apex, t = new A.Circuit(), dt=1/120;
let c = new A.Vehicle(A.CONFIG.teams[0],0,t,A.CONFIG.defaults); c.placeOnTrack(t,25);
for(let i=0;i<120*5;i++){c.step(dt,{throttle:1},t);if(i%120===119) console.log('launch',i/120,c.speed*3.6,c.gear,c.offset,c.damage);}
c=new A.Vehicle(A.CONFIG.teams[1],1,t,A.CONFIG.defaults);c.placeOnTrack(t,0);const ai=new A.DriverAI(t,'club');
let max=0,secs=0;
for(let i=0;i<120*180&&c.totalDistance<t.length;i++){
 const input=ai.controls(c,[c],dt,i*dt); c.step(dt,input,t);
 if(Math.abs(c.offset)>max+1){max=Math.abs(c.offset);console.log('deviation',{time:+(i*dt).toFixed(1),s:Math.round(c.s),offset:+c.offset.toFixed(2),speed:Math.round(c.speed*3.6),steer:+input.steer.toFixed(2),throttle:+input.throttle.toFixed(2),brake:+input.brake.toFixed(2),curve:+t.sample(c.s).curvature.toFixed(4),headingError:+A.Math.angle(t.sample(c.s).yaw-c.yaw).toFixed(3),slip:+c.slip.toFixed(3)});}
 secs=i*dt;
}
console.log('complete',{seconds:secs,max,damage:c.damage,distance:c.totalDistance});
