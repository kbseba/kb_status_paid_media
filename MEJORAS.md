# Hub Paid Media: puntos de mejora del prototipo

Revisión de `diseno/` (Main, Gantt, MediaPlan, Equipo) y de `skill/migrar-hub-paid-media/SKILL.md`, 17/12/2026.
Números verificados recalculando los datos que trae cada página.

## 1. Errores de lógica

1. **El estado del área nunca puede quedar 4 de 4.** "Horas vs objetivo" está OK entre 95% y 105% de 890,4 hs, y "Capacidad ociosa" = 1 − horas/890,4 está OK entre 8% y 12%, o sea, con horas entre 88% y 92% del objetivo. Los dos indicadores se excluyen: noviembre da 850,5 hs = 95,5% (horas OK) y ociosa 4,5% (fuera de rango). Hay que definir un solo indicador de horas o cambiar los rangos. *(Equipo.dc.html, `chipFor(rh)` + `idle`)*
2. **Fecha de envío tarde comparada solo por día.** `parseInt('16/12') > 10` ignora el mes: un reporte mandado el 30/11 figuraría tarde. Guardar fecha ISO y comparar fechas completas. *(Gantt, `isLate`)*
3. **"Hoy" fijo.** `today: 16` y `today: 30` están escritos a mano; tiene que salir de la fecha actual en zona Buenos Aires.
4. **Calendario de 31 columnas siempre**, también en noviembre (30 días) y febrero.
5. **Dedicación vs objetivo.** 6 personas × 168 hs × dedicación 1 = 1.008 hs, pero el objetivo es 890,4 (5,3 FTE). Las barras por persona y el objetivo del área no cierran entre sí; las dedicaciones por defecto deberían sumar 5,3 o el objetivo salir de la suma de dedicaciones.
6. **Carga contada dos veces.** Si la misma persona tiene estrategia e implementación de una cuenta (Santi en Rey Ferretero, Tienda Mi Pañal, Riera Golf), `load()` y `tiersText()` suman la cuenta dos veces, y la etiqueta dice "N cuentas" cuando en realidad es carga ponderada.
7. **Clima sin fecha ni período.** El historial se acumula para siempre y sin fecha; la skill pide (fecha, persona, personal, laboral). El promedio debería ser del mes o de los últimos 30 días.
8. **Cualquiera registra el clima de cualquiera.** Las 6 tarjetas tienen botones. En el sitio real cada persona solo puede registrar el suyo (login Google).

## 2. Datos inconsistentes entre páginas

| Dato | Main | Gantt | Media Plan | Equipo |
|---|---|---|---|---|
| Cantidad de cuentas | "17 cuentas" (KB Status) | 19 | "15 / 20" | 20 |
| Famusic (dado de baja) | — | ya no está | sigue (fila y totales) | sigue (cuentas, horas de Santi y Caro, tabla de estado) |

- Media Plan: los totales de inversión y facturación incluyen a Famusic (Meta $1,25 M, Google $1,03 M, facturación $57 M). Sin Famusic queda 14 / 19.
- Media Plan: la alerta dice "a Famusic le falta el analista", pero la fila tiene a Santi.
- Equipo: la alerta dice Caro 10,5 de implementación; sin Famusic da 10.
- La lista de cuentas está copiada en tres lugares (`ACC`, `DATA.accounts`, `ROWS`) y ya se desincronizó. Tiene que haber una sola fuente: la pestaña Cuentas de la planilla.
- Resúmenes del Hub escritos a mano ("2 atrasados", "850 / 890", "4 sin cargar"): deben calcularse.
- Media Plan fijo en noviembre, sin selector; hoy correspondería ver diciembre y el de enero (vence el 25/12).
- Tablero operativo: valores fijos, la pastilla dice "Noviembre · mes activo" con el mes cerrado, y churn 4,0% contra objetivo 4% figura "100% · Fuera de objetivo" (falta definir si el objetivo es techo).
- Valores de octubre fijos (`OCT`, "vs oct: 0%", "vs oct: WARNING").
- Identidad: el nav y el saludo dicen "Boni"; en horas y Gantt aparece "Emilio". Unificar persona y alias de mail.

## 3. Técnico (para la migración)

- Los `.dc.html` dependen del runtime del lienzo (`support.js`, `<x-dc>`, `<sc-for>`, `DCLogic`) y de assets `/_blob/...`: no funcionan fuera de Cowork. Hay que reescribirlos en HTML/JS plano y tomar logo, cangrejo y Bitroad de la skill krab-e-branding.
- ~50 líneas de CSS repetidas en las 4 páginas: pasarlas a un `css/ke.css` compartido.
- Nav, banner y footer repetidos: un parcial o un `nav.js` común.
- Montos como texto con punto de miles en la database: normalizar al leer (ya previsto en la skill).
- La meta de reuniones internas/externas (15%) se evalúa como objetivo exacto ±5%. Confirmar si es techo, piso o rango.
- Responsive: padding fijo de 48 px y tablas con `min-width` de 640 a 980 px; en celular solo funciona con scroll horizontal.
- `skill/migrar-hub-paid-media.skill` es el mismo SKILL.md empaquetado; en el repo alcanza con la carpeta.

## 4. Decisiones pendientes (de Boni)

- Regla oficial del estado del área (hoy provisoria: 3 de 4) y cómo resolver el punto 1.1.
- Quién ve el clima individual y los cortes de color definitivos.
- Dominio (paid.krab-e.space u otro) y quién crea el sitio en Netlify.
- Si la meta de internas/externas es techo o rango.
