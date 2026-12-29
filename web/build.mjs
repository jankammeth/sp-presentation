import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {semesterHTML} from './semester.mjs';
import {slideStyles} from './slide-styles.mjs';
import {inlineMath} from './latex-style-study.mjs';
import theme from './generated/theme.json' with {type:'json'};

const web = path.dirname(fileURLToPath(import.meta.url));
const root = path.dirname(web);
const output = path.join(root, 'output/reveal-template');
const read = file => fs.readFile(path.join(root, file));
const json = async file => JSON.parse(await read(file));
const {inputs, media, data, firstEquationId} = await json('assets/slide-inputs.json');

for (const [key, file] of Object.entries(data)) inputs[key] = await json(file);
for (const [group, files] of Object.entries(media)) {
  inputs[group] = {};
  for (const [key, {file, type}] of Object.entries(files)) {
    inputs[group][key] = `data:${type};base64,${(await read(file)).toString('base64')}`;
  }
}

// Use the original LaTeX outlines, including the groups targeted by animation cues.
const equations = new Map((await json('assets/equations.json')).map(item => [item.tex, item]));
let id = firstEquationId;
function renderMath(source, display = true) {
  const equation = equations.get(source);
  if (!equation) throw new Error(`Missing LaTeX outline for ${source}. See README.md.`);
  return inlineMath(equation, `math-${id++}`, display);
}

const bundle = await build({
  entryPoints: [path.join(web, 'src/template.ts')],
  bundle: true, platform: 'browser', format: 'iife', target: 'es2022', minify: true, write: false,
});
const css = await slideStyles(theme, web, root);
const html = semesterHTML(inputs, {theme, renderMath, css, js: bundle.outputFiles[0].text});
await fs.mkdir(output, {recursive: true});
await fs.writeFile(path.join(output, 'Opening.html'), html);
await fs.cp(path.join(root, 'licenses'), path.join(output, 'licenses'), {recursive: true});
console.log('Built output/reveal-template/Opening.html');
