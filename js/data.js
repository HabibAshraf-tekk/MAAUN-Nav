/* Campus data: places, paths and buildings. Edit this file to change the map.
   Coordinates are pixels on the reference satellite screenshot (see README). */
const D=Math.PI/180,M=.2,Y0=525,CX=117,CY=103; // M = metres per image pixel (calibrate with a measured walk)
// id:[name, x, y, selectable]  (selectable 1 = a place users can choose, 0 = a junction)
const N={
gate:['Main Gate',500,1385,1],comp:['School of Computing',140,800,1],sms:['School of Social and Management Sciences',285,790,1],
health:['School of Health Sciences',40,1045,1],nurs:['School of Nursing',235,1058,1],lib:['Library',495,790,1],law:['School of Law',595,722,1],
pg:['School of Post Graduate',735,782,1],deanery:['Deanery and Clinic',405,855,1],senate:['Senate Building',365,1025,1],
elib:['E-Library',672,880,1],twin:['Twin Theatre',985,785,1],sports:['Sports Centre',955,950,1],pres:['Presidential Building',465,1075,1],
cafe:['Cafeteria',690,1310,1],huts:['Huts',700,1185,1],park:['Parking Lot',735,1040,1],sec:['Security Outpost',440,1205,1],gen:['Generator House',370,1265,1],
sB:['the junction',512,1300,0],sC:['the junction',525,1195,0],jn:['the nursing road junction',540,1125,0],
sD:['the junction',552,1050,0],rb:['the roundabout',572,958,0],sE:['the junction',578,860,0],jl:['the library junction',582,790,0],
w1:['the junction',440,960,0],w2:['the junction',280,950,0],w3:['the junction',140,935,0],
n3:['the junction',430,1115,0],sj:['the junction',360,1112,0],n2:['the junction',232,1110,0],n1:['the junction',115,1105,0],
e1:['the plaza',830,880,0],pe:['the junction',655,930,0],pk1:['the junction',650,998,0]};
// paths (two-way): pairs of node ids
const E=[['gate','sB'],['sB','sC'],['sC','jn'],['jn','sD'],['sD','rb'],['rb','sE'],['sE','jl'],['jl','law'],['sB','cafe'],
['jn','pres'],['jl','lib'],['jl','pg'],['rb','w1'],['w1','w2'],['w2','w3'],['w3','comp'],['w2','sms'],['w1','deanery'],['health','n1'],
['jn','n3'],['n3','sj'],['sj','n2'],['n2','n1'],['n2','nurs'],['sj','senate'],['rb','pe'],['pe','e1'],['pe','elib'],['e1','twin'],['e1','sports'],
['rb','pk1'],['pk1','park'],['sB','gen'],['sC','sec'],['sC','huts']];
const LM=[['rb','Roundabout']]; // landmark labels (not selectable)
const R=(cx,cy,w,h)=>({x0:(cx-w/2)*M,x1:(cx+w/2)*M,y0:(cy-h/2-Y0)*M,y1:(cy+h/2-Y0)*M});
// buildings: id, label, centre x, centre y, width, depth (px), height (m), colour hue
const B=[['comp','Computing',140,795,125,125,12,215],['sms','Social &amp; Mgmt Sciences',285,785,140,95,11,215],['health','Health Sciences',40,1045,115,100,10,215],
['nurs','Nursing',235,1055,135,100,10,215],['lib','Library',495,790,105,50,12,170],['law','Law',595,722,90,70,11,215],['pg','Post Graduate',735,782,150,70,13,215],
['deanery','Deanery &amp; Clinic',405,855,70,120,12,40],['senate','Senate',365,1025,55,105,13,40],['elib','E-Library',672,880,75,45,7,170],
['twin','Twin Theatre',985,785,250,80,16,265],['sports','Sports Centre',955,950,170,115,9,25],['pres','Presidential',465,1075,140,64,14,40],
['cafe','Cafeteria',690,1310,150,62,7,10],['huts','Huts',700,1185,110,80,4,28],['sec','Security',440,1205,34,28,4,0],['gen','Generator',370,1265,65,55,5,220]].map(([id,l,x,y,w,h,z,hue])=>({id,l,z,hue:({40:34,25:16,10:352,265:252,215:214}[hue]||hue),...R(x,y,w,h)}));
const F=[['park','Parking Lot',735,1040,190,130,'pave']].map(([id,l,x,y,w,h,c])=>({id,l,c,...R(x,y,w,h)})); // flat areas
const AC={},A=k=>AC[k]||(AC[k]=[N[k][1]*M,(N[k][2]-Y0)*M]),BZ={},HB={gate:140,park:200};B.forEach(b=>{BZ[b.id]=b.z;HB[b.id]=b.hue});
const dist=(a,b)=>Math.hypot(...A(a).map((v,i)=>v-A(b)[i]));
