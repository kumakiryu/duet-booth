import { gt as Link } from "./index-CS0LzYIn.js";
import { t as require_jsx_runtime } from "./vendor-react-D6YvSmbZ.js";
// src/components/layout/PageHeader.tsx
var import_jsx_runtime = require_jsx_runtime();
function PageHeader({ kicker, title, description, action, subNav }) {
	const hasSubNav = Boolean(subNav && subNav.length > 0);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: ["space-y-4 border-b border-hairline", hasSubNav ? "pb-0" : "pb-5"].join(" "),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col sm:flex-row sm:items-end justify-between gap-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-1 min-w-0",
				children: [
					kicker ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-medium text-muted",
						children: kicker
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-2xl sm:text-3xl font-bold tracking-tight text-ink",
						children: title
					}),
					description ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-muted max-w-xl leading-relaxed",
						children: description
					}) : null
				]
			}), action ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "shrink-0",
				children: action
			}) : null]
		}), hasSubNav && subNav ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
			"aria-label": "Section navigation",
			className: "flex items-center gap-5 sm:gap-6 overflow-x-auto pt-1",
			children: subNav.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
				to: item.to,
				"aria-current": item.active ? "page" : void 0,
				className: ["pb-3 -mb-px text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors duration-150", item.active ? "border-shutter text-ink" : "border-transparent text-muted hover:text-ink"].join(" "),
				children: item.label
			}, item.to))
		}) : null]
	});
}
export { PageHeader as t };
