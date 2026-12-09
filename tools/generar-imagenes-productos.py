# Generador de ilustraciones de producto (SVG) para Pedidos360 — 16 categorías x 4 vistas
import os, math, sys

OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/gen/out'
os.makedirs(OUT, exist_ok=True)

PAL = {
 1: dict(b='#d4d9e1', b2='#9aa3b2', d='#3b4454', a='#2563eb', g1='#1e3a8a', g2='#0b1220', hl='#ffffff'),   # plata
 2: dict(b='#3b4252', b2='#232936', d='#141922', a='#22d3ee', g1='#0e7490', g2='#070b14', hl='#e2e8f0'),   # grafito
 3: dict(b='#e5e9f0', b2='#a8b1c0', d='#475066', a='#38bdf8', g1='#1d4ed8', g2='#0a1022', hl='#ffffff'),   # plata sobre oscuro
 4: dict(b='#f4f6fa', b2='#c3cad6', d='#6b7587', a='#3b82f6', g1='#2563eb', g2='#0f172a', hl='#ffffff'),   # blanco
}
PASTEL = [('#e0f2fe','#bae6fd'),('#ede9fe','#ddd6fe'),('#dcfce7','#bbf7d0'),('#fef3c7','#fde68a'),
          ('#fee2e2','#fecaca'),('#ccfbf1','#99f6e4'),('#fce7f3','#fbcfe8'),('#e0e7ff','#c7d2fe')]

# (yb = base local, xw = semiancho para la sombra)
META = {
 'laptop':(66,160),'monitor':(102,150),'keyboard':(72,170),'mouse':(116,80),'headphones':(104,140),
 'hub':(82,140),'chair':(124,100),'desk':(110,170),'ssd':(68,100),'webcam':(94,80),'tablet':(132,100),
 'printer':(62,160),'microphone':(110,90),'dock':(40,175),'router':(92,125),'generic':(122,120),
}

def R(x,y,w,h,rx=0,fill='#000',extra=''):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" {extra}/>'

def defs(P, v):
    return f'''<defs>
<linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{P['g1']}"/><stop offset="1" stop-color="{P['g2']}"/></linearGradient>
<linearGradient id="body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{P['hl']}" stop-opacity=".55"/><stop offset=".25" stop-color="{P['b']}"/><stop offset="1" stop-color="{P['b2']}"/></linearGradient>
<linearGradient id="bodyh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="{P['b2']}"/><stop offset=".35" stop-color="{P['b']}"/><stop offset="1" stop-color="{P['b2']}"/></linearGradient>
<linearGradient id="dark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{P['d']}"/><stop offset="1" stop-color="{P['g2']}"/></linearGradient>
<filter id="blur" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>
<filter id="blur2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="22"/></filter>
</defs>'''

# ------------------------------------------------------------------ PRODUCTOS (coordenadas locales, centro 0,0)
def laptop(P):
    s = R(-122,-112,244,154,11,'url(#dark)')
    s += R(-113,-103,226,136,5,'url(#glass)')
    s += f'<path d="M-113,14 C-70,-36 -20,22 40,-24 S100,-8 113,-16 L113,33 L-113,33 Z" fill="{P["a"]}" opacity=".35"/>'
    s += f'<circle cx="62" cy="-62" r="15" fill="{P["a"]}" opacity=".55"/>'
    s += R(-95,-86,70,8,4,'#ffffff','opacity=".25"') + R(-95,-70,44,6,3,'#ffffff','opacity=".15"')
    s += f'<path d="M-152,44 L152,44 L140,64 Q0,72 -140,64 Z" fill="url(#body)"/>'
    s += R(-32,44,64,7,3,P['b2'])
    s += f'<path d="M-152,44 L152,44" stroke="{P["hl"]}" stroke-opacity=".6" stroke-width="2"/>'
    return s

def monitor(P):
    s = R(-168,-96,336,152,9,'url(#dark)')
    s += R(-160,-88,320,136,4,'url(#glass)')
    for i,(h,o) in enumerate([(70,.5),(95,.35),(50,.6),(110,.3),(80,.45),(60,.55),(100,.4)]):
        s += R(-140+i*40,48-h,24,h,4,P['a'],f'opacity="{o}"')
    s += f'<path d="M-160,-10 C-100,-60 -30,10 40,-30 S130,-20 160,-40 L160,-88 L-160,-88 Z" fill="#ffffff" opacity=".05"/>'
    s += R(-14,56,28,38,3,'url(#bodyh)') + f'<path d="M-76,102 Q0,88 76,102 L76,104 Q0,110 -76,104 Z" fill="url(#body)"/>'
    return s

def keyboard(P):
    s = R(-172,-58,344,130,14,'url(#body)')
    s += R(-164,-50,328,114,9,'url(#dark)')
    y = -44
    for r,(n,w) in enumerate([(14,20),(14,20),(13,21),(12,22)]):
        x = -157 + (r*4)
        for i in range(n):
            col = P['a'] if (r==0 and i==0) or (r==2 and i==n-1) else P['b']
            s += R(x+i*(w+3.2),y,w,17,4,col,'opacity=".95"')
        y += 21
    s += R(-110,y,200,17,4,P['b']) + R(100,y,30,17,4,P['b']) + R(134,y,24,17,4,P['a'])
    return s

def mouse(P):
    s = f'<path d="M0,-114 C62,-114 88,-52 88,10 C88,82 52,118 0,118 C-52,118 -88,82 -88,10 C-88,-52 -62,-114 0,-114 Z" fill="url(#body)"/>'
    s += f'<path d="M0,-114 L0,-22" stroke="{P["d"]}" stroke-width="3"/>'
    s += f'<path d="M-86,-24 Q0,-4 86,-24" fill="none" stroke="{P["d"]}" stroke-width="3"/>'
    s += R(-9,-92,18,44,9,P['a']) + R(-9,-92,18,16,8,'#ffffff','opacity=".35"')
    s += f'<path d="M-88,6 Q-104,30 -78,56 Q-72,30 -80,8 Z" fill="{P["d"]}" opacity=".85"/>'
    s += f'<path d="M-60,-80 C-40,-100 -10,-108 0,-108" stroke="#fff" stroke-opacity=".7" stroke-width="4" fill="none" stroke-linecap="round"/>'
    return s

def headphones(P):
    s = f'<path d="M-118,24 C-118,-128 118,-128 118,24" fill="none" stroke="{P["d"]}" stroke-width="22" stroke-linecap="round"/>'
    s += f'<path d="M-118,24 C-118,-128 118,-128 118,24" fill="none" stroke="{P["b"]}" stroke-width="10" stroke-linecap="round"/>'
    for sx in (-1,1):
        s += f'<ellipse cx="{sx*118}" cy="50" rx="38" ry="62" fill="url(#bodyh)"/>'
        s += f'<ellipse cx="{sx*104}" cy="50" rx="22" ry="48" fill="url(#dark)"/>'
        s += f'<ellipse cx="{sx*130}" cy="50" rx="6" ry="24" fill="{P["a"]}" opacity=".9"/>'
    s += f'<path d="M-60,-84 C-30,-100 30,-100 60,-84" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="4" stroke-linecap="round"/>'
    return s

def hub(P):
    s = f'<path d="M126,10 C196,10 190,86 120,92 C60,96 20,80 -10,96" fill="none" stroke="{P["d"]}" stroke-width="7" stroke-linecap="round"/>'
    s += R(-134,-34,268,70,18,'url(#body)')
    s += R(-134,-34,268,14,12,P['hl'],'opacity=".35"')
    for i in range(4):
        s += R(-104+i*34,-8,26,11,3,'url(#dark)')
    s += R(16,-10,34,15,3,'url(#dark)') + R(58,-8,26,11,3,'url(#dark)') + R(92,-8,26,11,3,P['a'])
    s += f'<circle cx="-112" cy="18" r="4" fill="{P["a"]}"/>'
    return s

def chair(P):
    s = R(-62,-134,124,136,30,'url(#dark)')
    for i in range(8):
        s += f'<path d="M-52,{-118+i*15} L52,{-118+i*15}" stroke="{P["b2"]}" stroke-opacity=".45" stroke-width="2"/>'
    s += R(-76,12,152,36,15,'url(#body)')
    for sx in (-1,1):
        s += R(sx*92-7,-30,14,66,6,P['d']) + R(sx*92-18,-34,36,12,6,P['b2'])
    s += R(-8,48,16,46,4,'url(#bodyh)')
    for dx,dy in ((-96,114),(-48,122),(48,122),(96,114)):
        s += f'<path d="M0,92 L{dx},{dy}" stroke="{P["d"]}" stroke-width="9" stroke-linecap="round"/>'
        s += f'<circle cx="{dx}" cy="{dy+6}" r="8" fill="{P["g2"]}"/>'
    s += f'<path d="M-30,-110 C-20,-124 20,-124 30,-110" stroke="#fff" stroke-opacity=".5" stroke-width="3" fill="none"/>'
    return s

def desk(P):
    s = R(-62,-126,118,72,5,'url(#dark)') + R(-56,-120,106,58,3,'url(#glass)')
    s += R(-8,-54,14,14,2,P['b2'])
    s += R(-82,-98,14,10,2,P['d']) + R(76,-70,34,6,3,P['a'],'opacity=".0"')
    s += R(-174,-42,348,24,6,'#c89b6a') + R(-174,-42,348,8,5,'#ddb98c')
    s += R(-122,-18,244,10,2,P['b2'])
    for sx in (-1,1):
        s += R(sx*128-9,-18,18,118,3,'url(#bodyh)') + R(sx*128-36,96,72,13,6,P['d'])
    s += R(94,-14,38,7,3,P['a'])
    s += R(104,-62,28,20,3,P['hl'],'opacity=".0"')
    s += f'<circle cx="124" cy="-58" r="12" fill="#7bbf8a"/><circle cx="136" cy="-66" r="10" fill="#5aa874"/>' + R(116,-52,24,10,3,'#c9ced8')
    return s

def ssd(P):
    s = f'<path d="M92,20 C170,20 170,96 96,100 C50,102 20,88 10,104" fill="none" stroke="{P["d"]}" stroke-width="7" stroke-linecap="round"/>'
    s += '<clipPath id="cp"><rect x="-96" y="-70" width="192" height="140" rx="20"/></clipPath>'
    s += R(-96,-70,192,140,20,'url(#body)')
    s += f'<g clip-path="url(#cp)">' + R(-96,-70,46,140,0,P['a']) + R(-96,-70,192,10,0,'#ffffff','opacity=".35"') + '</g>'
    s += f'<circle cx="-72" cy="-30" r="13" fill="none" stroke="#fff" stroke-width="4" opacity=".9"/><circle cx="-72" cy="-30" r="4" fill="#fff"/>'
    s += f'<text x="-34" y="-12" font-family="Arial,Helvetica,sans-serif" font-weight="800" font-size="34" fill="{P["d"]}">SSD</text>'
    s += f'<text x="-34" y="18" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="20" fill="{P["a"]}">1TB</text>'
    s += R(-34,38,110,6,3,P['d'],'opacity=".35"') + R(92,12,22,16,4,'url(#dark)')
    return s

def webcam(P):
    s = R(-46,74,92,22,8,'url(#bodyh)') + R(-11,40,22,40,4,'url(#dark)')
    s += R(-82,-70,164,34,17,'url(#body)','opacity="0"')
    s += f'<circle cx="0" cy="-8" r="68" fill="url(#body)"/><circle cx="0" cy="-8" r="54" fill="url(#dark)"/>'
    s += f'<circle cx="0" cy="-8" r="40" fill="url(#glass)"/><circle cx="0" cy="-8" r="22" fill="{P["g2"]}"/>'
    s += f'<circle cx="-10" cy="-18" r="8" fill="#fff" opacity=".7"/><circle cx="12" cy="2" r="4" fill="#fff" opacity=".35"/>'
    s += f'<circle cx="0" cy="-8" r="46" fill="none" stroke="{P["a"]}" stroke-width="3" opacity=".9"/>'
    s += f'<circle cx="52" cy="-58" r="5" fill="{P["a"]}"/>'
    return s

def tablet(P):
    s = R(-98,-134,196,268,26,'url(#body)') + R(-89,-125,178,250,18,'url(#glass)')
    s += f'<path d="M-89,40 C-40,0 20,60 89,10 L89,125 L-89,125 Z" fill="{P["a"]}" opacity=".3"/>'
    for r in range(2):
        for c in range(3):
            s += R(-66+c*50,-96+r*54,36,36,10,P['hl'],'opacity=".85"') + R(-60+c*50,-90+r*54,24,24,7,P['a'],'opacity=".85"')
    s += R(-66,28,132,10,5,'#fff','opacity=".25"')
    s += R(110,-112,11,224,5,P['hl'],f'stroke="{P["b2"]}" stroke-width="2"') + R(110,60,11,8,0,P['a'])
    s += f'<circle cx="0" cy="-130" r="2.5" fill="{P["g2"]}"/>'
    return s

def printer(P):
    s = R(-82,-114,164,44,4,'#ffffff',f'stroke="{P["b2"]}" stroke-width="2"')
    for i in range(3): s += R(-62,-100+i*10,100,3,1.5,P['b2'],'opacity=".5"')
    s += R(-152,-72,304,124,16,'url(#body)')
    s += R(-152,-72,304,14,12,'#fff','opacity=".4"')
    s += R(-122,-32,244,18,9,'url(#dark)')
    s += R(-98,-6,196,60,2,'#ffffff',f'stroke="{P["b2"]}" stroke-width="2"')
    for i in range(4): s += R(-82,6+i*11,130,3,1.5,P['b2'],'opacity=".45"')
    s += R(96,-58,44,20,4,'url(#dark)') + f'<circle cx="108" cy="-48" r="3.5" fill="{P["a"]}"/><circle cx="120" cy="-48" r="3.5" fill="#22c55e"/>'
    for i,c in enumerate(['#06b6d4','#ec4899','#facc15','#334155']):
        s += R(100+i*0,4+i*11,10,8,2,c) if False else R(102+i*9,12,7,34,2,c)
    return s

def microphone(P):
    s = R(-9,38,18,58,4,'url(#bodyh)') + f'<ellipse cx="0" cy="98" rx="74" ry="13" fill="url(#body)"/>'
    s += f'<path d="M-62,-50 L-62,-12 Q-62,46 0,46 Q62,46 62,-12 L62,-50" fill="none" stroke="{P["b2"]}" stroke-width="9" stroke-linecap="round"/>'
    s += R(-40,-124,80,138,40,'url(#dark)')
    for i in range(9): s += f'<path d="M-40,{-108+i*13} L40,{-108+i*13}" stroke="{P["b"]}" stroke-opacity=".35" stroke-width="2"/>'
    s += R(-46,-14,92,17,8,'url(#body)')
    s += f'<circle cx="0" cy="-5" r="3.5" fill="{P["a"]}"/>'
    s += f'<path d="M-24,-108 C-30,-90 -30,-60 -24,-34" stroke="#fff" stroke-opacity=".35" stroke-width="4" fill="none" stroke-linecap="round"/>'
    return s

def dock(P):
    s = f'<path d="M172,0 C230,0 220,58 160,66" fill="none" stroke="{P["d"]}" stroke-width="7" stroke-linecap="round"/>'
    s += f'<path d="M-170,-24 L-146,-44 L146,-44 L170,-24 Z" fill="{P["hl"]}" opacity=".9"/>'
    s += R(-174,-26,348,66,14,'url(#body)')
    for i in range(3): s += R(-140+i*40,-6,30,12,3,'url(#dark)')
    s += R(-12,-6,36,12,3,'url(#dark)') + R(32,-6,40,12,3,P['a']) + R(82,-6,30,12,3,'url(#dark)') + R(120,-6,30,12,3,'url(#dark)')
    s += f'<circle cx="-156" cy="22" r="4" fill="{P["a"]}"/>' + R(-130,20,160,4,2,P['d'],'opacity=".25"')
    return s

def router(P):
    s = ''
    # unidad 2 (atrás, derecha)
    s += R(34,-14,86,108,26,'url(#body)') + R(34,-14,86,20,20,'#fff','opacity=".4"') + R(56,60,42,6,3,P['a'])
    # unidad 1
    s += R(-118,-48,96,142,28,'url(#body)') + R(-118,-48,96,22,22,'#fff','opacity=".4"') + R(-94,66,48,7,3,P['a'])
    s += f'<circle cx="-70" cy="10" r="11" fill="url(#dark)"/><circle cx="-70" cy="10" r="4" fill="{P["a"]}"/>'
    cx,cy = -70,-66
    for r,o in ((18,1),(32,.7),(46,.4)):
        k = r*0.72
        s += f'<path d="M{cx-k},{cy-k+8} A{r},{r} 0 0 1 {cx+k},{cy-k+8}" fill="none" stroke="{P["a"]}" stroke-width="6" stroke-linecap="round" opacity="{o}"/>'
    s += f'<circle cx="{cx}" cy="{cy+10}" r="5" fill="{P["a"]}"/>'
    return s

def generic(P):
    s = '<polygon points="0,-84 112,-38 0,10 -112,-38" fill="#e0b57a"/>'
    s += '<polygon points="-112,-38 0,10 0,124 -112,76" fill="#c8924f"/>'
    s += '<polygon points="0,10 112,-38 112,76 0,124" fill="#b07d3f"/>'
    s += '<polygon points="-18,-5 18,-23 18,-23 -18,-5" fill="none"/>'
    s += '<polygon points="-26,-14 6,-30 52,-9 20,7" fill="#f3e3c4" opacity=".9"/>'
    s += '<polygon points="0,10 22,0 22,114 0,124" fill="#e8d3a9" opacity=".75"/>'
    s += R(-92,18,60,40,3,'#ffffff','transform="skewY(24) translate(0,-30)" opacity=".95"')
    s += f'<g transform="skewY(24) translate(0,-30)"><rect x="-84" y="26" width="30" height="4" fill="{P["d"]}"/><rect x="-84" y="35" width="44" height="3" fill="{P["b2"]}"/><rect x="-84" y="43" width="38" height="3" fill="{P["b2"]}"/></g>'
    return s

DRAW = dict(laptop=laptop,monitor=monitor,keyboard=keyboard,mouse=mouse,headphones=headphones,hub=hub,chair=chair,
            desk=desk,ssd=ssd,webcam=webcam,tablet=tablet,printer=printer,microphone=microphone,dock=dock,router=router,generic=generic)
CATS = list(DRAW.keys())

# ------------------------------------------------------------------ ESCENAS
def scene(cat, v):
    P = PAL[v]
    idx = CATS.index(cat)
    yb, xw = META[cat]
    W, H = 640, 480
    body = ''
    if v == 1:
        body += '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f8fafc"/><stop offset="1" stop-color="#d9e2ee"/></linearGradient></defs>'
        body += f'<rect width="{W}" height="{H}" fill="url(#bg)"/>'
        body += '<circle cx="500" cy="110" r="150" fill="#bfdbfe" opacity=".55" filter="url(#blur2)"/><circle cx="110" cy="400" r="120" fill="#e0e7ff" opacity=".7" filter="url(#blur2)"/>'
        gy, sc, rot, tx = 380, 1.22, 0, 320
        body += f'<ellipse cx="{tx}" cy="{gy+4}" rx="{xw*sc*1.0}" ry="{14*sc}" fill="#0f172a" opacity=".16" filter="url(#blur)"/>'
    elif v == 2:
        c1, c2 = PASTEL[idx % len(PASTEL)]
        body += f'<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></linearGradient></defs>'
        body += f'<rect width="{W}" height="{H}" fill="url(#bg)"/>'
        body += '<circle cx="320" cy="250" r="190" fill="#ffffff" opacity=".45"/><circle cx="320" cy="250" r="132" fill="#ffffff" opacity=".35"/>'
        gy, sc, rot, tx = 384, 1.16, -4, 320
        body += f'<ellipse cx="{tx}" cy="{gy+6}" rx="{xw*sc*1.0}" ry="{13*sc}" fill="#0f172a" opacity=".2" filter="url(#blur)"/>'
    elif v == 3:
        body += '<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f172a"/><stop offset="1" stop-color="#1e293b"/></linearGradient>'
        body += '<pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="#94a3b8" stroke-opacity=".12"/></pattern></defs>'
        body += f'<rect width="{W}" height="{H}" fill="url(#bg)"/><rect width="{W}" height="{H}" fill="url(#grid)"/>'
        body += '<circle cx="470" cy="120" r="170" fill="#2563eb" opacity=".35" filter="url(#blur2)"/>'
        sc = 1.55 if cat in ('mouse','keyboard','ssd','laptop','monitor') else 1.3
        if cat in ('dock','desk','printer','hub','keyboard','monitor','laptop'): sc = 1.28
        gy, rot, tx = 240 + (yb*sc)*0.0, 5, 330
        # detalle: ampliado y centrado (se ve parte del producto) – sin sombra de piso
    else:
        body += '<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f5f9"/><stop offset="1" stop-color="#e2e8f0"/></linearGradient>'
        body += '<linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d4aa7d"/><stop offset="1" stop-color="#a97c50"/></linearGradient></defs>'
        body += f'<rect width="{W}" height="{H}" fill="url(#bg)"/>'
        body += '<rect x="70" y="52" width="120" height="86" rx="4" fill="#fff" stroke="#cbd5e1" stroke-width="3"/><path d="M80,128 L112,92 L134,112 L152,90 L180,128 Z" fill="#93c5fd" opacity=".8"/><circle cx="160" cy="76" r="8" fill="#fbbf24"/>'
        body += '<rect x="0" y="380" width="640" height="100" fill="url(#wood)"/><rect x="0" y="380" width="640" height="5" fill="#ecd3b3"/>'
        # planta
        body += '<path d="M64,380 L72,336 L112,336 L120,380 Z" fill="#fff" stroke="#cbd5e1"/><ellipse cx="92" cy="318" rx="14" ry="30" fill="#4ade80" transform="rotate(-20 92 318)"/><ellipse cx="94" cy="312" rx="12" ry="30" fill="#22c55e" transform="rotate(18 94 312)"/><ellipse cx="90" cy="320" rx="10" ry="26" fill="#16a34a"/>'
        # taza
        body += '<rect x="540" y="338" width="44" height="42" rx="6" fill="#fff" stroke="#cbd5e1"/><path d="M584,348 Q604,350 598,366 Q594,372 584,370" fill="none" stroke="#cbd5e1" stroke-width="5"/><rect x="544" y="342" width="36" height="8" rx="3" fill="#92400e" opacity=".85"/>'
        gy, sc, rot, tx = 386, 1.05, 0, 330
        body += f'<ellipse cx="{tx}" cy="{gy+4}" rx="{xw*sc*0.95}" ry="{10*sc}" fill="#451a03" opacity=".28" filter="url(#blur)"/>'
    if v == 3:
        ty = 250
    else:
        ty = gy - yb*sc
    prod = DRAW[cat](P)
    g = f'<g transform="translate({tx},{ty}) rotate({rot}) scale({sc})">{prod}</g>'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" preserveAspectRatio="xMidYMid slice">'
            + defs(P, v) + body + g + '</svg>')

if __name__ == '__main__':
    for cat in CATS:
        for v in (1,2,3,4):
            open(os.path.join(OUT, f'{cat}-{v}.svg'),'w',encoding='utf-8').write(scene(cat,v))
    print(len(CATS)*4, 'svg')
