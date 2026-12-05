import { test, expect } from '@playwright/test';
import { dniUnicoE2E, iniciarSesionComoAdmin } from './sesion';

test('registra un paciente creando primero su persona', async ({ page }) => {
  const dni = dniUnicoE2E();
  const nombre = 'AnaE2E';
  const apellido = 'PruebaE2E';

  await iniciarSesionComoAdmin(page);

  await page.goto('/pacientes');
  await page.getByRole('link', { name: 'Nuevo paciente' }).click();

  const formulario = page.locator('form').filter({
    has: page.getByRole('button', { name: 'Guardar paciente' }),
  });

  await formulario.getByLabel('Nombre').fill(nombre);
  await formulario.getByLabel('Apellido').fill(apellido);
  await formulario.getByLabel('DNI').fill(dni);
  await formulario.getByLabel('Fecha de nacimiento').fill('1985-03-20');
  await formulario.getByLabel('Teléfono').fill('2914445566');

  await formulario.getByRole('button', { name: 'Guardar paciente' }).click();

  await expect(page).toHaveURL(/\/pacientes$/);

  const buscador = page.getByLabel('Buscar por nombre o DNI');
  await buscador.fill(dni);

  await expect(
    page.getByRole('cell', { name: `${apellido}, ${nombre}` }).first(),
  ).toBeVisible({ timeout: 15_000 });
});
