import process from 'node:process';
import dotenv from 'dotenv';

import { main } from './seed/cli.js';

dotenv.config();
process.exitCode = await main();
