import * as THREE from 'three'
import {dingoPrint} from './mural.js'

const ink = '#231334', cream = '#fff5ca', gold = '#ffcb23', mint = '#12ffcd', pink = '#ff2676'

function sheet(w,h,draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d')
  c.lineJoin = 'round'
  c.lineCap = 'round'
  draw(c)
  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  map.anisotropy = 8
  return new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide,alphaTest:.45})
}

function fill(c,tint,path,width=0) {
  const p = new Path2D(path)
  c.fillStyle = tint
  c.fill(p)
  if (width) {
    c.lineWidth = width
    c.strokeStyle = ink
    c.stroke(p)
  }
}

function dot(c,tint,x,y,r) {
  c.beginPath()
  c.arc(x,y,r,0,2*Math.PI)
  c.fillStyle = tint
  c.fill()
}

function glint(c,x,y,r) {
  c.save()
  c.translate(x,y)
  c.scale(r,r)
  fill(c,gold,'M0 -1L.23 -.22 1 0 .25 .19 0 1 -.22 .26 -1 0 -.24 -.24Z',.14)
  c.restore()
}

// A flying high-top on the corner and in the street painting. Keep the
// three yellow wheels and white laces readable from the opposite kerb.
function skate(c) {
  c.save()
  c.rotate(-.25)
  fill(c,pink,'M-10 62Q-205 28 -197 -136Q-146 -76 -103 -86L-134 -130Q-82 -88 18 -64Z',10)
  fill(c,gold,'M-22 28Q-119 11 -165 -90Q-95 -31 -29 -56Z')
  fill(c,ink,'M-120 27L135 27 115 89H-89Z',11)
  fill(c,cream,'M-114 -95L-7 -114Q23 -59 48 -47L130 -20Q158 -11 153 23L132 42H-115Q-139 16 -118 -13Z',13)
  fill(c,'#f89864','M-111 -71L-75 -69 -57 -12 69 20 139 8 130 30H-111Z')
  fill(c,'#06d7be','M-115 -87L-65 -83 -77 -31 -47 -4 48 -48 77 -34 -37 21 -124 -8Z',7)
  fill(c,'#00e7be','M-128 -119L-11 -127 3 -92 -116 -75Z M-125 16Q1 39 154 9L148 38Q62 61 -122 47Z',10)
  fill(c,cream,'M-111 -111L-38 -116 -96 -105 -107 -91Z M-107 28L-16 38 -101 35Z')
  for (let i=0;i<3;i++) {
    const x = -10+i*23, y = -87+i*19
    fill(c,cream,`M${x} ${y}l20 10 -28 22 -15 -5Z`,5)
    const u = -80+83*i
    for (const [col,r] of [[ink,39],['#f7770a',30],[gold,23],[ink,11],[cream,5]]) dot(c,col,u,78,r)
    dot(c,cream,u-10,62,6)
  }
  c.restore()
}

export function blade() {
  return sheet(384,384,c => {
    c.translate(192,192)
    for (const [col,r] of [[ink,192],[cream,183],[ink,173],[pink,162],['#52178f',152]]) dot(c,col,0,0,r)
    c.scale(.83,.83)
    skate(c)
    glint(c,58,-116,35)
    glint(c,162,-86,17)
  })
}

export function poster(style,complete) {
  return sheet(1024,576,c => {
    if (style === 'dingo') {
      c.drawImage(dingoPrint(complete),0,0,1024,576)
    } else {
      const works = style === 'works'
      const bright = works ? gold : mint, splash = works ? '#ff5725' : pink
      c.fillStyle = works ? '#542050' : '#50139b'
      c.fillRect(0,0,1024,576)
      fill(c,splash,'M0 360L88 69 118 149 293 0H539L433 63 730 0 688 156 1024 12V285L755 454 845 411 725 576H480L551 477 232 576 332 420 0 534Z')
      fill(c,bright,'M0 98C312 682 562 -98 1024 225V425C712 68 207 868 0 279Z',13)
      fill(c,cream,'M0 172Q131 393 361 327Q104 436 0 227 M748 194Q933 157 1024 300V323Q965 204 748 194')
      for (let i=0;i<60;i++) dot(c,[splash,bright,cream][i%3],i*451%1024,i*137%576,3+i*17%12)
      if (works) for (let i=-1;i<11;i++) {
        for (const y of [0,532]) {
          c.fillStyle = ink
          c.fillRect(i*100,y,100,44)
          fill(c,gold,`M${i*100} ${y}h52l36 44h-52Z`)
        }
      }
      for (const [x,y,r] of [[104,389,49],[252,184,32],[624,95,74],[829,403,56],[924,112,31]]) glint(c,x,y,r)
      c.save()
      c.translate(520,291)
      c.scale(1.8,1.57)
      skate(c)
      c.restore()
    }
    // The pasted print picks up the joints and highlights of the brickwork.
    for (let i=0;i<20;i++) {
      c.fillStyle = 'rgba(36,9,57,.14)'
      c.fillRect(0,i*30,1024,2)
      for (let x=(i%2)*42;x<1024;x+=84) c.fillRect(x,i*30,2,30)
      c.fillStyle = 'rgba(255,229,164,.12)'
      c.fillRect(0,i*30+2,1024,1)
    }
  })
}

export function takeoffPaint() {
  return sheet(512,640,c => {
    // The ends of the stroke are the entry and exit of the jump window.
    fill(c,pink,'M0 640L41 370 8 425 37 0H463L427 167 511 92 467 591 428 536 421 640Z')
    fill(c,ink,'M18 640L64 325 35 364 57 0H444L409 222 482 161 449 553 410 513 402 640Z')
    fill(c,mint,'M31 640L76 307 49 332 70 0H432L392 254 464 206 437 507 402 487 392 640Z')
    fill(c,'#006577','M75 640L122 0H379L335 342 396 300 363 640Z')
    for (const s of [-1,1]) {
      c.save()
      c.translate(236+s*62,324-s*62)
      c.rotate(.14+.08*s)
      fill(c,'#fffef4','M-42 90Q-73 -76 -44 -157Q-24 -199 20 -183Q69 -161 47 -53L32 90Z M-41 110H34Q48 200 -4 200Q-54 200 -41 110Z')
      c.fillStyle = '#006577'
      for (const [y,r] of [[-138,23],[-91,34],[-44,30],[3,27],[50,22],[140,22]]) c.fillRect(-r,y,2*r,20)
      c.restore()
    }
  })
}

// Faded paste-ups for the alley. Reserve the hot pink and green for
// the playable walls so the next launch is visible across the lane.
export function lanewayPrint(tram) {
  return sheet(880,640,c => {
    const ochre = '#e07051', ivory = '#ebc696', lilac = '#8559ad', blue = '#3580ad'
    c.fillStyle = tram ? '#492c60' : '#3e315d'
    c.fillRect(0,0,880,640)
    c.save()
    c.translate(0,280)
    for (let i=0;i<7;i++) {
      const x = 138*i
      c.save()
      c.translate(x,0)
      fill(c,i%2 ? lilac : blue,'M-200 320L60 76 8 157 146 29 61 158 177 95 -22 290 -4 238Z',10)
      for (let j=0;j<3;j++) {
        const y = 216-i*j%3*26+j*27
        c.fillStyle = i%2 ? lilac : blue
        c.fillRect(j*16,y-42,5,82)
        dot(c,c.fillStyle,j*16+2,y+40,4)
      }
      c.restore()
    }
    for (let i=0;i<90;i++) dot(c,[ochre,blue,ivory,lilac][i%4],i*433%880,30+i*107%286,2+i*19%9)
    if (tram) {
      // A tilted W-class with the single headlamp and diamond pickup.
      c.translate(427,178)
      c.rotate(-.14)
      fill(c,ink,'M-112 117L-144 149H-103L-83 117H92L111 147H161L123 114Z')
      fill(c,ivory,'M0 -75L-84 -118 0 -152 84 -118Z',10)
      fill(c,'#176373','M-180 -83L-153 -108H141L174 -80V97L124 124H-149L-180 91Z',15)
      fill(c,ivory,'M-172 -66H167V25H-172Z M-172 77H167V84H-172Z')
      for (const x of [-154,-46,62]) fill(c,ink,`M${x} -54h87v62h-87Z`)
      fill(c,blue,'M-142 -48H-91L-142 2Z M-37 -48H7L-37 2Z')
      dot(c,ink,0,67,41)
      dot(c,ochre,0,67,34)
      dot(c,ivory,0,67,21)
    } else {
      // A swooping magpie, red eye against the sunset.
      dot(c,ochre,420,172,148)
      fill(c,ink,'M641 215L544 260Q424 332 298 238L199 253 259 202Q297 147 359 183Q498 18 721 31L665 61 762 56 672 103 707 118 548 175 595 186 543 210 700 219 657 243 680 251 561 243Z')
      fill(c,ivory,'M201 252L263 201 289 223Z M333 179Q369 175 394 146L421 194 383 249 354 206Z M447 169L533 104 628 71 553 117 666 88 515 160Z')
      dot(c,ochre,305,211,10)
      dot(c,ivory,302,208,4)
    }
    c.restore()
    c.fillStyle = '#140d3390'
    for (let i=0;i<32;i++) {
      c.fillRect(0,i*20,880,2)
      for (let x=(i%2)*25;x<880;x+=50) c.fillRect(x,i*20,1,20)
    }
    for (const y of [0,257,615]) {
      c.fillStyle = ink
      c.fillRect(0,y,880,25)
      c.fillStyle = lilac
      c.fillRect(0,y+3,880,8)
    }
    for (let i=0;i<5;i++) {
      const x = 25+i*176
      c.fillStyle = ink
      c.fillRect(x,52,124,173)
      c.fillStyle = i%3 === +tram ? '#ff9c53' : '#393575'
      for (const u of [13,66]) for (const v of [65,139]) c.fillRect(x+u,v,45,66)
      c.fillStyle = '#98659f'
      c.fillRect(x-9,218,142,11)
    }
  })
}
