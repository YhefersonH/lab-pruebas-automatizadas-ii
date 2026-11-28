# Notas de la misión de exploración (Paso 4.2)

**Tester:** Yheferson Stiven Henoa Martinez
**Duración:** 25 minutos
**Misión elegida (de las 3 del prompt 03):** A) Integridad de stock
**Objetivo:** atacar los movimientos IN, OUT y ADJUST para ver si el stock, las alertas y el dashboard siguen siendo coherentes.

## Ideas probadas y resultados

| # | Idea probada | Datos | Resultado | ¿Bug? |
|---|---|---|---|---|
| 1 | OUT mayor al stock | MON-24-04, stock 3, OUT 10 | El stock queda en -7 | Sí, BUG-01 |
| 2 | ADJUST frente a IN | MOU-WL-02, stock 8, ADJUST 5 | Queda en 13 (suma) | Sí, BUG-02 |
| 3 | IN suma correctamente | TEC-MEC-03, stock 22, IN 5 | Queda en 27 | No |
| 4 | ADJUST a 0 por conteo físico | AUD-BT-05, ADJUST 0 | Se rechaza: cantidad debe ser mayor a 0 | Sí, BUG-09 |
| 5 | Valores 0 y -1 en movimientos | IN con cantidad 0 | Rechazado con 'Cantidad debe ser mayor a 0' | No |
| 6 | Stock igual al mínimo | Producto con stock 5 y mínimo 5 | Aparece en Alertas | No |
| 7 | Búsqueda con distintas mayúsculas | Mouse, mouse, MOUSE | Solo 'Mouse' encuentra el producto | Sí, BUG-08 |
| 8 | Valor del dashboard tras un movimiento | IN de 10 a CAB-USB-01 | Muestra el valor dividido entre 1000 | Sí, BUG-03 |
| 9 | Eliminar un producto con movimientos | CAB-USB-01 | Quedan movimientos '(producto eliminado)' | Sí, BUG-07 |
| 10 | Operador intenta crear producto | operador / Oper123! | No ve el botón; la API responde 403 | No |

## Pendiente de probar a mano en el navegador
- Nombre con HTML: crear un producto con nombre `<img src=x onerror=alert(1)>` y abrir + Movimiento. Anotar si aparece una alerta y cómo se ve el nombre en el selector.

## Preguntas que quedaron
- ¿El motivo de un movimiento acepta HTML? En la tabla de Movimientos se escapa, por lo que debería mostrarse como texto.

## Ideas para una próxima sesión
- Movimientos con cantidades decimales (1.5) por API.
- Editar un producto con precio negativo.
- Dos usuarios registrando movimientos sobre el mismo producto.
