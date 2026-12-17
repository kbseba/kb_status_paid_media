# Hub Paid Media · Krab-e

Hub web del área Paid Media: Gantt mensual, Media Plan, Clima del equipo y acceso al KB Status (que mantiene el equipo de datos y este hub solo enlaza).

## Estructura

| Carpeta | Qué hay |
|---|---|
| `site/` | Sitio estático (HTML, CSS y JS sin dependencias). Hoy es una **vista previa** con los datos del prototipo. |
| `site/js/core.js` | Reglas de negocio (carga por tier, horas, capacidad, estados del Gantt, clima). Todo se calcula desde los datos. |
| `site/js/data-raw.js` | Datos de noviembre y diciembre 2026 tomados del prototipo, sin Famusic. En el sitio real los reemplaza la planilla. |
| `diseno/` | Prototipo original de Cowork (`.dc.html`), solo como referencia: no funciona fuera del lienzo. |
| `skill/` | Skill `migrar-hub-paid-media` con la arquitectura objetivo y las reglas decididas. |
| `MEJORAS.md` | Análisis del prototipo: errores, datos inconsistentes y decisiones pendientes. |

## Ver la vista previa

Sin instalar nada (Windows):

```powershell
powershell -ExecutionPolicy Bypass -File serve.ps1
```

y abrir http://localhost:8765. Para simular otra fecha: `http://localhost:8765/gantt.html?hoy=2026-12-10`.

En la vista previa los tildes del Gantt y el clima se guardan solo en el navegador (localStorage).

## Próximos pasos

Ver `skill/migrar-hub-paid-media/SKILL.md`, sección 8: planilla nueva, puente con login Google restringido a krab-e.com, tareas programadas de Gmail y Calendar, y publicación en Netlify.

> Contiene horas por persona del equipo: el repositorio tiene que ser privado.
