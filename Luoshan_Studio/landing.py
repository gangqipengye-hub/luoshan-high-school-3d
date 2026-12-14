"""Additional stair finishes, in the local coordinate system of the current hall.

Call details(sy, f, H) once after entering each hall group in school.stairway.
The main model owns all tread heights, flight locations and structural elements.
"""
from mesh import box, pole, poly, tube

CHROME = 'b7bec0'
DARK = '535c5f'
EDGE = '979995'
TRIM = '858582'
BLUE = '254862'


def _strip(y, width, profile, colors, direction):
    """Extrude the visible section of a shaped stair nose along the width."""
    low, high = y - direction*width/2, y + direction*width/2
    for ((x,z), (xx,zz)), color in zip(zip(profile,profile[1:]),colors):
        poly([(x,high,z), (x,low,z), (xx,low,zz), (xx,high,zz)],color,'metal')


def _nose(x, y, z, direction):
    # Lower shadow, aluminium bullnose and its small chamfer. The two dark
    # inserts run on both sides of the existing 24 mm anti-slip strip.
    d = direction
    _strip(y, 2.325, [
        (x-.004*d,z-.038), (x-.004*d,z-.025),
        (x-.011*d,z-.022), (x-.011*d,z-.006),
        (x-.004*d,z+.0022), (x+.016*d,z+.0022),
    ], ['686966','adafa8','bfc1bb','e6e6df','afb1ac'],d)
    for offset in (.021,.059):
        box(x+offset*d,y,z+.00115,.007,2.268,.0023,DARK,'metal',omit='brlkf')
    # A faint centre joint in the two stone flags, inset from the metal nose.
    box(x+d*.176,y,z+.0009,.215,.004,.0018,'92948e','walk',omit='brlkf')


def _anchor(x, y, z, heavy, through):
    # Base flange sitting proud of the terrazzo. Six-sided bolt heads are
    # confined to the exposed, landing-side terminal posts.
    if heavy:
        pole(x,y,z+.0065,.053,.017,'606e75','metal',9)
        tube((x,y,z+.014),(x,y,z+.043),.041,BLUE,'rails',8,False,.028)
        if through:
            for side in (-1,1):
                pole(x+.031*side,y+.029*side,z+.019,.0064,.009,CHROME,'metal',6)
    else:
        pole(x,y,z+.008,.024,.020,BLUE,'rails',6)


def _drop_trim(y, x0, x1, z0, z1):
    # Continuously cut terrazzo skirting against each side wall. Enough
    # depth to bridge the painted upper wall and the projecting ceramic tiles.
    side = 1 if y > 0 else -1
    a,b=side*2.366,side*2.411
    def face(pts,c,m):
        poly(pts if side>0 else pts[::-1],c,m)
    h=.318
    face([(x0,a,z0-.026),(x1,a,z1-.026),(x1,a,z1+h),(x0,a,z0+h)],TRIM,'walk')
    face([(x0,a,z0+h),(x1,a,z1+h),(x1,b,z1+h),(x0,b,z0+h)],CHROME,'metal')
    face([(x0,a,z0+h),(x1,a,z1+h),(x1,a,z1+h+.018),(x0,a,z0+h+.018)],DARK,'metal')
    for x,z,s in ((x0,z0,-1),(x1,z1,1)):
        end=[(x,a,z-.026),(x,b,z-.026),(x,b,z+h+.018),(x,a,z+h+.018)]
        poly(end if side==s else end[::-1],TRIM,'walk')


def _flight(sy, k, height):
    cy=sy*(1 if k else -1)*1.22
    side=1 if cy>0 else -1
    a,b=18.92,22.11
    direction=-1 if k else 1
    x0=b if k else a
    rise=height/22
    z0=k*height/2
    u=z0+(height/2 if k else 0)
    v=z0+(0 if k else height/2)
    _drop_trim(cy,a,b,u,v)
    # Flush plaster to the slab underside, below the exposed riser corners.
    poly([(a,cy-1.168,u-.218),(a,cy+1.168,u-.218),
          (b,cy+1.168,v-.218),(b,cy-1.168,v-.218)],'efece1','stucco')
    inner=side*.047
    fascia=[(a,inner,u-.218),(b,inner,v-.218),
            (b,inner,v-.153),(a,inner,u-.153)]
    poly(fascia if side>0 else fascia[::-1],'cbc9bd','stucco')
    for j in range(11):
        z=z0+(j+1)*rise
        _nose(x0+direction*.29*j,cy,z,direction)
    for t in (-1,1):
        y=cy+t*1.102
        for n in (0,5,10,16,21):
            x=x0+(n+.5)*direction*.145
            h=z0+(n//2+1)*rise
            _anchor(x,y,h,n in (0,21),x<19.12)
        # Crimped sleeves just behind the two welded rail ends.
        for p in (.027,.973):
            ends=[(a+(b-a)*q,y,u+(v-u)*q+1.042) for q in (p-.007,p+.007)]
            tube(*ends,.044,'768790','metal',8,False)
    for p in (.11,.5,.89):
        x=a+(b-a)*p
        z=u+(v-u)*p+1.042
        # Wall brackets and fixing discs. Short stubs meet the existing rail.
        tube((x,side*2.328,z),(x,side*2.399,z),.018,CHROME,'metal',6)
        tube((x,side*2.373,z),(x,side*2.408,z),.047,'839196','metal',8,True)


def _landing_trim(height,top):
    # Landing margins, mitred passage trim and movement joints in the floor.
    for side in (-1,1):
        for x,w,z in [(18.135,1.56,0)]+([] if top else [(23.762,3.296,height*.5)]):
            box(x,side*2.385,z+.071,w,.038,.14,'757978','walk')
            box(x,side*2.38,z+.146,w,.04,.011,EDGE,'metal')
            box(x,side*2.249,z+.001,w,.078,.002,TRIM,'walk',omit='brlkf')
            box(x,side*2.173,z+.001,w,.008,.002,EDGE,'metal',omit='brlkf')
        # Return the wainscot around the jamb towards the passage.
        box(17.233,side*2.415,.66,.258,.021,1.277,'e4dfd3','grid')
        box(17.219,side*2.406,.068,.298,.038,.142,'666965','walk')
        box(17.113,side*2.405,1.445,.027,.034,2.872,CHROME,'metal')
        box(17.227,side*2.405,1.303,.255,.031,.026,EDGE,'metal')
        box(18.13,side*2.379,1.304,1.556,.021,.026,EDGE,'metal')
    for x,w,col in [(17.139,.021,DARK),(17.20,.072,TRIM),(17.26,.012,CHROME),(18.752,.011,EDGE)]:
        box(x,0,.0013,w,4.49,.0026,col,'metal',omit='brlkf')
    for y in (-1.2,0,1.2):
        box(18.099,y,.00095,1.648,.006,.0019,'838685','walk',omit='brlkf')
    if not top:
        box(25.23,0,height*.5+.001,.086,4.5,.002,'949593','walk',omit='brlkf')
        for x in (22.52,23.72,24.92):
            box(x,0,height*.5+.001,.006,4.436,.002,TRIM,'walk',omit='brlkf')


def _lighting(sy,height,top):
    # Brushed rim around the existing circular ceiling light.
    pole(18.074,0,3.488,.248,.045,'616963','metal',18)
    pole(18.074,0,3.424,.234,.015,CHROME,'metal',18)
    side=sy
    # Surface wiring from the landing light to an ivory rocker switch.
    # The switch is on the jamb opposite the storey plaque.
    roof=height-(.27 if top else .287)
    z=roof-.027
    tube((18.074,0,z),(18.074,side*2.301,z),.014,'bbbeb8','paint',7)
    tube((18.074,side*2.301,z),(17.395,side*2.301,z),.014,'bbbeb8','paint',7)
    box(18.074,side*2.301,z-.007,.079,.081,.071,'d5d2c5','paint')
    for y in (.72,1.62):
        box(18.074,side*y,z+.005,.083,.024,.046,'8c9393','metal')
    box(17.39,side*2.313,3.229,.057,.096,.092,'b7b6ad','paint')
    tube((17.39,side*2.313,z),(17.39,side*2.313,3.229),.013,'b7b6ad','paint',6)
    box(17.388,side*2.383,3.229,.028,.127,.031,'b7b6ad','paint')
    box(17.091,side*2.698,2.374,.039,.031,1.704,'e1ddce','paint')
    box(17.097,side*2.698,3.226,.059,.078,.082,'c4c1b8','paint')
    box(17.085,side*2.698,1.47,.062,.104,.113,'8d9087','paint')
    box(17.052,side*2.698,1.47,.023,.101,.106,'e7e2d4','paint')
    box(17.035,side*2.698,1.47,.014,.067,.071,'d4d1c3','paint')
    box(17.026,side*2.698,1.486,.005,.018,.004,'7b9388','paint')
    for z in (1.82,2.61):
        box(17.078,side*2.698,z,.024,.056,.012,EDGE,'metal')


def _window_trim():
    # Rubber seals flanking the mullions. The support stays connect the two
    # horizontal guard rails to the fixed posts, clear of the glazing.
    for k in range(1,6):
        y=4.81*(k/6-.5)
        for s in (-1,1):
            box(25.531,y+s*.021,2.05,.047,.009,2.44,DARK,'metal',omit='tbr')
        if k in (1,3,5):
            for z in (1.08,1.974):
                box(25.437,y,z,.159,.03,.03,EDGE,'metal')
                box(25.337,y,z,.07,.067,.066,CHROME,'metal')
                tube((25.295,y,z),(25.308,y,z),.009,DARK,'metal',6,True)
    for y in (-.802,.802):
        box(25.485,y,2.338,.046,.055,.139,EDGE,'metal')
        box(25.443,y,2.355,.076,.026,.033,CHROME,'metal')
        box(25.405,y,2.305,.038,.032,.127,'d8dbd8','metal')
    # Slightly projecting stone sill and the narrow drip edge.
    box(25.407,0,.757,.088,4.73,.048,'d1ccc0','walk')
    box(25.368,0,.728,.023,4.704,.014,'888882','metal')


def details(sy,f,H=3.8):
    """Add finishes to one stair hall, without moving the active group."""
    _landing_trim(H,f==3)
    _lighting(sy,H,f==3)
    _window_trim()
    if f<3:
        for k in (0,1):
            _flight(sy,k,H)
