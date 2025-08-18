export function extractUrlFromMessage(message) {
  const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/gi;
  const match = message.match(urlRegex);

  if (match && match.length > 0) {
    let url = match[0];
    if (url.startsWith("www.")) {
      url = "https://" + url;
    }
    return url;
  }

  return null;
}