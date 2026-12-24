import { writeFileSync } from 'node:fs';
import { schemaText } from '../schemas/archive';

writeFileSync('schemas/archive.schema.json', schemaText());
