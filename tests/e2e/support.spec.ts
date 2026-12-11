import {test,expect} from '@playwright/test';
test('support is discoverable without login; guest cannot see private tickets or staff UI',async({page})=>{
 await page.goto('/?view=support');
 await expect(page.getByRole('heading',{name:'Поддержка',exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Войдите, чтобы написать нам'})).toBeVisible({timeout:30_000});
 await expect(page.getByRole('button',{name:'Новое обращение'})).toHaveCount(0);
 await page.goto('/#admin-support');
 await expect(page.getByRole('heading',{name:'Раздел недоступен'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Обращения пользователей'})).toHaveCount(0);
});
