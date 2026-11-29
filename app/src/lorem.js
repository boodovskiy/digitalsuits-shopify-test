const OPENING = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.';

const WORDS = `
  lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore
  et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip
  ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla
  pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim
  id est laborum curabitur pretium tincidunt lacus nulla gravida orci a odio nullam varius turpis
  integer ultricies mauris vitae ultricies leo integer malesuada nunc vel risus commodo viverra
  maecenas accumsan lacus vel facilisis volutpat est velit egestas dui id ornare arcu odio
`
  .trim()
  .split(/\s+/);

function randomInt(min, max, random) {
  return min + Math.floor(random() * (max - min + 1));
}

function sentence(random) {
  const length = randomInt(6, 14, random);
  const words = Array.from({ length }, () => WORDS[Math.floor(random() * WORDS.length)]);

  // A comma in longer sentences makes the text read like the classic placeholder.
  if (length > 8) words[randomInt(3, length - 4, random)] += ',';

  const text = words.join(' ');
  return `${text[0].toUpperCase()}${text.slice(1)}.`;
}

function paragraph(random) {
  return Array.from({ length: randomInt(3, 5, random) }, () => sentence(random)).join(' ');
}

/**
 * Returns Lorem Ipsum paragraphs separated by a blank line. The first paragraph always starts with
 * the traditional opening sentence. `random` can be replaced in tests to get a stable result.
 */
export function generateLoremIpsum({ paragraphs = 2, random = Math.random } = {}) {
  const result = Array.from({ length: paragraphs }, () => paragraph(random));
  result[0] = `${OPENING} ${result[0]}`;
  return result.join('\n\n');
}
