import { t as require_jsx_runtime } from "./vendor-react-B9rQrGxd.js";
// src/components/ui/Tabs.tsx
var import_jsx_runtime = require_jsx_runtime();
/**
* Interactive segmented control using semantic button elements.
*/
function Tabs({ items, activeId, onChange, ariaLabel }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		role: "tablist",
		"aria-label": ariaLabel,
		className: "inline-flex items-center gap-1 p-1 rounded-xl bg-subtle border border-hairline max-w-full overflow-x-auto",
		children: items.map((item) => {
			const isActive = item.id === activeId;
			return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				role: "tab",
				"aria-selected": isActive,
				onClick: () => onChange(item.id),
				className: [
					"min-h-9 px-3.5 py-1.5 text-sm font-medium rounded-lg whitespace-nowrap shrink-0",
					"transition-colors duration-150 cursor-pointer",
					isActive ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink"
				].join(" "),
				children: item.label
			}, item.id);
		})
	});
}
export { Tabs as t };
