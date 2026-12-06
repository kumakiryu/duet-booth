import { Kt as Compass } from "./vendor-icons-BkaLwKQl.js";
import { V as Button, _t as useRouter, t as EmptyState } from "./index-1IvEd3t8.js";
import { t as require_jsx_runtime } from "./vendor-react-B9rQrGxd.js";
// src/pages/NotFoundPage.tsx
var import_jsx_runtime = require_jsx_runtime();
function NotFoundPage({ pathname }) {
	const { navigate } = useRouter();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "py-10",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyState, {
			icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Compass, {
				className: "w-5 h-5",
				"aria-hidden": "true"
			}),
			kicker: `Route not found · ${pathname}`,
			title: "We couldn't find that studio room",
			description: "The address you opened doesn't match an active DuetBooth screen. Return to your workspace or the landing page.",
			action: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "primary",
				onClick: () => navigate("/home"),
				children: "Go to Home"
			}),
			secondaryAction: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "secondary",
				onClick: () => navigate("/"),
				children: "Landing Page"
			})
		})
	});
}
export { NotFoundPage };
