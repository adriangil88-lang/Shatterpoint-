#!/bin/bash
# Prueba de humo automática: sintaxis de la UI, batería de tests del motor y partidas IA vs IA con auditoría de reglas.
cd /home/claude/work || exit 1
for f in ui/main.js ui/sw.js ui/extras.js ui/settings.js ui/fx.js ui/scene.js; do node --check $f || { echo "SINTAXIS: $f"; exit 1; }; done
diff -rq engine ui/engine >/dev/null || { echo "engine y ui/engine difieren (cp -r engine/. ui/engine/)"; exit 1; }
bad=0; for t in tools/test_*.mjs; do out=$(timeout 180 node $t 2>&1 | tail -3); echo "$out" | grep -qE "ok [1-9][0-9]* fallos|^FALLO|fallos: [1-9]|divergencias [1-9]" && { echo "FALLO en $t"; bad=1; }; done
timeout 900 node tools/audit_selfplay.mjs all 5 10 ${1:-11} 2>&1 | grep -E "violaciones:|excepciones" 
exit $bad
