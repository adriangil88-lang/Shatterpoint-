import json,re,collections
ab=json.load(open('data/abilities_impl.json'))
MV={'DASH':'run','ADVANCE':'advance','ADVANCE?':'advance','JUMP':'jump','CLIMB':'climb','REPOSITION':'reposition'}
TRIG=[(r"^At the start of this Unit's activation,\s*",'start_activation'),(r"^At the end of this Unit's activation,\s*",'end_activation'),
 (r"^At the end of Setup,\s*",'end_setup'),(r"^After you reveal an Order Card,\s*",'after_reveal'),(r"^After this Unit makes a move action,\s*",'after_move_action')]
def sel(s):
    """Parsea un selector: 'this Unit','each character in this Unit','one character in the chosen Unit','an allied Mandalorian Supporting Unit within [RANGE]4' ..."""
    s=s.strip().rstrip('.')
    d={'raw':s}
    d['all']=bool(re.match(r'(each|all)\b',s,re.I))
    if re.search(r'\bthis Unit\b',s):d['scope']='self'
    elif re.search(r'\bthe chosen\b',s):d['scope']='chosen'
    else:d['scope']='filter'
    d['rel']='enemy' if 'enemy' in s else ('allied' if 'allied' in s else ('other' if 'another' in s else None))
    d['unit']='Unit' in s;d['char']='character' in s and 'Unit' not in s.split('character')[0][-6:]
    m=re.search(r'within \[RANGE\](\d)',s);d['range']=int(m.group(1)) if m else None
    d['los']='in LOS' in s
    d['role']=[r for r in ('Primary','Secondary','Supporting') if r in s]
    tags=re.findall(r'\b([A-Z][A-Za-z\-\']+(?: [A-Z][A-Za-z\-\']+)*)\b(?= (?:Unit|character|Supporting|Primary|Secondary))',s)
    d['tags']=[t for t in tags if t not in ('Unit','Primary','Secondary','Supporting','LOS')]
    return d
def effect(sn):
    """Una oración de efecto → lista de ops o None."""
    t=sn.strip().rstrip('.')
    m=re.match(r'^(?:Then,? )?(.+?) may \[([A-Z?]+)\](?: Toward (.+))?(?: and may gain \[(FOCUS)\])?$',t)
    if m and m.group(2) in MV:return [{'op':'move','who':sel(m.group(1)),'move':MV[m.group(2)],'toward':m.group(3)}]
    m=re.match(r'^(?:Then,? )?(.+?) may remove \[DAMAGE\](\d) or one condition from itself$',t)
    if m:return [{'op':'heal_or_cond','who':sel(m.group(1)),'dmg':int(m.group(2))}]
    m=re.match(r'^(?:Then,? )?(.+?) may remove one condition from itself$',t)
    if m:return [{'op':'remove_condition','who':sel(m.group(1)),'optional':True}]
    m=re.match(r'^(?:Then,? )?(.+?) (?:removes|may remove) all \[DAMAGE\] and conditions from itself$',t)
    if m:return [{'op':'remove_all_dmg_cond','who':sel(m.group(1))}]
    m=re.match(r'^(.+?) gains? \[FOCUS\]$',t)
    if m:return [{'op':'gain_focus','who':sel(m.group(1))}]
    m=re.match(r'^refresh \[FORCE\](\d)(?: for each (.+))?$',t)
    if m:return [{'op':'refresh_force','n':int(m.group(1)),'per':m.group(2)}]
    m=re.match(r'^(.+?) suffers? \[DAMAGE\](\d)(?: and removes all its \[FOCUS\])?$',t)
    if m:return [{'op':'damage','who':sel(m.group(1)),'n':int(m.group(2)),'strip_focus':'removes all its' in t}]
    return None
def split_sentences(t):
    t=re.sub(r'\s+',' ',t);return [x.strip() for x in re.split(r'(?<=\.)\s+(?=[A-Z])',t) if x.strip()]

def family(e):
    t=re.sub(r'\s+',' ',e['text']);
    # Riposte/Deflect: tras ataque dirigido a esta unidad, si la tirada de ataque tuvo Bloqueos, el atacante sufre N daño
    m=re.match(r'^After a \[(MELEE|RANGED)\??\] attack targeting a character in this Unit is resolved, this Unit may use this ability\. If the attack roll contained one or more \[BLOCK\??\] results, the attacking Unit suffers (\[DAMAGE\](?:\[DAMAGE\])*|\[DAMAGE\]\d)\.?$',t)
    if m:
        n=m.group(2).count('[DAMAGE]') if m.group(2).count('[DAMAGE]')>1 else int(re.search(r'\](\d)',m.group(2)).group(1))
        return {'type':'reactive','event':'after_attack_resolved','as':'defender','attack':m.group(1).lower() if m.group(1)=='RANGED' else 'melee','cond':{'attack_roll_has':'BLOCK'},'ops':[{'op':'damage','who':'attacker_unit','n':n}]},[]
    # Dados añadidos al ataque (innatas y reactivas)
    m=re.match(r'^When a character in this Unit makes an? (?:\[(MELEE|RANGED)\??\] )?attack(?: as (?:part of )?a combat action)? targeting an enemy (Primary|Secondary|Supporting) (?:character|Unit)(?:, (?:it )?adds?| and ?|,)? ?(?:this Unit may use this ability\. )?(?:Add|add|adds) (\d) (?:attack )?dice to the attack roll\.?$',t)
    if m:return {'type':'attack_modifier','kind':'add_dice','dice':int(m.group(3)),'cond':{'attack':(m.group(1) or 'any').lower(),'target_role':m.group(2)}},[]
    m=re.match(r'^When a character in this Unit makes an attack targeting an? (Primary|Secondary|Supporting) character, (?:this Unit may use this ability\. )?[Aa]dd (\d) dice to the attack roll\.?$',t)
    if m:return {'type':'attack_modifier','kind':'add_dice','dice':int(m.group(2)),'cond':{'attack':'any','target_role':m.group(1)}},[]
    return None,None

stat=collections.Counter()
for e in ab:
    if e['status']!='todo':continue
    r0,_=family(e)
    if r0:e['impl']=r0;e['status']='auto';stat['auto']+=1;continue
    t=e['text'];trig=None
    for rx,name in TRIG:
        m=re.match(rx,t)
        if m:trig=name;t=t[m.end():];break
    if not trig:continue
    sents=split_sentences(t);ops=[];un=[]
    for s in sents:
        # 'Choose X.' → elección
        m=re.match(r'^(?:You may )?[Cc]hoose (.+?)\.?$',s)
        if m:ops.append({'op':'choose','what':sel(m.group(1))});continue
        r=effect(s)
        if r:ops+=r
        else:un.append(s)
    e['impl']={'type':'triggered','trigger':trig,'ops':ops};e['status']='auto' if not un else 'partial';
    if un:e['unparsed']=' '.join(un)
    stat[e['status']]+=1
json.dump(ab,open('data/abilities_impl.json','w'),indent=1,ensure_ascii=False)
print(stat,collections.Counter(x['status'] for x in ab))
