import {test,expect} from '@playwright/test';
test('video mute checkbox is keyboard operable and toggles via its label',async({page})=>{
 await page.goto('/video');
 const check=page.getByRole('checkbox',{name:'Удалить аудиодорожку'});
 await expect(check).toBeVisible();
 await expect(check).not.toBeChecked();
 await check.focus();await page.keyboard.press('Space');await expect(check).toBeChecked();
 await page.getByText('Удалить аудиодорожку',{exact:true}).click();await expect(check).not.toBeChecked();
});
