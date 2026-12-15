// The photo for each category, shared by the homepage tiles' files in
// public/Photos/categories. Used as the banner over a filtered shop or
// collections page. A category added later without a photo gets none.
const FILES: Record<string, string> = {
  dresses: "dresses",
  tops: "tops",
  bottoms: "bottoms",
  outerwear: "outerwear",
  shoes: "shoes",
  bags: "bags",
  jewellery: "jewelry",
  accessories: "accessories",
  scarves: "scarves",
  hats: "hats",
  belts: "belts",
  sunglasses: "sunglasses",
  watches: "watches",
  sets: "sets",
  loungewear: "loungewear",
  swimwear: "swimwear",
};

export function categoryPhoto(slug: string | null | undefined): string | undefined {
  const file = slug ? FILES[slug] : undefined;
  return file ? `/Photos/categories/${file}.jpg` : undefined;
}
