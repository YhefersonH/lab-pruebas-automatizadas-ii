# Evaluación crítica del uso de IA — Laboratorio Pruebas Automatizadas II + IA

**Estudiante:** Yheferson Stiven Henoa Martinez

## 1. Prompts clave utilizados

1. `prompts/01_analisis_riesgos.md`: análisis de riesgos de StockPascual (Top 12 y Top 5 para el piloto).
2. `prompts/02_casos_de_prueba.md`: diseño de la suite de casos, refinada después con datos reales del inventario inicial (MON-24-04, MOU-WL-02, CAB-USB-01).
3. `prompts/04_automatizacion.md`: test E2E de Playwright (login, crear producto, IN, OUT, validar stock y alerta).

## 2. Qué acertó la IA

- 8 de los 12 riesgos del Top 12 resultaron ser bugs reales: OUT con stock negativo, ADJUST que suma, valor del dashboard, CSV incompleto, valores negativos, movimientos huérfanos al eliminar, SKU duplicado y búsqueda con mayúsculas.
- Puso en los primeros lugares los riesgos más graves para el almacén (stock negativo y ADJUST), que fueron los dos bugs críticos.
- Sugirió ideas de ataque útiles, como comparar las filas del CSV con los productos en pantalla.

## 3. Qué alucinó o inventó sin evidencia

- Asignó probabilidades (Alta, Media, Baja) sin ver la app ni el código: eran suposiciones.
- Planteó un riesgo de sesiones y acceso sin login que es genérico de cualquier aplicación web y no aplicaba aquí.
- Las ideas de prueba salieron sin datos concretos de dominio (SKU, precios en COP, cantidades).

## 4. Riesgos o bugs que la IA no vio y el equipo sí encontró

- ADJUST no permite fijar el stock en 0, porque la cantidad debe ser mayor a 0 (BUG-09).
- El CSV no escapa comillas ni comas, además de omitir productos: no se ve con solo mirar los totales (BUG-04).

## 5. Falsos positivos: la IA dijo "bug" y no lo era

- Riesgo 4, el operador gestionando productos: el servidor responde 403 y la interfaz oculta los botones. El control sí funciona.
- Riesgo 10, alertas de stock bajo en el límite: la comparación usa "menor o igual" y un producto con stock igual al mínimo sí aparece.
- Riesgo 12, acceso sin sesión: la API responde 401 sin token.
- Riesgo 7, XSS: el listado escapa el HTML. Falta comprobar en el navegador el selector de movimientos, que usa innerHTML; en un select el navegador ignora las etiquetas, así que es probable que no se ejecute script aunque el nombre se vea mal.

## 6. Momento de mayor valor frente a mayor pérdida de tiempo

| | Descripción |
|--|-------------|
| Mayor valor | La lista de riesgos y la suite de casos salieron en minutos y ahorraron el trabajo de partir de una hoja en blanco. |
| Mayor pérdida de tiempo | Los selectores y textos del test de Playwright hay que corregirlos mirando la interfaz real, porque la IA puede inventarlos. |

## 7. Reflexión

No contrataría un proceso de QA 100% reemplazado por IA en la Institución Universitaria Pascual Bravo.
La IA fue muy útil para generar rápido riesgos, casos de prueba y código de automatización, y acertó en 8 de 12 riesgos.
Pero dio probabilidades sin ver la aplicación y marcó como riesgos cosas que estaban bien, como los permisos del operador.
Tampoco vio por sí sola que ADJUST no permite el valor 0 ni que el CSV no escapa comillas.
Un bug solo cuenta cuando alguien lo reproduce en la app y deja evidencia, y eso lo hizo una persona.
Además, la persona entiende el negocio: sabe que un stock negativo o un CSV incompleto afectan una auditoría del almacén.
La IA no conoce el contexto de laboratorios y entregas, ni decide qué es crítico para el piloto.
El código del test automatizado también necesitó ajustes manuales porque los selectores no se pueden asumir.
Si nadie valida lo que dice la IA, los falsos positivos hacen perder tiempo y los bugs reales pueden pasar sin verse.
Lo más razonable es un QA humano que use la IA como asistente para ir más rápido.
Ese QA decide qué probar, confirma cada hallazgo en la aplicación y responde por el resultado.
