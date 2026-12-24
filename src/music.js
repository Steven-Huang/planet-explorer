// An original 16-bar loop in D major. Render once, independent of the
// animation frame rate. Notes ringing across the loop are mixed into its start.
export function score(rate=24000){
 const eighth=60/116/2
 const bars=[
 // bass, chord, eight melody slots (zero is a rest)
 [38,[57,62,66],[74,0,78,81,0,78,76,0]],
 [33,[57,61,64],[73,76,0,81,0,0,76,73]],
 [35,[59,62,66],[74,0,78,0,83,81,78,0]],
 [31,[55,59,62],[79,0,0,76,74,0,71,0]],
 [38,[57,62,66],[74,76,78,81,0,0,78,0]],
 [30,[54,57,61],[76,0,73,69,0,73,76,0]],
 [31,[55,59,62],[71,74,0,79,0,78,76,74]],
 [33,[57,61,64],[76,0,0,0,0,69,73,76]],
 [35,[59,62,66],[78,0,83,81,0,78,0,74]],
 [30,[54,57,61],[73,0,76,78,0,0,69,73]],
 [31,[55,59,62],[74,0,79,83,0,81,79,0]],
 [38,[57,62,66],[78,76,74,0,0,0,69,0]],
 [28,[52,55,59],[71,0,74,76,79,0,76,0]],
 [33,[57,61,64],[73,0,76,0,81,79,78,76]],
 [38,[57,62,66],[74,0,78,81,0,78,76,0]],
 [33,[57,61,64],[73,76,0,69,0,0,0,0]]
 ]
 const out=new Float32Array(Math.round(rate*eighth*8*bars.length))
 const samples=new Map()
 let seed=56
 function sample(kind,n){
  const key=kind+n
  if(samples.has(key))return samples.get(key)
  const length={bell:1.1,bass:.52,pluck:.34,brush:.08,kick:.16,wood:.11}[kind]
  const data=new Float32Array(Math.ceil(rate*length))
  const omega=2*Math.PI*440*2**((n-69)/12)
  let last=0
  for(let i=0;i<data.length;i++){
   const t=i/rate,p=t*omega,s=Math.sin,exp=Math.exp
   let value
   if(kind==='bell')value=s(p)*exp(-5.4*t)+.29*s(2*p)*exp(-14*t)+.135*s(4.016*p)*exp(-29*t)
   if(kind==='bass')value=(s(p)+.3*s(2*p)+.13*s(3*p))*exp(-7*t)
   if(kind==='pluck')value=(s(p)+.32*s(2*p)+.14*s(3*p))*exp(-15*t)
   if(kind==='wood')value=(s(p)+.42*s(p*1.65))*exp(-49*t)
   if(kind==='kick')value=s(2*Math.PI*(64*t+1.65*(1-exp(-38*t))))*exp(-26*t)
   if(kind==='brush'){
    const a=(seed=seed*16807%2147483647)/2147483647-.5
    value=(a-last)*exp(-44*t);last=a
   }
   data[i]=value*Math.min(1,t/(kind==='bell'?.008:.003),(length-t)*70)
  }
  samples.set(key,data)
  return data
 }
 function play(step,kind,n,level){
  const data=sample(kind,n),start=Math.round(rate*eighth*(step+(.082*(step%2))))
  for(let i=0;i<data.length;i++)out[(start+i)%out.length]+=level*data[i]
 }
 bars.forEach(([base,chord,melody],bar)=>{
  const at=bar*8
  play(at,'bass',base,.106)
  play(at+4,'bass',base+7,.082)
  for(let i=0;i<8;i++){
    const soft=bar===7||bar===15
    if(melody[i]){
      const vol=i%2?.067:.082
      play(at+i,'bell',melody[i],vol)
      play(at+i+3,'bell',melody[i],vol*.105)
    }
    if(i===2||i===6||i===3&&bar%2===0)
      chord.forEach((note,j)=>play(at+i+j*.034,'pluck',note,i===3?.017:.031))
    if(soft&&i>=4)continue
    if(i===0||i===4)play(at+i,'kick',0,.067)
    if(i===2||i===6)play(at+i,'wood',i===2?76:81,.023)
    play(at+i,'brush',0,i%2?.047:.018)
  }
 })
 return out
}
export function soundtrack(ctx,destination){
 const data=score()
 const music=ctx.createBufferSource(), gain=ctx.createGain()
 music.buffer=ctx.createBuffer(1,data.length,24000)
 music.buffer.copyToChannel(data,0)
 music.loop=true
 music.connect(gain).connect(destination)
 music.start()
 return reading=>gain.gain.setTargetAtTime(reading?.16:1,ctx.currentTime,.11)
}
