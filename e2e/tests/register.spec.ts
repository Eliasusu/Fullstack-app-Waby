import { expect, test } from '../support/test.js';

// #54: el select arranca en "Elegí un método", así que la elección es explícita.
test('registro de un usuario nuevo entra a la app', async ({ page }) => {
    const username = `e2e${Date.now().toString(36)}`;

    await page.goto('/register');
    await page.getByPlaceholder('Email').fill(`${username}@waby.local`);
    await page.getByPlaceholder('Contraseña').fill('una-contraseña-segura');
    await page.getByPlaceholder('Usuario').fill(username);
    await page.getByPlaceholder('Nombre completo').fill('Usuaria E2E');
    await page.getByPlaceholder('Fecha de nacimiento').fill('1995-06-15');
    await page.getByPlaceholder('Peso (kg)').fill('62.5');
    await page.getByPlaceholder('Altura (cm)').fill('168');
    // El select carga los métodos de la API: se espera a que haya opciones.
    await expect(page.locator('select option:not([disabled])')).not.toHaveCount(0);
    await page.locator('select').selectOption({ index: 1 });
    await page.getByRole('button', { name: 'Registrarme' }).click();

    await expect(page).toHaveURL(/\/home$/);
    await expect(page.locator('header')).toContainText(username);
});
