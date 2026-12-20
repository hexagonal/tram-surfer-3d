import * as THREE from 'three'

// Two prints of one hand-drawn shopfront panel. The missing paint follows
// a dry brush edge, leaving the ear and muzzle visible from the approach.
const ink = '#231334', orange = '#ff931e', sun = '#ffce31', cream = '#fff5ca'
const teal = '#00efcf', pink = '#ff3277'
export function dingoPrint(complete) {
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 600
  const c = canvas.getContext('2d')
  c.lineJoin = 'round'
  c.lineCap = 'round'
  function paint(colour, path, width = 0) {
    const p = new Path2D(path)
    c.fillStyle = colour
    c.fill(p)
    if (width) {
      c.lineWidth = width
      c.strokeStyle = ink
      c.stroke(p)
    }
  }
  function spot(colour, x, y, r) {
    c.beginPath()
    c.arc(x,y,r,0,2*Math.PI)
    c.fillStyle = colour
    c.fill()
  }
  c.fillStyle = complete ? '#7027a5' : '#513294'
  c.fillRect(0,0,768,600)
  paint(pink, 'M0 238L90 152 39 161 266 0H437L0 351 M768 183L617 463 728 328 615 600H472Z')
  paint(orange, 'M27 0L0 140 162 0 M768 488L611 600H768 M580 0L768 26V0Z')
  const stroke = 'M0 548C132 291 205 385 353 312S635 47 768 61V152C617 139 580 410 411 392S67 425 0 592'
  paint(teal, stroke)
  paint(cream, 'M0 496Q102 275 290 332Q105 310 0 540 M578 207Q671 57 768 103V114Q682 77 578 207')
  for (let i=0; i<36; i++) {
    spot([teal,cream,pink,sun][i%4], (i*223)%768, (i*107)%600, 3+(i*23)%11)
  }

  c.save()
  c.translate(0,8)
  const outline = 'M198 220Q115 146 141 26Q216 43 273 122L358 84 341 114 445 94 421 119Q487 32 572 15Q596 103 552 188L642 168 598 219 680 227 596 276 645 299 548 325 583 346 506 365 528 382Q450 418 407 501Q329 568 243 496L264 383Q179 382 110 317L162 269 120 236Z'
  paint('#38245f', outline, 28)
  if (!complete) {
    c.clip(new Path2D('M0 0H481L355 173 426 111 283 313 410 195 180 455 253 408 69 600H0Z'))
  }
  paint(orange, outline, 15)
  paint('#e55317','M474 233L626 193 583 229 648 231 572 253 621 295 510 309 539 321 476 335 539 343 420 407Z')
  paint(cream, 'M196 190Q137 98 160 60Q212 96 243 156L214 143 220 172Z M463 153Q513 59 557 43Q568 119 532 168L521 135 498 177 494 150Z', 6)
  paint('#f76557','M478 134L539 68 509 129 497 111Z M203 153L171 88 218 132 201 122Z')
  paint(sun,'M188 232Q214 144 352 125L314 160 400 144 310 232 251 190 238 238Z')
  paint(ink,'M232 249Q201 153 269 163Q296 168 307 214L337 228 292 219Q255 202 232 249Z')
  paint(cream,'M234 232Q219 157 264 173Q285 182 286 207Q248 200 234 232')
  spot(ink,254,202,17)
  spot('#fff',249,194,6)
  paint(ink,'M343 226Q406 107 496 166Q422 160 390 203Q434 177 489 226Q411 197 343 226')
  paint(cream,'M137 302Q163 231 278 230Q369 255 473 220L576 254 505 263 566 286 502 304 529 317Q451 345 403 469L361 515 289 493 257 356Q170 365 137 302Z')
  paint(ink,'M172 300Q266 362 431 249L417 226Q458 230 475 266L446 255Q427 383 363 474Q297 534 262 449L277 351Q192 343 172 300')
  paint(cream,'M205 316L244 329 232 369Z M251 329L284 328 278 356Z', 7)
  paint(ink,'M116 261Q128 225 188 244Q226 258 204 282L165 302Q132 300 116 261')
  paint('#fff','M128 259Q152 232 187 254L169 264Z')
  for (const [x,y] of [[238,285],[266,270],[271,297]]) spot(ink,x,y,5)

  if (complete) {
    paint(pink,'M393 305Q444 335 354 507Q301 595 238 536Q195 486 276 396Q291 369 318 390Q352 302 393 305',14)
    paint('#bc135a','M327 374Q380 339 324 461L282 513Z')
    paint('#ff9da6','M242 495Q237 456 292 416L254 501Z')
    for (const [x,y] of [[82,141],[612,94],[691,386],[119,456],[547,493]]) {
      c.save()
      c.translate(x,y)
      paint(sun,'M0 -48L10 -10 42 0 10 10 0 48 -10 10 -42 0 -10 -10Z',6)
      c.restore()
    }
  }
  c.restore()
  c.lineWidth = 18
  c.strokeStyle = ink
  c.strokeRect(0,0,768,600)
  return canvas
}

function print(complete) {
  const map = new THREE.CanvasTexture(dingoPrint(complete))
  map.colorSpace = THREE.SRGBColorSpace
  return new THREE.MeshBasicMaterial({map})
}

export function mural() {
  const prints = [print(false), print(true)]
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(6.75,5.28), prints[0])
  panel.rotation.y = -.42
  return {panel, prints}
}
