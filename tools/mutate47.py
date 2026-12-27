#!/usr/bin/env python3
# Mutación del ORÁCULO 43 (Resguardo/Hunker). Uso: MUT_N=20 MUT_SEED=83 python3 mutate47.py [M1 ...]  (NUNCA a la vez que otra auditoría)
import os,sys,json,subprocess,shutil
U='/home/claude/work/ui/';B='/tmp/bak47/'
MAPS='0,1,2,3,4,5,6,7,8,9,10,11,12'
POOL=open('/home/claude/work/tools/ko_clean_pool.txt').read()
FX={'KOPOOL':POOL,'KOADV_A':'Vendetta,Nothing to Lose,Ruthless,Bulwark,Hidden Cache,Strong with the Force','KOADV_S':'Unexpected Attack,Convincing Cover,Driven,Superior Equipment,Down But Not Out,Imposing,Vendetta,Strong with the Force'}
AD='engine/advantage.js';C='engine/cond.js';AT='engine/attack.js'
M=[
 ('M1 Unexpected Attack 2->1 dado',AD,"part('cond_dice',{sides:['atk'],dice:2,cond:{tgt_card_in_deck:true}})","part('cond_dice',{sides:['atk'],dice:1,cond:{tgt_card_in_deck:true}})",'a-dados-atq',FX),
 ('M2 Vendetta 3->2 dados',AD,"dice:3,cond:{tgt_veteran:true}","dice:2,cond:{tgt_veteran:true}",'a-dados-atq',FX),
 ('M3 Imposing +1 también a distancia',AD,"dice:1,attack_kind:'melee'})]","dice:1})]",'a-dados-atq',FX),
 ('M4 Vendetta PERICIA->FALLO sin condicion de Veterano',AT,"&&!D.vet&&Object.values(g.players[attacker.owner===0?1:0]","&&Object.values(g.players[attacker.owner===0?1:0]",'v-sin-condicion',FX),
 ('M5 Strong with the Force +2',AD,"force.max+=1;g.players[p].force.cur+=1","force.max+=2;g.players[p].force.cur+=2",'f-fuerza-max',FX),
 ('M6 Superior Equipment sin cara extra',AD,"part('cond_atk_face',{face:'XP'}),","",'a-dados-atq',FX),
 ('M7 Convincing Cover ignora la reserva',"engine/actions.js","return P.deck.some(c=>c.unit===U.id)||!!(P.reserve&&P.reserve.unit===U.id);}","return false;}",'c-cover-sobra',FX),
 ('M8 Unexpected Attack ignora la reserva',C,"if((P.revealed&&P.revealed.unit===V)||P.discard.some(c=>c.unit===V)||P.removed.some(c=>c.unit===V))return false;","if(!P.deck.some(c=>c.unit===V))return false;",'a-dados-atq',FX),
 ('M9 Bulwark +1 sólo al atacar (no defensa)',AD,"part('cond_dice',{sides:['atk','def'],dice:1,cond:{char_contesting:true}})","part('cond_dice',{sides:['atk'],dice:1,cond:{char_contesting:true}})",'d-dados-def',FX),
 ('M10 disparadores evaluados tras el daño de Nothing to Lose',AT,"trigA+condDice(g,attacker.owner,A,attacker.char,'atk',attacker.hadFocus,kind,defender.char,'pasivas')","condDice(g,attacker.owner,A,attacker.char,'atk',attacker.hadFocus,kind,defender.char)",'a-dados-atq',FX),
]
only=sys.argv[1:];N=os.environ.get('MUT_N','20');S=os.environ.get('MUT_SEED','83')
for f in {m[1] for m in M}:
    if not os.path.exists(B+f):
        os.makedirs(os.path.dirname(B+f),exist_ok=True);shutil.copy(U+f,B+f)
import re
D='ui/data/game_data.json'
for name,f,old,new,key,*xe in M:
    if only and name.split()[0] not in only:continue
    s=open(B+f).read()
    if s.count(old)<1:print(name,'-> NO APLICA (',s.count(old),')');continue
    open(U+f,'w').write(s.replace(old,new))
    try:
        subprocess.run(['node','audit_selfplay.mjs','ko','0',N,S],cwd='/home/claude/work/tools',capture_output=True,timeout=1700,env=dict(os.environ,**(xe[0] if xe else {})))
        J=json.load(open('/home/claude/work/data/audit_selfplay_ko.json'));v=J.get('oraculo47',{}).get('V',{})
        hit=[k for k in v if k.startswith(key)]
        print(name,'->','DETECTADA por '+','.join(hit) if hit else 'NO DETECTADA (V47 %s)'%list(v),flush=True)
    except Exception as e:print(name,'-> error',e,flush=True)
    finally:shutil.copy(B+f,U+f)
