'use strict';
for(const f of ['config','math','tracks', 'cars','circuit','physics','ai'])require('../js/'+f+'.js');
const A=globalThis.Apex,track=new A.Circuit(),dt=1/120;
for(const diff of ['rookie','club','pro']) {
 const car=new A.Vehicle(A.CONFIG.teams[1],1,track,A.CONFIG.defaults);car.placeOnTrack(track,0);const ai=new A.DriverAI(track,diff);
 let max=0,seconds=0,off=0;
 for(let i=0;i<120*150&&car.totalDistance<track.length;i++){car.step(dt,ai.controls(car,[car],dt,i*dt),track);max=Math.max(max,Math.abs(car.offset));if(car.surface==='gravel')off+=dt;seconds=i*dt;}
 console.log(diff,{seconds:+seconds.toFixed(1),distance:Math.round(car.totalDistance),maxOffset:+max.toFixed(2),offTrack:+off.toFixed(2),damage:+car.damage.toFixed(3),topSpeed:Math.round(car.topSpeed)});
}
