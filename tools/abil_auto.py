import json,re,collections
ab=json.load(open('data/abilities_index.json'))
MV={'DASH':'run','ADVANCE':'advance','ADVANCE?':'advance','JUMP':'jump','CLIMB':'climb','REPOSITION':'reposition'}
out=[]
for i,a in enumerate(ab):
    t=a['text'];e={'id':i,'unit':a['unit'],'name':a['name'],'kind':a['kind'],'force':a['force'],'text':t,'impl':None}
    m=re.match(r'Each character in this Unit may \[([A-Z?]+)\]\.(.*)$',t)
    if m and m.group(1) in MV:
        rest=m.group(2).strip();then=[];unk=rest
        d={'type':'move_all','move':MV[m.group(1)]}
        if 'may use this ability two times' in rest:d['times']=2;unk=unk.replace('This Unit may use this ability two times during its activation instead of the normal one.','').strip()
        if re.search(r'If any characters \[DASH\], this Unit immediately makes a focus action',rest):then.append({'type':'focus_action','if':'moved'});unk=re.sub(r'If any characters \[DASH\], this Unit immediately makes a focus action\.','',unk).strip()
        if re.search(r'If any characters \[DASH\], this Unit gains \[FOCUS\]',rest):then.append({'type':'gain_focus','if':'moved'});unk=re.sub(r'If any characters \[DASH\], this Unit gains \[FOCUS\]\.','',unk).strip()
        if unk=='' or unk=='.':
            d['then']=then;e['impl']=d;e['status']='auto'
        else:
            d['then']=then;e['impl']=d;e['status']='partial';e['unparsed']=unk
    else:
        m=re.match(r'^(?:Characters in this Unit|This Unit) (?:have|has) ((?:Sharpshooter|Protection|Steadfast|Immunity|Impact|Scale|Cover)(?: ?\[[^\]]+\])?(?:(?:,| and|, and) (?:Sharpshooter|Protection|Steadfast|Immunity|Impact|Scale|Cover)(?: ?\[[^\]]+\])?)*)\.?\s*(.*)$',t)
        if m:
            ks=[]
            for km in re.finditer(r'(Sharpshooter|Protection|Steadfast|Immunity|Impact|Scale|Cover)(?: ?\[([^\]]+)\])?',m.group(1)):ks.append({'k':km.group(1),'arg':km.group(2)})
            e['impl']={'type':'static_keywords','keywords':ks};e['status']='auto' if not m.group(2) else 'partial'
            if m.group(2):e['unparsed']=m.group(2)
        else:e['status']='todo'
    out.append(e)
json.dump(out,open('data/abilities_impl.json','w'),indent=1,ensure_ascii=False)
c=collections.Counter(x['status'] for x in out);print(c)
