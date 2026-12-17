
'use strict';
// All funds are virtual. Local commit/reveal demonstrates reproducibility, not server trust.
const $=id=>document.getElementById(id), money=c=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(c/100), mult=(s,mode=state.mode)=>`${(multCents(s,mode)/100).toFixed(2)}x`, clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const MODES={low:{base:5},medium:{base:10},high:{base:25}};
const tier=n=>n<=10?1:n<=20?2:n<=30?3:4;
const increment=(n,mode)=>MODES[mode].base*2**(tier(n)-1);
function multCents(n,mode){return 100+MODES[mode].base*(Math.min(n,10)+2*Math.max(0,Math.min(n-10,10))+4*Math.max(0,Math.min(n-20,10))+8*Math.max(0,n-30))}
function stepsFor(cents,mode){const c=BigInt(cents)-100n,b=BigInt(MODES[mode].base);let rem=c,n=0n;for(const factor of [1n,2n,4n]){const cost=b*factor*10n;if(rem<cost)return Number(n+rem/(b*factor));rem-=cost;n+=10n}return Number(n+rem/(b*8n))}
const state={mode:'medium',balance:124050,bet:1000,stake:0,step:0,phase:'boot',nonce:0,clientSeed:'',commit:null,round:null,last:null,history:[],muted:false,auto:null,epoch:0};
const MIN=10,MAX=100000,STEP_MS=150,RESET_MS=1050;
// Demo drawer: preferences persist locally; vouchers, limits and history are session-only.
const profile={name:'player_858',avatar:0,animation:true};
try{const v=JSON.parse(localStorage.getItem('smasher-profile-v1')||'null');if(v){if(typeof v.name==='string'&&v.name.trim())profile.name=v.name.trim().slice(0,24);if(Number.isInteger(v.avatar)&&v.avatar>=0&&v.avatar<8)profile.avatar=v.avatar;if(typeof v.animation==='boolean')profile.animation=v.animation}}catch{}
const session={rounds:[],vouchers:3,armed:false,net:0,stopLoss:0,winLimit:0};
function sessionBlocked(){return (session.stopLoss>0&&session.net<=-session.stopLoss)||(session.winLimit>0&&session.net>=session.winLimit)}
function saveProfile(){try{localStorage.setItem('smasher-profile-v1',JSON.stringify(profile))}catch{}}
let resetTimer=0,autoTimer=0,holdTimer=0,holding=false,keyboardHolding=false,pressStart=0,lastBreak=-Infinity,toastTimer=0,drawerName='';
const Fair={hex:bytes=>Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join(''),random(n=32){return this.hex(crypto.getRandomValues(new Uint8Array(n)))},async sha(s){if(!globalThis.crypto?.subtle)throw Error('Web Crypto unavailable. Open in a current browser or localhost/HTTPS.');return this.hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))},async commit(){const server=this.random();return {server,hash:await this.sha(server)}},async outcome(server,client,nonce,mode){const digest=await this.sha(`${server}:${client}:${nonce}`);const N=1n<<52n,h=BigInt('0x'+digest.slice(0,13));let cents=97n*N/(N-h);if(cents<100n)cents=100n;return {digest,cents:cents.toString(),maxSteps:stepsFor(cents,mode)}}};
// At every reachable target M, P(crash point >= M) = 0.97/M (up to 52-bit discretization).
// Equality succeeds. Keep sub-cent virtual balances to avoid per-payout rounding bias.
function payout(){return (state.stake||(session.armed?500:state.bet))*multCents(state.step,state.mode)/100}
function betLimit(){return Math.min(MAX,Math.floor(state.balance+1e-8))}
function setBet(v){state.bet=clamp(Number.isFinite(v)?Math.round(v):MIN,Math.min(MIN,betLimit()),betLimit());$('bet').value=money(state.bet);updateUI()}
function parseBet(){if(session.armed||state.phase!=='idle')return;let v=Number($('bet').value.replace(/[^\d.]/g,''));setBet(v*100)}
function updateUI(){const active=state.phase==='active',idle=state.phase==='idle',locked=!idle||!!state.auto;const displayStake=state.stake||(session.armed?500:state.bet);$('balance').textContent=money(state.balance);$('multi').textContent=mult(state.step);$('multi').className='multi '+(state.phase==='bust'?'bust':state.phase==='win'?'win':'');$('hudBet').textContent=money(displayStake);$('hudWin').textContent=money(state.phase==='bust'?0:payout());$('cashValue').textContent=money(state.phase==='bust'?0:payout());$('cashBtn').disabled=!active||state.step===0;$('primaryText').innerHTML=active?'BREAK':state.phase==='boot'||state.phase==='starting'?'WAIT':state.phase==='error'?'OFFLINE':'PLACE<br>BET';$('breakBtn').setAttribute('aria-label',active?'Break disc':'Place bet');$('breakBtn').disabled=(!idle&&!active)||(idle&&((state.balance<MIN&&!session.armed)||!!state.auto||sessionBlocked()));$('breakBtn').classList.toggle('active',active);for(const id of ['bet','minus','plus','min','double','max'])$(id).disabled=locked||session.armed;$('autoBtn').disabled=session.armed||sessionBlocked();$('game').classList.toggle('gm-voucher-active',session.armed||!!state.round?.freeBet);$('bet').value=session.armed||state.round?.freeBet?money(500):document.activeElement===$('bet')?$('bet').value:money(state.bet);$('autoBtn').classList.toggle('active',!!state.auto);$('autoBtn').textContent=state.auto?'STOP':'AUTO';$('autoind').hidden=!state.auto;$('autoind').textContent=state.auto?`AUTO · ${state.auto.remaining} LEFT`:'';$('game').dataset.mode=state.mode;for(const b of document.querySelectorAll('.risk-options button')){b.disabled=locked;b.classList.toggle('selected',b.dataset.mode===state.mode);b.setAttribute('aria-pressed',String(b.dataset.mode===state.mode))}$('tierInfo').textContent=`TIER ${tier(state.step+1)} · +${(increment(state.step+1,state.mode)/100).toFixed(2)}x`;$('status').hidden=state.phase!=='error'&&(state.balance>=MIN||session.armed)&&!sessionBlocked();$('status').textContent=state.phase==='error'?'WEB CRYPTO UNAVAILABLE':sessionBlocked()?'SESSION LIMIT REACHED — GAME LIMITS': 'DEMO BALANCE TOO LOW — RESET IN MENU'}
// Store integer multiplier cents as the authoritative crash point: no floating-point rounding.
function formatCrash(cents){const n=BigInt(cents);return `${n/100n}.${(n%100n).toString().padStart(2,'0')}x`}
function crashClass(cents){const n=BigInt(cents);return n<200n?'low-crash':n<1000n?'mid-crash':'high-crash'}
function renderHistory(){const el=$('history');el.replaceChildren(Object.assign(document.createElement('span'),{textContent:'RECENT',title:'Seed-derived crash points, newest first'}));if(!state.history.length){el.append(Object.assign(document.createElement('span'),{className:'empty',textContent:'No rounds yet'}));return}const track=document.createElement('div');track.className='history-track';track.setAttribute('role','group');track.setAttribute('aria-label','Completed round crash points, newest first');for(const r of state.history.slice(0,12)){const chip=document.createElement('button');chip.type='button';chip.className='chip '+crashClass(r.cents);chip.textContent=formatCrash(r.cents);chip.title=`Round ${r.nonce} · ${r.mode.toUpperCase()} · crash point ${chip.textContent} · verify round`;chip.setAttribute('aria-label',`Verify round ${r.nonce}, crash point ${chip.textContent}`);chip.addEventListener('click',()=>{openDrawer('historyFair','Provably fair · Round '+r.nonce,'');renderHistoricalFair(r)});track.append(chip)}el.append(track)}
function showToast(title,sub,loss=false){clearTimeout(toastTimer);$('toastTitle').textContent=title;$('toastSub').textContent=sub;$('toast').className='toast show'+(loss?' loss':'')+(title==='BUSTED!'?' busted':'');$('announce').textContent=`${title} ${sub}`;toastTimer=setTimeout(()=>$('toast').classList.remove('show'),RESET_MS-120)}
// V2.8: independent, persistent mixer. Muting remembers the last nonzero level.
const audioPrefs={music:true,sfx:true,musicVolume:100,sfxVolume:100};
const clampVolume=v=>Math.max(0,Math.min(100,Math.round(Number(v)||0)));
try{const saved=JSON.parse(localStorage.getItem('neon-smash-audio-v1')||'null');if(saved){for(const k of ['music','sfx']){if(typeof saved[k]==='boolean')audioPrefs[k]=saved[k];const v=saved[k+'Volume'];if(typeof v==='number'&&Number.isFinite(v)){audioPrefs[k+'Volume']=clampVolume(v)||100;if(v<=0)audioPrefs[k]=false}}}}catch{}
const channelLevel=k=>audioPrefs[k]?audioPrefs[k+'Volume']/100:0;
state.muted=!channelLevel('sfx');
// V3.0: 15 D-minor pentatonic anchors + 7 logarithmic pitch midpoints.
// The full climb is 22 distinct notes; only the upper four anchors cycle afterward.
const SMASH_ANCHORS=[50,53,57,60,62,65,69,72,74,77,81,84,86,89,93];
const SMASH_MIDPOINTS=new Set([1,2,5,6,9,10,13]);
const midiHz=n=>440*Math.pow(2,(n-69)/12);
const SMASH_CLIMB=SMASH_ANCHORS.flatMap((n,i)=>SMASH_MIDPOINTS.has(i)?[n,(n+SMASH_ANCHORS[i+1])/2]:[n]).map(midiHz);
const SMASH_TOP=[86,89,93,84].map(midiHz); // D6, F6, A6, C6
const AudioFX={ctx:null,sfxLimiter:null,sfxBus:null,musicBus:null,master:null,resumePending:false,crystalBuffer:null,smashPitchIndex:0,smashPitchAt:-Infinity,smashPitchStep:0,
  nextSmashPitch(step,now=performance.now()){
    // Separate from the visual combo's 600ms window. Track even while muted.
    if(step===1||step!==this.smashPitchStep+1||now-this.smashPitchAt>800)this.smashPitchIndex=0;
    else this.smashPitchIndex++;
    this.smashPitchAt=now;this.smashPitchStep=step;
    const i=this.smashPitchIndex;
    return i<SMASH_CLIMB.length?SMASH_CLIMB[i]:SMASH_TOP[(i-SMASH_CLIMB.length)%SMASH_TOP.length];
  },
  // Independent bet-control melody; never advances the disc-smash pitch index.
  betPitchIndex:0,betPitchAt:-Infinity,betPitchDirection:0,
  nextBetPitch(direction,now=performance.now()){
    const notes=direction>0?[62,65,69,72,74]:[74,72,69,65,62,57];
    if(direction!==this.betPitchDirection||now-this.betPitchAt>800)this.betPitchIndex=0;
    else this.betPitchIndex=Math.min(this.betPitchIndex+1,notes.length-1);
    this.betPitchDirection=direction;this.betPitchAt=now;
    return midiHz(notes[this.betPitchIndex]);
  },
  playBetAdjust(direction){
    if(!direction)return;
    const f=this.nextBetPitch(direction),at=performance.now();
    const sound=()=>{
      if(!this.ready()||performance.now()-at>220)return;
      // Same sine body + triangle harmonic as the crystal smash, shorter and quieter.
      this.tone(95,.060,.034,'sine',42,0,{attack:.006});
      this.tone(f,.108,.037,'sine',f,0,{attack:.008,pan:-.06});
      this.tone(f*2,.080,.012,'triangle',f*2,.004,{attack:.009,cutoff:1800,pan:.08});
    };
    if(this.ready())sound();
    else if(channelLevel('sfx')&&this.ctx&&this.ctx.state==='suspended')this.ctx.resume().then(sound).catch(()=>{});
  },
  init(){if(!audioPrefs.music&&!audioPrefs.sfx)return;try{
    if(!this.ctx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;this.ctx=new AC();const c=this.ctx;this.sfxBus=c.createGain();this.musicBus=c.createGain();this.sfxLimiter=c.createDynamicsCompressor();this.sfxLimiter.threshold.value=-16;this.sfxLimiter.knee.value=12;this.sfxLimiter.ratio.value=12;this.sfxLimiter.attack.value=.003;this.sfxLimiter.release.value=.14;this.sfxLimiter.connect(this.sfxBus);this.master=c.createDynamicsCompressor();this.master.threshold.value=-12;this.master.knee.value=18;this.master.ratio.value=3;this.master.attack.value=.008;this.master.release.value=.24;this.sfxBus.gain.value=channelLevel('sfx');this.musicBus.gain.value=0;this.sfxBus.connect(this.master);this.musicBus.connect(this.master);this.master.connect(c.destination);c.addEventListener('statechange',()=>{if(c.state==='running')this.sync()})}
    if(this.ctx.state!=='running'&&!this.resumePending){this.resumePending=true;this.ctx.resume().then(()=>this.sync()).catch(()=>{}).finally(()=>this.resumePending=false)}else if(this.ctx.state==='running')this.sync();
  }catch{}},
  sync(){if(!this.ctx||!this.sfxBus)return;const t=this.ctx.currentTime;this.sfxBus.gain.setTargetAtTime(document.hidden?0:channelLevel('sfx'),t,.025);this.musicBus.gain.setTargetAtTime(document.hidden?0:.20*channelLevel('music'),t,.12);if(channelLevel('music')&&!document.hidden&&this.ctx.state==='running')SpaceMusic.start(this.ctx,this.musicBus)},
  toggle(){setAudio('sfx',!audioPrefs.sfx)},
  // V2.9: all effects feed a dedicated soft-knee limiter BEFORE the SFX fader.
  // Short, zero-ended envelopes prevent clicks; bounded levels leave headroom.
  ready(){return !!(channelLevel('sfx')&&this.ctx&&this.ctx.state==='running'&&!document.hidden)},
  tone(freq,dur,vol,type='sine',end=freq,delay=0,shape={}){
    if(!this.ready())return;const c=this.ctx,t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain(),attack=shape.attack??.008;
    o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+dur);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(attack,dur*.3));g.gain.exponentialRampToValueAtTime(.0001,t+dur-.005);g.gain.linearRampToValueAtTime(0,t+dur);
    let tail=o,filter=null,pan=null;
    if(shape.cutoff){filter=c.createBiquadFilter();filter.type='lowpass';filter.Q.value=.55;filter.frequency.setValueAtTime(shape.cutoff,t);if(shape.endCutoff)filter.frequency.exponentialRampToValueAtTime(shape.endCutoff,t+dur);tail.connect(filter);tail=filter}
    tail.connect(g);tail=g;
    if(shape.pan&&c.createStereoPanner){pan=c.createStereoPanner();pan.pan.value=shape.pan;tail.connect(pan);tail=pan}
    tail.connect(this.sfxLimiter);o.start(t);o.stop(t+dur+.01);o.onended=()=>{o.disconnect();g.disconnect();if(filter)filter.disconnect();if(pan)pan.disconnect()};
  },
  // Shared noise texture, used only at very low levels through narrow filters.
  sparkle(dur,vol,freq,q,delay=0,lowpass=4500){
    if(!this.ready())return;const c=this.ctx,t=c.currentTime+delay;
    if(!this.crystalBuffer){const b=c.createBuffer(1,Math.ceil(c.sampleRate*.24),c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.crystalBuffer=b}
    const source=c.createBufferSource(),bp=c.createBiquadFilter(),lp=c.createBiquadFilter(),g=c.createGain();source.buffer=this.crystalBuffer;bp.type='bandpass';bp.frequency.value=freq;bp.Q.value=q;lp.type='lowpass';lp.frequency.value=lowpass;lp.Q.value=.5;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+dur-.004);g.gain.linearRampToValueAtTime(0,t+dur);
    source.connect(bp).connect(lp).connect(g).connect(this.sfxLimiter);source.start(t,0,dur);source.onended=()=>{source.disconnect();bp.disconnect();lp.disconnect();g.disconnect()};
  },
  play(kind,step=0){
    const smashPitch=kind==='break'?this.nextSmashPitch(step):0;
    if(!this.ready())return;
    if(kind==='tick'){this.tone(240,.045,.018,'sine',140);return}
    if(kind==='break'){
      // Warm D3 body, then a broad musical climb. Tame upper harmonics as pitch rises.
      const f=smashPitch,brightness=Math.max(0,Math.min(1,Math.log2(f/SMASH_CLIMB[0])/Math.log2(SMASH_CLIMB[21]/SMASH_CLIMB[0])));
      this.tone(95,.07,.078,'sine',42,0,{attack:.006});
      this.tone(f,.145,.048*(1-.22*brightness),'sine',f,0,{attack:.008,pan:-.08});
      this.tone(f*2,.105,.018*(1-.55*brightness),'triangle',f*2,.004,{attack:.009,cutoff:2200,pan:.12});
      this.sparkle(.05,.007,3200,4,0,4400);return;
    }
    if(kind==='win'){
      // D major ninth: D4 F#4 A4 C#5 E5; gently spread across the stereo field.
      const notes=[293.6648,369.9944,440,554.3653,659.2551];
      notes.forEach((f,i)=>{const at=i*.045,pan=[-.28,.2,-.12,.29,0][i];this.tone(f,.45,.047,'sine',f,at,{attack:.014,pan});this.tone(f*2,.36,.016,'triangle',f*2,at+.006,{attack:.018,cutoff:1550,pan:-pan});this.tone(f,.36,.007,'sine',f,at+.075,{attack:.026,pan:-pan*.8})});return;
    }
    if(kind==='bust'){
      // Cinematic power-down: smooth sub glide, darkening filter, and a quiet glass tail.
      this.tone(110,.35,.14,'sine',32,0,{attack:.018,cutoff:600,endCutoff:80});
      this.tone(220,.29,.035,'triangle',64,0,{attack:.022,cutoff:600,endCutoff:100});
      this.sparkle(.12,.013,860,2.5,.065,1250);this.sparkle(.10,.007,620,3,.15,1000);
    }
  }
};
const SpaceMusic={ctx:null,bus:null,timer:0,voices:[],tension:0,nextChord:0,nextBell:0,nextPulse:0,chordIndex:0,bellCount:0,activeBells:0,lastUpdate:0,
  // D minor add9 / Bbmaj7 / Gm9 / suspended A. Shared tones keep transitions gentle.
  chords:[[50,57,64,65],[46,57,60,65],[43,53,57,62],[45,52,55,62]],
  scale:[62,65,67,69,72,74,77,79,81],hz(n){return 440*2**((n-69)/12)},
  start(c,bus){if(this.ctx)return;this.ctx=c;this.bus=bus;const t=c.currentTime;
    this.filter=c.createBiquadFilter();this.filter.type='lowpass';this.filter.frequency.value=360;this.filter.Q.value=.55;this.filter.connect(bus);
    this.padGain=c.createGain();this.padGain.gain.value=.20;this.padGain.connect(this.filter);
    for(let i=0;i<4;i++){const note=this.chords[0][i],g=c.createGain();g.gain.value=.16;g.connect(this.padGain);const pair=[];for(const [type,detune,level] of [['triangle',-4,.65],['sawtooth',5,.35]]){const o=c.createOscillator(),mix=c.createGain();o.type=type;o.detune.value=detune;o.frequency.value=this.hz(note);mix.gain.value=level;o.connect(mix).connect(g);o.start(t);pair.push(o)}this.voices.push(pair)}
    const drone=c.createOscillator(),dg=c.createGain();drone.type='sine';drone.frequency.value=this.hz(38);dg.gain.value=.13;drone.connect(dg).connect(bus);drone.start(t);
    const drift=c.createOscillator(),depth=c.createGain();drift.frequency.value=.085;depth.gain.value=.032;drift.connect(depth).connect(this.padGain.gain);drift.start(t);
    this.pulse=c.createOscillator();this.pulse.type='triangle';this.pulse.frequency.value=this.hz(38);this.pulseGain=c.createGain();this.pulseGain.gain.value=0;this.pulse.connect(this.pulseGain).connect(this.filter);this.pulse.start(t);
    this.echo=c.createDelay(2);this.echo.delayTime.value=.46;this.echoFilter=c.createBiquadFilter();this.echoFilter.type='lowpass';this.echoFilter.frequency.value=1700;const feedback=c.createGain(),wet=c.createGain();feedback.gain.value=.32;wet.gain.value=.42;this.echo.connect(this.echoFilter);this.echoFilter.connect(feedback).connect(this.echo);this.echoFilter.connect(wet).connect(bus);
    this.nextChord=t+7;this.nextBell=t+1.8;this.nextPulse=t+.5;this.lastUpdate=t;this.timer=setInterval(()=>this.tick(),125);this.tick();
  },
  bell(t){if(this.activeBells>=5)return;const c=this.ctx,n=this.scale[Math.floor(Math.random()*this.scale.length)],f=this.hz(n),g=c.createGain();this.activeBells++;this.bellCount++;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.048+this.tension*.014,t+.035);g.gain.exponentialRampToValueAtTime(.0001,t+2.3);g.connect(this.bus);g.connect(this.echo);let remaining=2;for(const [type,ratio,level] of [['sine',1,1],['sine',2.01,.21]]){const o=c.createOscillator(),m=c.createGain();o.type=type;o.frequency.value=f*ratio;m.gain.value=level;o.connect(m).connect(g);o.start(t);o.stop(t+2.35);o.onended=()=>{o.disconnect();m.disconnect();if(--remaining===0){g.disconnect();this.activeBells--}}}},
  tick(){const c=this.ctx;if(!c||c.state!=='running')return;const t=c.currentTime,dt=Math.min(1,Math.max(0,t-this.lastUpdate));this.lastUpdate=t;
    const enabled=audioPrefs.music&&!document.hidden;
    const active=state.phase==='active',target=active?Math.min(1,.06+.17*(tier(state.step+1)-1)+.16*Math.log2(Math.max(1,multCents(state.step,state.mode)/100))+(combo>=10?.40:combo>=5?.22:0)):0;
    this.tension+=(target-this.tension)*(1-Math.exp(-dt/(target>this.tension?1.1:1.8)));
    this.filter.frequency.setTargetAtTime(360+this.tension*1250,t,.35);this.padGain.gain.setTargetAtTime(.20+this.tension*.045,t,.45);
    if(!enabled){this.nextBell=t+1.8;this.nextPulse=t+.5;this.nextChord=t+6;return}
    // Drop overdue events after backgrounding; never queue a burst of catch-up notes.
    if(this.nextChord<t-.3)this.nextChord=t+.2;if(this.nextBell<t-.3)this.nextBell=t+.25;if(this.nextPulse<t-.3)this.nextPulse=t+.15;
    if(this.nextChord<t+.24){const at=Math.max(t+.015,this.nextChord);this.chordIndex=(this.chordIndex+(Math.random()<.25?2:1))%this.chords.length;this.voices.forEach((pair,i)=>pair.forEach(o=>o.frequency.setTargetAtTime(this.hz(this.chords[this.chordIndex][i]),at,1.15)));this.nextChord=at+7+Math.random()*5}
    if(this.nextBell<t+.24){const at=Math.max(t+.015,this.nextBell);this.bell(at);this.nextBell=at+2.7+Math.random()*3.8-this.tension*.8}
    if(this.nextPulse<t+.24){const at=Math.max(t+.015,this.nextPulse),level=.0001+.075*this.tension*this.tension;const p=this.pulseGain.gain;p.cancelScheduledValues(at);p.setValueAtTime(.0001,at);p.exponentialRampToValueAtTime(level,at+.09);p.exponentialRampToValueAtTime(.0001,at+.36);this.nextPulse=at+.94-this.tension*.24}
  }
};
function saveAudio(){state.muted=!channelLevel('sfx');try{localStorage.setItem('neon-smash-audio-v1',JSON.stringify(audioPrefs))}catch{}AudioFX.sync();soundIcon()}
function setAudio(kind,value){audioPrefs[kind]=!!value;if(value){if(!audioPrefs[kind+'Volume'])audioPrefs[kind+'Volume']=100;AudioFX.init()}saveAudio()}
function setAudioVolume(kind,value){const v=clampVolume(value);if(v>0){audioPrefs[kind+'Volume']=v;audioPrefs[kind]=true;AudioFX.init()}else audioPrefs[kind]=false;saveAudio()}
function soundIcon(){const music=channelLevel('music')>0,sfx=channelLevel('sfx')>0,b=$('soundBtn'),mode=music&&sfx?'full':music||sfx?'partial':'muted';b.dataset.audio=mode;b.setAttribute('aria-label',`Audio settings: music ${music?'on':'off'}, sound effects ${sfx?'on':'off'}`);b.title=`Music ${music?'on':'off'} · SFX ${sfx?'on':'off'}`;b.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3z"/>${mode==='muted'?'<path d="m16 9 5 6m0-6-5 6"/>':mode==='partial'?(music?'<path d="M17 16V7l5-1v8M17 16c-3-1-4 3-1 3 1 0 1-1 1-3m5-2c-3-1-4 3-1 3 1 0 1-1 1-3"/>':'<path d="M16 8c3 2 3 6 0 8"/>'):'<path d="M16 8c3 2 3 6 0 8m3-11c5 4 5 10 0 14"/>'}</svg>`;for(const k of ['music','sfx']){const el=$(k+'Switch');const v=Math.round(channelLevel(k)*100),on=v>0,range=$(k+'Volume');el.setAttribute('aria-checked',String(on));el.title=on?'Mute '+k:'Unmute '+k;$(k+'Row').dataset.muted=String(!on);range.value=String(v);range.style.setProperty('--level',v+'%');range.setAttribute('aria-valuetext',v+'%');$(k+'Percent').textContent=v+'%'}const menu=$('menuSound');if(menu)menu.setAttribute('aria-checked',String(sfx));const mm=$('menuMusic');if(mm)mm.setAttribute('aria-checked',String(music))}
function setAudioPopover(open,focus=false){$('audioPopover').hidden=!open;$('soundBtn').setAttribute('aria-expanded',String(open));if(open&&focus)$('musicSwitch').focus();else if(!open&&focus)$('soundBtn').focus()}
function initAudioControls(){const b=$('soundBtn'),pop=$('audioPopover');b.onclick=()=>{const open=pop.hidden;setAudioPopover(open,open);if(open)AudioFX.init()};for(const k of ['music','sfx']){$(k+'Switch').onclick=()=>setAudio(k,!audioPrefs[k]);const range=$(k+'Volume');range.addEventListener('input',()=>setAudioVolume(k,range.value));range.addEventListener('change',()=>{if(channelLevel(k))AudioFX.init()})};document.addEventListener('pointerdown',e=>{if(!pop.hidden&&!pop.contains(e.target)&&!b.contains(e.target))setAudioPopover(false)},true);document.addEventListener('focusin',e=>{if(!pop.hidden&&!pop.contains(e.target)&&!b.contains(e.target))setAudioPopover(false)});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pop.hidden){e.stopImmediatePropagation();setAudioPopover(false,true)}},true);document.addEventListener('visibilitychange',()=>AudioFX.sync());
  // Browser activation: no audio before a genuine user interaction. Opening settings respects both saved channel levels.
  const unlock=e=>{if(e.isTrusted&&!b.contains(e.target)&&!pop.contains(e.target))AudioFX.init()};document.addEventListener('pointerdown',unlock,{capture:true});document.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')unlock(e)},{capture:true});soundIcon()}

// Desktop layout moves the same live controls; no duplicate elements, state or handlers.
const desktopQuery=matchMedia('(min-width: 960px)');
const desktopDeck=document.createElement('aside');desktopDeck.className='desktop-deck';desktopDeck.setAttribute('aria-label','Game controls');
const keyGuide=document.createElement('div');keyGuide.className='desktop-keys';
keyGuide.innerHTML='<h2>KEYBOARD CONTROLS</h2><div><span>Place bet / break</span><span class="key-group"><kbd>Space</kbd><kbd>Enter</kbd></span></div><div><span>Continuous break</span><span class="key-group"><kbd>Hold Space</kbd></span></div><div><span>Cash out</span><span class="key-group"><kbd>C</kbd><kbd>Shift</kbd></span></div><div><span>Adjust bet</span><span class="key-group"><kbd>↑</kbd><kbd>↓</kbd><kbd>+</kbd><kbd>−</kbd></span></div>';
function syncDesktopLayout(){
  const root=$('game'),arena=$('arena'),tools=document.querySelector('.tools'),header=document.querySelector('.top'),risk=document.querySelector('.riskbar'),controls=document.querySelector('.controls');
  if(desktopQuery.matches){
    if(!desktopDeck.isConnected){root.insertBefore(desktopDeck,arena);desktopDeck.append(risk,controls,keyGuide);header.append(tools)}
  }else if(desktopDeck.isConnected){
    arena.after(risk,controls);arena.insertBefore(tools,arena.querySelector('.hud'));desktopDeck.remove();
  }
}
syncDesktopLayout();
desktopQuery.addEventListener('change',()=>{releaseHold();setAudioPopover(false);syncDesktopLayout();queueCanvasResize()});

// DPR-aware 2.5D glass renderer. All cosmetic randomness is independent of Fair.
const canvas=$('scene');let ctx=canvas.getContext('2d',{alpha:false});let W=390,H=600,scale=1,dpr=1,lastT=0,waves=[],camera=0,shake=0,flash=0,impact=0,bounceClock=0,prevBounce=0,ballGone=false,combo=0,heat=0,tierFlashUntil=0,ballY=null,hudBottom=150,smashClock=1,landAge=10,ballVelocity=0,smashFrom=null;
const colors=['#00f0ff','#ff1e8a','#00f0ff','#ff1e8a','#ffd000','#00f0ff','#ff1e8a'];
function colorAt(i){return colors[i%colors.length]}
function geom(){
  const free=Math.max(50,H-hudBottom-20),r=.8*clamp(free*.082,12,29),rx=Math.min(W,390)*.301,ry=rx*.225,depth=clamp(free*.078,12,28),gap=ry*.72+depth+5;
  // Keep the stack low while reserving room for its visible lower discs.
  const top=Math.min(H-31,Math.max(H*.61,hudBottom+2*r+Math.min(100,free*.24)+24));
  // Limit the apex using the actual measured HUD and combo-label space.
  const clearance=Math.max(clamp(free*.095,17,48),state.phase==='win'?34/scale:0),amp=Math.max(0,Math.min(118,free*.29,top-hudBottom-2*r-clearance));
  return {x:W/2,rx,ry,depth,gap,top,r,amp,clearance};
}
let resizeKey="",resizeFrame=0,wasWide=false;
function queueCanvasResize(){if(!resizeFrame)resizeFrame=requestAnimationFrame(()=>{resizeFrame=0;resize()})}
function resize(){
  const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
  const wide=desktopQuery.matches,hudPx=$('arena').querySelector('.hud').getBoundingClientRect().bottom-rect.top;
  const key=`${rect.width}:${rect.height}:${devicePixelRatio}:${hudPx}:${wide}`;if(key===resizeKey)return;resizeKey=key;
  const oldGeom=geom();
  dpr=Math.min(devicePixelRatio||1,2);
  canvas.width=Math.round(rect.width*dpr);canvas.height=Math.round(rect.height*dpr);
  // Desktop uses an aspect-preserving, height-limited world scale; mobile is exactly the original 390-unit world.
  scale=wide?Math.min(rect.width/390,rect.height/480,1.75):rect.width/390;
  W=wide?rect.width/scale:390;H=rect.height/scale;hudBottom=hudPx/scale;
  if(wide||wasWide){
    const next=geom(),dx=next.x-oldGeom.x,dy=next.top-oldGeom.top;
    for(const p of particles)if(p.life>0){p.x+=dx;p.y+=dy}
    for(const w of waves){w.x+=dx;w.y+=dy}
    if(smashFrom!==null)smashFrom+=dy;
    camera=clamp(camera*next.gap/oldGeom.gap,0,next.gap*1.5);
  }
  wasWide=wide;
  $('toast').style.top=(hudBottom*scale+4)+'px';const effectTop=hudBottom*scale+8;
  $('tierFlash').style.top=effectTop+'px';$('comboBadge').style.top=effectTop+18+'px';ballY=null;buildSprites();
}
function rgba(hex,a){return `rgba(${parseInt(hex.slice(1,3),16)},${parseInt(hex.slice(3,5),16)},${parseInt(hex.slice(5,7),16)},${a})`}
function ellipse(x,y,rx,ry){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2)}
function arc(x,y,rx,ry,a=0,b=Math.PI){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,a,b)}
function front(x,y,rx,ry,d){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI);ctx.lineTo(x-rx,y+d);ctx.ellipse(x,y+d,rx,ry,0,Math.PI,0,true);ctx.closePath()}
// Layered obsidian glass: translucent volume, rear rim, bevels and narrow neon cores.
function glassEdge(c, width=1.5, glow=9, alpha=1){
  ctx.strokeStyle=rgba(c,alpha);ctx.lineWidth=width;ctx.shadowColor=c;ctx.shadowBlur=glow;ctx.stroke();ctx.shadowBlur=0;
}
function paintDisc(x,y,rx,ry,d,c,detail,hit=0){
  ctx.save();ctx.lineJoin='round';
  arc(x,y+d,rx,ry,Math.PI,Math.PI*2);glassEdge(c,1,4,.24);
  front(x,y,rx,ry,d);
  const side=ctx.createLinearGradient(x-rx,0,x+rx,0);
  side.addColorStop(0,rgba(c,.22));side.addColorStop(.055,rgba(c,.08));
  side.addColorStop(.20,'#080c16bc');side.addColorStop(.50,'#020409d9');
  side.addColorStop(.82,'#080b13a8');side.addColorStop(.965,rgba(c,.13));side.addColorStop(1,rgba(c,.28));
  ctx.fillStyle=side;ctx.fill();ctx.save();ctx.clip();
  const sheen=ctx.createLinearGradient(0,y,0,y+d+ry);
  sheen.addColorStop(0,rgba(c,.02));sheen.addColorStop(.55,'#03050800');sheen.addColorStop(.9,rgba(c,.055));sheen.addColorStop(1,rgba(c,.17));
  ctx.fillStyle=sheen;ctx.fillRect(x-rx,y,2*rx,d+ry);
for(const dx of [-.88,.74]){const xx=x+rx*dx,gl=ctx.createLinearGradient(xx-5,0,xx+7,0);gl.addColorStop(0,rgba(c,0));gl.addColorStop(.47,rgba(c,.19));gl.addColorStop(1,rgba(c,0));ctx.fillStyle=gl;ctx.fillRect(xx-5,y,12,d+ry);}
  ctx.restore();
  arc(x,y+d,rx,ry);glassEdge(c,2.6,13);glassEdge('#ffffff',.65,0,.55);
  arc(x,y+d-4.2,rx*.982,ry*.94);glassEdge(c,1.9,8,.91);glassEdge('#ffffff',.45,0,.43);
  ctx.beginPath();ctx.moveTo(x-rx,y);ctx.lineTo(x-rx,y+d);ctx.moveTo(x+rx,y);ctx.lineTo(x+rx,y+d);glassEdge(c,1.8,9,.93);
  ellipse(x,y,rx,ry);const face=ctx.createRadialGradient(x-rx*.25,y-ry*.45,2,x,y,rx);
  face.addColorStop(0,'#0b1019b8');face.addColorStop(.52,'#030508d9');face.addColorStop(.83,rgba(c,.055));face.addColorStop(.96,rgba(c,.16));face.addColorStop(1,rgba(c,.28));ctx.fillStyle=face;ctx.fill();
  ellipse(x,y,rx*.925,ry*.82);glassEdge(c,1.5,6,.78);
  ellipse(x,y,rx*.865,ry*.72);glassEdge(c,.65,2,.30);
  ellipse(x,y,rx*.41,ry*.42);ctx.fillStyle='#0204089c';ctx.fill();glassEdge(c,.85,2,.33);
  if(detail){
    // Stable, branching fissures: no frame-to-frame random flicker.
    ctx.save();ellipse(x,y,rx*.92,ry*.84);ctx.clip();ctx.lineWidth=.75;
    for(let i=0;i<6;i++){const a=i*Math.PI/3+.18,px=(u,v)=>x+Math.cos(a+v)*rx*u,py=(u,v)=>y+Math.sin(a+v)*ry*u;ctx.beginPath();ctx.moveTo(px(.44,0),py(.44,0));ctx.lineTo(px(.58,.12),py(.58,.12));ctx.lineTo(px(.72,-.045),py(.72,-.045));ctx.lineTo(px(.94,.035),py(.94,.035));ctx.moveTo(px(.72,-.045),py(.72,-.045));ctx.lineTo(px(.79,-.20),py(.79,-.20));ctx.strokeStyle=rgba(c,.33);ctx.stroke();}
    ctx.restore();
  }
  ellipse(x,y,rx,ry);glassEdge(c,2.3,13);glassEdge('#ffffff',.65,0,.60);
  arc(x,y,rx*.96,ry*.88,Math.PI*1.09,Math.PI*1.73);glassEdge('#ffffff',1.2,3,.66);
  arc(x,y,rx*.94,ry*.82,.10,Math.PI*.68);glassEdge(c,1.1,5,.78);
  if(hit>.005){ellipse(x,y,rx,ry);glassEdge(c,3.2,18,hit*.95);glassEdge('#ffffff',1.7,6,hit*.82);}
  ctx.restore();
}
// Fixed-size reusable debris pool. No allocations or polygon building per particle/frame.
const MAX_PARTICLES=56, SHATTER_LIFE=.35, PALETTE=['#00f0ff','#ff1e8a','#ffd000','#ff3548','#ffffff'];
const particles=Array.from({length:MAX_PARTICLES},()=>({life:0}));let particleCursor=0,activeParticles=0,particleSerial=0;
let art=null;
function sprite(w,h,paint){
  const density=Math.min(2,Math.max(1,scale*dpr)),cv=document.createElement('canvas');
  cv.width=Math.ceil(w*density);cv.height=Math.ceil(h*density);
  const old=ctx;ctx=cv.getContext('2d');ctx.setTransform(cv.width/w,0,0,cv.height/h,0,0);
  try{paint()}finally{ctx=old}return {cv,w,h};
}
function blit(s,x,y,w=s.w,h=s.h){ctx.drawImage(s.cv,x,y,w,h)}
function buildSprites(){
  const g=geom(),pad=24,w=(g.rx+pad)*2,h=g.ry*2+g.depth+pad*2,cy=g.ry+pad,cx=w/2;
  const discs={},halves={},shards={},sparks={},labels={},tierLabels={};
  for(const c of PALETTE){
    if(c!=='#ffffff'){
      discs[c]=[false,true].map(detail=>sprite(w,h,()=>paintDisc(cx,cy,g.rx,g.ry,g.depth,c,detail)));
      // Crop the exact glass artwork into two halves once. Bake the exposed fracture face.
      halves[c]=[-1,1].map(sign=>sprite(w,h,()=>{
        ctx.save();ctx.beginPath();ctx.rect(sign<0?0:cx,0,w/2,h);ctx.clip();blit(discs[c][1],0,0);ctx.restore();
        ctx.beginPath();ctx.moveTo(cx,cy-g.ry);ctx.lineTo(cx+sign*3,cy-g.ry*.39);ctx.lineTo(cx-sign*2,cy+g.ry*.13);ctx.lineTo(cx,cy+g.ry);ctx.lineTo(cx,cy+g.ry+g.depth);ctx.lineTo(cx-sign*2,cy+g.ry*.13+g.depth);ctx.lineTo(cx+sign*3,cy-g.ry*.39+g.depth);ctx.lineTo(cx,cy-g.ry+g.depth);ctx.closePath();ctx.fillStyle=rgba(c,.14);ctx.fill();glassEdge(c,1.5,7,.92);
        ctx.beginPath();ctx.moveTo(cx,cy-g.ry);ctx.lineTo(cx+sign*3,cy-g.ry*.39);ctx.lineTo(cx-sign*2,cy+g.ry*.13);ctx.lineTo(cx,cy+g.ry);glassEdge('#ffffff',.85,2,.75);
      }));
    }
    shards[c]=sprite(52,52,()=>{
      ctx.translate(26,26);ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(-10,-3);ctx.lineTo(3,-9);ctx.lineTo(9,10);ctx.closePath();const grad=ctx.createLinearGradient(-10,-9,9,10);grad.addColorStop(0,rgba(c,.52));grad.addColorStop(.5,'#090d19a0');grad.addColorStop(1,rgba(c,.18));ctx.fillStyle=grad;ctx.fill();glassEdge(c,1.6,6);glassEdge('#f5ffff',.7,0,.84);ctx.beginPath();ctx.moveTo(-8,-2);ctx.lineTo(2,-6);ctx.lineTo(5,4);glassEdge(c,.7,3,.85);
    });
    sparks[c]=sprite(24,12,()=>{ctx.beginPath();ctx.moveTo(4,6);ctx.lineTo(19,6);glassEdge(c,2,4);glassEdge('#ffffff',.8,0,.85)});
  }
  // Additional mint sparkle uses the same cached, tiny sprite as existing sparks.
  sparks['#00ff9d']=sprite(24,12,()=>{ctx.beginPath();ctx.moveTo(4,6);ctx.lineTo(19,6);glassEdge('#00ff9d',2,4);glassEdge('#ffffff',.8,0,.85)});
  // Single cached grid/background; no per-frame gradients or grid path construction.
  const background=sprite(W,H,()=>{ctx.fillStyle='#030508';ctx.fillRect(0,0,W,H);const glow=ctx.createRadialGradient(g.x,g.top,10,g.x,g.top,W*.83);glow.addColorStop(0,'#060911');glow.addColorStop(.65,'#04070c');glow.addColorStop(1,'#030508');ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);ctx.strokeStyle='#17202d';ctx.globalAlpha=.32;ctx.lineWidth=.65;ctx.beginPath();for(let x=0;x<=W;x+=39){ctx.moveTo(x,0);ctx.lineTo(x,H)}for(let y=0;y<H;y+=39){ctx.moveTo(0,y);ctx.lineTo(W,y)}ctx.stroke();ctx.globalAlpha=1});
  const fade=sprite(W,55,()=>{const f=ctx.createLinearGradient(0,0,0,55);f.addColorStop(0,'#03050800');f.addColorStop(1,'#030508ee');ctx.fillStyle=f;ctx.fillRect(0,0,W,55)});
  // The ball and three plasma streak palettes are also baked, keeping motion blur cheap.
  const balls=['#bff6ff','#d78aff','#ffbb64'].map(glow=>sprite(128,128,()=>{ctx.translate(64,64);const r=25,a=ctx.createRadialGradient(0,0,r*.5,0,0,r*1.85);a.addColorStop(0,'#e5faff65');a.addColorStop(.5,'#9feaff15');a.addColorStop(1,'#a4eaff00');ctx.fillStyle=a;ctx.fillRect(-50,-50,100,100);const b=ctx.createRadialGradient(-r*.35,-r*.42,r*.08,0,0,r);b.addColorStop(0,'#fff');b.addColorStop(.34,'#f8ffff');b.addColorStop(.70,'#c7d9e3');b.addColorStop(.90,'#8196a7');b.addColorStop(1,'#e5faff');ctx.shadowColor=glow;ctx.shadowBlur=18;ellipse(0,0,r,r);ctx.fillStyle=b;ctx.fill();ctx.shadowBlur=0;ellipse(-r*.36,-r*.42,r*.26,r*.19);ctx.fillStyle='#ffffffb0';ctx.fill()}));
  const trails=['#64edff','#bd52ff','#ff9a35'].map((c,palette)=>sprite(84,180,()=>{for(let i=0;i<9;i++){const z=(i-4)/4,x=42+z*21,end=180*(.60+.40*(1-Math.abs(z))),a=ctx.createLinearGradient(0,0,0,end);a.addColorStop(0,'#ffffffba');const edge=palette===2?'#ff1e8a':palette===1?'#ff37c7':c;a.addColorStop(.24,rgba(i%3===0?'#ffffff':c,.83));a.addColorStop(.7,rgba(edge,.42));a.addColorStop(1,rgba(edge,0));ctx.strokeStyle=a;ctx.lineWidth=i===4?9:3+2*(1-Math.abs(z));ctx.lineCap='round';ctx.shadowColor=c;ctx.shadowBlur=7;ctx.beginPath();ctx.moveTo(x,0);ctx.quadraticCurveTo(x, end*.48,42+z*15,end);ctx.stroke()}}));
  const halos=['#64edff','#bd52ff','#ff8c38'].map(c=>sprite(120,120,()=>{const a=ctx.createRadialGradient(60,60,15,60,60,60);a.addColorStop(0,rgba(c,.36));a.addColorStop(.55,rgba(c,.19));a.addColorStop(1,rgba(c,0));ctx.fillStyle=a;ctx.fillRect(0,0,120,120)}));
  const contact=sprite(100,30,()=>{ctx.save();ctx.translate(50,15);ctx.scale(1,.27);const f=ctx.createRadialGradient(0,0,0,0,0,49);f.addColorStop(0,'#d4faff');f.addColorStop(1,'#d4faff00');ctx.fillStyle=f;ctx.fillRect(-50,-55,100,110);ctx.restore()});
  // Upright milestone tags: bake the text, tick and glow once per resize.
  for(let n=2;n<=tier(31);n++){
    tierLabels[n]=sprite(77,32,()=>{
      ctx.beginPath();ctx.roundRect(13,7,53,18,6);
      ctx.fillStyle='rgba(8, 13, 23, 0.92)';ctx.fill();
      ctx.strokeStyle='rgba(211, 247, 255, 0.25)';ctx.lineWidth=.75;ctx.stroke();
      ctx.beginPath();ctx.moveTo(3,16);ctx.lineTo(13,16);
      ctx.strokeStyle='rgba(220, 249, 255, 0.72)';ctx.lineWidth=1;ctx.stroke();
      ctx.font='800 11px Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.shadowBlur=10;ctx.shadowColor='rgba(255, 255, 255, 0.85)';
      ctx.fillStyle='#FFFFFF';ctx.fillText(`TIER ${n}`,39.5,16);
      ctx.shadowBlur=0;
    });
  }
  art={discs,halves,shards,sparks,labels,tierLabels,background,fade,balls,trails,halos,contact,cx,cy,g};
  for(const c of PALETTE.slice(0,4))for(const base of [5,10,25])for(const f of [1,2,4,8]){const label=`+${(base*f/100).toFixed(2)}x ↑`,key=c+label;if(!labels[key])labels[key]=sprite(76,28,()=>{ctx.font='800 12px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=c;ctx.shadowColor=c;ctx.shadowBlur=5;ctx.fillText(label,38,14)})}
}
function disc(x,y,rx,ry,d,c,detail,hit=0){
  const s=art.discs[c][+detail],sy=(ry*2+d+48)/s.h;
  blit(s,x-art.cx,y-art.cy*sy,s.w,s.h*sy);
  if(hit>.015){ctx.save();ctx.globalAlpha=hit*.6;ellipse(x,y,rx,ry);ctx.strokeStyle=c;ctx.lineWidth=5;ctx.globalAlpha=hit*.18;ctx.stroke();ctx.lineWidth=1.5;ctx.globalAlpha=hit*.8;ctx.strokeStyle='#ffffff';ctx.stroke();ctx.restore()}
}
function emit(x,y,vx,vy,rot,vr,size,life,color,shape,half=0){if(!profile.animation)return;
  // Scan from the cursor for an unused slot; if full, recycle the oldest live shard.
  let slot=-1,oldest=particleCursor,min=Infinity;
  for(let i=0;i<MAX_PARTICLES;i++){const j=(particleCursor+i)%MAX_PARTICLES,p=particles[j];if(p.life<=0){slot=j;break}if(p.serial<min){min=p.serial;oldest=j}}
  if(slot<0)slot=oldest;particleCursor=(slot+1)%MAX_PARTICLES;const p=particles[slot];
  p.x=x;p.y=y;p.vx=vx;p.vy=vy;p.rot=rot;p.vr=vr;p.size=size;p.life=p.max=life;p.color=color;p.shape=shape;p.half=half;p.serial=++particleSerial;
}
function shatter(x,y,c,n,bust=false){for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,sp=100+Math.random()*(bust?260:230)*(1+heat*.35),size=5+Math.random()*(bust?9:10),start=bust?0:Math.random()*78;emit(x+Math.cos(a)*start,y+Math.sin(a)*start*.22,Math.cos(a)*sp,Math.sin(a)*sp-62,Math.random()*6.28,(Math.random()-.5)*14,size,SHATTER_LIFE,c,'glass')}}
function splitDisc(g,c,y){for(let i=0;i<2;i++){const sign=i?1:-1;emit(g.x+sign*3,y,sign*(185+heat*35),-37,0,sign*(1.25+heat*.45),1,SHATTER_LIFE,c,'half',i)}}
function drawParticle(p){
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.globalAlpha=clamp(p.life/p.max*1.5,0,1);
  if(p.shape==='half'){const s=art.halves[p.color][p.half];blit(s,-art.cx,-art.cy)}
  else if(p.shape==='spark'||p.shape==='winSpark'){const s=art.sparks[p.color],size=p.shape==='winSpark'?p.size:1;blit(s,-6*size,-4*size,12*size,8*size)}
  else{const s=art.shards[p.color],size=p.size*2.45;blit(s,-size/2,-size/2,size,size)}
  ctx.restore();
}
function addWave(w){if(!profile.animation)return;if(waves.length>=5)waves.shift();waves.push(w)}
function idleLanding(g,y){
  landAge=0;const c=colorAt(state.step),life=.36;
  addWave({x:g.x,y,life,max:life,radius:g.rx*.83,color:c,idle:true});
  for(let i=0,n=3+Math.floor(Math.random()*3);i<n;i++){const a=Math.random()*Math.PI*2;emit(g.x+Math.cos(a)*g.r*.38,y+Math.sin(a)*3,Math.cos(a)*(28+Math.random()*55),-25-Math.random()*40,a,0,1,.16+Math.random()*.14,c,'spark')}
  if(state.phase==='active')AudioFX.play('tick');
}
function drawLabel(c,label,x,y,right){const key=c+label;let s=art.labels[key];if(!s){s=art.labels[key]=sprite(76,28,()=>{ctx.font='800 12px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=c;ctx.shadowColor=c;ctx.shadowBlur=5;ctx.fillText(label,38,14)})}blit(s,right?x-8:x-68,y-14)}
// The next physical disc is step state.step+1; labels follow the existing tier() schedule.
function milestoneTier(step){return step>1&&tier(step)>tier(step-1)?tier(step):0}
function drawTierLabel(g,y,c,step,stackIndex){
  const n=milestoneTier(step);if(!n)return false;
  const s=art.tierLabels[n];if(!s)return false;
  // Keep the tag on the right throughout camera movement and spring compression.
  blit(s,g.x+g.rx-1,y+g.depth*.6-s.h/2);
  return true;
}
function springOffset(){return landAge<.35?Math.sin(landAge*24)*Math.exp(-landAge*13)*7:0}
function drawBall(x,y,r,velocity,t,surface){
  const speed=Math.abs(velocity),down=velocity>0,energy=clamp(speed/650,0,1),hot=heat>.72?2:heat>.19?1:0;
  const squash=1-.16*Math.exp(-landAge*22)+energy*.17;
  ctx.save();ctx.translate(x,y);
  if(profile.animation&&speed>9){const direction=down?-1:1,available=down?Math.max(0,y-hudBottom-7):Math.max(0,surface-y),length=Math.min(available,r*(.35+energy*4.7+heat*2.4));
    if(length>2){ctx.save();ctx.scale(1,direction);ctx.globalAlpha=clamp(.12+energy*.72+heat*.24,0,1);const width=r*3.1;blit(art.trails[hot],-width/2,0,width,length*(.95+.05*Math.sin(t*.012)));ctx.restore()}}
  if(profile.animation&&heat>.02){ctx.globalAlpha=heat;const width=r*(3.4+heat*1.4);blit(art.halos[hot],-width/2,-width/2,width,width);ctx.globalAlpha=1}
  ctx.scale(1-(squash-1)*.52,squash);const size=r*128/25;blit(art.balls[hot],-size/2,-size/2,size,size);ctx.restore();
}
// Resize is registered after cache constants are initialized. No first-smash lazy baking.
new ResizeObserver(()=>desktopQuery.matches?queueCanvasResize():resize()).observe(canvas);window.addEventListener('resize',()=>{if(desktopQuery.matches)queueCanvasResize()},{passive:true});resize();
let lastBadge='',lastOpacity='',lastTier='',lastCharge='',lastArc='',lastHot=false,lastDrive=false;
const badge=$('comboBadge'),tierBadge=$('tierFlash'),energyButton=$('breakBtn');
function renderCombo(t,live){const text=combo>=10?`COMBO x${combo}! · OVERDRIVE`:combo>=5?`COMBO x${combo}!`:'',opacity=combo>=5&&live?'1':'0',tier=state.phase==='active'&&t<tierFlashUntil?'1':'0',charge=Math.min(1,heat+combo*.035).toFixed(2),arc=`${62+Math.min(78,combo*5)}deg`,hot=combo>=10,drive=heat>.65;if(text!==lastBadge){badge.textContent=text;lastBadge=text}if(opacity!==lastOpacity){badge.style.opacity=opacity;energyButton.classList.toggle('combo-ring',opacity==='1');lastOpacity=opacity}if(tier!==lastTier){tierBadge.style.opacity=tier;lastTier=tier}if(charge!==lastCharge){energyButton.style.setProperty('--charge',charge);lastCharge=charge}if(arc!==lastArc){energyButton.style.setProperty('--arc',arc);lastArc=arc}if(hot!==lastHot){badge.classList.toggle('hot',hot);lastHot=hot}if(drive!==lastDrive){energyButton.classList.toggle('overdrive',drive);lastDrive=drive}}
function render(t){const dt=Math.min(.1,lastT?Math.max(0,(t-lastT)/1000):.016);lastT=t;ctx.setTransform(scale*dpr,0,0,scale*dpr,0,0);const g=geom();camera*=Math.exp(-dt*(smashClock<.065?1.5:24));shake*=Math.exp(-dt*15);flash*=Math.exp(-dt*7);impact*=Math.exp(-dt*11);smashClock+=dt;landAge+=dt;const freq=1.15*.73*(state.phase==='active'?1.22:1);const previousCycle=bounceClock; if(smashClock>=.14)bounceClock+=dt*freq;const cycle=bounceClock%1,bounce=4*cycle*(1-cycle);if(Math.floor(bounceClock)>Math.floor(previousCycle)&&!ballGone)idleLanding(g,g.top+camera);prevBounce=bounce;
const live=state.phase==='active'&&t-lastBreak<=800;const heatTarget=live?(combo>=10?1:combo>=5?.53:0):0;heat+=(heatTarget-heat)*(1-Math.exp(-dt*(heatTarget>heat?11:5)));if(!live&&t-lastBreak>800)combo=0;renderCombo(t,live);
blit(art.background,0,0);
ctx.save();ctx.beginPath();ctx.rect(0,Math.max(0,hudBottom+4),W,Math.max(0,H-hudBottom-4));ctx.clip();ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);const y0=g.top+camera,count=Math.max(0,Math.ceil((H-y0)/g.gap)+2);for(let i=count;i>=0;i--){const spring=i===0?springOffset():0,y=y0+i*g.gap+spring,c=i===0&&state.phase==='bust'?'#ff3548':colorAt(state.step+i);disc(g.x,y,g.rx,g.ry,i===0?g.depth-spring*.55:g.depth,c,i<5,i===0?(state.phase==='bust'?Math.max(.25,flash):Math.exp(-landAge*14)):0);const milestone=drawTierLabel(g,y,c,state.step+i+1,i);if(i>=1&&i<=6&&y<H-30){const right=!milestone&&!!(i%2);drawLabel(c,`+${(increment(state.step+i+1,state.mode)/100).toFixed(2)}x ↑`,right?g.x+g.rx+6:g.x-g.rx-6,y+g.depth*.6,right)}}
for(let i=waves.length-1;i>=0;i--){const w=waves[i];w.life-=dt;if(w.life<=0){waves.splice(i,1);continue}const q=1-w.life/w.max,rad=(w.idle?4:15)+q*w.radius;ctx.save();ctx.globalAlpha=(1-q)*(w.idle?.65:.85);if(!w.idle&&!w.win&&q<.36){ctx.globalAlpha=(1-q/.36)*.6;blit(art.contact,w.x-g.rx*.8,w.y-14,g.rx*1.6,28);ctx.globalAlpha=(1-q)*.85}ctx.strokeStyle=w.color;const alpha=ctx.globalAlpha;ctx.globalAlpha=alpha*.2;ctx.lineWidth=6;ellipse(w.x,w.idle?y0+springOffset():w.y,rad,rad*(w.win?.72:.25));ctx.stroke();ctx.globalAlpha=alpha;ctx.lineWidth=(w.idle?1.3:2.5)*(1-q)+.5;ctx.stroke();ctx.restore()}
if(!ballGone){
 const surface=y0+springOffset(),landing=surface-g.r;let desired;
 if(smashClock<.14&&smashFrom!==null){const u=clamp(smashClock/.085,0,1);desired=smashFrom+(landing-smashFrom)*u*u;}
 else{desired=landing-bounce*g.amp;smashFrom=null;}
 const by=Math.max(hudBottom+g.r+g.clearance,desired),raw=ballY===null?0:(by-ballY)/Math.max(dt,.001);
 ballVelocity+=(clamp(raw,-1300,1300)-ballVelocity)*(1-Math.exp(-dt*32));ballY=by;
 ctx.save();ctx.globalAlpha=.12+.28*(1-bounce);const cw=g.r*(2+ bounce*.8);blit(art.contact,g.x-cw/2,surface-7,cw,15);ctx.restore();
 drawBall(g.x,by,g.r,ballVelocity,t,surface);
}
activeParticles=0;for(let i=0;i<MAX_PARTICLES;i++){const p=particles[i];if(p.life<=0)continue;p.life-=dt;if(p.life<=0)continue;activeParticles++;p.x+=p.vx*dt;p.y+=p.vy*dt+185*dt*dt;p.vy+=370*dt;p.rot+=p.vr*dt;drawParticle(p)}ctx.restore();if(flash>.005){ctx.fillStyle=`rgba(255,35,62,${flash*.36})`;ctx.fillRect(0,0,W,H)}blit(art.fade,0,H-55);requestAnimationFrame(render)}requestAnimationFrame(render);
function visualBreak(step){for(let i=waves.length-1;i>=0;i--)if(waves[i].idle)waves.splice(i,1);const g=geom(),y=g.top+camera,c=colorAt(step-1);splitDisc(g,c,y);shatter(g.x,y,c,combo>=5?8:7);const life=.32;addWave({x:g.x,y,life,max:life,radius:combo>=10?205:combo>=5?160:126,color:combo>=10?'#ffab60':c});camera=Math.min(g.gap*1.5,camera+g.gap);shake=profile.animation?(combo>=10?10:combo>=5?7:5):0;impact=1;smashFrom=ballY??(y-g.r);landAge=10;smashClock=0;bounceClock=0;AudioFX.play('break',step)}
function visualBust(){const g=geom();ballGone=true;shatter(g.x,ballY??g.top-g.r,'#ffffff',18,true);shatter(g.x,g.top+camera,'#ff3548',18,true);addWave({x:g.x,y:g.top+camera,life:.32,max:.32,radius:g.rx*1.25,color:'#ff3548'});flash=profile.animation?1:0;shake=profile.animation?18:0;AudioFX.play('bust')}
// Cash-out presentation only. The payout is already credited by finish().
const winFly=document.createElement('div');winFly.className='win-payout-fly';winFly.hidden=true;winFly.setAttribute('aria-hidden','true');$('game').append(winFly);
const winWallet=$('balance').closest('.wallet');let winFlight=null,winPop=null;
function clearWinFX(){if(winFlight){winFlight.cancel();winFlight=null}if(winPop){winPop.cancel();winPop=null}winFly.hidden=true;winWallet.classList.remove('win-credit')}
function visualWin(pay){
  clearWinFX();clearTimeout(toastTimer);$('toast').classList.remove('show');
  const label='+'+money(pay);$('announce').textContent=`Cashed out. ${label} at ${mult(state.step)}.`;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const multi=$('multi');
  if(!reduce)winPop=multi.animate([{transform:'scale(1)'},{transform:'scale(1.12)',offset:.38},{transform:'scale(1)'}],{duration:340,easing:'ease-out'});
  winWallet.classList.add('win-credit');
  const root=$('game').getBoundingClientRect(),stats=$('arena').querySelector('.stats').getBoundingClientRect(),wallet=winWallet.getBoundingClientRect();
  const x=stats.left+stats.width/2-root.left,y=stats.bottom-root.top+14,dx=wallet.left+wallet.width/2-root.left-x,dy=wallet.top+wallet.height/2-root.top-y;
  winFly.textContent=label;winFly.style.left=x+'px';winFly.style.top=y+'px';winFly.hidden=false;
  const move=(x,y,k)=>`translate(-50%,-50%) translate3d(${x}px,${y}px,0) scale(${k})`;
  winFlight=winFly.animate(reduce?[{opacity:1},{opacity:1,offset:.6},{opacity:0}]:[
    {transform:move(0,0,.92),opacity:0},
    {transform:move(0,-4,1.04),opacity:1,offset:.14},
    {transform:move(dx*.28,dy*.27,1),opacity:1,offset:.40},
    {transform:move(dx*.78,dy*.78,.83),opacity:.75,offset:.77},
    {transform:move(dx,dy,.55),opacity:0}
  ],{duration:850,easing:'cubic-bezier(.25,.55,.35,1)',fill:'both'});
  const flight=winFlight;flight.onfinish=()=>{if(winFlight===flight){winFly.hidden=true;winFlight=null;flight.cancel()}};
  if(!profile.animation||reduce)return;
  const g=geom(),yBall=ballY??(g.top+camera-g.r);
  addWave({x:g.x,y:yBall,life:.48,max:.48,radius:g.rx*.92,color:'#00ff9d',win:true});
  addWave({x:g.x,y:yBall,life:.55,max:.55,radius:g.rx*.71,color:'#ffd000',win:true});
  for(let i=0;i<12;i++){
    const vx=(Math.random()-.5)*170,vy=-210-Math.random()*100;
    emit(g.x+(Math.random()-.5)*g.r*1.5,yBall+(Math.random()-.5)*g.r*.8,vx,vy,Math.atan2(vy,vx),0,.75+Math.random()*.55,.42+Math.random()*.12,i%2?'#00ff9d':'#ffd000','winSpark');
  }
}
function resetVisual(){clearWinFX();for(const p of particles)p.life=0;particleCursor=activeParticles=particleSerial=0;waves.length=0;camera=shake=flash=impact=combo=heat=tierFlashUntil=0;ballGone=false;ballY=null;bounceClock=prevBounce=0;smashClock=1;landAge=10;ballVelocity=0;smashFrom=null}
async function prepare(){state.phase='boot';updateUI();try{state.commit=await Fair.commit();state.phase='idle';updateUI();if(drawerName==='fair')renderFair()}catch(e){state.phase='error';updateUI();showToast('Cannot initialize',e.message,true)}}
async function startRound(fromAuto=false){if(state.phase!=='idle'||(!fromAuto&&state.auto))return;if(sessionBlocked()){stopAuto();return}const free=!fromAuto&&session.armed&&session.vouchers>0;if(!fromAuto&&!free)parseBet();if(!free&&(state.bet<MIN||state.bet>betLimit())){stopAuto();showToast('Insufficient balance','Change the demo bet or reset the demo.',true);return}AudioFX.init();state.phase='starting';state.stake=free?500:state.bet;state.step=0;state.nonce++;const epoch=state.epoch,commit=state.commit,client=state.clientSeed,nonce=state.nonce;updateUI();try{const result=await Fair.outcome(commit.server,client,nonce,state.mode);if(epoch!==state.epoch)return;state.round={...commit,...result,client,nonce,mode:state.mode,stake:state.stake,freeBet:free};if(free){session.vouchers--;session.armed=false}else state.balance-=state.stake;state.phase='active';lastBreak=-Infinity;resetVisual();if(fromAuto&&state.auto)state.auto.remaining--;updateUI();if(drawerName==='fair')renderFair();if(fromAuto&&state.auto)scheduleAuto(320)}catch(e){state.stake=0;state.phase='error';stopAuto();updateUI();showToast('Round error',e.message,true)}}
function breakDisc(){const now=performance.now();if(state.phase!=='active'||now-lastBreak<STEP_MS)return;const rapid=now-lastBreak<=600||holding&&now-lastBreak<=800;lastBreak=now;if(state.step>=state.round.maxSteps){visualBust();finish('bust');return}combo=rapid?combo+1:1;state.step++;if(tier(state.step+1)>tier(state.step))tierFlashUntil=now+850;visualBreak(state.step);updateUI()}
function finish(result){if(state.phase!=='active')return;releaseHold();clearTimeout(autoTimer);const pay=result==='win'?payout():0;state.balance=Math.round((state.balance+pay)*100)/100;state.phase=result;state.last={...state.round,step:state.step,result,payout:pay,time:Date.now()};session.rounds.unshift(state.last);session.net+=pay-(state.last.freeBet?0:state.last.stake);if(sessionBlocked())stopAuto();Leaderboard.record(state.last);state.history.unshift(state.last);state.history=state.history.slice(0,12);state.round=null;renderHistory();updateUI();if(result==='win'){AudioFX.play('win');visualWin(pay)}else showToast('BUSTED!','',true);if(drawerName==='fair')renderFair();if(drawerName==='gmHistory')showMyHistory();clearTimeout(resetTimer);resetTimer=setTimeout(async()=>{state.stake=0;state.step=0;resetVisual();if(state.auto&&state.auto.remaining<=0)stopAuto();await prepare();if(state.auto)scheduleAuto(450)},RESET_MS)}
function cashout(){if(state.phase==='active'&&state.step>0)finish('win')}
function releaseHold(){holding=false;keyboardHolding=false;$('breakBtn').classList.remove('holding');clearInterval(holdTimer);holdTimer=0}
function handlePress(e){if(e.button!==undefined&&e.button!==0)return;e.preventDefault();AudioFX.init();if(state.auto)return;if(state.phase==='idle'){startRound();return}if(state.phase!=='active'||holding)return;holding=true;$('breakBtn').classList.add('holding');pressStart=performance.now();try{$('breakBtn').setPointerCapture(e.pointerId)}catch{}breakDisc();holdTimer=setInterval(()=>{if(holding&&performance.now()-pressStart>=270)breakDisc()},STEP_MS)}
$('breakBtn').addEventListener('pointerdown',handlePress);for(const ev of ['pointerup','pointercancel','lostpointercapture'])$('breakBtn').addEventListener(ev,releaseHold);window.addEventListener('blur',releaseHold);document.addEventListener('visibilitychange',()=>{if(document.hidden){releaseHold();stopAuto()}});$('breakBtn').addEventListener('click',e=>{if(e.detail!==0||state.auto)return;AudioFX.init();if(state.phase==='idle')startRound();else breakDisc()});$('cashBtn').onclick=()=>{AudioFX.init();if(state.auto)stopAuto();cashout()};
for(const [id,fn] of Object.entries({minus:()=>setBet(state.bet-100),plus:()=>setBet(state.bet+100),min:()=>setBet(MIN),double:()=>setBet(state.bet*2),max:()=>setBet(betLimit())}))$(id).onclick=()=>{AudioFX.init();parseBet();const before=state.bet;fn();AudioFX.playBetAdjust(Math.sign(state.bet-before))};$('bet').addEventListener('focus',()=>{$('bet').value=(state.bet/100).toFixed(2);$('bet').select()});$('bet').addEventListener('blur',parseBet);$('bet').addEventListener('keydown',e=>{if(e.key==='Enter')$('bet').blur()});initAudioControls();

// Arcade keyboard shortcuts, desktop only. Reuse the same click handlers and rate-limited break engine.
let shiftCashPending=false;
function shortcutsAllowed(e){
  return desktopQuery.matches && $('overlay').hidden && $('audioPopover').hidden &&
    !e?.target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"]') &&
    !document.activeElement?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role="textbox"]');
}
function pressSpace(){
  if(holding||state.auto||$('breakBtn').disabled)return;
  AudioFX.init();keyboardHolding=true;holding=true;pressStart=performance.now();
  if(state.phase==='idle')startRound();else if(state.phase==='active')breakDisc();
  if(!keyboardHolding)return;
  $('breakBtn').classList.add('holding');
  holdTimer=setInterval(()=>{
    if(!keyboardHolding||!shortcutsAllowed()||state.auto||!['starting','active'].includes(state.phase)){releaseHold();return}
    if(state.phase==='active'&&performance.now()-pressStart>=270)breakDisc();
  },STEP_MS);
}
document.addEventListener('keydown',e=>{
  if(e.key!=='Shift')shiftCashPending=false;
  if(!shortcutsAllowed(e)||e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented)return;
  if(e.key==='Shift'){if(!e.repeat)shiftCashPending=true;return}
  // Honor keyboard focus on navigation/menu controls rather than hijacking their activation.
  const nav=e.target?.closest?.('#fairBtn,#menuBtn,#soundBtn,#leaderTeaser,#lbBack,.history-track,.lb-filters,.risk-options,#autoBtn');
  if(nav&&e.target.matches(':focus-visible')&&(e.key==='Enter'||e.code==='Space'))return;
  if(e.code==='Space'||e.key===' '){
    e.preventDefault();if(!e.repeat)pressSpace();return;
  }
  if(e.key==='Enter'){
    e.preventDefault();if(!e.repeat&&!state.auto&&!$('breakBtn').disabled){AudioFX.init();if(state.phase==='idle')startRound();else if(state.phase==='active')breakDisc()}return;
  }
  if(e.key.toLowerCase()==='c'&&!e.shiftKey){e.preventDefault();if(!e.repeat&&!$('cashBtn').disabled)$('cashBtn').click();return}
  const increase=e.key==='ArrowUp'||e.key==='+'||e.code==='NumpadAdd',decrease=e.key==='ArrowDown'||e.key==='-'||e.key==='−'||e.code==='NumpadSubtract';
  if(increase||decrease){e.preventDefault();const btn=$(increase?'plus':'minus');if(!btn.disabled)btn.click()}
});
document.addEventListener('keyup',e=>{
  if((e.code==='Space'||e.key===' ')&&keyboardHolding){e.preventDefault();releaseHold()}
  if(e.key==='Shift'){const pending=shiftCashPending;shiftCashPending=false;if(pending&&shortcutsAllowed(e)&&!$('cashBtn').disabled){e.preventDefault();$('cashBtn').click()}}
});
window.addEventListener('blur',()=>{shiftCashPending=false});
document.addEventListener('visibilitychange',()=>{if(document.hidden)shiftCashPending=false});

// Auto-play is explicitly bounded, cancellable, and uses the exact same round engine.
function scheduleAuto(delay=STEP_MS+20){clearTimeout(autoTimer);if(!state.auto)return;autoTimer=setTimeout(autoTick,delay)}
function autoTick(){if(!state.auto)return;if(document.hidden){stopAuto();return}if(state.phase==='idle'){if(sessionBlocked()||state.auto.remaining<=0||state.balance<state.bet||state.balance<MIN){stopAuto();return}startRound(true);return}if(state.phase==='active'){if(state.step>=state.auto.target){cashout();return}breakDisc();if(state.phase==='active')scheduleAuto()}}
function stopAuto(){clearTimeout(autoTimer);state.auto=null;updateUI()}
function openDrawer(name,title,html){setAudioPopover(false);releaseHold();drawerName=name;const isMenu=name==='menu'||name.startsWith('gm');$('overlay').classList.toggle('game-menu',isMenu);$('menuHome').hidden=!isMenu;$('menuBtn').setAttribute('aria-expanded','true');$('drawerTitle').textContent=title;$('drawerBody').innerHTML=html;$('overlay').hidden=false;$('closeDrawer').focus()}
function closeDrawer(){if($('overlay').hidden)return;const wasMenu=$('overlay').classList.contains('game-menu');$('overlay').hidden=true;drawerName='';$('menuBtn').setAttribute('aria-expanded','false');if(wasMenu)$('menuBtn').focus()}$('closeDrawer').onclick=closeDrawer;$('overlay').addEventListener('click',e=>{if(e.target===$('overlay'))closeDrawer()});document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDrawer()});
for(const b of document.querySelectorAll('.risk-options button'))b.onclick=()=>{if(state.phase==='idle'&&!state.auto){state.mode=b.dataset.mode;updateUI();AudioFX.init();AudioFX.play('tick')}};
$('autoBtn').onclick=()=>{if(state.auto){stopAuto();return}openDrawer('auto','Auto mode',`<p>Demo rounds only. The target must be a reachable multiplier in the selected ${state.mode.toUpperCase()} mode. Stop at any time.</p><label class="field">Auto cash out at (x)<input id="autoTarget" type="number" min="${(multCents(1,state.mode)/100).toFixed(2)}" max="100" step="0.01" value="${(multCents(5,state.mode)/100).toFixed(2)}"></label><label class="field">Number of rounds (1–100)<input id="autoRounds" type="number" min="1" max="100" step="1" value="5"></label><p id="autoError" class="error"></p><button class="action" id="startAuto" ${state.phase!=='idle'?'disabled':''}>START AUTO</button>${state.phase!=='idle'?'<p>Available between rounds.</p>':''}`);$('startAuto').onclick=()=>{const raw=Number($('autoTarget').value),n=Number($('autoRounds').value),target=Number.isFinite(raw)&&raw>=1&&raw<=100?stepsFor(BigInt(Math.round(raw*100)),state.mode):0;if(!Number.isFinite(raw)||target<1||raw>100||Math.abs(raw-multCents(target,state.mode)/100)>1e-8||!Number.isInteger(n)||n<1||n>100){$('autoError').textContent='Enter a reachable multiplier for this mode and 1–100 rounds.';return}if(sessionBlocked()||session.armed||state.phase!=='idle'||state.balance<state.bet||state.bet<MIN){$('autoError').textContent='Insufficient demo balance or round not ready.';return}AudioFX.init();state.auto={target,remaining:n,mode:state.mode};closeDrawer();updateUI();scheduleAuto(0)}};
function safeText(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function fairRoundDetails(r){return `<div class="sectionlabel">SEED-DERIVED CRASH POINT</div><div class="fair-crash">${formatCrash(r.cents)}</div><div class="fair-summary">Maximum reachable step multiplier: ${formatCrash(multCents(r.maxSteps,r.mode))}<br>${r.freeBet?'Free bet · ':''}Player ${r.result==='win'?'cashed out':'busted after reaching'}: ${mult(r.step,r.mode)} · Payout: ${money(r.payout)}</div><div class="sectionlabel">ROUND ${r.nonce} · SEED REVEAL</div><div class="hash">Server seed: ${safeText(r.server)}<br><br>Commitment (server seed SHA-256): ${safeText(r.hash)}<br><br>Client seed: ${safeText(r.client)}<br>Nonce: ${r.nonce}<br><br>Outcome SHA-256: ${safeText(r.digest)}<br><br>Mode: ${r.mode.toUpperCase()}<br>Crash point: ${formatCrash(r.cents)}<br>Successful steps available: ${r.maxSteps}<br>First failing attempt: ${r.maxSteps+1}<br>Result: ${r.result.toUpperCase()} · ${mult(r.step,r.mode)}</div><button class="action" id="verifyRound">VERIFY ROUND ${r.nonce}</button><div class="verify" id="verifyResult" role="status"></div>`}
const fairExplanation=`<p>Formula: floor(97 × 2^52 / (2^52 − h)) in multiplier cents, minimum 100; h = first 13 hex characters of SHA-256(server:client:nonce). The RECENT chip shows this exact raw crash point, not the player's exit multiplier. Maximum steps = largest n with M(n) ≤ crash point, using the recorded difficulty and tier schedule. The maximum reachable step may be slightly below the raw crash point because steps are discrete. Theoretical RTP 97% in every mode (52-bit discretization only); demo balances retain sub-cent precision.</p><p>This is a local demonstration, not a secure server or certified gambling system. All secrets and demo balances are accessible to the browser.</p>`;
function bindRoundVerification(r){const button=$('verifyRound'),el=$('verifyResult');button.onclick=async()=>{button.disabled=true;el.textContent='Verifying SHA-256…';try{const hash=await Fair.sha(r.server),v=await Fair.outcome(r.server,r.client,r.nonce,r.mode);const ok=hash===r.hash&&v.digest===r.digest&&v.cents===r.cents&&v.maxSteps===r.maxSteps;if(el.isConnected)el.textContent=ok?`✓ Verified — commitment and crash outcome match. ${formatCrash(v.cents)}`:'✕ Verification failed.'}catch(e){if(el.isConnected)el.textContent=e.message}finally{if(button.isConnected)button.disabled=false}}}
function renderHistoricalFair(r){$('drawerBody').innerHTML=`<p>Completed round · ${r.mode.toUpperCase()} difficulty. This seed has been revealed because the round is settled.</p>${fairRoundDetails(r)}${fairExplanation}`;bindRoundVerification(r)}
function renderFair(){const r=state.last,current=state.round||((state.phase==='win'||state.phase==='bust'||state.phase==='boot')?null:state.commit);const commitment=current?.hash||'Preparing next commitment…';$('drawerBody').innerHTML=`<p>SHA-256 commit → play → reveal. The next server seed is hidden in this UI until the round settles. Outcomes are fixed before any break.</p><div class="sectionlabel">${state.round?'ACTIVE':'NEXT'} SERVER SEED HASH</div><div class="hash" id="commitHash">${commitment}</div><div class="sectionlabel">CLIENT SEED · ${state.round?'ACTIVE':'NEXT'} NONCE ${state.round?state.round.nonce:state.nonce+1}</div><div class="hash">${safeText(state.clientSeed)}</div>${state.phase==='idle'&&!state.auto?'<label class="field">Change client seed<input id="clientInput" maxlength="80" value="'+safeText(state.clientSeed)+'"></label><button class="action" id="saveClient">SAVE CLIENT SEED</button>':''}<div class="sectionlabel">LAST COMPLETED ROUND</div>${r?fairRoundDetails(r):'<p>Play a round to reveal its server seed and verify the outcome.</p>'}${fairExplanation}`;if($('saveClient'))$('saveClient').onclick=()=>{const val=$('clientInput').value.trim();if(val&&state.phase==='idle'&&!state.auto){state.clientSeed=val;renderFair()}};if(r)bindRoundVerification(r)}
$('fairBtn').onclick=()=>{openDrawer('fair','Provably fair','');renderFair()};
// V3.7 · Game drawer. Icons are original inline SVG paths, no network assets.
const GM_ICONS={sound:'M3 9h4l5-4v14l-5-4H3z M16 8q6 4 0 8',music:'M9 18V5l12-2v13 M9 18a4 3 0 1 1-4-3q4 0 4 3 M21 16a4 3 0 1 1-4-3q4 0 4 3',animation:'M12 3v7m0 4v7M3 12h7m4 0h7M5 5l5 5m4 4 5 5M5 19l5-5m4-4 5-5',gift:'m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',history:'M3 12a9 9 0 1 0 3-7 M3 4v6h6 M12 7v6l4 2',limits:'M3 5h18v14H3z M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0',help:'M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20 M9 8a3 3 0 1 1 4 3q-1 1-1 3m0 3v.1',rules:'M5 3h14v18H5z M8 8h8m-8 4h8m-8 4h5',fair:'M12 3 21 7v5c0 5-5 8-9 10-4-2-9-5-9-10V7z M8 12l3 3 5-6',chevron:'m9 5 7 7-7 7'};
const AVATARS=[['Prism','#00f0ff','M12 2 22 12 12 22 2 12z M2 12h20M12 2v20'],['Nova','#ff1e8a','M12 2v20M2 12h20M5 5l14 14M5 19 19 5'],['Orbit','#9d4edd','M12 6a6 6 0 1 0 0 12 6 6 0 1 0 0-12 M3 16C-1 10 19 1 21 8S5 23 3 16z'],['Volt','#ffd000','M13 2 4 14h7l-1 8 10-12h-8z'],['Pulse','#5ce5aa','M3 12h4l3-7 4 14 3-7h4'],['Cipher','#aab4ff','M7 3 3 7v10l4 4h10l4-4V7l-4-4z M8 10h2m4 0h2m-7 5h6'],['Comet','#ff945e','M15 3a6 6 0 1 1 0 12 6 6 0 1 1 0-12 M10 13 3 20m8-3-4 4M6 12l-3 3'],['Eclipse','#e5d7ff','M16 3a9 9 0 1 0 5 14A9 9 0 0 1 16 3z']];
const gmIcon=(path,cls='')=>`<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
const gmAvatar=i=>`<span class="gm-avatar" style="--av:${AVATARS[i][1]}">${gmIcon(AVATARS[i][2])}</span>`;
function gmToggle(id,label,icon,on){return `<button type="button" class="gm-row" id="${id}" role="switch" aria-checked="${on}">${gmIcon(GM_ICONS[icon])}<span class="gm-text">${label}</span><span class="gm-switch" aria-hidden="true"></span></button>`}
function gmRow(id,label,icon,extra=''){return `<button type="button" class="gm-row" id="${id}">${gmIcon(GM_ICONS[icon])}<span class="gm-text">${label}</span>${extra}${gmIcon(GM_ICONS.chevron,'gm-chevron')}</button>`}
function gmSub(name,title,html){openDrawer(name,title,`<div class="gm-sub"><button type="button" class="gm-back" id="gmBack">‹ Game menu</button>${html}</div>`);$('gmBack').onclick=openMenu}
function setAnimation(on){profile.animation=!!on;saveProfile();if(!on){for(const p of particles)p.life=0;activeParticles=0;waves.length=0;shake=flash=0}const b=$('menuAnimation');if(b)b.setAttribute('aria-checked',String(profile.animation))}
$('menuBtn').setAttribute('aria-haspopup','dialog');$('menuBtn').setAttribute('aria-expanded','false');$('menuBtn').setAttribute('aria-controls','overlay');$('menuBtn').onclick=openMenu;$('menuHome').onclick=closeDrawer;
function openMenu(){openDrawer('menu','SMASHER · MENU',`<div class="gm-profile">${gmAvatar(profile.avatar)}<div class="gm-name"><label for="gmUsername">PLAYER NAME</label><input id="gmUsername" maxlength="24" value="${safeText(profile.name)}" autocomplete="off" spellcheck="false"></div><button class="gm-pill" id="gmAvatarBtn">Change Avatar</button></div><div class="gm-group">${gmToggle('menuSound','Sound','sound',channelLevel('sfx')>0)}${gmToggle('menuMusic','Music','music',channelLevel('music')>0)}${gmToggle('menuAnimation','Animation','animation',profile.animation)}</div><div class="gm-divider"></div><div class="gm-group">${gmRow('gmFree','Free Bets','gift',`<span class="gm-count">${session.vouchers}</span>`)}${gmRow('gmHistory','My Bet History','history')}${gmRow('gmLimits','Game Limits','limits')}${gmRow('gmHow','How To Play','help')}${gmRow('gmRules','Game Rules','rules')}${gmRow('gmFair','Provably Fair Settings','fair')}</div><div class="gm-disclaimer">Demo credits only · No real-money transactions.</div>`);
const name=$('gmUsername');name.addEventListener('input',()=>{if(name.value.trim()){profile.name=name.value.trim().slice(0,24);saveProfile()}});name.addEventListener('blur',()=>{name.value=profile.name});name.addEventListener('keydown',e=>{if(e.key==='Enter')name.blur()});
$('gmAvatarBtn').onclick=showAvatars;$('menuSound').onclick=()=>setAudio('sfx',!channelLevel('sfx'));$('menuMusic').onclick=()=>setAudio('music',!channelLevel('music'));$('menuAnimation').onclick=()=>setAnimation(!profile.animation);$('gmFree').onclick=showFreeBets;$('gmHistory').onclick=showMyHistory;$('gmLimits').onclick=showLimits;$('gmHow').onclick=showHow;$('gmRules').onclick=showRules;$('gmFair').onclick=()=>{openDrawer('fair','Provably fair','');renderFair()};}
function showAvatars(){gmSub('gmAvatars','Change avatar',`<h3>Choose your badge</h3><div class="gm-avatars">${AVATARS.map((a,i)=>`<button type="button" data-avatar="${i}" aria-pressed="${profile.avatar===i}">${gmAvatar(i)}${a[0]}</button>`).join('')}</div><p>Saved on this browser with your player name.</p>`);for(const b of document.querySelectorAll('[data-avatar]'))b.onclick=()=>{profile.avatar=Number(b.dataset.avatar);saveProfile();showAvatars()}}
function showFreeBets(){const ready=state.phase==='idle'&&!state.auto&&!sessionBlocked();gmSub('gmFree','Free bets',`<div class="gm-card"><div class="sectionlabel">DEMO VOUCHERS</div><h3>${session.vouchers} × $5.00 Free Bets</h3><p>One voucher funds one manual demo round. Your balance is not charged. A successful cash-out credits its full simulated payout; a bust consumes the voucher only. No real-money value.</p>${session.armed?'<p class="gm-status">A $5.00 voucher is selected for your next round.</p>':''}<button class="action" id="gmActivate" ${!ready||!session.vouchers?'disabled':''}>${session.armed?'CANCEL ACTIVATION':'Activate'}</button><p>${ready?'Available between rounds.':'Available when idle, with auto mode off and session limits clear.'}</p></div>`);$('gmActivate').onclick=()=>{if(state.phase!=='idle'||state.auto||sessionBlocked()||!session.vouchers)return;session.armed=!session.armed;updateUI();if(session.armed)closeDrawer();else showFreeBets()}}
function showMyHistory(){gmSub('gmHistory','My bet history',`<p>${session.rounds.length} completed demo rounds this session. Crash point is seed-derived; exit is the reached multiplier.</p>${session.rounds.length?`<div class="gm-table-wrap"><table class="gm-table"><thead><tr><th>TIME</th><th>BET</th><th>EXIT / CRASH</th><th>PAYOUT</th><th>VERIFY</th></tr></thead><tbody>${session.rounds.map((r,i)=>`<tr><td>${new Date(r.time).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',second:'2-digit'})}<small>#${r.nonce} · ${r.mode}</small></td><td>${money(r.stake)}${r.freeBet?'<small>FREE</small>':''}</td><td class="${r.result==='win'?'gm-win':'gm-loss'}">${mult(r.step,r.mode)}<small>${formatCrash(r.cents)}</small></td><td>${money(r.payout)}</td><td><button class="gm-verify" data-verify="${i}" aria-label="Verify round ${r.nonce}">${gmIcon(GM_ICONS.fair)}</button></td></tr>`).join('')}</tbody></table></div>`:'<div class="gm-card">No completed rounds yet.</div>'}`);for(const b of document.querySelectorAll('[data-verify]'))b.onclick=()=>{const r=session.rounds[Number(b.dataset.verify)];if(r){openDrawer('historyFair','Provably fair · Round '+r.nonce,'');renderHistoricalFair(r)}}}
function showLimits(){gmSub('gmLimits','Game limits',`<div class="gm-card gm-limits"><div class="gm-limit"><span>Minimum bet</span><strong>${money(MIN)}</strong></div><div class="gm-limit"><span>Maximum bet</span><strong>${money(MAX)}</strong></div><div class="gm-limit"><span>Max win · reference only</span><strong>$50,000.00</strong></div><p>Demo payouts are uncapped to preserve the existing mathematical model. An operator cap would require revised rules and math.</p></div><div class="gm-card"><h3>Session limits</h3><p>Net settled result: <strong>${money(session.net)}</strong>. Limits stop new rounds after a settled loss/win threshold is reached; they do not interrupt an existing round or guarantee an exact maximum loss. Leave blank or 0 to disable.</p><label class="field gm-field">Stop-loss ($)<input id="gmStopLoss" type="number" min="0" step="0.01" value="${session.stopLoss?session.stopLoss/100:''}" placeholder="Off"></label><label class="field gm-field">Win limit ($)<input id="gmWinLimit" type="number" min="0" step="0.01" value="${session.winLimit?session.winLimit/100:''}" placeholder="Off"></label><button class="action" id="gmSaveLimits">Save limits</button><p class="gm-status" id="gmLimitStatus" role="status">${sessionBlocked()?'Session limit reached. New rounds paused.':''}</p></div><button class="action danger gm-reset" id="resetDemo" ${state.phase==='active'||state.phase==='starting'?'disabled':''}>RESET DEMO SESSION</button>`);$('gmSaveLimits').onclick=()=>{const a=Number($('gmStopLoss').value),b=Number($('gmWinLimit').value);if(!Number.isFinite(a)||!Number.isFinite(b)||a<0||b<0||a>1e9||b>1e9){$('gmLimitStatus').textContent='Enter nonnegative amounts up to $1 billion.';return}session.stopLoss=Math.round(a*100);session.winLimit=Math.round(b*100);if(sessionBlocked()&&state.auto)stopAuto();updateUI();$('gmLimitStatus').textContent=sessionBlocked()?'Saved · session limit reached. New rounds paused.':'Session limits saved.'};$('resetDemo').onclick=async()=>{if(state.phase==='active'||state.phase==='starting')return;if(!confirm('Reset demo balance, round history, vouchers and session limits?'))return;stopAuto();clearTimeout(resetTimer);clearTimeout(toastTimer);state.epoch++;state.balance=124050;state.mode='medium';state.bet=1000;state.stake=0;state.step=0;state.history=[];state.last=null;state.round=null;state.nonce=0;state.clientSeed=Fair.random(12);Object.assign(session,{rounds:[],vouchers:3,armed:false,net:0,stopLoss:0,winLimit:0});Leaderboard.clear();$('toast').classList.remove('show');$('bet').value=money(state.bet);renderHistory();resetVisual();closeDrawer();await prepare()}}
function showHow(){gmSub('gmHow','How to play',`<div class="gm-steps"><div class="gm-card gm-step"><b>1</b><div><strong>Choose difficulty & bet</strong><p>LOW +0.05x, MEDIUM +0.10x, HIGH +0.25x base increments. Larger increments have lower survival probabilities per step. Place your demo bet to begin.</p></div></div><div class="gm-card gm-step"><b>2</b><div><strong>Break discs</strong><p>Tap or hold BREAK. Steps 1–10 use the base increment, 11–20 double it, 21–30 quadruple it, and 31+ use eight times the base. Each attempt may bust.</p></div></div><div class="gm-card gm-step"><b>3</b><div><strong>Cash out or bust</strong><p>After the first successful break, CASH OUT credits stake × reached multiplier. A failed attempt loses the paid stake or consumes the free voucher. No timing or combo changes the outcome.</p></div></div></div>`)}
function showRules(){gmSub('gmRules','Game rules',`<div class="gm-card"><h3>97.00% theoretical RTP</h3><p>3% theoretical house edge at each fixed reachable cash-out target. Outcomes are SHA-256 seed-derived before the first break. Random outcomes and short-term results are not guaranteed.</p></div><div class="gm-card"><h3>Progressive steps</h3><div class="gm-limits">${[1,2,4,8].map((f,i)=>`<div class="gm-limit"><span>${['1–10','11–20','21–30','31+'][i]}</span><strong>×${f} base</strong></div>`).join('')}</div><p>Difficulty locks when a round starts. Audio, animation and combos are cosmetic only.</p></div><div class="gm-card"><h3>Disconnection protection</h3><p>When the tab loses focus, holding stops. When hidden, auto-play stops. The current round remains available in the same open page. Closing or reloading the page resets this local demo; there is no server-side recovery or automatic cash-out.</p></div><div class="gm-card"><h3>Demo-only play</h3><p>All credits and promotional vouchers are simulated. Leaderboard sample players are fictional. No real-money wallet, deposits or withdrawals.</p></div>`)}
// Keep keyboard navigation inside the modal, and allow a history subview to remain live while auto rounds settle.
document.addEventListener('keydown',e=>{if(e.key!=='Tab'||$('overlay').hidden)return;const els=[...$('overlay').querySelectorAll('button:not(:disabled),input:not(:disabled),[tabindex="0"]')].filter(el=>el.getClientRects().length);if(!els.length)return;const first=els[0],last=els.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}});
// Local, explicitly fictional demo leaderboard. Never used as an RNG input.
const Leaderboard=(()=>{
  let period='daily',metric='payout';
  const own=[], samples=[];
  const names=['Ne••42','Or••17','Ve••09','Cy••88','Lu••51','Ar••26','No••73','Ze••04','Mi••19','So••63','Ke••37','Io••82','Ax••11','Ra••54','Ph••28','El••91','Vi••06','Ny••39'];
  const stakes=[3000,1500,5000,1000,2500,800,10000,4000,1200,6000,1800,7500,2000,5500,900,3500,12000,2200];
  const sampleSteps=[22,39,19,49,28,55,12,24,43,16,31,13,34,18,47,26,11,37];
  function startOf(p,now=new Date()) {const d=new Date(now);d.setHours(0,0,0,0);if(p!=='daily')d.setDate(1);if(p==='yearly')d.setMonth(0);return +d}
  const created=Date.now();
  // Same sample records are shared across all filters, with actual reachable multipliers.
  for(let group=0;group<3;group++){
    const lo=startOf(['daily','monthly','yearly'][group],new Date(created));
    const hi=group===0?created:startOf(['daily','monthly'][group-1],new Date(created))-1;
    if(hi<lo)continue;
    for(let i=0;i<names.length;i++){
      const mode=['low','medium','high'][(i+group)%3],step=sampleSteps[i]+group*3;
      const multiplier=multCents(step,mode),stake=stakes[(i+group*5)%stakes.length];
      samples.push({id:'sample-'+group+'-'+i,handle:names[(i+group*7)%names.length],stake,multiplier,payout:stake*multiplier/100,time:Math.round(lo+(hi-lo)*(i+1)/(names.length+1)),own:false});
    }
  }
  const rankSort=(a,b)=>b[metric]-a[metric]||b[metric==='payout'?'multiplier':'payout']-a[metric==='payout'?'multiplier':'payout']||a.time-b.time||a.id.localeCompare(b.id);
  function render(){
    const start=startOf(period),now=Date.now(),valid=r=>r.time>=start&&r.time<=now;
    const mine=own.filter(valid).sort(rankSort)[0];
    const ranked=samples.filter(valid);if(mine)ranked.push(mine);ranked.sort(rankSort);
    const rows=$('lbRows');rows.replaceChildren();
    ranked.slice(0,10).forEach((r,i)=>{
      const tr=document.createElement('tr');if(r.own)tr.className='lb-own';
      const cell=document.createElement('td'),rank=document.createElement('span');rank.className='lb-rank '+(['gold','silver','bronze'][i]||'');rank.textContent='#'+(i+1);cell.append(rank);tr.append(cell);
      for(const text of [r.own?'YOU':r.handle,money(r.stake),formatCrash(r.multiplier),money(r.payout)]){const td=document.createElement('td');td.textContent=text;td.title=text;tr.append(td)}rows.append(tr);
    });
    $('lbMetric').textContent=metric==='payout'?'TOP PAYOUT':'HIGHEST MULTIPLIER';
    $('lbPeriod').textContent=({daily:'TODAY',monthly:'THIS MONTH',yearly:'THIS YEAR'})[period]+' · LOCAL TIME';
    const note=$('lbPersonal');note.replaceChildren();
    const label=document.createElement('strong');label.textContent='YOUR SESSION BEST';note.append(label,document.createElement('br'));
    if(mine){const pos=ranked.indexOf(mine)+1;note.append(document.createTextNode('#'+pos+' · '+formatCrash(mine.multiplier)+' · '+money(mine.payout)+' payout'+(pos>10?' · Outside top 10':'')));}
    else note.append(document.createTextNode('No completed cash-outs in this period.'));
  }
  function record(r){if(r.result!=='win')return;own.push({id:'own-'+own.length,handle:'YOU',stake:r.stake,multiplier:multCents(r.step,r.mode),payout:r.payout,time:Date.now(),own:true});render()}
  const scrollTo=id=>$(id).scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  $('leaderTeaser').onclick=()=>scrollTo('leaderboard');$('lbBack').onclick=()=>scrollTo('game');
  for(const b of document.querySelectorAll('[data-period],[data-metric]'))b.onclick=()=>{const key=b.hasAttribute('data-period')?'period':'metric';if(key==='period')period=b.dataset.period;else metric=b.dataset.metric;for(const sibling of b.parentElement.querySelectorAll('button'))sibling.setAttribute('aria-pressed',String(sibling===b));render()};
  render();return {record,render,clear(){own.length=0;render()}};
})();

(async()=>{try{state.clientSeed=Fair.random(12);await prepare()}catch(e){state.phase='error';updateUI();showToast('Cannot initialize',e.message,true)}})();
