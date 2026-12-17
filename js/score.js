// Ad altum · 向高处 — a wordless four-part fantasia for the tower.
// Read each system from top to bottom: cantus, altus, tenor, bassus.
// C = C3, c = C4, c' = C5. A numeral gives the number of pulses,
// / halves one pulse, . dots it, ~ carries the same note across a bar.
export const title='Ad altum · 向高处'
export const bpm=80
const systems=[
  // I. The tenor's rising point is imitated at the fifth, then at the octave.
  [
    "r4 | r4 | r4 | r d f g",
    "r4 | r2 A2 | c d e. d/ | c B A B",
    "D2 F G | A. G/ F E/ F/ | A G~ G2 | A G F D",
    "r4 | r4 | r2 C2 | F, G, D B,"
  ],[
    "a. g/ f e | f e/ f/ g2 | f. e/ d c | e2 d ^c",
    "A d~ d/ c/ c~ | c2 d c | A2 B A | G A3",
    "F2 A G | A G2 E | D F G E~ | E2 F E",
    "D2 F C | A, C B, C | D2 G, A, | C A, D A,"
  ],[
    "e f g a | b a/ g/ a2 | g f e2 | d4",
    "^c d e f | g e f2 | d3 ^c | A4",
    "A2 c2 | G A d c | B A~ A2 | F4",
    "A, D C F | E C D F | G D A,2 | D4"
  ],
  // II. Paired upper and lower voices answer one another.
  [
    "a2 g f | e. d/ c d | e2 r2 | r2 f e",
    "d2 e d | c2 A B | c2 r2 | r2 c2",
    "r4 | r4 | r G2 F | E. D/ F C",
    "r4 | r4 | E2~ E D | C A,3"
  ],[
    "d e f g | a2 g f | e d/ c/ d e | f2 e2",
    "B c d e | f2 e d | c A B c | d. c/ c2",
    "G2 A c~ | c d B A | G F G2 | A2 G2",
    "B, E D C | F D E F | C D G, C | F2 C2"
  ],[
    "r2 c d | e f g. f/ | e d c B | c4",
    "A3 B | c d e d | c A G2 | G4",
    "E F E G~ | G A c B | A D E D | E4",
    "C D C B, | E D C G, | A, F, E, G, | C4"
  ],
  // III. A quicker exchange in shorter values; a turn towards F.
  [
    "f. g/ a f | g2 e c | d e/ f/ g e | f2 d2",
    "d c d2 | e. d/ c G | A c d c | d A B A",
    "A2 F A | G2 A G | F A B A~ | A2 G F",
    "D F D F | C3 E | D C B, C | F D B, D"
  ],[
    "B c/ d/ e c | d2 r A | c d e f | g. f/ e d",
    "G2 B A~ | A2 G F | A2 c A | c B c B",
    "D E G E | F2 D ^C | E F G F | E G~ G2",
    "G, C G, A, | D2 B, A,~ | A, D C D | C E C G,"
  ],[
    "c. d/ e g | f e d2 | c _B A G | A4",
    "G A c e | d c _B2 | A G E2 | F4",
    "E2 G c | A G2 F~ | F D C B, | C4",
    "C4 | D E _B,2 | F, G, C G, | F,4"
  ],
  // IV. The original point returns; the final D and A leave the tenor free.
  [
    "r2 d2 | f g a. g/ | f e d2 | e2 f g",
    "A2~ A B | A B c2 | A c B A~ | A2 A c",
    "D2 F G | F D F E | F G2 F | E2 D E",
    "r2 D B, | D G, F, C | D C G, D | C A, D C"
  ],[
    "a2 g2 | f2 e2 | d e/ f/ g2 | a2 b a/ g/",
    "c d~ d e | d c A2 | A c d c~ | c d2 e",
    "A F G E | F A E ^C | F A B G | F2 G E",
    "F D B, C | D F C A, | D C B, C | F D B, C"
  ],[
    "f2 e d | c d e f | e2~ e ^c | d4",
    "d c2 A~ | A4 | c A3 | A4",
    "A2 G F | E D C F | G E3 | F2 D2",
    "D F C D | A, F, A, D | E C A,2 | D4"
  ]
]

const natural={C:0,D:2,E:4,F:5,G:7,A:9,B:11}
export function parseNote(symbol){
  const parts=/^([_=^]?)([a-grA-G])([',]?)([234/.]?)(~?)$/.exec(symbol)
  if(!parts) throw Error('Invalid note '+symbol)
  const [,sign,key,oct,len,tie]=parts
  const duration=len==='/'?.5:len==='.'?1.5:Number(len||1)
  const midi=key==='r'?null:48+natural[key.toUpperCase()]+(key===key.toLowerCase()?12:0)
    +(oct==="'"?12:oct===','?-12:0)+(sign==='^'?1:sign==='_'?-1:0)
  return {midi,duration,tie:!!tie}
}

export const beats=systems.length*16
export const duration=beats*60/bpm
export function part(voice) {
  const line=[]
  let beat=0,tied=false
  for(const system of systems) for(const bar of system[voice].split('|')){
    const start=beat
    for(const sym of bar.trim().split(/\s+/)){
      const n=parseNote(sym)
      if(tied){
        if(line.at(-1).midi!==n.midi) throw Error('Broken tie '+sym)
        line.at(-1).length+=n.duration
      }else if(n.midi!==null) line.push({beat,midi:n.midi,length:n.duration})
      beat+=n.duration
      tied=n.tie
    }
    if(beat-start!==4)throw Error('Meter in bar '+(start/4+1)+': '+bar)
  }
  return line
}
