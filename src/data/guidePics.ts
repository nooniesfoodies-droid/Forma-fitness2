/**
 * Your own 3D anatomical pictures (start left, finish right, working muscles in red).
 * Drop a file named `<exercise or warm-up id>.jpg` into src/assets/guide-pics and it is used automatically.
 */
let GUIDE_PIC_URLS: Record<string, string> = {};
try {
  GUIDE_PIC_URLS = import.meta.glob('../assets/guide-pics/*.jpg', {
    eager: true,
    query: '?url',
    import: 'default',
  }) as Record<string, string>;
} catch {
  // Not running under Vite (e.g. unit tests): no pictures.
}

export function getGuidePic(id: string): string | undefined {
  return GUIDE_PIC_URLS[`../assets/guide-pics/${id}.jpg`];
}
