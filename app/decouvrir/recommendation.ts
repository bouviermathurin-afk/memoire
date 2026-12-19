
export type RecommendationStats = {
  unique_viewers: number;
  impressions_count: number;
  likes_count: number;
  completed_views: number;
  saves_count: number;
  reactions_count: number;
};

export function calculateRecommendationScore(
  stats: RecommendationStats,
  createdAt: string
): number {
  const impressions = Math.max(stats.impressions_count, 1);

  const likeRate = stats.likes_count / impressions;
  const completionRate = stats.completed_views / impressions;
  const saveRate = stats.saves_count / impressions;

  // Les premières réactions de personnes différentes
  // donnent une priorité de test à une nouvelle publication.
  const testProgress = Math.min(stats.unique_viewers / 1000, 1);

  const initialTestBonus =
    stats.unique_viewers < 1000
      ? 1 + (1 - testProgress) * 0.5
      : 1;

  // La fraîcheur diminue progressivement avec le temps.
  const ageInHours = Math.max(
    0,
    (Date.now() - new Date(createdAt).getTime()) / 3600000
  );

  const freshness = Math.exp(-ageInHours / 168);

  // Score basé sur les réactions et la qualité de visionnage.
  const engagement =
    likeRate * 4 +
    completionRate * 3 +
    saveRate * 5;

  return (
    (engagement + 0.1) *
    initialTestBonus *
    (0.5 + freshness)
  );
}
