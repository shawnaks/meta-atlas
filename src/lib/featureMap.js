/**
 * Maps world-atlas TopoJSON feature ids to one atlas guide slug.
 * When two guides share a polygon (e.g. a country and a subdivision guide),
 * the primary country wins: guides whose `code` matches `iso2` sort first.
 */
export function buildFeatureToSlug(guides, allowedSlugs = null) {
  const ordered = [...guides]
    .filter((g) => g.isLocation && g.featureId && (!allowedSlugs || allowedSlugs.has(g.slug)))
    .sort((a, b) => Number(b.code === b.iso2) - Number(a.code === a.iso2));
  const map = {};
  for (const g of ordered) if (!map[g.featureId]) map[g.featureId] = g.slug;
  return map;
}
