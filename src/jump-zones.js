// All three distances are measured back from the leading edge, in metres.
export const megaZone = {entry: 7, centre: 4, exit: 1}

export function trampolineZone(speed, length = 3.4) {
  // A street jump (9.5t - 12t²) descends through 1.1 m at .65 s and
  // reaches the road at .79 s. Aim inside the mat at either end of the
  // painted window, leaving the forgiving collision lip as extra margin.
  const pace = speed / 3.6
  const entry = .78 * pace
  const exit = Math.max(1.1, .65 * pace - length + .2)
  return {entry, centre: (entry + exit) / 2, exit}
}
