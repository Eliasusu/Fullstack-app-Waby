import { expect, test } from '../support/test.js';

test('editar el peso en el Perfil queda guardado', async ({ page, loginAsDemo }) => {
    await loginAsDemo();
    await page.locator('header').getByRole('button').click();
    await page.getByRole('menuitem', { name: 'Perfil' }).click();
    await expect(page).toHaveURL(/\/profile$/);

    const weight = page.getByPlaceholder('Peso corporal');
    const next = String(Number(await weight.inputValue()) + 0.5);
    await weight.fill(next);
    await page.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(page.getByText('Se guardaron los cambios de tu perfil').first()).toBeVisible();

    await page.reload();
    await expect(page.getByPlaceholder('Peso corporal')).toHaveValue(next);
});
