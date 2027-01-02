const LETTERS = 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
const DIGITS = '23456789';
const SYMBOLS = '!@#$%*-_';
const CHARACTERS = `${LETTERS}${DIGITS}${SYMBOLS}`;

export function generateTemporaryPassword(): string {
  const randomValues = new Uint32Array(20);
  crypto.getRandomValues(randomValues);

  const characters = [
    LETTERS[randomValues[0] % LETTERS.length],
    DIGITS[randomValues[1] % DIGITS.length],
    ...Array.from(
      randomValues.slice(2),
      (value) => CHARACTERS[value % CHARACTERS.length]
    ),
  ];

  for (let index = characters.length - 1; index > 0; index -= 1) {
    const swapIndex = randomValues[index] % (index + 1);
    [characters[index], characters[swapIndex]] = [
      characters[swapIndex],
      characters[index],
    ];
  }

  return characters.join('');
}
