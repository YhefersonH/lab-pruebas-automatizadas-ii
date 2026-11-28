import { test, expect, Page } from "@playwright/test";
import fs from "fs";

/**
 * E2E StockPascual — flujo de negocio: login, crear producto, IN, OUT,
 * validar stock y alerta. Los tests marcados con test.fail() documentan
 * bugs conocidos: el test "pasa" mientras el bug exista y avisa cuando se corrija.
 */

async function loginAdmin(page: Page) {
  await page.goto("/");
  await page.getByLabel("Usuario").fill("admin");
  await page.getByLabel("Contraseña").fill("Admin123!");
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
}

async function crearProducto(
  page: Page,
  p: { sku: string; nombre: string; precio: number; stock: number; minimo: number }
) {
  await page.getByRole("button", { name: "Productos", exact: true }).click();
  await page.getByRole("button", { name: "+ Producto" }).click();
  const dlg = page.locator("#product-dialog");
  await expect(dlg).toBeVisible();
  await dlg.getByLabel("SKU").fill(p.sku);
  await dlg.getByLabel("Nombre").fill(p.nombre);
  await dlg.getByLabel("Categoría").fill("General");
  await dlg.getByLabel("Precio (COP)").fill(String(p.precio));
  await dlg.getByLabel("Stock inicial").fill(String(p.stock));
  await dlg.getByLabel("Stock mínimo").fill(String(p.minimo));
  await dlg.getByRole("button", { name: "Guardar" }).click();
  await expect(dlg).toBeHidden();
}

async function registrarMovimiento(
  page: Page,
  sku: string,
  tipo: "IN" | "OUT" | "ADJUST",
  cantidad: number,
  motivo: string
) {
  await page.getByRole("button", { name: "+ Movimiento" }).click();
  const dlg = page.locator("#movement-dialog");
  await expect(dlg).toBeVisible();
  // Se elige el producto por su SKU (el texto de cada opción empieza con el SKU)
  const valor = await dlg.locator("option", { hasText: sku }).getAttribute("value");
  await dlg.getByLabel("Producto").selectOption(valor!);
  await dlg.getByLabel("Tipo").selectOption(tipo);
  await dlg.getByLabel("Cantidad").fill(String(cantidad));
  await dlg.getByLabel("Motivo").fill(motivo);
  await dlg.getByRole("button", { name: "Registrar" }).click();
}

async function stockMostrado(page: Page, sku: string) {
  await page.getByRole("button", { name: "Productos", exact: true }).click();
  const fila = page.getByRole("row", { name: new RegExp(sku) });
  await expect(fila).toBeVisible();
  // Columnas: SKU, Producto, Categoría, Precio, Stock (índice 4), Mín., Estado
  return fila.getByRole("cell").nth(4);
}

test("E2E: crear producto, IN, OUT, validar stock y alerta", async ({ page }) => {
  const sku = `E2E-${Date.now()}`;
  await loginAdmin(page);

  // 1. Crear producto con stock 0 y mínimo 5
  await crearProducto(page, { sku, nombre: "Producto E2E", precio: 10000, stock: 0, minimo: 5 });

  // 2. Entrada de 10 unidades
  await registrarMovimiento(page, sku, "IN", 10, "Compra E2E");
  await expect(page.locator("#movement-dialog")).toBeHidden();
  await expect(await stockMostrado(page, sku)).toHaveText("10");

  // 3. Salida de 7 unidades (7 < 10): el stock debe quedar en 3
  await registrarMovimiento(page, sku, "OUT", 7, "Entrega laboratorio E2E");
  await expect(page.locator("#movement-dialog")).toBeHidden();
  await expect(await stockMostrado(page, sku)).toHaveText("3");

  // 4. Stock 3 <= mínimo 5: el producto debe aparecer en Alertas
  await page.getByRole("button", { name: "Alertas stock" }).click();
  await expect(page.getByRole("row", { name: new RegExp(sku) })).toBeVisible();
});

test("operador no ve botón + Producto", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Usuario").fill("operador");
  await page.getByLabel("Contraseña").fill("Oper123!");
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByRole("button", { name: "+ Producto" })).toBeHidden();
});

// ---- Bugs conocidos (el test pasa mientras el bug exista) ----

test("BUG-01: OUT mayor al stock debería ser rechazado", async ({ page }) => {
  test.fail(true, "BUG-01: el sistema permite stock negativo");
  const sku = `NEG-${Date.now()}`;
  await loginAdmin(page);
  await crearProducto(page, { sku, nombre: "Producto stock 3", precio: 10000, stock: 3, minimo: 1 });
  await registrarMovimiento(page, sku, "OUT", 10, "Prueba OUT mayor al stock");
  // Esperado correcto: se muestra un error en el diálogo
  await expect(page.locator("#movement-error")).toBeVisible();
});

test("BUG-02: ADJUST debería fijar el stock al valor contado", async ({ page }) => {
  test.fail(true, "BUG-02: ADJUST suma al stock");
  const sku = `ADJ-${Date.now()}`;
  await loginAdmin(page);
  await crearProducto(page, { sku, nombre: "Producto ajuste", precio: 10000, stock: 8, minimo: 1 });
  await registrarMovimiento(page, sku, "ADJUST", 5, "Conteo físico");
  await expect(page.locator("#movement-dialog")).toBeHidden();
  await expect(await stockMostrado(page, sku)).toHaveText("5");
});

test("BUG-04: el CSV debería incluir todos los productos", async ({ page }) => {
  test.fail(true, "BUG-04: el CSV omite los últimos 2 productos");
  const sku = `CSV-${Date.now()}`;
  await loginAdmin(page);
  await crearProducto(page, { sku, nombre: "Producto CSV", precio: 10000, stock: 1, minimo: 1 });
  const [descarga] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Exportar CSV" }).click(),
  ]);
  const contenido = fs.readFileSync((await descarga.path())!, "utf-8");
  expect(contenido).toContain(sku);
});
