import * as T from 'three'

const {sin, cos, PI} = Math
const ink = 0x211631, violet = 0x443064, shade = 0x704d87
const cream = 0xffefc4, gold = 0xffbf28, ochre = 0xe07223
const pine = 0x093f44, green = 0x00825c

// Facing back up Swanston Street. Keep the silhouette of the station clear
// behind the actors as the lens swings from the shopfronts to the rails.
export function buildSet(scene) {
  const points = [], colors = [], tiles = [], tint = new T.Color()
  function face(c, ...vertices) {
    const base = points.length / 3
    tint.set(c)
    for (const vertex of vertices) {
      points.push(...vertex)
      colors.push(tint.r, tint.g, tint.b)
    }
    for (let i=2; i<vertices.length; ++i) tiles.push(base, base+i-1, base+i)
  }
  function floor(c,x,y,z,w,d) {
    face(c,[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2])
  }
  function panel(c,x,y,z,w,h) {
    face(c,[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z])
  }
  function side(c,x,y,z,d,h) {
    face(c,[x,y,z-d/2],[x,y,z+d/2],[x,y+h,z+d/2],[x,y+h,z-d/2])
  }
  function box(c,x,y,z,w,h,d,flank = c,top = c) {
    panel(c,x,y,z-d/2,w,h)
    panel(c,x,y,z+d/2,w,h)
    for (const s of [-1,1]) side(flank,x+s*w/2,y,z,d,h)
    floor(top,x,y+h,z,w,d)
    floor(ink,x,y,z,w,d)
  }
  function disc(c,x,y,z,r,n = 24) {
    face(c,...Array.from({length:n}, (_,i) =>
      [x+r*cos(2*PI*i/n),y+r*sin(2*PI*i/n),z]))
  }

  // The clock and copper ribs remain readable from the far end of the block.
  function dome(x,y,z,r) {
    const point = (a,b) => [x+r*cos(a)*cos(b),y+r*sin(b),z+r*sin(a)*cos(b)]
    for (let i=0; i<16; ++i) {
      const a = i*PI/8
      for (let j=0; j<6; ++j) {
        const b = j*PI/12, c = (j+1)*PI/12, end = a+PI/8
        const leaf = j===0 ? pine : i<11 ? 0x27805c : i<14 ? 0x6fb651 : 0xadd757
        face(leaf,point(a,b),point(end-.025,b),point(end-.025,c),point(a,c))
        face(ink,point(end-.025,b),point(end,b),point(end,c),point(end-.025,c))
      }
    }
    box(pine,x,y+r*.97,z,r*.16,r*.18,r*.16)
    box(ink,x,y+r*1.15,z,.1,r*.25,.1)
  }
  function station(x,z) {
    box(gold,x,0,z+7,32,10.5,14,ochre)
    box(ink,x,10.5,z+7,32.3,.3,14.5)
    box(cream,x,10.8,z+7,32.6,.31,14.8)
    for (const s of [-1,1]) {
      for (let i=0; i<3; ++i) {
        const u = x+s*(8+i*3)
        disc(ink,u,7,z-.08,1.2)
        panel(ink,u,1,z-.1,2.4,6)
        panel(violet,u,1,z-.12,1.9,6.3)
        panel(cream,u+1.44,1,z-.11,.27,9)
        panel(gold,u,1,z-.16,.16,7.2)
      }
      const u = x+s*5.32
      box(ink,u,0,z,2.4,12,2.17)
      box(gold,u,0,z-.17,2.1,11.88,2.1,ochre)
      panel(cream,u+.68,0,z-1.24,.33,11.78)
      for (const y of [4.4,7.42]) panel(ochre,u, y,z-1.27,.55,2.3)
      dome(u,12,z,1.16)
    }
    dome(x,11,z+5.88,5.52)
    for (const [i,c] of [ink,cream,ochre,gold].entries()) {
      const a = z-.65-i*.11
      face(c,[x-5.65+i*.28,10.46,a],[x,13.85-i*.27,a],[x+5.65-i*.28,10.46,a])
    }
    disc(ink,x,5,z-.27,4.31)
    disc(ochre,x,5,z-.32,4.18)
    disc(violet,x,5,z-.35,3.87)
    panel(violet,x,0,z-.4,7.74,5)
    for (let i=-3; i<=3; ++i) panel(gold,x+i,0,z-.44,.16,5+Math.sqrt(15.1-i*i))
    panel(gold,x,5,z-.46,8.14,.25)
    box(ink,x,3.34,z-.7,9.2,.74,2.6)
    panel(green,x,3.42,z-2.03,9,.56)
    for (let i=-4; i<=4; ++i) disc(cream,x+.93*i,3.71,z-2.08,.25,14)
    disc(ink,x,10.64,z-1.12,1.36,36)
    disc(cream,x,10.64,z-1.17,1.19,36)
    for (let i=0; i<12; ++i) disc(ink,x+cos(i*PI/6),10.64+sin(i*PI/6),z-1.22,.083,6)
    face(ink,[x-.08,10.6,z-1.24],[x+.08,10.6,z-1.24],[x+.44,11.53,z-1.24])
    face(ink,[x-.08,10.6,z-1.24],[x,10.72,z-1.24],[x-.72,10.92,z-1.24])
  }
  station(-5.4,23)
  for (let i=-13; i<=13; ++i) {
    const h=15+(13+i)*11%21, x=i*5, z=47+(i&1)*5
    box(0x6664a5,x,0,z+3,4.83,h,6,0x404478)
    for (let j=5; j<h-1; j+=1.66) panel(0x443c83,x+.27,j,z-.05,3.78,.81)
    panel(0x9cc7d8,x-1.82,0,z-.1,.6,h)
    box(ink,x,h,z,2,.6,3)
    if (i%3) box(ink,x,h,z,.12,3.5,1)
  }

  // Paired rails, broken highlights in the steel and expansion joints.
  floor(0xa297ae,0,-.025,0,52,100)
  for (const x of [0,3.6]) {
    floor(0xb4a3b6,x,-.02,0,1.5,60)
    for (const s of [-1,1]) {
      const u=x+s*.73
      floor(ink,u,-.014,0,.142,60)
      floor(cream,u-.02,-.008,0,.045,60)
      for (let i=-28; i<22; i+=3) floor(0x877b95,u+.025,-.004,i,.032,1.7)
    }
  }
  // A widened platform occupies the kerbside lane at the shelter.
  floor(0xc7a8ac,-3.45,-.017,4,3.86,36)
  floor(gold,-1.56,-.012,4,.126,36)
  for (let i=-14; i<22; i+=2) floor(0x967994,-3.47,-.009,i,3.71,.036)
  for (const s of [-1,1]) {
    box(violet,s*8,.001,0,5.3,.15,60,shade,0xe6af99)
    floor(cream,s*5.49,.154,0,.21,60)
    for (let i=-26; i<=21; i+=3) {
      if (s>0) floor(cream,s*1.79,-.006,i,.095,1.57)
      floor(0x906584,s*8,.156,i,5,.043)
    }
    for (let i=0; i<5; ++i) {
      const z=i*10-25, x=s*(9.53+.36*(i%2)), h=9+(i*3+5+s)%7
      const wall = [0xffde9e,0xf18a69,0xffca78][i%3]
      const stripe = [green,0xe83557,0x247f9f][(i+2+s)%3]
      box(0xb7585f,x+s*4,0,z,8,h,10,wall)
      for (const y of [3.86,h-.36]) {
        box(ink,x,y,z,.67,.15,10)
        box(cream,x,y+.15,z,.67,.24,10)
      }
      for (let j=-4; j<=4; j+=2) {
        for (let y=4.8; y<h-2; y+=2.85) {
          side(ink,x-s*.06,y,z+j,1.41,2.31)
          side(violet,x-s*.095,y+.11,z+j-.04,1.09,1.97)
          side(cream,x-s*.14,y-.1,z+j,1.72,.16)
        }
        side(ink,x-s*.07,.18,z+j,2,3.5)
        side(shade,x-s*.12,.35,z+j,1.81,2.35)
        const u=x-s*.14, a=z+j
        face(0x9674a5,[u,.38,a-.89],[u,.38,a-.45],[u,2.45,a+.88],[u,2.45,a+.42])
        side(violet,x-s*.17,.32,a,1.82,.46)
        side(cream,x-s*.18,.78,a,1.82,.055)
        side(ink,x-s*.19,.34,a,.054,2.15)
        side(cream,x-s*.21,1.19,a+.45,.64,.48)
        side(stripe,x-s*.22,1.26,a+.45,.55,.34)
        side(0xffb261,x-s*.14,2.49,z+j,1.81,.24)
      }
      box(ink,x-s*1.05,2.81,z,2.32,.35,10)
      for (let j=0; j<16; ++j) {
        const a=z-5+j*.625, b=a+.625, u=x-s*2.25
        const color=j%4===1 ? cream : stripe
        face(color,[x,3.86,a],[x,3.86,b],[u,3.12,b],[u,3.12,a])
        side(color,u,2.91,(a+b)/2,.625,.26)
      }
      // Small projecting shop signs and awnings frame the tracking shot.
      box(ink,x-s*1.02,4.42,z+2,2.1,2.03,.29)
      panel(stripe,x-s*1.02,4.5,z+1.82,1.93,1.87)
      disc(cream,x-s*1.02,5.44,z+1.8,.65,10)
      disc(stripe,x-s*1.02,5.44,z+1.78,.31,5)
    }
  }
  // Suspended route wires and cross spans.
  for (const x of [0,3.6]) box(ink,x,5.3,0,.028,.025,60)
  for (let z=-24; z<23; z+=13) {
    box(ink,0,5.33,z,13.2,.031,.03)
    for (const s of [-1,1]) {
      box(ink,s*6.6,0,z,.12,5.65,.12)
      box(pine,s*6.6,0,z,.27,1.51,.27)
    }
  }

  // Platform furniture, green enamel blades and a little tram roundel.
  const post = -1.69
  box(pine,post,0,2.44,.114,3.18,.114)
  box(ink,post,0,2.44,.162,.43,.162)
  box(green,post,.37,2.44,.18,.085,.18)
  for (const z of [3.5,6.3]) {
    box(pine,-3.47,0,z,.14,3.13,.14)
    box(ink,-3.11,0,z,.48,.52,.074)
  }
  box(ink,-3.16,2.98,4.9,2.42,.28,4.6,green)
  box(green,-3.16,3.07,4.9,2.44,.14,4.62)
  box(gold,-3.11,.48,4.9,.62,.12,3.46,ochre)
  box(gold,-3.39,.6,4.9,.13,.38,3.46,ochre)
  floor(0x7b658c,-3.14,-.003,4.92,2.45,4.6)

  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points,3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(tiles)
  scene.add(new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
  stopSign(scene,post)
}

function stopSign(scene,x) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 256
  const c = canvas.getContext('2d')
  c.fillStyle = '#1e1536'
  c.fillRect(0,0,1024,256)
  c.fillStyle = '#fffadd'
  c.fillRect(11,11,1002,234)
  c.fillStyle = '#00774e'
  c.fillRect(21,21,982,214)
  c.fillStyle = '#fffadd'
  c.font = 'bold 125px sans-serif'
  c.fillText('Swanston St',234,171,743)
  c.fillRect(72,65,115,100)
  c.fillRect(89,174,17,17)
  c.fillRect(154,174,17,17)
  c.fillStyle = '#00774e'
  c.fillRect(83,83,93,47)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const sign = new T.Mesh(new T.PlaneGeometry(1.89,.473),new T.MeshBasicMaterial({map}))
  sign.rotation.y = PI-.49
  sign.position.set(x+.09,2.92,2.32)
  scene.add(sign)
}
