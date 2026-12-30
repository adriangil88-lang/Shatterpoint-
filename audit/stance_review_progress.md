# Auditoría 175b — revisión visual de Posturas contra las imágenes del mod (audit/stancecards/*__stA/B.png)
Reglas: DOC50 (audit/doc50_keys.json, 37 posturas) manda sobre la imagen del mod (más antigua) → no se revisan contra la imagen.
Herramientas: tools/stance_sheets.py [offset] (hojas /tmp/hsNN.png, excluye DOC50), tools/stance_verify.py (nodos/aristas), tools/stance_img.py.
- Árboles (nodos+aristas): 171/184 coinciden automáticamente; los 13 restantes revisados a ojo: todos coinciden salvo Baylan Skoll|B (la imagen del mod es la carta de Lord Maul «Dark Rage»: error del mod; no verificable) y 3 DOC50 (Snowtrooper Lt, Naboo, RC Commandos: la imagen del mod es la versión antigua; manda DOC50).
- Iconos de nodos: 65 nodos dudosos/únicos revisados a ojo: todos coinciden (salvo los DOC50 anteriores).
- Cabecera/tablas revisadas hasta ahora (orden alfabético de clave, 20 primeras + hs00..hs05 de la lista sin DOC50): sin fallos.
- FALLO REAL (corregido): defensa a distancia (`ranged_def`) de posturas sin ataque a distancia: Asajj A/B=5, Barriss A=4, Fifth Brother A=5, General Obi-Wan B=5, Luminara A=5, Third Sister A=5 (el motor usaba la defensa CaC).
- FALLO REAL (corregido): Echo and Tech|A defensa CaC 5→4 (carta: azul izq 5 / der 4).
- FALLO REAL (corregido): General Solo|A defensa CaC 6→5 (carta 5|5).
- FALLO REAL (corregido): Hera Syndulla Spectre-2|B defensa a distancia 6→4 (carta 4|5).
- FALLO REAL (corregido): Moff Gideon|B ataque a distancia 6→7 (carta 7).
- FALLO REAL (corregido): Rebel Commandos|A defensa a distancia 6→5 (carta 5|4).
