export interface TrailerData { tone: string; far: string[]; mid: string[]; near: string[]; steps?: number; label?: string }
export const TONES: string[]
export const P: number
export function topicSlug(topic: string): string
export function drawTrailer(g: CanvasRenderingContext2D, w: number, h: number, d: TrailerData, t: number, loop?: boolean): void
export function topicLayers(topic: string, resources: { topic: string; tags: string[]; views: number; title: string }[]): Omit<TrailerData, 'tone'>
export function lessonLayers(r: { title: string; description: string; tags: string[]; kind: string }): Omit<TrailerData, 'tone'>
