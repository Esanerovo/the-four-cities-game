/* global fetch, Image */
export async function loadTegaRun() {
  return Promise.all(
    Array.from({ length: 2 }, async (_, pair) => {
      const base = 'assets/characters/run-reference/tega-' + pair;
      const response = await fetch(base + '.json');
      if (!response.ok) throw Error('Running artwork unavailable');
      const data = await response.json(),
        image = new Image();
      image.src = base + '.png';
      await image.decode();
      return { data, image };
    }),
  );
}
