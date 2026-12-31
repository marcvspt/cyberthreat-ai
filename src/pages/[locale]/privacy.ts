import type { APIRoute } from 'astro';
import { legalRedirect } from '@/lib/server/legal-redirect.ts';

export const GET: APIRoute = ({ params }) => legalRedirect('privacy', params.locale);
