export function isTouchLayout(state) {
  if (state?.settings?.touchControls === false) return false;
  try {
    return matchMedia('(pointer: coarse)').matches || innerWidth < 800;
  } catch {
    return false;
  }
}
