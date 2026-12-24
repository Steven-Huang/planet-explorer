// Original, short, non-punitive feedback, synthesized offline with WebAudio.
// The mixer never overlaps a second cue on top of the first.
export function quizSoundPlayer(getContext, getOutput, isEnabled) {
  let active=null, serial=0, lastWrong=-Infinity
  function stop(){
    serial++
    if(!active)return
    const {ctx,gain,oscillators}=active
    active=null
    try{
      gain.gain.cancelScheduledValues(ctx.currentTime)
      gain.gain.setTargetAtTime(.0001,ctx.currentTime,.012)
      for(const o of oscillators){try{o.stop(ctx.currentTime+.04)}catch{}}
    }catch{}
  }
  function play(correct){
    if(!isEnabled())return
    const now=performance.now()
    if(!correct&&now-lastWrong<480)return
    if(!correct)lastWrong=now
    stop()
    const token=serial
    const ctx=getContext(),output=getOutput()
    if(!ctx||!output)return
    const start=()=>{
      if(token!==serial||!isEnabled()||ctx.state!=='running')return
      const a=ctx.currentTime+.012
      const group=ctx.createGain()
      group.gain.value=.72
      group.connect(output)
      const oscillators=[]
      // Right answer: a rising three-note bell that resolves brightly.
      // Retry: two gentle ascending wooden/marimba tones, no harsh buzzer.
      const sequence=correct?[[659.25,0,.18,.09],[880,.09,.21,.084],[1046.5,.19,.31,.076]]:
        [[349.23,0,.16,.058],[440,.105,.18,.048]]
      for(const [freq,delay,len,level] of sequence){
        const t=a+delay,env=ctx.createGain(),tone=ctx.createOscillator()
        tone.type='sine';tone.frequency.value=freq
        env.gain.setValueAtTime(0.0001,t)
        env.gain.linearRampToValueAtTime(level,t+(correct?.013:.021))
        env.gain.exponentialRampToValueAtTime(.0001,t+len)
        tone.connect(env).connect(group);tone.start(t);tone.stop(t+len+.016)
        oscillators.push(tone)
        if(correct){
          const shimmer=ctx.createOscillator(),o=ctx.createGain()
          shimmer.type='sine';shimmer.frequency.value=freq*2
          o.gain.setValueAtTime(.0001,t);o.gain.linearRampToValueAtTime(level*.18,t+.008)
          o.gain.exponentialRampToValueAtTime(.0001,t+len*.6)
          shimmer.connect(o).connect(group);shimmer.start(t);shimmer.stop(t+len*.6+.018)
          oscillators.push(shimmer)
        }
      }
      active={ctx,gain:group,oscillators}
      let remaining=oscillators.length
      for(const o of oscillators)o.onended=()=>{if(--remaining===0){group.disconnect();if(active?.gain===group)active=null}}
    }
    if(ctx.state==='running')start()
    else ctx.resume().then(start).catch(()=>{})
  }
  return {play,stop}
}
