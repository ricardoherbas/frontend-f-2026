import { test, expect } from '@playwright/test';
import { dniUnicoE2E, iniciarSesionComoAdmin } from './sesion';

test('registra una cuidadora creando primero su persona', async ({ page }) => {
  const dni = dniUnicoE2E();
  const nombre = 'LauraE2E';
  const apellido = 'PruebaE2E';

  await iniciarSesionComoAdmin(page);

  await page.goto('/cuidadoras');
  await page.getByRole('button', { name: 'Nueva cuidadora' }).click();

  const dialog = page.getByRole('dialog', { name: 'Nueva cuidadora' });

  await dialog.getByLabel('Nombre').fill(nombre);
  await dialog.getByLabel('Apellido').fill(apellido);
  await dialog.getByLabel('DNI').fill(dni);
  await dialog.getByLabel('Fecha de nacimiento').fill('1985-03-20');
  await dialog.getByLabel('Teléfono').fill('2914445566');

  await dialog.getByRole('button', { name: 'Guardar cuidadora' }).click();

  await expect(dialog).not.toBeVisible();

  const buscador = page.getByLabel(
    'Buscar por nombre, apellido, DNI o teléfono',
  );
  await buscador.fill(dni);

  await expect(
    page.getByRole('cell', { name: `${apellido}, ${nombre}` }).first(),
  ).toBeVisible();
});
