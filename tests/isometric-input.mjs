// Ground-coordinate travel uses paired screen keys after the isometric input change.
export function worldKeys(key) {
  return (
    {
      w: ['w', 'd'],
      a: ['a', 'w'],
      s: ['s', 'a'],
      d: ['d', 's'],
      ArrowUp: ['ArrowUp', 'ArrowRight'],
      ArrowLeft: ['ArrowLeft', 'ArrowUp'],
      ArrowDown: ['ArrowDown', 'ArrowLeft'],
      ArrowRight: ['ArrowRight', 'ArrowDown'],
    }[key] ?? [key]
  );
}
export async function groundDown(page, key) {
  await Promise.all(worldKeys(key).map((control) => page.keyboard.down(control)));
}
export async function groundUp(page, key) {
  await Promise.all(worldKeys(key).map((control) => page.keyboard.up(control)));
}
