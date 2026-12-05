import { t as require_jsx_runtime } from "./vendor-react-B-rKNXdk.js";
// src/components/ui/Surface.tsx
var import_jsx_runtime = require_jsx_runtime();
var PADDING_CLASSES = {
	none: "",
	sm: "p-4",
	md: "p-6",
	lg: "p-6 sm:p-8"
};
/**
* Single-elevation studio paper container.
* Uses hairline border without competing drop shadows or nested card clutter.
*/
function Surface({ padding = "md", tone = "default", className = "", children, ...rest }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: [
			"rounded-2xl border border-hairline",
			tone === "subtle" ? "bg-subtle" : "bg-surface",
			PADDING_CLASSES[padding],
			className
		].join(" "),
		...rest,
		children
	});
}
export { Surface as t };
