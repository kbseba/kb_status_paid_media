---
name: migrar-hub-paid-media
description: Migrar el hub de Paid Media de Krab-e (prototipo de diseño en Cowork) a un sitio real construido y mantenido en Claude Code: sitio en Netlify, planilla de Google, automatizaciones de Gmail y Calendar.
---

# Migrar el hub de Paid Media a Claude Code

Usá esta skill cuando Boni (líder del área Paid Media de Krab-e, español rioplatense, zona horaria Buenos Aires) pida llevar el hub de Paid Media de Cowork a Claude Code, o cuando haya que construir, mantener o ampliar el sitio real. Respondé en español, corto y claro. Hacé las preguntas que falten en una sola ronda de opciones; no preguntes lo que ya está resuelto abajo.

## 1. Qué es el proyecto

Un hub web para el área Paid Media, parecido en estilo al de Consultoría (hub-meli.netlify.app) y con el clima del equipo parecido al de Social (kb-status-social.netlify.app). El prototipo de diseño está en la carpeta `diseno/` junto a esta skill (cuatro páginas: Main, Gantt, MediaPlan, Equipo). Es solo diseño: los tildes y registros no se guardan. La migración lo convierte en un sitio real con datos guardados.

Puertas del hub: Hub principal, Gantt mensual, Media Plan, Clima del equipo y un link al KB Status actual.

**No tocar nunca** el KB Status actual (https://l10.krab-e.space/): lo mantiene el equipo de datos (Seba). El hub solo enlaza a él.

## 2. Diseño de partida

Los archivos `.dc.html` de `diseno/` son páginas del lienzo de diseño de Cowork. La lista de cuentas (tier, estrategia, implementación) y las horas están como constantes en el script de cada página (`const DATA` en Equipo, `const ACC` en Gantt). Usalas como punto de partida y verificá contra las planillas reales de la sección 4. Reescribí la presentación como HTML/CSS/JS normal; no dependas del runtime del lienzo.

Estilo: usá la skill krab-e-branding. Paleta: fondo #191919, tarjetas #1f1f1f, encabezados #2a2a2a, texto #e6e6e6, acento naranja #ff700a. Títulos y números en Bitroad, texto en DM Sans, componentes con prefijo `ke-`. No recrees assets: logo, cangrejo y fuente están en la skill.

## 3. Arquitectura objetivo

- Sitio estático (HTML, CSS y JS simples) en Netlify, como Social y Consultoría. Dominio a definir con Seba (por ejemplo paid.krab-e.space).
- Planilla de Google como base de datos, sin servidor propio.
- Puente de lectura y escritura: Apps Script como web app o función de Netlify con cuenta de servicio, para que los analistas registren clima y tilden desde el sitio, y para que clima personal y horas no queden en un CSV público.
- Login con Google restringido a krab-e.com; cada persona escribe solo su propio clima.
- Tareas programadas (herramientas de scheduled tasks, nunca cron local) que leen Gmail y Calendar con la cuenta de Boni y escriben en la planilla.
- Nada de credenciales ni tokens en el chat ni en el repo; secretos en variables de entorno de Netlify o Script Properties.

Quién hace qué: vos preparás sitio, puente, planilla y tareas. Boni o Seba crean el sitio en Netlify, el dominio, el login y los permisos. Decíselo sin suponer que ya los tienen.

## 4. Fuentes de datos existentes

- database_general_paid_media (1vdjqvFH1zHujLuToai9pngtrBKwTeioqQvSDtKcABxU): fecha, cliente, inversión Meta y Google, facturación, órdenes, ACOS límite, analista. Alimenta el KB Status y el Media Plan. Algunas celdas de noviembre venían como texto con punto de miles: normalizalas.
- Interno_Horas_PM (1RehvZhShEtEhFa5lF2Seev1tOhP8KumXf-0pyl_P5xs): horas manuales históricas (ago a oct). Las horas nuevas salen de Calendar.
- Paid Media - Interno (1wr1xvg9u3kj-vIAGSc4DHFtg2zjY2zYbAmE-73aPums), pestaña noviembre: cuenta, tier, estrategia, implementación.
- Tablero_Operativo_Krab-e 2026.xlsx (Drive): es Excel, la API de Sheets no lo lee; pedí convertirlo a Google Sheets.
- Reporte de eficiencia Nov 26 (Excel de Boni): formato de referencia por persona y cliente, con horas internas, externas y operativas.

Los nombres de cliente difieren entre planillas (Oxford y Oxford Polo, Lucky y Lucky Brand, Burgues y El Burgues, Garçon García y Garzón García, Uma Salud y UMMA, The Ann Wagners y The Ann Wagner). Armá una tabla de alias y unificá.

## 5. Modelo de datos de la planilla nueva

Pestañas: Equipo (persona, dedicación, por defecto 1 = 168 hs/mes), Cuentas (cuenta, tier, estrategia, implementación, activa, alias), Horas (mes, persona, cliente, internas, externas, operativas, fuente), Clima (fecha, persona, personal 1 a 5, laboral 1 a 5), Gantt (mes, hito, cuenta, hecho, fecha detectada, fuente), Alias.

## 6. Reglas de negocio ya decididas por Boni

**Carga por tier**: Tier 0 = 2 cuentas, Tier 1 y 2 = 1, Tier 3 = 0,5. La vista por analista muestra solo cantidad de cuentas por tier, sin objetivo por cuenta. Calculala siempre desde el tier, no desde totales escritos a mano.

**Metas del área**: capacidad ociosa 8% a 12%; reuniones externas 15%; internas 15%; objetivo mensual 890,4 hs. Cada indicador con cumplimiento, estado y, en chico, "vs mes anterior cerrado". Porcentajes sobre el total de horas, no promedio de filas. Capacidad ociosa = max(0, 1 − horas/890,4).

**Estado del área**: regla oficial pendiente; provisoria: OK si 3 de 4 indicadores están en meta. Marcala como provisoria.

**Gantt mensual** (cuatro hitos; estados Cumplido, Atrasado, Vence hoy, Faltan N días):

1. Carga de KB Status, vence el día 1; la tildan los analistas por cuenta.
2. Reportes enviados del mes anterior, vence el día 10; automático desde Gmail; cuenta desde diciembre 2026; los enviados tarde van en ámbar.
3. Envío del Media Plan del mes siguiente, vence el día 25; automático desde Gmail con asunto "Media Plan + mes + cliente"; lo que no se mandó así cuenta como no enviado. El de diciembre figura todo enviado (confirmado por Boni).
4. Pedido de piezas, vence el día 27; manual.

Permití correcciones manuales de Boni sobre lo detectado (ArteBA y Garzón García de noviembre se marcaron enviados por su confirmación). Famusic se dio de baja: sacalo de todo (en el prototipo todavía figura en la vista de Santi, la tabla de estado y posiblemente el Media Plan).

**Clima**: nadie viene precargado. Cada persona elige Personal y Laboral de 1 a 5 y toca Registrar; se acumulan. Por persona: promedio de cada eje y general, barra de 0 a 5 y semáforo (verde desde 3,5; ámbar sobre 2,5; rojo hasta 2,5; gris sin datos). Para el área: clima general, promedio por eje y cuántos registraron. Pendiente: quién ve el clima individual y los cortes de color definitivos.

**Horas desde Calendar** (validado; el hub ya no enlaza a la planilla manual):

- Calendarios legibles por mail: camila, carolina, sebastian, facundo, santiago, emilio (@krab-e.com). Verificá acceso antes.
- Tipo por prefijo del título: KB o EXT = externa, INT = interna, CO = operativa. Sin prefijo: invitados externos = externa, solo internos = interna, sin invitados = operativa. Performance Team Weekly y charla de cultura = internas.
- Cliente por nombre en el título con tabla de alias; sin cliente: "Krab-e (interno)".
- Excluir almuerzos, feriados, vacaciones, OFF, "No disponible", fiestas, eventos sin título, de día completo y rechazados, y eventos en feriados (7 y 8 de diciembre). Superpuestos se cuentan una vez con prioridad externa, interna, operativa.
- El calendario muestra horas agendadas, no trabajadas: mostrá siempre cobertura contra capacidad (8 hs × días hábiles) y avisá de calendarios casi vacíos. Hacer un mes piloto en paralelo con el Excel.
- Para enseñar a agendar existe la skill krabe-agendar-calendar.

**Gmail** (cuenta de Boni): remitente @krab-e.com, al menos un destinatario externo, asunto con reporte, informe o reporting más el mes; el cliente sale del asunto. Un analista puede usar dos direcciones (facundo@ y facundo.avancini@). Excluir Perfit, Notion, entrantes del cliente, minutas e invitaciones. Un reporte sin Boni en copia no se ve: figura como no enviado y hay que verificar con el analista antes de reclamar. Guardá el id del hilo y la fecha de cada detección.

## 7. Pantallas

1. Hub: bienvenida, cuatro tarjetas (Gantt con resumen de atrasos, KB Status que abre el sitio de Seba, Media Plan, Clima y horas), y "Accesos del equipo" que solo enlaza a la planilla database general.
2. Gantt: selector de mes, cuatro tarjetas de hito, calendario del mes con línea de hoy, matriz cuenta por hito con filtro por persona, totales. Celdas automáticas de solo lectura.
3. Media Plan: bloque de carga de database con botón "Abrir planilla", tabla del mes con inversión Meta y Google, objetivo de facturación y ACOS límite, totales, chips y alerta de faltantes.
4. Clima del equipo: tablero operativo del mes, horas con selector de mes, clima del área, semáforo por persona con registro, tarjetas por analista (cuentas por tier, barra de horas, tabla por cliente) y tabla de estado por cuenta con Estrategia e Implementación.

## 8. Pasos

1. Leé `diseno/` y las planillas; confirmá con Boni qué cambió desde que se escribió esta skill.
2. Armá la planilla nueva (sección 5) con nombres unificados y mostrásela antes de seguir.
3. Construí el sitio estático y probalo localmente con datos de prueba.
4. Armá el puente con control de acceso por dominio; probá que un registro de clima se guarda y que no hay lectura pública.
5. Armá las tareas programadas de Gmail y Calendar y corrélas en paralelo con el Excel un mes.
6. Dejale a Boni por escrito lo que solo él o Seba pueden hacer (Netlify, dominio, login, permisos) y ofrecé un mensaje corto para Seba.
7. Verificá cuentas, totales y estados contra las planillas, y que el KB Status original siga intacto.

## 9. Cuidados

- Confirmá con Boni antes de enviar, publicar, compartir o borrar. No escribas a analistas ni clientes por tu cuenta: Boni reclama los reportes faltantes.
- Clima personal y horas son datos sensibles del equipo: acceso mínimo, sin enlaces públicos.
- Si un dato no cierra, mostralo y preguntá; no lo ajustes en silencio.
- Si faltan accesos, decilo claro y avanzá con lo que se pueda.
