# DSL de capacidades (data/abilities_impl.json)
Entrada: {id,unit,name,kind(A/R/I/T/U),force,text,status(auto|partial|todo),impl,unparsed?}
impl.type:
- static_keywords {keywords:[{k,arg}]}  (Sharpshooter, Protection, Steadfast, Immunity, Impact, Scale, Cover)
- move_all {move:run|advance|jump|climb|reposition, times?, then:[{type:focus_action|gain_focus,if:'moved'}]}   (Activas)
- triggered {trigger:start_activation|end_activation|end_setup|after_reveal|after_move_action, ops:[...]}  (Tácticas/otras)
  ops: move{who,move,toward}, heal_or_cond{who,dmg}, remove_condition, remove_all_dmg_cond, gain_focus, refresh_force{n,per}, damage{who,n,strip_focus}, choose{what}
  selector 'who/what': {scope:self|chosen|filter, all, rel:allied|enemy|other, range, los, role[], tags[], unit/char}
- reactive {event:after_attack_resolved, as:defender, attack:melee|ranged, cond:{attack_roll_has:BLOCK}, ops:[damage{who:attacker_unit,n}]}   (Riposte/Deflect)
- attack_modifier {kind:add_dice, dice, cond:{attack:any|melee|ranged,target_role}}
Pipeline: python3 tools/abil_auto.py && python3 tools/abil_parse.py
