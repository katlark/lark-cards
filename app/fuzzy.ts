export function fuzzysearch(needle: string, haystack: string): boolean {
  const hlen = haystack.length;
  const nlen = needle.length;

  if (nlen > hlen) {
    return false;
  }

  if (nlen === hlen) {
    return needle === haystack;
  }

  outer: for (let index = 0, jIndex = 0; index < nlen; index++) {
    const nch = needle.charCodeAt(index);

    while (jIndex < hlen) {
      if (haystack.charCodeAt(jIndex++) === nch) {
        continue outer;
      }
    }

    return false;
  }

  return true;
}
