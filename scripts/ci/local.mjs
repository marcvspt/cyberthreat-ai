import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../..', import.meta.url));

export function main(usage, run) {
    const args = process.argv.slice(2);
    if (args.length === 1 && ['-h', '--help'].includes(args[0])) {
        console.log(usage);
        return;
    }
    try {
        if (args.length) throw new Error('Argumentos no admitidos.\n' + usage);
        if (Number(process.versions.node.split('.')[0]) < 26) {
            throw new Error('Se requiere Node.js 26 o superior.');
        }
        if (!process.env.npm_execpath) throw new Error('Ejecuta el comando con pnpm.\n' + usage);
        run();
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}

// Reutiliza el pnpm del proceso padre sin depender de pnpm.cmd ni de un shell.
export function pnpm(args, env = process.env) {
    const cli = process.env.npm_execpath;
    const standalone = /\.exe$/i.test(cli) || !/\.[cm]?js$/i.test(cli);
    console.log(`\n> pnpm ${args.join(' ')}`);
    const result = spawnSync(standalone ? cli : process.execPath, standalone ? args : [cli, ...args], {
        cwd: root, env, stdio: 'inherit',
    });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(`Falló pnpm ${args.join(' ')} (${result.signal ?? result.status}).`);
}
