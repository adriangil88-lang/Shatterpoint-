# Registro de correcciones de datos (con fuente)
- 2026-12-09 · Ewok Trappers · aguante 7 → 8 · fuente: AMG DOC50 v1.4 / Tabletop Admiral (auditoría a tres bandas). ui/data/game_data.json.
- 2026-12-09 · IA · vector de características 86 → 118 (bloque de identidad + coordenadas con signo) · fuente: auditoría de decisiones indistinguibles (tools/audit_selfplay.mjs).
- 2026-12-29 · B1 Battle Droids · añadida la habilidad reactiva «Countless» (faltaba; id 9485; mismo mecanismo que «Lasan Honor Guard» de Zeb con 1 Lesión) · fuente: AMG DOC50 v1.4 (19/05/2026), página 1. ui/data/game_data.json.
- 2026-12-29 · Lobot, Computer Liaison Officer · texto de «Lockdown»: «remove or replace» (el motor ya impedía ambas cosas) · fuente: AMG DOC50 v1.3 (25/09/2025). ui/data/game_data.json.
- 2026-12-30 · Director Krennic · «We Stand Here Amidst My Achievement»: «When another allied Primary or Secondary character Wounds…» (+impl other:true; engine/attack.js allyWoundsReact) · fuente: carta impresa. ui/data/game_data.json.
- 2026-12-30 · Paz Vizsla · «I'll Cover the Rear»: reactiva sin puerta de Postura; la Postura Heavy Firepower sólo para el efecto (impl effect_stance_name) · fuente: carta impresa.
- 2026-12-30 · RC-1140 «Fixer» · «each allied Delta Squad Unit» (texto) · fuente: carta impresa.

## Auditoría 176
Corregido en game_data.json (ver oráculo 176): ranged_def de 7 Posturas CaC; Echo and Tech|A melee.def 4; General Solo|A melee.def 5; Hera Syndulla Spectre-2|B ranged.def 4; Moff Gideon|B ranged.atk 7; Rebel Commandos|A ranged.def 5.
- 2026-12-30 aud178: sin cambios de datos; verificación externa shatterpointdb (audit/shatterpointdb_units.json, unit_eras.json).
- 2026-12-30 aud179: sin cambios de datos; audit/shatterpointdb_tags.json.
- 2026-12-30 aud180: Ewok Trappers stamina 7->8 (DOC50 v1.4).
