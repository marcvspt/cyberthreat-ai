import { spawnSync } from 'node:child_process';
import { copyFileSync, lstatSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { main, pnpm, root } from './local.mjs';

const usage = 'Uso: pnpm run security\nRevisa dependencias, código y secretos. Requiere Git y Docker con contenedores Linux.';
const capture = { cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 };

function checkDocker() {
    const result = spawnSync('docker', ['info', '--format', '{{.OSType}}'], { ...capture, timeout: 30000 });
    if (result.error?.code === 'ENOENT') {
        throw new Error('No se encontró Docker. Instala Docker Desktop o Docker Engine y agrega docker al PATH.');
    }
    if (result.error || result.status !== 0) {
        throw new Error('Docker no responde. Inicia Docker Desktop o el servicio Docker y comprueba los permisos con docker info.');
    }
    if (result.stdout.trim() !== 'linux') throw new Error('Configura Docker para ejecutar contenedores Linux.');
}

function git(...args) {
    const result = spawnSync('git', args, capture);
    if (result.error?.code === 'ENOENT') throw new Error('Instala Git y agrega git al PATH.');
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error(`Falló git ${args[0]}. Comprueba el repositorio. ${result.stderr.trim()}`);
    return result.stdout;
}

// Limita el montaje a los archivos del proyecto, incluidos los nuevos que Git no ignora.
function copyWorkspace(target) {
    const files = git('ls-files', '-z', '--cached', '--others', '--exclude-standard');
    for (const file of files.split('\0')) {
        if (!file) continue;
        const source = join(root, file);
        if (!lstatSync(source, { throwIfNoEntry: false })?.isFile()) continue;
        const dest = join(target, file);
        mkdirSync(dirname(dest), { recursive: true });
        copyFileSync(source, dest);
    }
}

function bearer(dir) {
    const result = spawnSync('docker', [
        'run', '--rm', '--platform', 'linux/amd64', '-v', `${dir}:/tmp/scan:ro`,
        'ghcr.io/bearer/bearer:2.1.3-amd64',
        'scan', '/tmp/scan', '--no-extract', '--disable-version-check',
    ], { stdio: 'inherit' });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error('Bearer informó hallazgos o no pudo completar el análisis.');
}

function trufflehog(mount, args) {
    const user = process.getuid ? ['--user', `${process.getuid()}:${process.getgid()}`] : [];
    const result = spawnSync('docker', [
        'run', '--rm', '--network', 'none', '-v', mount, ...user, '-e', 'HOME=/tmp',
        'ghcr.io/trufflesecurity/trufflehog:3.101.0', ...args,
        '--no-update', '--no-verification', '--fail', '--json',
    ], capture);
    if (result.error) throw result.error;
    // Nunca publicar el JSON original, stderr ni errores de parseo que incluyan fragmentos.
    for (const line of result.stdout.split('\n')) {
        if (!line.trim()) continue;
        try {
            const { DetectorName, SourceMetadata } = JSON.parse(line);
            const data = SourceMetadata.Data;
            console.log(JSON.stringify({
                detector: DetectorName, file: data.Git?.file ?? data.Filesystem?.file, commit: data.Git?.commit,
            }));
        } catch {
            throw new Error('TruffleHog devolvió un resultado que no se pudo interpretar.');
        }
    }
    if (result.status === 183) throw new Error('TruffleHog detectó posibles secretos.');
    if (result.status !== 0) throw new Error(`Falló TruffleHog (${result.signal ?? result.status}). Revisa la imagen, el montaje y los permisos de Docker.`);
}

function history() {
    const head = git('rev-parse', '--verify', 'HEAD').trim();
    const upstream = spawnSync('git', ['rev-parse', '--verify', '--quiet', '@{upstream}'], capture);
    if (upstream.error) throw upstream.error;
    const range = [];
    if (upstream.status === 0) {
        const base = git('merge-base', upstream.stdout.trim(), head).trim();
        if (base === head) return console.log('Sin commits locales pendientes.');
        range.push('--since-commit', base);
    } else {
        console.log('Sin referencia remota disponible. Se revisará todo el historial de HEAD.');
    }
    trufflehog(`${root}:/repo:ro`, ['git', 'file:///repo', '--branch', head, ...range]);
}

main(usage, () => {
    checkDocker();
    git('rev-parse', '--show-toplevel');
    const dir = mkdtempSync(join(tmpdir(), 'ctai-'));
    try {
        copyWorkspace(dir);
        const checks = [
            ['Dependencias', () => pnpm(['audit', '--audit-level', 'high'])],
            ['Código', () => bearer(dir)],
            ['Secretos en archivos locales', () => trufflehog(`${dir}:/scan:ro`, ['filesystem', '/scan'])],
            ['Secretos en commits', history],
        ];
        for (const [name, check] of checks) {
            console.log(`\n> ${name}`);
            try {
                check();
            } catch (error) {
                console.error(`${name}: ${error.message}`);
                process.exitCode = 1;
            }
        }
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
});
