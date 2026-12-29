// Actual LaTeX + dvisvgm outlines. Typography never depends on browser math fonts.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';

export async function typesetStudyMath(project,expressions){
  const out=path.join(project,'build/style-study-tex');
  await fs.mkdir(out,{recursive:true});
  const preamble=String.raw`\documentclass[preview,border=0pt]{standalone}
\usepackage{amsmath,amssymb}
\usepackage{sansmathfonts}
\renewcommand{\familydefault}{\sfdefault}
\newcommand{\htmlClass}[2]{\special{dvisvgm:raw <g class="#1">}#2\special{dvisvgm:raw </g>}}
`;
  const result={};
  for(const [name,tex] of Object.entries(expressions)){
    // Load the manuscript's jump-bracket glyphs only for expressions using them.
    const jumpSymbols=/\\(?:llbracket|rrbracket)\b/.test(tex)?'\\usepackage{stmaryrd}\n':'';
    const source=`${preamble}${jumpSymbols}\\begin{document}\n$\\displaystyle ${tex}$\n\\end{document}\n`;
    const hash=crypto.createHash('sha256').update(source).digest('hex').slice(0,20);
    const base=`${name}-${hash}`;
    const file=path.join(out,base);
    let svg;
    try{svg=await fs.readFile(`${file}.svg`,'utf8');}
    catch{
      await fs.writeFile(`${file}.tex`,source);
      const options={cwd:out,encoding:'utf8',maxBuffer:4*1024*1024};
      const log=execFileSync('latex',['-interaction=nonstopmode','-halt-on-error','-no-shell-escape',`${base}.tex`],options);
      await fs.writeFile(`${file}-build.log`,log);
      execFileSync('dvisvgm',['--no-fonts','--exact','--output='+`${base}.svg`,`${base}.dvi`],{...options,stdio:['ignore','pipe','pipe']});
      svg=await fs.readFile(`${file}.svg`,'utf8');
    }
    if(/<text\b|<image\b/.test(svg))throw new Error(`Non-outline LaTeX result: ${name}`);
    const [,width,height]=svg.match(/width=['"]([\d.]+)pt['"] height=['"]([\d.]+)pt['"]/);
    // dvisvgm uses bp; TeX's 10 pt font is 9.9626401 bp.
    result[name]={tex,svg,widthEm:Number(width)/9.9626401,heightEm:Number(height)/9.9626401,
      uri:`data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`};
  }
  return result;
}

// Plot keys share an em box and a baseline, rather than each SVG's tight ink bounds.
export function withLegendLineBox(math){
  const unit=9.9626401;
  const [,x,,width]=math.svg.match(/viewBox=['"]([\d.-]+) ([\d.-]+) ([\d.-]+) [\d.-]+['"]/);
  const svg=math.svg
    .replace(/height=['"][\d.]+pt['"]/,`height="${1.1*unit}pt"`)
    .replace(/viewBox=['"][^'"]+['"]/,`viewBox="${x} ${-.8*unit} ${width} ${1.1*unit}"`);
  return {...math,svg,heightEm:1.1,uri:`data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`};
}

// Unique path identifiers are essential when the same equation appears on several slides.
export function inlineMath(math,id,display=true){
  const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
  const svg=math.svg.slice(math.svg.indexOf('<svg'))
    .replace(/id=['"]([^'"]+)['"]/g,(_,key)=>`id="${id}-${key}"`)
    .replace(/(href=['"])#([^'"]+)/g,(_,attr,key)=>`${attr}#${id}-${key}`)
    .replace(/width=['"][\d.]+pt['"] height=['"][\d.]+pt['"]/,`width="${math.widthEm}em" height="${math.heightEm}em"`)
    .replace('<svg ',`<svg class="latex-math ${display?'latex-display':'latex-inline'}" role="img" aria-label="${escape(math.tex)}" fill="currentColor" `);
  return svg;
}
