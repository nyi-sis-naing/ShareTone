export const SPLIT_PALETTE = [
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#EF4444', // Red
  '#3B82F6', // Blue
  '#8B5CF6', // Purple
  '#06B6D4', // Cyan
  '#EC4899', // Pink
];

/**
 * Assigns distinct colors to participants, preferring each user's avatarColor
 * when it does not collide with an already-assigned participant color.
 */
export function assignParticipantColors(participants = []) {
  const used = new Set();
  return participants.map((user) => {
    const preferred = user?.avatarColor;
    let color = preferred && !used.has(preferred.toLowerCase()) ? preferred : null;
    if (!color) {
      color =
        SPLIT_PALETTE.find((c) => !used.has(c.toLowerCase())) ||
        SPLIT_PALETTE[used.size % SPLIT_PALETTE.length];
    }
    used.add(color.toLowerCase());
    return color;
  });
}
