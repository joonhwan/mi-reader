import { expect, test } from 'vitest';
import { kindOf } from '../src/kinds.ts';

test.each([
  ['md', ['a.md', 'A.MD', 'a.markdown', 'file:///D:/r.zip/a.md']],
  ['html', ['a.html', 'a.HTM']],
  ['tab', ['a.png', 'a.svg', 'a.pdf', 'a.xml', 'App.csproj', 'web.config']],
  ['none', ['a.zip', 'a.exe', 'a.docx', 'a.csv', 'Main.xaml', 'a.tar.gz']],
  ['code', ['a.ts', 'a.json', 'Dockerfile', '.gitignore', 'LICENSE', 'zip', 'md', 'a.mdx', 'a.xhtml2', 'a.b/zip']],
])('%s', (kind, names) => {
  for (const name of names) expect(kindOf(name), name).toBe(kind);
});
