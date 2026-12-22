const USER_COLORS = [
  "#e87979",
  "#e5ad65",
  "#8bc98b",
  "#78b9df",
  "#b99ae8",
  "#e58bc4",
  "#82c9c0",
  "#d1b76e",
  "#91a9e8",
  "#d99572",
  "#a8c77d",
  "#c49ae0",
];

export function getUsernameColor(
  viewerId: string,
  profileId: string
): string {
  const value = `${viewerId}:${profileId}`;

  let hash = 0;

  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }

  return USER_COLORS[Math.abs(hash) % USER_COLORS.length];
}
