// Transpile worker modules to a self-contained browser test bundle (no Vue needed).
// Used by the isolated Chromium harness; use npm run test:e2e for the actual SPA.
const fs=require('node:fs');const ts=require('typescript');
const compile=(name)=>ts.transpileModule(fs.readFileSync(`src/core/${name}.ts`,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText.replace(/^import .*;\s*$/gm,'').replace(/\bexport /g,'');
const worker=compile('utils')+'\n'+compile('image')+'\n'+compile('image.worker');
const client=compile('worker-client').replaceAll("new URL('./image.worker.ts', import.meta.url)",'workerURL').replaceAll("new URL('./other.worker.ts', import.meta.url)",'workerURL').replaceAll("{ type: 'module' }","{ type: 'classic' }");
fs.writeFileSync(process.argv[2],`const workerURL=URL.createObjectURL(new Blob([${JSON.stringify(worker)}],{type:'text/javascript'}));\nconst toRaw=value=>value;\n${client}\nwindow.imageWorker=imageWorker;`);
