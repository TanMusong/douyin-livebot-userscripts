export const welcomeEmojis = ['👋', '😊', '🙂', '🌟', '✨', '💫', '🎉', '🎊'];
export const highLevelWelcomeEmojis = ['🌟', '✨', '💫', '⭐', '👑', '💎'];
export const likeEmojis = ['❤️', '💕', '😍', '🥰', '💖', '🌸', '💐', '🎁'];
export const giftEmojis = ['🎁', '🎉', '💖', '✨', '🌟', '💐'];

export function getRandomEmoji(emojiArray: string[]): string {
  return emojiArray[Math.floor(Math.random() * emojiArray.length)];
}
