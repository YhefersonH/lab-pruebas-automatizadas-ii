/**
 * Verificación rápida de StockPascual por API (Paso 4 - ejecución)
 * Uso (con la app corriendo en http://localhost:3080):
 *   node verificar_bugs.js
 * Resultado: PASS = cumple el requisito | FAIL = se detectó un defecto.
 * NOTA: este script modifica datos en memoria; para volver al estado inicial,
 * reiniciar la app (Ctrl+C y luego npm start).
 */
const fs = require("fs");
const BASE = process.env.BASE_URL || "http://localhost:3080";
const resultados = [];

async function call(method, path, token, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data };
}
function registrar(id, descripcion, esperado, obtenido, ok) {
  resultados.push({ id, descripcion, esperado, obtenido, resultado: ok ? "PASS" : "FAIL" });
}
const login = async (u, p) => (await call("POST", "/api/login", null, { username: u, password: p })).data.token;

(async () => {
  const admin = await login("admin", "Admin123!");
  const oper = await login("operador", "Oper123!");
  const prods = async () => (await call("GET", "/api/products", admin)).data.products;
  const bySku = async (sku) => (await prods()).find((p) => p.sku === sku);

  // TC-01 login
  registrar("TC-01", "Login admin exitoso", "Devuelve token", admin ? "Token recibido" : "Sin token", Boolean(admin));
  // TC-02 / TC-03 / TC-04 roles
  let r = await call("POST", "/api/products", oper, { sku: "X-OPER", name: "Prueba operador", price: 1000, stock: 1 });
  registrar("TC-02", "Operador NO puede crear producto", "HTTP 403", `HTTP ${r.status}`, r.status === 403);
  const cab = await bySku("CAB-USB-01");
  r = await call("DELETE", `/api/products/${cab.id}`, oper);
  registrar("TC-03", "Operador NO puede eliminar producto", "HTTP 403", `HTTP ${r.status}`, r.status === 403);
  r = await call("GET", "/api/products", null);
  registrar("TC-04", "Sin sesión no se accede a productos", "HTTP 401", `HTTP ${r.status}`, r.status === 401);

  // TC-05 OUT mayor al stock (MON-24-04, stock inicial 3)
  let mon = await bySku("MON-24-04");
  const antes = mon.stock;
  r = await call("POST", "/api/movements", admin, { productId: mon.id, type: "OUT", quantity: antes + 7, reason: "Prueba OUT > stock" });
  mon = await bySku("MON-24-04");
  registrar("TC-05", `OUT de ${antes + 7} con stock ${antes} no deja stock negativo`, `Rechazo (HTTP 400) o stock >= 0`, `HTTP ${r.status}, stock queda en ${mon.stock}`, mon.stock >= 0);

  // TC-06 ADJUST establece (MOU-WL-02)
  let mou = await bySku("MOU-WL-02");
  const stockMou = mou.stock;
  r = await call("POST", "/api/movements", admin, { productId: mou.id, type: "ADJUST", quantity: 5, reason: "Conteo físico = 5" });
  mou = await bySku("MOU-WL-02");
  registrar("TC-06", `ADJUST a 5 con stock ${stockMou} deja el stock en 5`, "Stock = 5", `Stock = ${mou.stock}`, mou.stock === 5);

  // TC-07 IN suma
  let tec = await bySku("TEC-MEC-03");
  const stockTec = tec.stock;
  await call("POST", "/api/movements", admin, { productId: tec.id, type: "IN", quantity: 5, reason: "Compra" });
  tec = await bySku("TEC-MEC-03");
  registrar("TC-07", `IN de 5 suma al stock (${stockTec} + 5)`, `Stock = ${stockTec + 5}`, `Stock = ${tec.stock}`, tec.stock === stockTec + 5);

  // TC-08 valor inventario
  const lista = await prods();
  const esperado = lista.reduce((a, p) => a + p.stock * p.price, 0);
  const dash = (await call("GET", "/api/dashboard", admin)).data.metrics;
  registrar("TC-08", "Valor inventario del dashboard = Σ stock × precio", `${esperado}`, `${dash.inventoryValue}`, Math.abs(dash.inventoryValue - esperado) < 1);

  // TC-09 CSV completo
  const csv = (await call("GET", "/api/export/csv", admin)).data;
  const filas = String(csv).split("\n").length - 1;
  registrar("TC-09", "CSV incluye todos los productos", `${lista.length} filas de datos`, `${filas} filas de datos`, filas === lista.length);

  // TC-10 SKU duplicado
  r = await call("POST", "/api/products", admin, { sku: "CAB-USB-01", name: "Cable duplicado", category: "Accesorios", price: 1000, stock: 1, minStock: 1 });
  registrar("TC-10", "No permite SKU duplicado (CAB-USB-01)", "HTTP 400", `HTTP ${r.status}`, r.status === 400);

  // TC-11 precio y stock negativos
  r = await call("POST", "/api/products", admin, { sku: "NEG-01", name: "Producto negativo", category: "General", price: -5000, stock: -3, minStock: 1 });
  registrar("TC-11", "No permite precio -5000 ni stock inicial -3", "HTTP 400", `HTTP ${r.status}`, r.status === 400);

  // TC-12 búsqueda case-insensitive
  const q1 = (await call("GET", "/api/products?q=Mouse", admin)).data.products.length;
  const q2 = (await call("GET", "/api/products?q=mouse", admin)).data.products.length;
  const q3 = (await call("GET", "/api/products?q=MOUSE", admin)).data.products.length;
  registrar("TC-12", "Búsqueda sin distinguir mayúsculas (Mouse / mouse / MOUSE)", "Los 3 devuelven 1 resultado", `Mouse=${q1}, mouse=${q2}, MOUSE=${q3}`, q1 === q2 && q2 === q3 && q1 > 0);

  // TC-13 eliminar deja movimientos huérfanos
  r = await call("POST", "/api/products", admin, { sku: `DEL-${Date.now()}`, name: "Producto a eliminar", category: "General", price: 1000, stock: 2, minStock: 1 });
  const pid = r.data.product.id;
  await call("POST", "/api/movements", admin, { productId: pid, type: "IN", quantity: 3, reason: "Antes de eliminar" });
  await call("DELETE", `/api/products/${pid}`, admin);
  const movs = (await call("GET", "/api/movements", admin)).data.movements;
  const huerfanos = movs.filter((m) => m.productName === "(producto eliminado)").length;
  registrar("TC-13", "Al eliminar un producto no quedan movimientos huérfanos", "0 movimientos huérfanos", `${huerfanos} movimiento(s) con '(producto eliminado)'`, huerfanos === 0);

  // TC-14 validación mínima (solo nombre)
  r = await call("POST", "/api/products", admin, { name: "Sin SKU ni precio" });
  registrar("TC-14", "No permite crear producto sin SKU ni precio", "HTTP 400", `HTTP ${r.status}`, r.status === 400);

  // TC-15 ADJUST a 0
  let aud = await bySku("AUD-BT-05");
  r = await call("POST", "/api/movements", admin, { productId: aud.id, type: "ADJUST", quantity: 0, reason: "Conteo físico = 0" });
  registrar("TC-15", "ADJUST permite fijar el stock en 0 (conteo físico = 0)", "HTTP 201 y stock = 0", `HTTP ${r.status}`, r.status === 201);

  // TC-16 alerta en el límite (stock = mínimo)
  r = await call("POST", "/api/products", admin, { sku: `LIM-${Date.now()}`, name: "Producto límite", category: "General", price: 1000, stock: 5, minStock: 5 });
  const lim = r.data.product;
  const alertas = (await call("GET", "/api/products?lowStock=true", admin)).data.products;
  registrar("TC-16", "Producto con stock = mínimo aparece en alertas", "Aparece en alertas", alertas.some((p) => p.id === lim.id) ? "Aparece" : "No aparece", alertas.some((p) => p.id === lim.id));

  // TC-17 nombre vacío
  r = await call("POST", "/api/products", admin, { sku: "VAC-01", name: "   ", price: 1000 });
  registrar("TC-17", "Rechaza producto con nombre vacío", "HTTP 400", `HTTP ${r.status}`, r.status === 400);

  // Salida
  const w = (s, n) => String(s).padEnd(n).slice(0, n);
  let out = `Verificación StockPascual — ${BASE} — ${new Date().toLocaleString("es-CO")}\n\n`;
  out += `${w("Caso", 7)} ${w("Resultado", 9)} ${w("Descripción", 62)} | Esperado -> Obtenido\n`;
  out += "-".repeat(150) + "\n";
  for (const x of resultados) out += `${w(x.id, 7)} ${w(x.resultado, 9)} ${w(x.descripcion, 62)} | ${x.esperado} -> ${x.obtenido}\n`;
  const fails = resultados.filter((x) => x.resultado === "FAIL").length;
  out += `\nTotal: ${resultados.length} casos | PASS: ${resultados.length - fails} | FAIL (defectos detectados): ${fails}\n`;
  console.log(out);
  fs.writeFileSync("salida_verificacion.txt", out);
})().catch((e) => { console.error("Error: ¿está la app corriendo en", BASE, "?\n", e.message); process.exit(1); });
