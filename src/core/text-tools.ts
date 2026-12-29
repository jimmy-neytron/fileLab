export const textOperations = [
 {id:'unique',label:'Удалить повторяющиеся строки'},
 {id:'sort',label:'Сортировать строки'},
 {id:'trim',label:'Убрать пробелы по краям строк'},
 {id:'empty',label:'Удалить пустые строки'},
 {id:'upper',label:'Верхний регистр'},
 {id:'lower',label:'Нижний регистр'},
 {id:'links',label:'Извлечь ссылки'},
 {id:'emails',label:'Извлечь email'},
 {id:'replace',label:'Заменить текст'},
] as const;
export type TextOperation = typeof textOperations[number]['id'];
export function transformText(input:string, operation:TextOperation, search='', replacement=''):string {
 const lines=input.split(/\r\n|\n|\r/);
 switch(operation){
 case 'unique':return [...new Set(lines)].join('\n');
 case 'sort':return [...lines].sort((a,b)=>a.localeCompare(b,'ru',{numeric:true})).join('\n');
 case 'trim':return lines.map(line=>line.trim()).join('\n');
 case 'empty':return lines.filter(line=>line.trim()).join('\n');
 case 'upper':return input.toLocaleUpperCase('ru');
 case 'lower':return input.toLocaleLowerCase('ru');
 case 'links':return [...new Set(input.match(/https?:\/\/[^\s<>"']+/gi)??[])].join('\n');
 case 'emails':return [...new Set(input.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi)??[])].join('\n');
 case 'replace':return search?input.split(search).join(replacement):input;
 }
}
export function textStats(input:string){
 return {characters:[...input].length,words:input.trim()?input.trim().split(/\s+/u).length:0,lines:input?input.split(/\r\n|\n|\r/).length:0,bytes:new TextEncoder().encode(input).length};
}
