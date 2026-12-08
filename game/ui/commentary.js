export function announce(match, text, seconds = 2) {
  match.message = text; match.messageTime = seconds;
}
