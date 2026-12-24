/**
 * The data of the test flight in the page `testFlightPage.php`.
 *
 * The page carries the flight in itself – the constant `FLIGHTS`, a line of
 * JSON for every version of the game in a nowdoc between
 * `<<<'FLIGHT_<VERSION>'` and `FLIGHT_<VERSION>` (this game has `zx` only).
 * `writeFlight` replaces that line (a version the page does not have yet is
 * added at the end of the constant) and leaves the rest of the file alone.
 */
import fs from 'node:fs';

/**
 * @param {string} file the page (`testFlightPage.php`; a link is followed)
 * @param {string} platform the version of the game (`zx`)
 * @param {Object} flight the data of the flight
 */
export function writeFlight(file, platform, flight) {
  const label = 'FLIGHT_'+platform.toUpperCase();
  const data = JSON.stringify(flight);
  if (data.includes('\n') || data.includes(label)) {
    throw new Error('the data of the flight do not fit the nowdoc '+label);
  }
  const page = fs.readFileSync(file, 'utf8');
  const entry = `    '${platform}' => <<<'${label}'\n${data}\n${label},\n`;
  const present = new RegExp(`^ *'${platform}' => <<<'${label}'\\n[^\\n]*\\n${label},\\n`, 'm');
  const end = /^ {2}\]; \/\/ FLIGHTS$/m;
  let next;
  if (present.test(page)) {
    next = page.replace(present, () => entry);
  } else if (end.test(page)) {
    next = page.replace(end, (line) => entry+line);
  } else {
    throw new Error(file+' has no constant FLIGHTS');
  }
  fs.writeFileSync(file, next);
}
