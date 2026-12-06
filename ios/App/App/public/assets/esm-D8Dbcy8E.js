const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/web-BlgtPRqV.js","assets/dist-DLMdeT6V.js"])))=>i.map(i=>d[i]);
import { n as registerPlugin } from "./dist-DLMdeT6V.js";
import { t as __vitePreload } from "./preload-helper-DCCMlpyX.js";
// node_modules/@capacitor/app/dist/esm/index.js
var App = registerPlugin("App", { web: () => __vitePreload(() => import("./web-BlgtPRqV.js").then((m) => new m.AppWeb()), __vite__mapDeps([0,1])) });
export { App };
