export function GET({ }) {
    return new Response(JSON.stringify({ status: 'ok' }), {
        status: 200,
        headers: {
            'X-Robots-Tag': 'noindex',
            "Content-Type": "application/json",
        },
    });
}
