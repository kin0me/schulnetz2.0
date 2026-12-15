import { formatSwissDate } from './grades';

const dateKey = (date) => {
  const match = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(formatSwissDate(date) || '');
  return match ? `${match[3]}-${match[2].padStart(2, '0')}-${match[1].padStart(2, '0')}` : '';
};

const nameKey = (name) => String(name || '')
  .toLowerCase()
  .normalize('NFD')
  .replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, ' ')
  .trim();

const numbersIn = (key) => (key.match(/\d+/g) || []).join(' ');

const editDistance = (a, b) => {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const next = [i];
    for (let j = 1; j <= b.length; j += 1) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[b.length];
};

// L'IA peut lire le même nom légèrement différemment d'un scan à l'autre.
// Des numéros différents ("LB1" / "LB2") désignent toujours deux contrôles.
const isSimilarName = (a, b) => {
  if (!a || !b) return false;
  if (a === b) return true;
  if (numbersIn(a) !== numbersIn(b)) return false;
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  if (short.length >= 4 && long.includes(short)) return true;
  return editDistance(a, b) / long.length <= 0.2;
};

const compare = (stored, scanned) => {
  const [storedDate, scannedDate] = [dateKey(stored.date), dateKey(scanned.date)];
  const [storedName, scannedName] = [nameKey(stored.name), nameKey(scanned.name)];
  const sameGrade = Math.abs(parseFloat(stored.grade) - parseFloat(scanned.grade)) < 0.005;
  const similarName = isSimilarName(storedName, scannedName);

  if (storedDate && scannedDate) {
    if (storedDate !== scannedDate) return null;
    if (similarName) return sameGrade ? 'duplicate' : 'conflict';
    const differentNumbers = storedName && scannedName && numbersIn(storedName) !== numbersIn(scannedName);
    return sameGrade && !differentNumbers ? 'duplicate' : null;
  }

  // Date inconnue d'un côté (ex. note saisie à la main)
  return sameGrade && (similarName || !storedName || !scannedName) ? 'duplicate' : null;
};

/**
 * Crée un détecteur de doublons pour les contrôles d'une matière ou d'un module.
 * Chaque note enregistrée ne peut correspondre qu'à une seule ligne du scan.
 * @param {Array} storedControls - Contrôles déjà enregistrés ({date, name, grade})
 * @returns {(control: Object) => 'new'|'duplicate'|'conflict'} 'conflict' : même
 *   contrôle déjà enregistré avec une autre note
 */
export const createDuplicateChecker = (storedControls = []) => {
  const available = [...storedControls];
  const seen = [];

  return (control) => {
    // Lignes d'un même scan : distinctes sauf si date et nom sont identiques
    const repeated = seen.find(s =>
      dateKey(s.date) === dateKey(control.date) && nameKey(s.name) === nameKey(control.name)
    );
    seen.push(control);
    if (repeated) {
      return Math.abs(repeated.grade - control.grade) < 0.005 ? 'duplicate' : 'conflict';
    }

    const candidates = available
      .map(stored => ({ stored, status: compare(stored, control), dated: Boolean(dateKey(stored.date)) }))
      .filter(({ status }) => status);
    const match = candidates.find(c => c.dated && c.status === 'duplicate')
      || candidates.find(c => c.status === 'conflict')
      || candidates[0];
    if (!match) return 'new';

    available.splice(available.indexOf(match.stored), 1);
    return match.status;
  };
};
