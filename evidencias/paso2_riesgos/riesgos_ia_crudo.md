# Respuesta cruda de la IA — Análisis de riesgos (Paso 2)

**Prompt usado:** `prompts/01_analisis_riesgos.md` (bloque Prompt, sin la variante)
**Herramienta:** Claude

## Top 12 de riesgos (ordenados por impacto × probabilidad)

| # | Riesgo | Módulo | Impacto | Prob. | Ideas de prueba |
|---|---|---|---|---|---|
| 1 | Una salida (OUT) mayor al stock deja el stock negativo | Movimientos | Alto | Alta | OUT de 10 con stock 3; OUT exacto al stock (debe quedar 0) |
| 2 | ADJUST suma en vez de establecer el stock contado | Movimientos | Alto | Alta | Stock 20, ADJUST 15, debe quedar 15; comparar con un IN de 15 |
| 3 | El valor de inventario del dashboard no coincide con Σ stock × precio | Dashboard | Alto | Media | Calcular a mano con 3 productos; cambiar precio o stock y ver si se refresca |
| 4 | El operador puede crear, editar o eliminar productos | Roles | Alto | Media | Entrar como operador e intentar un alta; llamar el endpoint directo |
| 5 | El CSV exporta menos productos de los que hay en pantalla | Exportación | Alto | Media | Contar filas del CSV frente a la tabla; nombres con comas o tildes |
| 6 | Precio o stock negativo, vacío o no numérico aceptado | Productos | Alto | Media | Valores -1, 0, vacío, texto, decimales |
| 7 | XSS en campos de texto | Seguridad | Alto | Media | Nombre `<img src=x onerror=alert(1)>` y revisar lista, alertas y movimientos |
| 8 | Al eliminar un producto quedan movimientos huérfanos o métricas incoherentes | Productos / Movimientos | Medio-Alto | Media | Eliminar un producto con movimientos; revisar historial y dashboard |
| 9 | SKU duplicado permitido (o abc-1 y ABC-1 tratados como distintos) | Productos | Medio-Alto | Media | Crear dos veces el mismo SKU; variar mayúsculas |
| 10 | La alerta de stock bajo falla en el límite o no se actualiza tras un movimiento | Alertas | Medio | Alta | Stock = mínimo, mínimo + 1; hacer un OUT y revisar alertas |
| 11 | La búsqueda distingue mayúsculas o el filtro devuelve resultados erróneos | Productos | Medio | Alta | Buscar mouse, Mouse y MOUSE; combinar búsqueda y filtro |
| 12 | Acceso a vistas o endpoints sin sesión, o sesión que persiste tras cerrar | Autenticación | Alto | Baja-Media | Abrir URLs de la API sin login; cerrar sesión y usar el botón atrás |

## Top 5 para el piloto

Riesgos 1, 2, 3, 4 y 5. Los dos primeros corrompen el stock físico, que es el problema original del almacén. El 3 afecta el valor del inventario, en el que administración no confía. El 4 protege los precios y el catálogo. El 5 afecta la auditoría: un CSV incompleto da una foto falsa del inventario.
