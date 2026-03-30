function isRegionalIndicatorCode(countryCode: string) {
  return /^[A-Z]{2}$/.test(countryCode);
}

export function getCountryEmoji(countryCode: string | null | undefined) {
  if (!countryCode) {
    return null;
  }

  const normalizedCode = countryCode.toUpperCase();

  if (!isRegionalIndicatorCode(normalizedCode)) {
    return null;
  }

  return [...normalizedCode]
    .map((char) => String.fromCodePoint(char.charCodeAt(0) + 127397))
    .join("");
}
