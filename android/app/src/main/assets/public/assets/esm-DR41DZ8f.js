const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/web-Cjy-zVhM.js","assets/dist-DLMdeT6V.js"])))=>i.map(i=>d[i]);
import { n as registerPlugin } from "./dist-DLMdeT6V.js";
import { t as __vitePreload } from "./preload-helper-DCCMlpyX.js";
// node_modules/@capacitor/splash-screen/dist/esm/index.js
var SplashScreen = registerPlugin("SplashScreen", { web: () => __vitePreload(() => import("./web-Cjy-zVhM.js").then((m) => new m.SplashScreenWeb()), __vite__mapDeps([0,1])) });
export { SplashScreen };
