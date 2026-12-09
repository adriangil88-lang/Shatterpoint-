# Datos de escuadra leídos de los reversos de las cartas de Perfil (lectura OCR + verificación visual de las 132 cartas con banner).
# Épocas: R=Fall of the Jedi (Guerras clon, icono República), I=Reign of the Empire (icono Imperio), B=Age of Rebellion (Guerra civil galáctica, icono Alianza Rebelde), N=New Republic (icono estrellas)
import json
d=json.load(open('data/game_units.json'));ks=list(d)
txt={ # índice: 'NUM+SP|PC'
0:'4PC',1:'4PC',2:'3PC',3:'4PC',4:'8SP',5:'8SP',6:'5PC',7:'3PC',8:'8SP',9:'5PC',10:'3PC',11:'4PC',12:'4PC',13:'8SP',14:'5PC',15:'4PC',16:'4PC',17:'3PC',18:'3PC',19:'4PC',20:'4PC',21:'4PC',22:'9SP',23:'9SP',24:'4PC',25:'4PC',26:'4PC',27:'4PC',28:'7SP',29:'4PC',30:'4PC',31:'8SP',32:'8SP',33:'7SP',34:'4PC',35:'4PC',
36:'5PC',37:'3PC',38:'8SP',39:'4PC',40:'5PC',41:'7SP',42:'7SP',43:'4PC',44:'4PC',45:'5PC',46:'4PC',47:'4PC',48:'9SP',49:'4PC',50:'4PC',51:'4PC',52:'3PC',53:'4PC',54:'4PC',55:'4PC',56:'4PC',57:'4PC',58:'4PC',59:'7SP',60:'8SP',61:'8SP',62:'8SP',63:'7SP',64:'4PC',65:'7SP',66:'8SP',67:'3PC',68:'3PC',69:'5PC',70:'8SP',
72:'7SP',73:'5PC',74:'5PC',75:'4PC',76:'3PC',77:'4PC',78:'7SP',79:'8SP',80:'8SP',81:'8SP',82:'7SP',83:'8SP',84:'5PC',85:'8SP',86:'5PC',87:'5PC',88:'8SP',89:'4PC',90:'3PC',91:'8SP',92:'7SP',93:'5PC',94:'8SP',95:'8SP',96:'3PC',97:'3PC',98:'4PC',99:'8SP',100:'8SP',101:'4PC',102:'5PC',103:'4PC',104:'3PC',105:'4PC',106:'4PC',107:'3PC',
108:'4PC',109:'5PC',110:'8SP',111:'8SP',114:'4PC',115:'4PC',116:'4PC',117:'3PC',118:'4PC',119:'4PC',120:'4PC',122:'4PC',123:'4PC',124:'4PC',125:'3PC',126:'3PC',127:'4PC',128:'9SP',129:'8SP',130:'4PC',131:'4PC',132:'4PC',133:'3PC',134:'4PC',135:'4PC'}
era={}
for i in range(136):era[i]='B'  # por defecto se asigna abajo; se sobrescribe todo explícitamente
R_=[0,1,2,5,6,7,8,9,10,11,12,13,15,24,25,26,30,33,35,36,37,40,56,58,59,60,61,77,79,80,81,82,83,84,87,89,95,97,98,100,101,102,103,104,106,111,116,117,118,120]
B_=[3,4,14,16,17,18,20,21,27,28,29,32,42,46,47,52,53,54,62,63,64,65,69,70,74,75,76,78,85,86,88,90,91,92,93,94,96,107,108,110,114,119,124,125,126,127,132,133,135]
I_=[38,50,51]
N_=[34,109,122,128]
RB_=[19,41,55,57,66,68,72,105,130,131]
IB_=[23,44,45,48,115,123]
RI_=[31,49,134]
BN_=[39,43,67,73,99,129]
RN_=[22]
M={'R':R_,'B':B_,'I':I_,'N':N_,'RB':RB_,'IB':IB_,'RI':RI_,'BN':BN_,'RN':RN_}
NAME={'R':'Fall of the Jedi','I':'Reign of the Empire','B':'Age of Rebellion','N':'New Republic'}
era={}
for code,lst in M.items():
    for i in lst:
        assert i not in era,(i,ks[i]);era[i]=[NAME[c] for c in code]
missing=[i for i in range(136) if i not in era]
print('sin época (esperado: 71,112,113,121):',missing)
out={}
for i,k in enumerate(ks):
    if i in txt:
        t=txt[i];n=int(t[:-2]);u=t[-2:]
        out[k]={'points':n,'kind':'PE' if u=='SP' else 'CP','eras':era[i],'source':'card_back'}
    else:
        out[k]={'points':None,'kind':None,'eras':None,'source':None}
# datos externos conocidos (no vienen en el mod): Delta Squad = Clone Wars; Fixer 4 PC Secundaria; Sev y Scorch 5 PC apoyo
F=['Fall of the Jedi'];W='web:shatterpointdb.com'
def ov(name,pts,kind,eras):out[name].update(points=pts,kind=kind,eras=eras,source=W)
# reversos erróneos/compartidos en el mod -> datos de shatterpointdb (Clone Wars=Fall of the Jedi, Galactic Civil War=Age of Rebellion)
ov('Jedi Master Kit Fisto',8,'PE',F)
ov('Baylan Skoll',7,'PE',['New Republic'])
ov('CT-3714 Clone Commander Fil',3,'CP',F)
ov("Fil's Clones",3,'CP',F)
ov('Riff Tamson',8,'PE',F)
ov('Padawan Learners',3,'CP',F)
ov('HK-87 Assassin Droids',3,'CP',['Fall of the Jedi','New Republic','Age of Rebellion','Reign of the Empire'])
ov('RC-1138 "Boss"',9,'PE',F)
ov('RC-1140 "Fixer"',4,'CP',F)
ov('"Sev" and "Scorch"',5,'CP',F)
ov('Darth Vader, Fallen Master',5,'CP',['Reign of the Empire','Age of Rebellion'])
out['Nahdar Vebb, Jedi Knight'].update(points=5,kind='CP',eras=F,source='card_back(imagen intercambiada en el mod)')
json.dump(out,open('data/unit_squad.json','w'),ensure_ascii=False,indent=1)
import collections
roles=json.load(open('data/unit_roles.json'))
c=collections.Counter()
for k,v in out.items():
    if v['kind']:c[(v['kind'],roles.get(k,{}).get('role'))]+=1
print(c)
print(collections.Counter(tuple(v['eras']) for v in out.values() if v['eras']))
