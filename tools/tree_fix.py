# Reescribe árboles de combate EXACTOS (leídos de la imagen ampliada) en data/stances.json y data/stances_norm.json.
# nodes: id -> [col,fila,"TOKEN+TOKEN"]; start: ids naranjas; edges: pares dirigidos (izq->der); las verticales (misma columna) se añaden en ambos sentidos.
# Tokens: D<n> daño; DISPLACE; DASH; ADVANCE; CLIMB; JUMP; REPOSITION; HEAL; ACTIVE; STRAIN; DISARM; EXPOSE; PIN
import json,sys
def fix(key,start,nodes,edges):
    E=[]
    for a,b in edges:
        E.append([a,b,'=']);
        if nodes[a][0]==nodes[b][0]:E.append([b,a,'='])
    t={"start":start,"nodes":nodes,"edges":E,"exact":True}
    for P in ('data/stances.json','data/stances_norm.json'):
        D=json.load(open(P));D[key]['tree']=t;json.dump(D,open(P,'w'),ensure_ascii=False,indent=0)
    print('OK',key,len(nodes),'nodos',len(E),'aristas')
