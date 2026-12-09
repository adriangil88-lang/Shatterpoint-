// Internacionalización: el texto fuente está en español; EN lo traduce por frase exacta. Lo no traducido cae en español.
const EN={
'Digital · vista 3D':'Digital · 3D view','Calidad gráfica: ':'Graphics quality: ',
'Partida rápida':'Quick match','Jugar contra la IA (autoaprendizaje)':'Play vs AI (self-learning)','Tutorial jugable':'Playable tutorial','Reto diario':'Daily challenge',
'Escuadras prearmadas':'Preset squads','Continuar partida':'Resume game','Repeticiones':'Replays','Estadísticas y logros':'Stats & achievements','Ajustes':'Settings',
'Online: crear partida':'Online: host game','Online: unirse':'Online: join','Aceptar código':'Accept code','Aceptar respuesta':'Accept answer',
'Código de conexión':'Connection code','Copiar enlace de invitación':'Copy invite link','Copiar código':'Copy code','Cerrar':'Close','OK':'OK','Aviso':'Notice','Cancelar':'Cancel','Confirmar':'Confirm',
'Turno':'Turn','Activo':'Active','tú':'you','IA':'AI','Fuerza':'Force','Herido':'Wounded','Confrontaciones':'Confrontations','Esperando al rival…':'Waiting for the opponent…','Turno de la IA…':'AI is thinking…',
'Fin de la partida. Ganador: J':'Game over. Winner: P','¡Has ganado la partida!':'You won the game!','Has perdido la partida.':'You lost the game.',
'Revelar carta de Orden':'Reveal an Order card','Tomar carta de la reserva':'Take the reserve card','Activar unidad':'Activate unit','Terminar activación':'End activation',
'Movimiento':'Move','Concentración':'Focus','Combate':'Combat','Recuperación':'Recover','Ponerse a cubierto':'Take cover','Capacidad':'Ability',
'Gastar Fuerza y repetir':'Spend Force and reroll','Sí':'Yes','No':'No','Omitir efecto':'Skip effect','Cubrirse':'Take cover',
'Toca el tablero o una ficha para elegir destino/objetivo':'Tap the board or a piece to choose a destination/target',
'Elige una opción':'Choose an option','¿Usar la capacidad?':'Use the ability?','Elegir acción':'Choose an action','Elegir objetivo':'Choose a target',
'Elige una de las opciones.':'Choose one of the options.','Elegir':'Choose',
'Tu turno: revela una carta de Orden.':'Your turn: reveal an Order card.','Tu turno: revela una carta de Orden (o toma la de la reserva).':'Your turn: reveal an Order card (or take the reserve card).',
'Has revelado {0}: actívala o ponla en reserva.':'You revealed {0}: activate it or put it in reserve.',
'Activación de {0}: elige una acción ({1}/2 usadas).':'{0} is activating: choose an action ({1}/2 used).',
'Toca un punto marcado para mover a {0}.':'Tap a marked spot to move {0}.','Toca al enemigo al que quieres atacar.':'Tap the enemy you want to attack.',
'Despliega tu escuadra: toca un punto marcado.':'Deploy your squad: tap a marked spot.','Decide: {0}':'Decide: {0}','Turno del rival':'Opponent\'s turn','Turno de la IA':'AI\'s turn',
'Atacar a {0}':'Attack {0}','Cuerpo a cuerpo':'Melee','A distancia':'Ranged','Distancia':'Distance','alcances':'Reach','Dados de ataque':'Attack dice','Dados de defensa':'Defense dice','Daño actual':'Current damage',
'Ataque':'Attack','Defensa':'Defense','Tirada':'Roll','Toca para saltar':'Tap to skip',
'Sonido':'Sound','Vibración':'Haptics','Música ambiental':'Ambient music','Tamaño de texto':'Text size','Alto contraste':'High contrast','Paleta apta para daltonismo':'Colour-blind palette',
'Ahorro de batería (30 fps)':'Battery saver (30 fps)','Tamaño de las miniaturas':'Miniature size','Mapa':'Map','Clásico':'Classic','Aleatorio':'Random','Automático':'Automatic','Real (40 mm)':'Real (40 mm)','Ampliado ×1,6':'Enlarged ×1.6','Avisos automáticos':'Automatic notices','Uno por aviso (con OK)':'One per notice (with OK)','Agrupados en un solo aviso':'Grouped in one notice','Sólo en el registro':'Log only',
'Confirmar antes de atacar':'Confirm before attacking','Explicar jugadas de la IA':'Explain AI moves','Dificultad de la IA':'AI difficulty','Fácil':'Easy','Normal':'Normal','Difícil':'Hard','Idioma':'Language',
'Notificar cuando sea mi turno':'Notify me on my turn','Todo':'All','Registro':'Log','Efectos':'Effects',
'Tutorial':'Tutorial','Menú':'Menu','Siguiente':'Next','Saltar tutorial':'Skip tutorial','Entendido':'Got it',
'Partidas':'Games','Victorias':'Wins','Derrotas':'Losses','Racha diaria':'Daily streak','Logros':'Achievements','Desbloqueado':'Unlocked','Bloqueado':'Locked',
'Reportar problema':'Report a problem','Compartir resultado':'Share result','Repetir partida':'Replay game','Código de repetición':'Replay code','Importar repetición':'Import replay',
'Guardado':'Saved','No hay partida guardada.':'No saved game.','Aún no hay repeticiones.':'No replays yet.','Pega aquí un código de repetición':'Paste a replay code here',
'Emote':'Emote','Cargando…':'Loading…','Conexión perdida':'Connection lost','Es tu turno':'It\'s your turn',
'Tu escuadra 1 de 2':'Your squad 1 of 2','Tu escuadra 2 de 2':'Your squad 2 of 2','Aleatoria':'Random',
};
let lang='es';try{lang=localStorage.getItem('sp_lang')||((navigator.language||'es').toLowerCase().startsWith('en')?'en':'es');}catch(e){}
export const getLang=()=>lang;
export function setLang(l){lang=l;try{localStorage.setItem('sp_lang',l);}catch(e){}document.documentElement.lang=l;}
// T('frase en español', arg0, arg1…): traduce y sustituye {0},{1}
export function T(s,...a){let r=lang==='en'&&EN[s]!==undefined?EN[s]:s;return r.replace(/\{(\d)\}/g,(_,i)=>a[+i]===undefined?'':a[+i]);}
// Traduce todos los nodos con data-i18n
export function applyI18n(root=document){root.querySelectorAll('[data-i18n]').forEach(e=>{e.textContent=T(e.dataset.i18n);});root.querySelectorAll('[data-i18n-ph]').forEach(e=>{e.placeholder=T(e.dataset.i18nPh);});}
document.documentElement.lang=lang;
