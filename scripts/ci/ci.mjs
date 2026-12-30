import { main, pnpm } from './local.mjs';

main('Uso: pnpm run ci\nInstala con lockfile congelado, ejecuta las pruebas, compila y verifica el sitio.', () => {
    const env = {
        ...process.env,
        CI: 'true',
        SITE_URL: 'https://ctai.example.com',
        VIRUSTOTAL_API_KEY: 'mock',
        ABUSEIPDB_API_KEY: 'mock',
        POLYSWARM_API_KEY: 'mock',
        OPENROUTER_API_KEY: 'mock',
        RATE_LIMIT_POINTS: '5',
        RATE_LIMIT_DURATION: '60',
    };
    delete env.NODE_ENV;
    pnpm(['install', '--frozen-lockfile'], env);
    pnpm(['run', 'test'], { ...env, NODE_ENV: 'test' });
    pnpm(['run', 'build'], { ...env, NODE_ENV: 'production' });
    pnpm(['run', 'test:site'], { ...env, NODE_ENV: 'test' });
});
