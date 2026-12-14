from school import *
Y=-16.8;T=3*H;P='四楼教室 / '
def room():
 group(P+'前后墙和顶梁',y=Y,z=T)
 for d in [-1,1]:
  box(21.407,d*4.19,1.827,8.17,.184,3.657,'f8f5ec','stucco',.51)
  box(21.407,d*4.087,.584,8.16,.031,1.168,'c6c4b8','stucco',.68)
  box(21.407,d*4.056,.065,8.17,.041,.13,'706c66','walk')
  box(21.393,d*3.989,3.461,8.135,.208,.142,CREAM,'stucco',.92)
 box(21.415,0,3.435,8.151,.25,.227,CREAM,'stucco',1.11)
 # Teaching wall, projection panel and chalk tray
 group(P+'讲台与黑板',y=Y,z=T)
 box(21.396,-3.361,.08,5.981,1.464,.16,'b6a996','floor')
 box(21.396,-4.011,1.845,5.948,.141,1.71,'56564e','metal')
 panel(21.396,-3.934,1.84,5.827,1.56,(0,1,0),'board')
 box(21.39,-3.858,1.029,5.97,.154,.046,'a5a5a2','metal')
 for x in [18.464,21.373,24.336]:box(x,-3.916,1.872,.037,.056,1.601,'b4b2aa','metal')
 box(21.369,-3.78,2.713,2.27,.126,.122,ALU,'metal')
 box(21.381,-3.075,.619,1.37,.576,.952,'975635','oak')
 box(21.381,-3.093,1.134,1.499,.705,.108,'cc894c','oak')
 box(21.381,-2.769,.67,1.219,.044,.634,'b77040','oak')
 for i in range(7):
  box(20.62+i*.128,-3.816,1.072,.085,.017,.016,rand.choice(['ebeadd','e8af96','fff2a7']),'chalk',rot=rr(-.43,.43))
 panel(21.397,-3.879,3.004,4.51,.455,(0,1,0),'slogan')
 # rear wall
 group(P+'破晓而生板报与奖状',y=Y,z=T)
 box(21.467,4.032,1.721,5.818,.114,1.652,'514a3e','oak')
 panel(21.467,3.97,1.721,5.709,1.58,(0,-1,0),'mural')
 for i in range(10):panel(18.939+i*.56,4.081,2.743,.517,.345,(0,-1,0),'award')
 box(21.424,3.936,3.142,7.987,.028,.46,'a72b1c')
 panel(21.424,3.917,3.142,7.97,.458,(0,-1,0),'banner')
 tube((24.752,4.087,2.293),(24.752,3.994,2.293),.231,BLUE,'metal',36,True)
 for j in range(40):
  a=j*pi/20;b=(j+1)*pi/20
  poly([(24.752,3.989,2.293),(24.752+.207*cos(a),3.989,2.293+.207*sin(a)),(24.752+.207*cos(b),3.989,2.293+.207*sin(b))],W,'clock',[(.5,.5),(.5+.5*cos(a),.5-.5*sin(a)),(.5+.5*cos(b),.5-.5*sin(b))])
 panel(17.971,4.078,1.75,.65,.926,(0,-1,0),'poster')
 # slatted blinds, fluorescent fixtures and AC
 group(P+'卷帘与日光灯',y=Y,z=T)
 for y in [-2.1,2.1]:
  box(25.234,y,3.195,.127,3.152,.122,'b6bcb9','metal')
  for i in range(14 if y<0 else 9):
   box(25.236,y,3.119-i*.044,.038,3.044,.039,'b4d8dd' if i%2 else 'd7eeee','paint')
  for s in [-1,1]:
   tube((25.172,y+s*1.438,3.192),(25.172,y+s*1.438,2.026),.004,TILE,'paint',4)
 box(25.204,0,2.79,.418,1.179,.429,'f4efdd','paint')
 box(24.99,0,2.717,.05,.959,.126,'465153','metal')
 for i in range(5):box(24.956,0,2.659+.025*i,.037,.966,.009,'bcbfb3')
 for x in [18.629,21.381,24.12]:
  for y in [-2.46,0,2.46]:
   box(x,y,3.023,.203,1.51,.074,'e5ebdc','metal')
   for d in [-1,1]:
    tube((x,y+.557*d,3.03),(x,y+.557*d,3.533),.005,SHADOW,'metal',5)
    tube((x+.053*d,y-.726,2.961),(x+.053*d,y+.726,2.961),.023,'fffdf7','tube',8,True)
 studyroom()
 # solitary classroom desk in the outer passage
 group(P+'走廊值日桌',y=-6.12,z=T)
 box(14.963,0,.741,.51,.793,.057,'bc8650','oak')
 box(14.963,0,.611,.445,.727,.193,'9f6d3b','oak')
 for x in [-.191,.191]:
  for y in [-.31,.31]:box(14.963+x,y,.297,.055,.052,.594,'89552e','oak')
 pole(14.909,-.231,.854,.046,.17,'aabcbb','metal')


# Local seed prevents changes to the variation in the surrounding architecture.
study_rng=random.Random(85092)
R=study_rng.uniform
choose=study_rng.choice
for nm,rough in [('studyCovers',.48),('studySpines',.57),('studyPaper',.79),('studyWood',.52),('studyPoster',.74)]:
 material(nm,rough,0,nm)
study_palette=['b8553d','499fa7','395495','438465','824c8c','43745c','276280','a06435','c2372f','448587','273967','ab4d66','cda968','7b493e','327997','526c8c']
def uvcell(n,w,h):
 a=(n%w+.012)/w;b=(n//w+.009)/h
 return [(a,b+.982/h),(a+.976/w,b+.982/h),(a+.976/w,b),(a,b)]
def upright(x,y,z,w,d,h,idx,front,tilt):
 # Local X is the run of the book stand. A continuous lean keeps neighbours apart.
 def p(a,b,c):return x+a*w/2+tilt*c*h,y+b*d/2,z+c*h
 for s in [-1,1]:
  q=[p(s,-s,0),p(s,s,0),p(s,s,1),p(s,-s,1)]
  poly(q,W,'studyCovers',uvcell(idx,4,4))
  spine=idx if s==front else 16+idx%4
  poly([p(s,s,0),p(-s,s,0),p(-s,s,1),p(s,s,1)],W,'studySpines',uvcell(spine,20,1))
 poly([p(-1,-1,1),p(1,-1,1),p(1,1,1),p(-1,1,1)],choose(['d8d0be','ebe4d6','ded2b8','e8e5d4']),'book')
 for s in [-1,1]:
  poly([p(s,-s,1),p(s,s,1),p(s*.90,s,1),p(s*.90,-s,1)],study_palette[idx],'book')
 if study_rng.random()<.28:
  color=choose(['f2a56c','f5de63','66bebe','f398a1'])
  t=R(-.53,.38)
  poly([p(.03,t,.989),p(.03,t+.23,.989),p(.09,t+.23,1.039),p(.09,t,1.039)],color,'book')
  poly([p(.09,t,1.039),p(.09,t+.23,1.039),p(.03,t+.23,.989),p(.03,t,.989)],color,'book')
def flatbook(x,y,z,idx,t,angle=0,w=.19,d=.252):
 co=cos(angle);si=sin(angle)
 def q(a,b,c):return (x+w*.5*a*co-d*.5*b*si,y+w*.5*a*si+d*.5*b*co,z+c*t)
 box(x,y,z+t/2,w-.003,d-.003,t-.002,'eae2d1','book',rot=angle,omit='tlb')
 box(x,y,z+.0006,w,d,.0012,study_palette[idx],'book',rot=angle)
 box(x,y,z+t-.0006,w,d,.0012,study_palette[idx],'book',rot=angle,omit='t')
 poly([q(1,1,1),q(-1,1,1),q(-1,-1,1),q(1,-1,1)],W,'studyCovers',uvcell(idx,4,4))
 uv=uvcell(idx,20,1)
 poly([q(-1,1,0),q(-1,-1,0),q(-1,-1,1),q(-1,1,1)],W,'studySpines',[uv[i] for i in (0,3,2,1)])
 return z+t
def paper(x,y,z,idx,angle,w=.35,d=.239):
 co=cos(angle);si=sin(angle)
 def q(u,v,h):
  dx=(.5-u)*w;dy=(v-.5)*d
  return x+co*dx-si*dy,y+si*dx+co*dy,z+h
 box(x,y,z+.001,w+.005,d+.003,.002,study_palette[idx],'book',rot=angle)
 xs=[0,.04,.14,.31,.427,.48,.5,.52,.584,.73,.916,1]
 def top(u):return .008+.009*math.sin(pi*2*u)**2+.003*abs(1-2*u)
 for a,b in zip(xs,xs[1:]):
  qa,qb=top(a),top(b)
  poly([q(a,1,qa),q(b,1,qb),q(b,0,qb),q(a,0,qa)],W,'studyPaper',
       [((idx%2+.005+.99*u)*.5,(idx//2+.006+.988*v)*.5) for u,v in [(a,1),(b,1),(b,0),(a,0)]])
  for v in [0,1]:
   pts=[q(a,v,.002),q(b,v,.002),q(b,v,qb),q(a,v,qa)]
   poly(pts if v else pts[::-1],'e5decb','book')
 for u in [0,1]:
  pts=[q(u,0,.002),q(u,1,.002),q(u,1,top(u)),q(u,0,top(u))]
  poly(pts[::-1] if u else pts,'e4d7c6','book')
def flask(x,y,z):
 h=R(.122,.248);r=R(.032,.041)
 c=choose(['c83536','c2d2c6','dfdad1','343f51','8ab6bc','a1b9b4','acbfc4','e9b4a6'])
 rim=choose(['f4e8ce','343949','2d4144','5a7975'])
 pole(x,y,z+.005,r-.003,.01,rim,'metal',12)
 pole(x,y,z+h/2+.005,r,h-.01,c,'paint',14)
 tube((x,y,z+h),(x,y,z+h+.011),r,'c2c5c3','metal',14,True,r*.82)
 pole(x,y,z+h+.014,r*.84,.006,'e5e1dd','metal',14)
 pole(x,y,z+h+.032,r*.96,.03,rim,'paint',14)
 pole(x,y,z+h+.048,r*.63,.003,c,'paint',12)
 if study_rng.random()<.37:
  for a,b in [((x-r,y,z+.041),(x-r-.024,y,z+.05)),((x-r-.024,y,z+.05),(x-r-.024,y,z+h-.026)),((x-r-.024,y,z+h-.026),(x-r,y,z+h-.017))]:
   tube(a,b,.005,rim,'metal',6,True)
def biro(x,y,z,a,col):
 def p(t):return (x+t*cos(a),y+t*sin(a),z)
 tube(p(-.071),p(-.057),.0007,'b4bcc1','metal',7,True,.0044)
 tube(p(-.057),p(-.031),.0046,col,'paint',7)
 tube(p(-.031),p(.05),.0043,'e0e4dc','paint',7)
 tube(p(.05),p(.073),.0049,col,'paint',7,True)
 tube(add(p(.067),(0,0,.005)),add(p(.021),(0,0,.005)),.0013,col,'paint',5,True)
def desk(x,y,col,row):
 oak=choose(['ad7241','9e6035','9d5f35','b67340','a5693a','986033','b77a45'])
 # Stained and worn desktop with a 4 mm eased edge, not a razor-sharp slab.
 c=tint(oak,1.20)
 def ring(h,shrink):
  a=.345-shrink;b=.257-shrink;k=.008
  return [(x+u,y+v,h) for u,v in [(-a+k,-b),(a-k,-b),(a,-b+k),(a,b-k),(a-k,b),(-a+k,b),(-a,b-k),(-a,-b+k)]]
 rings=[ring(.733,.004),ring(.737,0),ring(.769,0),ring(.774,.005)]
 for lower,upper in zip(rings,rings[1:]):
  for i in range(8):
   poly([lower[i-1],lower[i],upper[i],upper[i-1]],c if lower is rings[2] else oak,'oak')
 for i in range(8):
  pts=[rings[-1][i-1],rings[-1][i],(x,y,.774)]
  poly(pts,tint(c,1.095),'studyWood',[(.5+(qx-x)/.698,.5+(qy-y)/.518) for qx,qy,_ in pts])
  poly([rings[0][i],rings[0][i-1],(x,y,.733)],oak,'oak')
 # Desk frame, cubby, cross members and dark rubber feet.
 box(x,y-.194,.637,.535,.042,.192,oak,'oak')
 box(x,y,.533,.625,.431,.031,oak,'oak')
 for sx in [-.289,.289]:
  box(x+sx,y,.642,.045,.353,.183,oak,'oak')
  box(x+sx,y,.167,.031,.391,.049,oak,'oak')
  for sy in [-.193,.193]:
   box(x+sx,y+sy,.374,.047,.047,.718,oak,'oak')
   box(x+sx,y+sy,.009,.048,.048,.018,'49403b','paint')
   tube((x+sx,y+sy,.775),(x+sx,y+sy,.776),.0053,'a79066','metal',6,True)
 box(x,y-.189,.258,.534,.033,.046,oak,'oak')
 for m in range(2):
  zz=.549
  for k in range(study_rng.randint(2,5)):
   zz=flatbook(x+(m-.5)*.234+R(-.009,.009),y+R(-.014,.055),zz,study_rng.randrange(16),R(.009,.024),R(-.032,.028),.212,.271)
 # wooden stools sit in the aisle without occupying the next desk
 px=x+R(-.08,.08);py=y+R(.397,.48)
 for dx in [-.092,.092]:
  box(px+dx,py,.431,.182,.287,.036,tint(oak,1.1),'oak')
 for sx in [-.132,.132]:
  box(px+sx,py,.395,.036,.251,.036,oak,'oak')
  for sy in [-.102,.102]:
   box(px+sx,py+sy,.19,.036,.036,.38,oak,'oak')
   pole(px+sx,py+sy,.4495,.004,.001,'736558','metal',6)
  box(px+sx,py,.157,.027,.191,.03,oak,'oak')
 for sy in [-.101,.101]:box(px,py+sy,.218,.241,.029,.036,oak,'oak')
 # Distinct study patterns: horizontal stacks or upright books, not both in the same space.
 stack=study_rng.random()<.72
 if row==4 and col in (1,2,3):stack=True
 start=-.299;stop=.054 if stack else .283
 angle=R(-.067,.055)
 if study_rng.random()<.84 or row==4:
  n=study_rng.randint(7,13) if stack else study_rng.randint(12,20)
  stop=min(stop,start+R(.282,.038*n))
  wlist=[R(.012,.045) for _ in range(n)]
  for j,weight in enumerate(wlist):
   w=(stop+.299)*weight/sum(wlist)
   idx=study_rng.randrange(16)
   h=R(.239,.303) if idx<9 else R(.213,.29)
   facing=1 if study_rng.random()<(0.72 if row>=3 else .50) else -1
   upright(x+start+w/2,y-.133+R(-.009,.012),.774,w-.0011,h*.695,h,idx,facing,angle)
   start+=w
  # thin bent steel bookends
  for side,edge in [(-1,-.299),(1,stop)]:
   u=x+edge+side*.004+max(0,angle*side*.205)*side
   box(u,y-.136,.867,.003,.14,.186,choose(['355467','516560','bcbdb8']),'metal')
   box(u,y-.136,.963,.005,.142,.006,'82918e','metal')
  if row%2==0 and col%2==0:
   for i in range(3):
    x0=x-.288+i*.093
    for side in [-1,1]:
     tube((x0,y-.014,.856+side*.045),(x0+.093,y-.014,.856-side*.045),.0036,'9da59e','metal',5)
    tube((x0+.046,y-.014,.856),(x0+.046,y-.008,.856),.006,SHADOW,'metal',6,True)
 if stack:
  z=.774
  for j in range(study_rng.randint(4,13)):
   z=flatbook(x+.213+R(-.01,.01),y-.114+R(-.006,.006),z,study_rng.randrange(16),
              R(.009,.024),R(-.082,.082),R(.181,.2),R(.219,.248))
 elif start<-.2:
  flatbook(x+.19,y-.118,.774,study_rng.randrange(16),.018,.044,.184,.231)
 a=R(-.059,.059)
 if row==4 or study_rng.random()<.78:
  paper(x-.118+R(-.012,.012),y+.121,.774,study_rng.randrange(4),a,.342,.223)
 else:
  flatbook(x-.151,y+.121,.774,study_rng.randrange(16),.015,a,.197,.225)
 biro(x+.115,y+.148,.7793,R(1.30,1.77),choose(['273549','ae3747','506585']))
 if study_rng.random()<.66:
  flask(x+.249,y+.145,.774)
 else:
  case=choose(['425c60','caa199','3d4a60','b19682'])
  box(x+.23,y+.137,.798,.075,.184,.048,case,'paint',rot=.053)
  box(x+.23,y+.137,.823,.005,.176,.002,'d5c4a7','metal',rot=.053)
  box(x+.228,y+.215,.827,.011,.031,.006,'bbb7af','metal')
 if study_rng.random()<.21:
  box(x-.320,y+.183,.777,.021,.066,.006,'f1dc9b','paint',rot=-.034)

def studyroom():
 study_rng.seed(85092)
 # A timetable beside the white roller blinds, a second chart beside the door.
 group(P+'课程表与讲台教具',y=Y,z=T)
 for x,y,face in [(25.41,0,-1),(17.406,-1.81,1)]:
  box(x,y,1.815,.027,.837,1.183,'97b4b4','metal')
  if face>0:fa.print_face(x+.016,y,1.815,.811,1.15,'notices',2,4,1)
  else:panel(x+.016*face,y,1.815,.811,1.15,(face,0,0),'studyPoster')
 for i in range(4):
  flatbook(21.04,-3.012,1.188+.019*i,i,.019,R(-.083,.083))
 flask(21.916,-3.095,1.188)
 paper(21.46,-3.063,1.188,0,.035,.428,.283)
 # Eraser and chalk dust on chalk rail
 box(22.455,-3.85,1.068,.158,.073,.031,'3c4641','paint')
 box(22.455,-3.85,1.095,.164,.078,.023,'b77745','oak')
 for row in range(6):
  group(P+'课桌与书本 %02d'%(row+1),y=Y,z=T)
  for col,dx in enumerate([-2.785,-2.074,-1.36,-.359,.361,1.362,2.076,2.79]):
   desk(21.4+dx,-1.968+row*.944+R(-.024,.024),col,row)

