// Draws the sounds away from the game, so that it never waits for them.
import { render } from './Sounds.js';

self.onmessage = ({ data: [name, version] }) => {
  const samples = render(name, version);
  self.postMessage([name, version, samples], [samples.buffer]);
};
