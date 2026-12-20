// Extra streets use the same batched geometry and track frame as Swanston.
const ink = 0x211633, gold = 0xffba42, cream = 0xffe8ac
const {sin,cos,PI} = Math
const windows = [gold, gold, 0x141430, 0x141430, 0x141430]

export function district(zone,index,{box,face,side,front,disc,floor,person,sakura,tint}) {
  const park = zone==='stkilda', night = zone==='collins'
  if (index < 0) {
    if (park) {
      // Arts Centre Melbourne's open lattice spire above the trees.
      const x = 11, z = -108
      for (const s of [-1,1]) {
        for (let j=0; j<8; j++) {
          const a=x+s*4*(1-j/8), b=x+s*4*(1-(j+1)/8), y=9+j*3
          face(cream,[a,y,z],[a+.35,y,z],[b+.35,y+3,z],[b,y+3,z])
          face(0x607aa0,[a,y,z],[a,y+.44,z],[2*x-b,y+3,z],[2*x-b,y+2.56,z])
        }
      }
      front(cream,x,33,z,.31,6)
    }
    return
  }

  function lamp(s,z) {
    const x = s*6.54
    box(ink,x,.18,z,.38,.68,.38)
    box(ink,x,.8,z,.16,3.18,.16)
    front(gold,x-.04,.85,z+.09,.044,3.1)
    if (night) {
      box(ink,x,3.84,z,.69,1.26,.6)
      front(gold,x,3.94,z+.32,.51,1)
      front(cream,x,4.02,z+.34,.32,.84)
      face(ink,[x-.53,5,z+.32],[x+.53,5,z+.32],[x,5.52,z+.32])
    } else for (const dx of [-.44,.44]) {
      const u=x+dx
      face(ink,[x,3.21,z],[u,3.85,z],[u,4.07,z],[x,3.51,z])
      disc(ink,u,4.16,z,.31)
      disc(night ? gold : cream,u,4.16,z+.02,.25)
      disc(0xfffcee,u-.04,4.19,z+.04,.18)
      front(ink,u,4.34,z+.05,.54,.084)
    }
    if (!night) disc(gold,x,4,z+.1,.11)
    if (!night) return
    // Broken highlights under each lamp, leaving rails and markings clear.
    for (let j=0; j<32; j++) {
      const w = (.4+.32*sin(j*5))*(.96-.018*j)
      const color = [0xffac4f,0xa55376,0xf58455,0x995475][j%4]
      floor(color,s*(4.72+.16*cos(j)),.003,z+j*.32,w,.21)
      floor(j%2 ? 0x6643aa : 0x504099,s*(2.32+.23*sin(j)),.003,z+j*.36,w,.15)
      floor(color,s*(6.64+.26*sin(j*2)),.19,z+j*.33,w*2,.19)
    }
  }

  function frontage(s,z,i) {
    const x = s*(10.3+i%3*.35), h = 11+3*(i%4)
    const wall = tint(night ? [0x403264,0x2d2860,0x69436b] : [0xffd190,0xe6735d,0xffedc2], i)
    const trim = night ? 0x95619b : cream
    const sign = tint(night ? [0xe63b83,0x6167ff,gold] : [0xef3055,0x007582,0x473483], i)
    box(night ? ink : 0xad5062,x+s*4,0,z,8,h,12,wall,ink)
    for (const y of [4.96,h-.48]) {
      box(ink,x,y,z,.98,.28,12)
      box(trim,x,y+.25,z,1.15,.21,12)
    }
    for (const j of [-4,0,4]) {
      const a = z+j
      const arch = (c,offset,r) => {
        const points = []
        for (let k=0;k<=10;k++) {
          const t=PI*k/10
          points.push([x-s*offset,3.08+r*sin(t),a+r*cos(t)])
        }
        face(c,...points)
      }
      arch(trim,.09,1.86)
      arch(ink,.12,1.65)
      arch(night ? 0x903f68 : sign,.14,1.46)
      side(ink,x-s*.11,.19,a,3.77,2.91)
      side(night ? 0xfa8847 : 0x645d88,x-s*.13,.33,a,3.5,2.47)
      // Displays framed by tall columns and arched fanlights.
      for (const p of [-1,0,1]) {
        side(ink,x-s*.15,.26,a+p, .06,2.6)
        side(trim,x-s*.17,.35,a+p+.51,.57,.48)
        side(sign,x-s*.2,.83,a+p+.51,.33,.76)
        side(cream,x-s*.19,1.6,a+p+.51,.23,.28)
      }
      box(trim,x,.2,a+1.77,.78,4.75,.42)
      for (let y=5.68; y<h-2; y+=3) {
        for (const k of [-.81,.81]) {
          const pane = night ? tint(windows, Math.floor(100*(1+sin(y+i+j+k)))) : 0x433457
          side(ink,x-s*.04,y,a+k,1.42,2.34)
          side(pane,x-s*.07,y+.11,a+k,1.22,2.06)
          side(trim,x-s*.09,y+1.56,a+k,1.22,.09)
        }
        side(trim,x-s*.1,y-.12,a,3.4,.17)
      }
    }
    box(ink,x-s,3,z,2.57,.18,12)
    if (night) {
      side(gold,x-s*2.3,3,z,12,.07)
      side(0xbb467c,x-s*2.3,2.8,z,12,.13)
      if (i%2) return
      const u=x-s*1.6, a=z+4
      box(ink,u,7.32,a,3.4,.26,.15)
      disc(ink,u,6,a,1.55)
      disc(gold,u,6,a+.025,1.38)
      disc(cream,u,6,a+.05,1.24)
      for (let j=0;j<12;j++) disc(ink,u+1.08*cos(j*PI/6),6+1.08*sin(j*PI/6),a+.07,.063,5)
      front(ink,u,5.96,a+.09,.116,.97)
      face(ink,[u,5.91,a+.1],[u,6.1,a+.1],[u-.75,6.4,a+.1])
      return
    }
    for (let j=-5.75;j<6;j+=.5) {
      side(j%1===.25 || j%1===-.75 ? sign : trim,x-s*2.3,2.83,z+j,.51,.34)
    }
    // Suspended pennants, with a stylised flower in each store's colour.
    const u=x-s*1.36
    box(ink,u,7.88,z+4,2.87,.12,.15)
    front(sign,u,4.31,z+4,1.78,3.56)
    for (let j=0;j<6;j++) disc(cream,u+.41*cos(j*PI/3),6.28+.41*sin(j*PI/3),z+4.03,.24,6)
    disc(gold,u,6.28,z+4.04,.26)
    for (const y of [4.61,4.87]) front(cream,u,y,z+4.02,1.28,.11)
  }

  function garden(s,z,i) {
    const blossom = index===1 && s===1 && z===-18
    const x=blossom ? 9.12 : s*(6.89+i%2*.53), h=6.7+i%3*.74
    // Prune the park trees on the track side so the ticket and rider
    // stay visible even from a phone's higher camera.
    const branch = dx => x + (dx*s < 0 && !blossom ? dx*.46 : dx)
    floor(0x50815a,x,.19,z,2.16,5)
    box(ink,x,.18,z,.72,h,.69,0x492e3e)
    front(0x956243,x-.09,.19,z+.36,.4,h)
    for (const dir of [-1,1]) {
      face(ink,[x,2,z],[x,3.56,z],[branch(dir*2.36),h,z],[branch(dir*2.1),h,z])
    }
    const colors = [0x103f45,0x008449,tint([0x76ba27,0x47b636],i),0xc3ef22]
    // Overlapping crowns on the branch tips and trunk.
    if (blossom) sakura(x,h-.49,z,1.54)
    else for (const j of [-1,1,0]) {
      const u=j*2.14, y=h-Math.abs(j)*1.43
      for (let k=0;k<4;k++) {
        const leaf = n => {
          const t = n*PI/14+i
          const r = (n%2 ? 2.1 : 2.67)*(1-.16*k)
          return [branch(u+r*cos(t)-k*.23),y+r*sin(t)*.79+k*.29,z+.51+k*.08+(j===0?.51:0)]
        }
        for (let n=0;n<28;n+=2) face(colors[k],leaf(n-1),leaf(n),leaf(n+1),[branch(u),y+k*.29,z+.51+k*.08+(j===0?.51:0)])
      }
    }
    box(0x257248,s*14,.18,z,2,1.25,11,0x288836,0x6eb714)
    for (let j=0;j<3;j++) {
      const u=s*(17+4*j+3*sin(i*7+j)), a=z-j*4, y=3.6+1.88*cos(i*4+j)
      box(ink,u,0,a,.48,y,.45)
      disc(0x126357,u,y,a,3.31,10)
      disc(j%2 ? 0x38af54 : 0x5aaf42,u-.61,y+.69,a+.15,2.82,10)
    }
    for (let j=0; j<16; j++) {
      const u = s*(7.86+.63*sin(j*4))
      disc(tint([0xff4363,cream,gold],i+j),u,.46+.11*cos(j),z-j*.24,.14,6)
    }
  }

  if (park) floor(0x79b934,0,-.02,-24,108,48)
  else if (!night) {
    for (let j=0;j<32;j++) {
      const z=-.75-j*1.5
      floor(0xd98c4c,0,.003,z,11.4,.045)
      for (let k=-3;k<=3;k++) floor(0xd98c4c,k*1.5+j%2*.75,.003,z,.046,1.5)
      for (const s of [-1,1]) floor(0xb85c40,s*8,.19,z,4.6,.046)
    }
  }
  for (const s of [-1,1]) {
    for (let j=0;j<4;j++) {
      const z=-6-j*12, i=index*4+j+(s>0?2:0)
      if (park) garden(s,z,i)
      else {
        frontage(s,z,i)
        lamp(s,z)
      }
      if (park || !night && j%2===1) {
        const x=s*7.84
        for (const t of [-1,1]) box(ink,x,.18,z+4+t,.58,.44,.16)
        box(ink,x,.59,z+4,.79,.18,2.74,ink,gold)
        box(gold,x+s*.39,.78,z+4,.084,.46,2.74)
      }
      person(s*6.38,z+2.8,i,s*(index*4+j+1))
      if (!park && !night) {
        person(s*8.24,z-2,i+1)
        person(s*7.09,z-2.44,i+4)
      }
    }
  }
}
