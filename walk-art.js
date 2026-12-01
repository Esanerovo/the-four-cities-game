/* global fetch, Image */
export async function loadTegaWalk() {
  return Promise.all(
    Array.from({ length: 4 }, async (_, pair) => {
      const base = 'assets/characters/walk/tega-' + pair;
      const response = await fetch(base + '.json');
      if (!response.ok) throw Error('Walking artwork unavailable');
      const data = await response.json(),
        image = new Image();
      image.src = base + '.png';
      await image.decode();
      return { data, image };
    }),
  );
}
