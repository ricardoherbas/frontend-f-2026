import { expect, type Page } from '@playwright/test';

const email = process.env.E2E_EMAIL ?? 'admin@geriatrico.com';
const password = process.env.E2E_PASSWORD ?? '123456789';

export function dniUnicoE2E(): string {
  return `9${Date.now().toString().slice(-7)}`;
}

export async function iniciarSesionComoAdmin(page: Page) {
  await page.goto('/login');

  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Contraseña').fill(password);

  console.log(
    '\nCompletá el reCAPTCHA en el navegador y presioná "Ingresar".\n',
  );

  await page.waitForURL(
    (url) => url.pathname === '/',
    { timeout: 150_000 },
  );

  await expect(page).not.toHaveURL(/\/login/);
}
