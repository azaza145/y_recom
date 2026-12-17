export type V3 = [number, number, number]
export interface Cam { yaw: number; pitch: number; dist: number; tx: number; ty: number; tz: number; fov?: number }
export interface CinemaPoint { id: string; p: V3; tone: string }
export interface Projected { id: string; tone: string; x: number; y: number; z: number; k: number; r: number }
export interface CinemaState {
  points: CinemaPoint[]; cam: Cam; highlight?: Map<string, number>; profile?: V3 | null
  links?: number; hover?: string | null; time?: number; dpr?: number; letterbox?: number
}
export const INK: string
export const ACCENT: string
export const ACCENT_LIGHT: string
export function cameraBasis(cam: Cam): { eye: V3; f: V3; r: V3; u: V3 }
export function projectPoint(p: V3, basis: ReturnType<typeof cameraBasis>, cam: Cam, w: number, h: number): { x: number; y: number; z: number; k: number } | null
export function drawCinema(g: CanvasRenderingContext2D, w: number, h: number, s: CinemaState): { points: Projected[]; profile: { x: number; y: number } | null }
export function damp(a: number, b: number, rate: number, dt: number): number
export function dampAngle(a: number, b: number, rate: number, dt: number): number
