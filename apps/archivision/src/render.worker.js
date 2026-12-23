import { trace } from "./still.js";
self.onmessage = (e) => {
  trace(e.data, (y, row) => self.postMessage({ y, row }));
  self.postMessage({ done: true });
};
