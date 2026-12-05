import { test, expect } from '@playwright/test';
import { iniciarSesionComoAdmin } from './sesion';

test('registra un turno y actualiza el listado', async ({ page }) => {
  const minuto = String(Date.now() % 60).padStart(2, '0');
  const horaInicio = `22:${minuto}`;
  const horaFin = `23:${minuto}`;

  await iniciarSesionComoAdmin(page);

  await page.goto('/turnos');
  await page.getByRole('button', { name: 'Nuevo turno' }).click();

  const dialog = page.getByRole('dialog', { name: 'Nuevo turno' });

  await dialog.getByLabel('Día de la semana').selectOption('domingo');
  await dialog.getByLabel('Hora de inicio').fill(horaInicio);
  await dialog.getByLabel('Hora de fin').fill(horaFin);

  await dialog.getByRole('button', { name: 'Guardar turno' }).click();

  await expect(dialog).not.toBeVisible();

  const buscador = page.getByLabel('Buscar por día u horario');
  await buscador.fill(horaInicio);

  await expect(page.getByText(horaInicio)).toBeVisible();
  await expect(page.getByText(horaFin)).toBeVisible();
  await expect(page.getByRole('cell', { name: 'domingo' })).toBeVisible();
});
