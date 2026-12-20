import {Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial} from 'three'

const ink = 0x30204b, gold = 0xffaf3e, cream = 0xffedb5
const {sin,cos,PI} = Math

// Distant architecture stays at the end of the visible reach of river.
// The foreshore and pontoons follow the bends in the track independently.
function skyline({box,face,front,disc}) {
  for (let i=-18; i<=18; i++) {
    const x=i*7, z=-123-(i&1)*7
    const h = Math.abs(i)<4 ? 9+(i+4)%4 : 12+((i+18)*13%18)
    const facade = [0x8c4b88,0xc56685,0x734988][(i+18)%3]
    box(facade,x,-2,z,7,h+2,6,0x593975)
    front(0xff9568,x-2.97,1,z+3.1,.62,h-1)
    for(let y=5;y<h;y+=1.6) {
      front(0x613971,x+.63,y,z+3.1,5.5,.58)
      if (sin(i+y)>.1) front(0xffb16b,x+1.5*cos(i-y),y,z+3.2,2,.39)
    }
    if (i%3===0) front(facade,x,h,z,4,1.4)
  }

  // Eureka Tower with its gold crown and red stripe, and paired Rialto towers.
  for (const [x,h,w] of [[27,30,8],[-32,30,6],[-38,24,5],[48,29,9],[-53,32,7]]) {
    box(0x47336a,x,0,-108,w,h,6,0x342959)
    for(let j=0;j<h-1;j+=1.2) front(0x9563a6,x,j,-104.9,w,.43)
    front(0xff945c,x-w*.44,0,-104.7,.6,h)
    if (x===27) {
      front(gold,x,h-4.6,-104.6,w,4.6)
      front(cream,x-2.6,h-4.6,-104.5,1.5,4.6)
      front(0xff3f50,x+2.3,h-8,-104.4,1,8)
    } else front(0x483069,x,h,-108,.28,4.5)
  }

  // The Arts Centre spire flares out in a curved lattice skirt.
  const tip = 14
  for (const s of [-1,1]) {
    const rib = i => tip+s*(.28+5*(1-i/9)**2)
    for(let i=0;i<9;i++) {
      const x=rib(i), a=rib(i+1), y=7+i*2
      face(0x673367,[x-.24,y,-96],[x+.24,y,-96],[a+.24,y+2,-96],[a-.24,y+2,-96])
      face(cream,[x-.12,y,-95.9],[x+.12,y,-95.9],[a+.12,y+2,-95.9],[a-.12,y+2,-95.9])
      face(0xffda79,[x,y,-96.1],[x,y+.26,-96.1],[2*tip-a,y+2,-96.1],[2*tip-a,y+1.74,-96.1])
    }
  }
  front(ink,tip,24,-96,.4,4)
  front(cream,tip,24,-95.9,.22,4)
  disc(cream,tip,28,-95,.24)

  // Princes Bridge. Stone piers, cast-iron arch ribs and heraldic bosses.
  for (let i=-3;i<=3;i++) {
    const x=26*i, z=-77
    for(let j=0;j<24;j++) {
      const arch = (k,lift,depth) => {
        const u=k/12-1
        return [x+u*13,1.1+5.4*(1-u*u)+lift,z+depth]
      }
      const a=j+1
      face(0x572e5e,arch(j,0,-4),arch(a,0,-4),arch(a,0,0),arch(j,0,0))
      face(0x513463,arch(j,0,0),arch(a,0,0),[x+(a/12-1)*13,7.7,z],[x+(j/12-1)*13,7.7,z])
      for (const [y,c] of [[.25,0xf7ab71],[.68,0x47a0a2]]) {
        face(c,arch(j,y,0),arch(a,y,0),arch(a,y+.2,.09),arch(j,y+.2,.09))
      }
      front(0xd38381,x-13+j*26/24,7.9,z,.11,.76)
    }
    front(0x382754,x,7.45,z+.12,26,.66)
    front(gold,x,8.05,z+.14,26,.14)
    front(ink,x,8.68,z,26,.2)
    const p=x-13
    box(0x734469,p,-.6,z-2,3.4,9,5,ink)
    for(const y of [1.7,6.7,8.3]) front(0xe28572,p,y,z+.6,3.8,.42)
    front(ink,p,8.6,z,.3,2.8)
    disc(cream,p,11.5,z,.47)
    disc(gold,p,5.06,z+.8,1.1)
    disc(0x962e58,p,5.06,z+.9,.83)
    disc(cream,p,5.06,z+1,.56,4)
  }
}

export function riverbank(index,draw) {
  if(index<0) return skyline(draw)
  const {box,face,side,front,disc,floor} = draw
  for(const s of [-1,1]) {
    const bank = s*16
    box(ink,s*20,-.65,-24,8,1.72,48,0x503563,0xf99d66)
    // A second bank of trees closes off the view beyond the walking path.
    floor(0x445461,34*s,1.04,-24,24,48)
    side(0x29475a,24*s,1.04,-24,48,2.4)
    side(0xffb857,bank-.03*s,.8,-24,48,.13)
    for (let j=0;j<6;j++) {
      const z=-4-j*8, i=index*6+j+(s>0?2:0)
      const x=bank-.4*s
      disc(0x2e465a,26*s,3.3,z-2,4.63,13)
      disc(0x327764,26*s,4.5,z-1.88,3.74,11)
      box(ink,x,-.51,z,.39,2.04,.47)
      box(ink,x,1.48,z,.15,2.6,.14)
      front(0xffa263,x-.03,1.6,z+.09,.045,2.36)
      disc(ink,x,4.15,z,.4)
      disc(gold,x,4.15,z+.04,.345)
      disc(cream,x,4.2,z+.06,.26)
      side(ink,bank+.15*s,1.78,z,8,.09)
      // Clubs along Boathouse Drive, lit from inside under pitched roofs.
      if (i%6===2 || i%6===3) {
        const u=bank+4*s
        box(0xb84c63,u,1.06,z,5.8,3.42,8,0xeb7661)
        for(const k of [-2,2]) {
          side(ink,bank+s,1.1,z+k,3.65,2.82)
          for(let t=0;t<3;t++) side(t%2?gold:cream,bank+.95*s,1.5,z+k+t-1, .89,2.05)
        }
        for(const d of [-1,1]) {
          const e=u+3.51*d
          face(0x9f3e61,[u,6.3,z+4],[e,4.5,z+4],[u,4.5,z+4])
          face(0x453058,[u,6.3,z-4],[u,6.3,z+4],[e,4.5,z+4],[e,4.5,z-4])
          face(cream,[u,6.3,z+4.02],[u,6.1,z+4.02],[e,4.3,z+4.02],[e,4.5,z+4.02])
        }
        side(gold,bank+.39*s,4.32,z,8,.21)
        box(ink,bank-1.6*s,-.58,z,3.2,.73,8,0x664365,0xda6957)
        continue
      }
      const u=bank+(2+i%2)*s,h=5.3+i%3
      box(ink,u,1,z,.53,h,.51)
      for(const d of [-1,1]) {
        face(ink,[u,2.4,z],[u,3.3,z],[u+d*1.82,h,z],[u+d*1.63,h,z])
      }
      for(const n of [-1,1,0]) {
        const a=u+n*1.72, b=h+(n===0?1.23:0), r=2.1+.28*cos(i+n)
        const depth=z+.62-n*.25
        disc(ink,a,b,depth,r,10)
        disc(0x18505b,a-.08,b+.12,depth+.04,r*.95,10)
        disc(0x148b73,a-.29,b+.56,depth+.08,r*.77,10)
        for (let j=0;j<4;j++) {
          const t=1.15+j*.46
          disc(j<2 ? 0xe7b641 : 0x85ba49,a+r*.78*cos(t),b+r*.79*sin(t),depth+.12+j*.03,r*(.28+.05*cos(j+n)),7)
        }
      }
      floor(0x603a65,u,1.08,z,3,4)
    }
  }
}

export function createWater(scene) {
  const uniforms={travel:{value:0},time:{value:0}}
  const water = new Mesh(new PlaneGeometry(300,1),new ShaderMaterial({
    uniforms,
    vertexShader:`
      varying vec2 river;
      void main() {
        vec4 world = modelMatrix * vec4(position,1.);
        river = world.xz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader:`
      varying vec2 river;
      uniform float travel, time;
      void main() {
        // Long low swells and broken crests scroll at the speed of the bank.
        float x=river.x, z=river.y-travel;
        float swell = sin(z*3.4+sin(x*1.5+time)+time*1.4);
        float chop = sin(z*9.3+sin(x*2.3-time)*1.7-time*2.2);
        float wave = swell+.62*chop+.4*sin(z*4.+x*2.1+time);
        float detail = 1.-smoothstep(.13,1.3,fwidth(z));
        float d = cameraPosition.z-river.y;
        float ray=(x-cameraPosition.x)/max(d,1.);
        vec3 c=mix(vec3(.006,.107,.34),vec3(.002,.51,.60),smoothstep(-1.7,1.7,wave)*detail);
        c=mix(vec3(.035,.29,.48),c,detail);
        c=mix(c,vec3(.003,.67,.74),smoothstep(.89,1.08,wave)*detail);
        c=mix(c,vec3(.32,.98,.96),smoothstep(1.57,1.69,wave)*detail);
        // Broken streaks under the lamps. Keep open channels visibly blue.
        float outside=smoothstep(3.9,5.5,abs(x));
        float lamp=sin(abs(x)*1.7+.7*sin(z*.73)+swell);
        float dusk=smoothstep(.52,.86,lamp)*outside;
        c=mix(c,vec3(.082,.056,.23),.56*dusk);
        c=mix(c,vec3(1.,.29,.14),smoothstep(.86,.95,lamp)*smoothstep(.65,1.08,wave)*outside*detail);
        c=mix(c,vec3(1.,.85,.43),smoothstep(.94,.99,lamp)*smoothstep(.92,1.16,wave)*outside*detail);
        float sun=abs(ray+.13+.058*chop+.064*swell);
        float shine=1.-smoothstep(.025,.45,sun);
        float reflection=(shine+.25*wave+.14*sin(ray*45.+chop))*mix(.38,1.,outside);
        reflection=mix(shine*.76,reflection,detail);
        c=mix(c,vec3(.98,.13,.28),.71*smoothstep(.69,.87,reflection));
        c=mix(c,vec3(1.,.48,.058),smoothstep(.9,1.,reflection));
        c=mix(c,vec3(1.,.92,.54),smoothstep(1.13,1.22,reflection));
        c=mix(c,vec3(1.,.51,.31),smoothstep(28.,109.,d));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }))
  water.rotation.x=-PI/2
  const wall=new Mesh(new PlaneGeometry(36,.41),new MeshBasicMaterial({color:ink}))
  scene.add(water,wall)
  return (g,blend,edge) => {
    const leaving=g.zone==='yarra'
    water.visible=leaving || (blend>0 && g.nextZone==='yarra')
    wall.visible=water.visible && blend>0
    if(!water.visible) return
    uniforms.travel.value=g.distance
    uniforms.time.value=g.time
    const near=leaving ? 10 : -edge+1, far=leaving ? -edge-1 : -140
    water.scale.y=near-far
    water.position.set(0,-.32,(near+far)/2)
    wall.position.set(0,-.206,-edge)
  }
}
