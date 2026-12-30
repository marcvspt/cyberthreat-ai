import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const usage = 'Uso: pnpm run assets:brand\nRegenera los favicons, el icono de iOS y las imágenes sociales en public/.';
if (args.length === 1 && ['-h', '--help'].includes(args[0])) {
    console.log(usage);
    process.exit(0);
}
if (args.length) {
    console.error('Argumentos no admitidos.\n' + usage);
    process.exit(1);
}

const projectPath = path => fileURLToPath(new URL(`../../${path}`, import.meta.url));

// Usa el mismo motor de rasterización que Astro, sin instalar otra copia.
const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve('astro/package.json'))('sharp');
const icon = await readFile(projectPath('src/assets/icon.svg'), 'utf8');
const signal = await readFile(projectPath('src/assets/signal.svg'), 'utf8');
const group = (svg, transform) => `<g fill="none" transform="${transform}">${svg.replace(/^<svg[^>]*>/, '').replace('</svg>', '')}</g>`;
const canvas = (width, height, body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
    <rect width="100%" height="100%" fill="#0d1017"/>${body}</svg>`);

await writeFile(projectPath('public/favicon.svg'), icon);
await sharp(canvas(180, 180, group(icon, 'translate(18 18) scale(3)'))).png().toFile(projectPath('public/apple-touch-icon.png'));

const sizes = [16, 32, 48];
const header = Buffer.alloc(6 + sizes.length * 16);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
const chunks = [header];
let offset = header.length;
for (const [index, size] of sizes.entries()) {
    const png = await sharp(Buffer.from(icon)).resize(size, size).png().toBuffer();
    const entry = 6 + index * 16;
    header[entry] = header[entry + 1] = size;
    header.writeUInt16LE(1, entry + 4);
    header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(png.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    chunks.push(png);
    offset += png.length;
}
await writeFile(projectPath('public/favicon.ico'), Buffer.concat(chunks));

const social = (firstLine, secondLine, action) => canvas(1200, 630, `
    ${group(icon, 'translate(70 74) scale(1.25)')}
    ${group(signal, 'translate(786 135) scale(1.25)')}
    <g font-family="Arial, sans-serif" fill="white" font-weight="bold">
        <text x="148" y="118" font-size="40">CyberThreat <tspan fill="#c3a6fd">AI</tspan></text>
        <text x="72" y="260" font-size="62">${firstLine}</text>
        <text x="72" y="342" font-size="62">${secondLine}</text>
        <rect x="74" y="426" width="1052" height="108" rx="20" fill="#151923" stroke="#747f94"/>
        <circle cx="130" cy="475" r="15" fill="none" stroke="#c3a6fd" stroke-width="4"/>
        <path d="m141 486 12 12" stroke="#c3a6fd" stroke-width="4"/>
        <text x="180" y="493" font-size="36" font-family="Consolas, monospace" font-weight="normal">example.org</text>
        <rect x="794" y="440" width="318" height="80" rx="14" fill="#c3a6fd"/>
        <text x="953" y="492" font-size="32" fill="#0d1017" text-anchor="middle">${action}</text>
    </g>`);
await sharp(social('Analizador de', 'IP, dominios y hashes', 'Iniciar análisis')).png().toFile(projectPath('public/social.png'));
await sharp(social('IP address, domain', 'and hash analyzer', 'Start analysis')).png().toFile(projectPath('public/social-en.png'));
