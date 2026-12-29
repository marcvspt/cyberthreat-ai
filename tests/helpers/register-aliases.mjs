import { registerHooks } from 'node:module';

registerHooks({
    resolve(specifier, context, nextResolve) {
        const resolved = specifier.startsWith('@/')
            ? new URL(`../../src/${specifier.slice(2)}`, import.meta.url).href
            : specifier;
        return nextResolve(resolved, context);
    },
});

// Cada prueba que simule un proveedor debe sustituir fetch con context.mock.method.
globalThis.fetch = async () => {
    throw new Error('Las consultas de red están prohibidas en las pruebas');
};
