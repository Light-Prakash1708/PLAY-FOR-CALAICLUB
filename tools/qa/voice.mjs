// Voice-command phrase matching (pure function, runs in Node).
import { matchCommand } from '../../src/battle/VoiceCommands.js';
const cases = [['form up on me', 'form'], ['cover me!', 'cover'], ['focus my target', 'focus'], ['attack target', 'focus'], ['weapons free', 'free'], ['nice shot', 'nice'], ['thank you', 'thanks'], ['mayday mayday', 'help'], ['on my way', 'omw'], ['mark that', 'ping'], ['what is for lunch', null]];
const bad = cases.filter(([t, want]) => matchCommand(t) !== want);
console.log(`${bad.length ? 'FAIL' : 'PASS'}  voice: ${cases.length - bad.length}/${cases.length} phrases understood ${bad.length ? JSON.stringify(bad) : ''}`);
