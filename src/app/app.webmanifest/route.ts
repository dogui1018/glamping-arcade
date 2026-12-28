import { appManifest } from '@/config/app'

export const GET = () => Response.json(appManifest('/'), { headers: { 'content-type': 'application/manifest+json' } })
