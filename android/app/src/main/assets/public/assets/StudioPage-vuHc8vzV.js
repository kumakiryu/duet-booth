import { Ct as ImagePlus, Gt as Copy, H as RotateCw, Ht as Ellipsis, K as Redo2, S as Sticker, T as Sparkles, U as RotateCcw, Ut as Download, Wt as Crop, Zt as CircleCheck, _ as Trash2, b as TextAlignCenter, dn as ArrowUp, h as Type, hn as ArrowDown, ht as LayoutGrid, in as Camera, jt as Frame, k as SlidersVertical, m as Undo2, mn as ArrowLeft, mt as LoaderCircle, nt as Moon, on as Calendar, qt as CloudUpload, t as X, tt as Move, v as TextAlignStart, vn as require_react, x as Sun, y as TextAlignEnd, zt as FileImage } from "./vendor-icons-BkaLwKQl.js";
import { C as applyColorAndFilterPipeline, D as getFilterPreset, E as FILTER_PRESETS, F as Alert, O as hasNonDefaultAdjustments, T as DEFAULT_ADJUSTMENTS, V as Button, W as useToast, _t as useRouter, at as useAuth, c as PHOTOBOOTH_LAYOUTS, l as getPhotoboothLayout, mt as useTheme, w as ADJUSTMENT_DEFINITIONS } from "./index-1IvEd3t8.js";
import { t as Surface } from "./Surface-CyGDDIwZ.js";
import { $ as renderBoothFrameOnCanvas, A as updateFrameThickness, B as FRAME_PRESETS, C as setFilterIntensity, D as updateCropTransform, E as updateBoothFrame, F as STUDIO_FONTS, H as getFramePreset, I as TEXT_COLOR_SWATCHES, L as drawVectorStickerOnCanvas, M as DATE_STAMP_FORMATS, N as STICKER_CATALOG, O as updateFrameCaption, P as STICKER_CATEGORIES, R as getStudioFont, S as rotateTargetBy90, T as updateAdjustment, U as SaveToGalleryModal, V as computeFrameInsets, W as LayoutPreviewGraphic, X as BOOTH_FRAMES, Z as FrameAssetCache, _ as duplicateLayer, a as getStudioHandoffSession, b as resetAllAdjustments, c as addDateStampLayer, d as applyFilterPreset, et as resolveSanrioFramedSlotLayout, f as areRecipesEqual, g as deleteLayer, h as createInitialRecipe, i as getLatestStudioHandoffSession, j as updateLayer, k as updateFrameStyle, l as addStickerLayer, m as computeCropForAspectRatio, n as createLocalSampleStudioSession, p as clampCropTransform, q as resolveDualSlotSplit, r as createStudioPayloadFromFiles, s as DEFAULT_CROP_TRANSFORM, u as addTextLayer, v as getActiveCropTransform, w as switchStudioLayout, x as resetCropTransform, y as reorderLayer, z as FRAME_CATEGORIES } from "./handoff-store-Dm1Rjejq.js";
import { t as require_jsx_runtime } from "./vendor-react-B9rQrGxd.js";
import { i as fetchAuthenticatedMediaBlob } from "./gallery-client-CunSZEsZ.js";
// src/components/studio/VectorStickerThumb.tsx
var import_react = require_react();
var import_jsx_runtime = require_jsx_runtime();
function VectorStickerThumb({ vectorId, className = "w-10 h-10" }) {
	const canvasRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		const canvas = canvasRef.current;
		if (!canvas) return;
		const ctx = canvas.getContext("2d");
		if (!ctx) return;
		ctx.clearRect(0, 0, canvas.width, canvas.height);
		ctx.save();
		ctx.translate(canvas.width / 2, canvas.height / 2);
		const s = canvas.width * .82 / 100;
		ctx.scale(s, s);
		drawVectorStickerOnCanvas(ctx, vectorId);
		ctx.restore();
	}, [vectorId]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", {
		ref: canvasRef,
		width: 80,
		height: 80,
		"aria-hidden": "true",
		className
	});
}
// src/components/studio/StudioToolPanels.tsx
var STUDIO_TOOL_TABS = [
	{
		id: "filters",
		label: "Filters",
		icon: Sparkles
	},
	{
		id: "adjust",
		label: "Adjust",
		icon: SlidersVertical
	},
	{
		id: "frames",
		label: "Frames",
		icon: Frame
	},
	{
		id: "stickers",
		label: "Stickers",
		icon: Sticker
	},
	{
		id: "text",
		label: "Text",
		icon: Type
	},
	{
		id: "crop",
		label: "Crop",
		icon: Crop
	},
	{
		id: "layout",
		label: "Layout",
		icon: LayoutGrid
	}
];
var ASPECT_PRESETS = [
	{
		id: "original",
		label: "Original"
	},
	{
		id: "free",
		label: "Free"
	},
	{
		id: "1:1",
		label: "1:1"
	},
	{
		id: "4:5",
		label: "4:5"
	},
	{
		id: "4:3",
		label: "4:3"
	},
	{
		id: "16:9",
		label: "16:9"
	}
];
function StudioToolPanels({ activeTab, session, recipe, selectedLayerId, cropTarget, onChangeCropTarget, onSelectFilter, onLiveFilterIntensity, onCommitSliderDrag, onLiveAdjustment, onResetSingleAdjustment, onResetAllAdjustments, onSelectFrame, onSelectBoothFrame, onLiveFrameThickness, onUpdateFrameCaption, onAddSticker, onAddText, onAddDateStamp, onSelectLayer, onCommitLayerPatch, onLiveLayerPatch, onDeleteLayer, onDuplicateLayer, onReorderLayer, onUpdateCrop, onRotate90, onResetCrop, onSwitchLayout }) {
	const [frameCategory, setFrameCategory] = (0, import_react.useState)("all");
	const [mobileFrameTab, setMobileFrameTab] = (0, import_react.useState)("sanrio");
	const [activeAdjustKey, setActiveAdjustKey] = (0, import_react.useState)(ADJUSTMENT_DEFINITIONS[0].key);
	const [stickerCategory, setStickerCategory] = (0, import_react.useState)("cute");
	const [dateStampFormat, setDateStampFormat] = (0, import_react.useState)("film_quartz");
	const [dragBaseline, setDragBaseline] = (0, import_react.useState)(null);
	const selectedLayer = recipe.layers.find((l) => l.id === selectedLayerId) ?? null;
	const activeLayout = getPhotoboothLayout(recipe.layoutId);
	const activeFrame = getFramePreset(recipe.frameId);
	const activeCrop = getActiveCropTransform(recipe, cropTarget);
	const beginSliderDrag = () => {
		if (!dragBaseline) setDragBaseline(recipe);
	};
	const endSliderDrag = () => {
		if (dragBaseline) {
			onCommitSliderDrag(dragBaseline);
			setDragBaseline(null);
		}
	};
	if (activeTab === "filters") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-2.5 lg:space-y-5",
		"data-testid": "studio-panel-filters",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "hidden lg:flex items-center justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
					className: "font-display text-sm font-semibold text-ink",
					children: "Color Filters (10)"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted",
					children: "Non-destructive presets rendered identically in preview and export."
				})] }), recipe.filterId !== "original" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => onSelectFilter("original"),
					className: "text-xs font-medium text-shutter hover:underline cursor-pointer",
					children: "Reset"
				}) : null]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl bg-subtle border border-hairline px-3 py-2 lg:p-3 flex items-center gap-3 lg:block lg:space-y-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2 text-xs shrink-0 lg:w-full",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							htmlFor: "filter-intensity-slider",
							className: "font-medium text-ink",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "lg:hidden",
								children: "Strength"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "hidden lg:inline",
								children: "Filter Intensity"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-mono text-muted hidden lg:inline",
							children: [recipe.filterIntensity, "%"]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						id: "filter-intensity-slider",
						"data-testid": "studio-filter-intensity",
						type: "range",
						min: 0,
						max: 100,
						step: 1,
						disabled: recipe.filterId === "original",
						value: recipe.filterIntensity,
						onPointerDown: beginSliderDrag,
						onPointerUp: endSliderDrag,
						onKeyUp: endSliderDrag,
						onChange: (e) => onLiveFilterIntensity(Number(e.target.value)),
						className: "flex-1 lg:w-full accent-[var(--color-shutter)] disabled:opacity-40 cursor-pointer"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "font-mono text-[11px] text-muted w-8 text-right shrink-0 lg:hidden",
						children: [recipe.filterIntensity, "%"]
					}),
					recipe.filterId !== "original" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => onSelectFilter("original"),
						className: "lg:hidden text-[11px] font-medium text-shutter hover:underline cursor-pointer shrink-0",
						children: "Reset"
					}) : null
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex overflow-x-auto gap-2 pb-1 no-scrollbar lg:grid lg:grid-cols-2 lg:gap-2.5 lg:overflow-visible lg:pb-0",
				children: FILTER_PRESETS.map((preset) => {
					const active = recipe.filterId === preset.id;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						"aria-pressed": active,
						"data-testid": `studio-filter-${preset.id}`,
						onClick: () => onSelectFilter(preset.id),
						className: ["w-[88px] shrink-0 lg:w-auto text-left rounded-xl border p-2 lg:p-2.5 transition-colors cursor-pointer space-y-1.5 lg:space-y-2", active ? "bg-surface border-shutter ring-1 ring-shutter/30" : "bg-surface border-hairline hover:border-hairline-strong"].join(" "),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-10 lg:h-9 w-full rounded-lg border border-black/10",
							style: { background: preset.swatchGradient }
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-display text-[11px] lg:text-xs font-semibold text-ink leading-tight truncate lg:whitespace-normal",
							children: preset.name
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "hidden lg:block text-[11px] text-muted line-clamp-2 mt-0.5 leading-snug",
							children: preset.description
						})] })]
					}, preset.id);
				})
			})
		]
	});
	if (activeTab === "adjust") {
		const anyChanged = hasNonDefaultAdjustments(recipe.adjustments);
		const activeAdjustDef = ADJUSTMENT_DEFINITIONS.find((d) => d.key === activeAdjustKey) ?? ADJUSTMENT_DEFINITIONS[0];
		const activeAdjustVal = recipe.adjustments[activeAdjustDef.key];
		const activeAdjustModified = activeAdjustVal !== DEFAULT_ADJUSTMENTS[activeAdjustDef.key];
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-2.5 lg:space-y-4",
			"data-testid": "studio-panel-adjust",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "hidden lg:flex items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "font-display text-sm font-semibold text-ink",
						children: "Image Adjustments (8)"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted",
						children: "Real-time tonal & white-balance controls."
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "ghost",
						disabled: !anyChanged,
						onClick: onResetAllAdjustments,
						"data-testid": "studio-adjust-reset-all",
						children: "Reset All"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "lg:hidden space-y-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex overflow-x-auto gap-1.5 pb-0.5 no-scrollbar",
						children: ADJUSTMENT_DEFINITIONS.map((def) => {
							const val = recipe.adjustments[def.key];
							const modified = val !== DEFAULT_ADJUSTMENTS[def.key];
							const selected = def.key === activeAdjustDef.key;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"aria-pressed": selected,
								onClick: () => setActiveAdjustKey(def.key),
								className: ["shrink-0 min-h-[38px] px-2.5 py-1.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap", selected ? "bg-shutter text-shutter-ink border-shutter" : modified ? "bg-subtle text-ink border-shutter/60" : "bg-surface text-ink-secondary border-hairline"].join(" "),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: def.label }), modified ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `text-[10px] font-mono ${selected ? "text-shutter-ink/90" : "text-shutter"}`,
									children: def.formatValue(val)
								}) : null]
							}, def.key);
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl bg-subtle border border-hairline p-3 space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2 text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									htmlFor: `mobile-adjust-${activeAdjustDef.key}`,
									className: "font-semibold text-ink",
									children: activeAdjustDef.label
								}), activeAdjustModified ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => onResetSingleAdjustment(activeAdjustDef.key),
									className: "text-[11px] font-mono text-shutter hover:underline cursor-pointer",
									children: "reset"
								}) : null]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `font-mono ${activeAdjustModified ? "text-shutter font-semibold" : "text-muted"}`,
									children: activeAdjustDef.formatValue(activeAdjustVal)
								}), anyChanged ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: onResetAllAdjustments,
									className: "text-[11px] font-medium text-muted hover:text-ink underline cursor-pointer",
									children: "Reset all"
								}) : null]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: `mobile-adjust-${activeAdjustDef.key}`,
							type: "range",
							min: activeAdjustDef.min,
							max: activeAdjustDef.max,
							step: activeAdjustDef.step,
							value: activeAdjustVal,
							onPointerDown: beginSliderDrag,
							onPointerUp: endSliderDrag,
							onKeyUp: endSliderDrag,
							onChange: (e) => onLiveAdjustment(activeAdjustDef.key, Number(e.target.value)),
							className: "w-full accent-[var(--color-shutter)] cursor-pointer"
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "hidden lg:block space-y-3.5",
					children: ADJUSTMENT_DEFINITIONS.map((def) => {
						const val = recipe.adjustments[def.key];
						const modified = val !== DEFAULT_ADJUSTMENTS[def.key];
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									htmlFor: `adjust-${def.key}`,
									className: "font-medium text-ink flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: def.label }), modified ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => onResetSingleAdjustment(def.key),
										className: "text-[11px] font-mono text-shutter hover:underline cursor-pointer",
										children: "reset"
									}) : null]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `font-mono ${modified ? "text-shutter font-medium" : "text-muted"}`,
									children: def.formatValue(val)
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: `adjust-${def.key}`,
								"data-testid": `studio-slider-${def.key}`,
								type: "range",
								min: def.min,
								max: def.max,
								step: def.step,
								value: val,
								onPointerDown: beginSliderDrag,
								onPointerUp: endSliderDrag,
								onKeyUp: endSliderDrag,
								onChange: (e) => onLiveAdjustment(def.key, Number(e.target.value)),
								className: "w-full accent-[var(--color-shutter)] cursor-pointer"
							})]
						}, def.key);
					})
				})
			]
		});
	}
	if (activeTab === "frames") {
		const activeBoothFrameId = recipe.boothFrameId ?? "none";
		const bakedLegacyPhoto = Boolean(session.sourceHasBakedBoothFrame);
		const sanrioFrames = BOOTH_FRAMES.filter((bf) => bf.id !== "none");
		const filteredOutputFrames = frameCategory === "all" ? FRAME_PRESETS : FRAME_PRESETS.filter((f) => f.category === frameCategory);
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-2.5 lg:space-y-6",
			"data-testid": "studio-panel-frames",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "lg:hidden flex items-center justify-between gap-1.5",
					role: "tablist",
					"aria-label": "Frame sections",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center gap-1.5 flex-1 min-w-0",
						children: [
							{
								id: "sanrio",
								label: `Sanrio (${sanrioFrames.length})`
							},
							{
								id: "borders",
								label: `Borders (${FRAME_PRESETS.length})`
							},
							{
								id: "style",
								label: "Border Size"
							}
						].map((sub) => {
							const active = mobileFrameTab === sub.id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								role: "tab",
								"aria-selected": active,
								onClick: () => setMobileFrameTab(sub.id),
								className: ["px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer whitespace-nowrap", active ? "bg-shutter text-shutter-ink border-shutter" : "bg-surface text-ink-secondary border-hairline"].join(" "),
								children: sub.label
							}, sub.id);
						})
					}), mobileFrameTab === "sanrio" && activeBoothFrameId !== "none" && !bakedLegacyPhoto ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => onSelectBoothFrame("none"),
						className: "text-[11px] font-semibold text-shutter hover:underline cursor-pointer shrink-0",
						children: "Clear"
					}) : null]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `${mobileFrameTab === "sanrio" ? "block" : "hidden"} lg:block space-y-2 lg:space-y-2.5`,
					"data-testid": "studio-sanrio-frames-section",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hidden lg:flex items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
							className: "font-display text-sm font-semibold text-ink",
							children: [
								"Sanrio Collection (",
								sanrioFrames.length,
								")"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted",
							children: "Licensed character photo frames fitted aspect-true to every shot."
						})] }), activeBoothFrameId !== "none" && !bakedLegacyPhoto ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"data-testid": "studio-booth-frame-none",
							onClick: () => onSelectBoothFrame("none"),
							className: "text-xs font-semibold text-shutter hover:underline cursor-pointer shrink-0",
							children: "Remove"
						}) : null]
					}), bakedLegacyPhoto ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] text-muted rounded-lg bg-subtle border border-hairline px-2.5 py-2",
						children: "This saved image already includes its original baked frame. You can still customize the outer output border below."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex overflow-x-auto gap-2 pb-1 no-scrollbar lg:grid lg:grid-cols-2 lg:gap-2.5 lg:overflow-visible lg:pb-0",
						children: sanrioFrames.map((bf) => {
							const active = activeBoothFrameId === bf.id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"aria-pressed": active,
								"data-testid": `studio-booth-frame-${bf.id}`,
								onClick: () => onSelectBoothFrame(active ? "none" : bf.id),
								className: ["w-[96px] shrink-0 lg:w-auto group rounded-xl border p-1.5 lg:p-2 flex flex-col gap-1.5 lg:gap-2 transition-all cursor-pointer text-left", active ? "bg-surface border-shutter ring-1 ring-shutter/35 shadow-xs" : "bg-surface border-hairline hover:border-hairline-strong"].join(" "),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									"aria-hidden": "true",
									className: "relative w-full h-20 lg:h-24 rounded-lg overflow-hidden border flex items-center justify-center p-1.5",
									style: {
										backgroundColor: bf.palette.stripBg,
										borderColor: active ? bf.palette.outerBorder : "rgba(20, 20, 22, 0.08)"
									},
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "absolute inset-3 rounded-sm opacity-35",
										style: { background: "linear-gradient(155deg, rgba(255,255,255,0.9) 0%, rgba(214,206,196,0.6) 100%)" }
									}), bf.licensedAssetUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
										src: bf.licensedAssetUrl,
										alt: "",
										loading: "lazy",
										draggable: false,
										className: "relative z-10 max-w-full max-h-full w-auto h-auto object-contain pointer-events-none select-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
									}) : null]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-1 px-0.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: ["text-[11px] lg:text-xs leading-tight truncate", active ? "font-semibold text-shutter" : "font-semibold text-ink"].join(" "),
										children: bf.name
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"aria-hidden": "true",
										className: "w-2.5 h-2.5 rounded-full shrink-0 border border-black/15",
										style: { backgroundColor: bf.palette.outerBorder }
									})]
								})]
							}, bf.id);
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("hr", { className: "hidden lg:block border-hairline" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `${mobileFrameTab === "borders" ? "block" : "hidden"} lg:block space-y-2 lg:space-y-3`,
					"data-testid": "studio-output-frames-section",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "hidden lg:block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
								className: "font-display text-sm font-semibold text-ink",
								children: [
									"Output & Strip Borders (",
									FRAME_PRESETS.length,
									")"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted",
								children: "Print paper stocks, patterns, and gallery mats rendered identically in export."
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex overflow-x-auto gap-1.5 pb-0.5 no-scrollbar lg:grid lg:grid-cols-2 lg:overflow-visible lg:pb-0",
							role: "tablist",
							"aria-label": "Output border categories",
							children: FRAME_CATEGORIES.map((cat) => {
								const active = frameCategory === cat.id;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									role: "tab",
									"aria-selected": active,
									onClick: () => setFrameCategory(cat.id),
									className: ["shrink-0 px-2.5 py-1 lg:py-1.5 rounded-lg text-[11px] lg:text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap", active ? "bg-shutter text-shutter-ink border-shutter" : "bg-surface text-ink border-hairline hover:border-hairline-strong"].join(" "),
									children: cat.label
								}, cat.id);
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex overflow-x-auto gap-2 pb-1 no-scrollbar lg:grid lg:grid-cols-2 lg:gap-2.5 lg:overflow-visible lg:pb-0",
							children: filteredOutputFrames.map((frame) => {
								const active = recipe.frameId === frame.id;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"aria-pressed": active,
									"data-testid": `studio-frame-${frame.id}`,
									onClick: () => onSelectFrame(frame.id),
									className: ["w-[96px] shrink-0 lg:w-auto text-left rounded-xl border p-1.5 lg:p-2 transition-colors cursor-pointer space-y-1.5 lg:space-y-2", active ? "bg-surface border-shutter ring-1 ring-shutter/30" : "bg-surface border-hairline hover:border-hairline-strong"].join(" "),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "h-12 lg:h-14 w-full rounded-lg flex flex-col items-center justify-center p-1.5 lg:p-2 gap-1",
										style: {
											backgroundColor: frame.previewBg,
											backgroundImage: frame.previewPattern,
											backgroundSize: frame.previewPatternSize,
											border: `2px solid ${frame.previewBorder}`
										},
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "w-full flex-1 grid grid-cols-2 gap-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "rounded-[2px] bg-black/16 border border-white/25" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "rounded-[2px] bg-black/16 border border-white/25" })]
										}), frame.supportsCaption ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "w-8 h-[2px] rounded-full opacity-55",
											style: { backgroundColor: frame.textHex }
										}) : null]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "px-0.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-display text-[11px] lg:text-xs font-semibold text-ink leading-tight truncate lg:whitespace-normal",
											children: frame.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "hidden lg:block text-[11px] text-muted line-clamp-1 mt-0.5 leading-snug",
											children: frame.description
										})]
									})]
								}, frame.id);
							})
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: `${mobileFrameTab === "style" ? "block" : "hidden"} lg:block space-y-3`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl bg-subtle border border-hairline p-3 space-y-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "frame-thickness-slider",
								className: "font-medium text-ink",
								children: "Border Thickness"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono text-muted",
								children: [recipe.frameThickness, "px scale"]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: "frame-thickness-slider",
							"data-testid": "studio-frame-thickness",
							type: "range",
							min: 0,
							max: 40,
							step: 1,
							value: recipe.frameThickness,
							onPointerDown: beginSliderDrag,
							onPointerUp: endSliderDrag,
							onKeyUp: endSliderDrag,
							onChange: (e) => onLiveFrameThickness(Number(e.target.value)),
							className: "w-full accent-[var(--color-shutter)] cursor-pointer"
						})]
					}), activeFrame.supportsCaption ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							htmlFor: "frame-caption-input",
							className: "block text-xs font-medium text-ink",
							children: "Bottom Frame Caption (Optional)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: "frame-caption-input",
							type: "text",
							maxLength: 64,
							placeholder: "e.g. Friday night booth · Studio 01",
							value: recipe.frameCaption,
							onChange: (e) => onUpdateFrameCaption(e.target.value),
							className: "w-full h-9 lg:h-10 rounded-xl bg-surface border border-hairline px-3 text-xs lg:text-sm text-ink focus:outline-none focus:border-shutter"
						})]
					}) : null]
				})
			]
		});
	}
	if (activeTab === "stickers") {
		const filteredCatalog = STICKER_CATALOG.filter((item) => item.category === stickerCategory);
		const orderedLayers = [...recipe.layers].sort((a, b) => b.zIndex - a.zIndex);
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-2.5 lg:space-y-5",
			"data-testid": "studio-panel-stickers",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "hidden lg:block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
						className: "font-display text-sm font-semibold text-ink",
						children: [
							"Stickers & Emoji (",
							STICKER_CATALOG.length,
							")"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted",
						children: "Click to add, then drag, resize, or rotate directly on the canvas."
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex overflow-x-auto gap-1.5 pb-0.5 no-scrollbar lg:grid lg:grid-cols-2 lg:overflow-visible lg:pb-0",
					role: "tablist",
					"aria-label": "Sticker categories",
					children: STICKER_CATEGORIES.map((cat) => {
						const active = stickerCategory === cat.id;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							role: "tab",
							"aria-selected": active,
							onClick: () => setStickerCategory(cat.id),
							className: ["shrink-0 px-2.5 py-1.5 lg:py-2 rounded-lg text-[11px] lg:text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap", active ? "bg-shutter text-shutter-ink border-shutter" : "bg-surface text-ink border-hairline hover:border-hairline-strong"].join(" "),
							children: cat.label
						}, cat.id);
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex overflow-x-auto gap-2 pb-1 no-scrollbar lg:grid lg:grid-cols-4 lg:gap-2 lg:overflow-visible lg:pb-0",
					children: filteredCatalog.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						title: item.label,
						"data-testid": `studio-add-sticker-${item.id}`,
						onClick: () => onAddSticker(item),
						className: "w-14 h-14 shrink-0 lg:w-auto lg:h-auto lg:aspect-square rounded-xl border border-hairline bg-subtle hover:border-shutter flex flex-col items-center justify-center p-1.5 transition-colors cursor-pointer",
						children: [item.vectorId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VectorStickerThumb, {
							vectorId: item.vectorId,
							className: "w-9 h-9"
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-2xl leading-none",
							"aria-hidden": "true",
							children: item.emoji
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "sr-only",
							children: item.label
						})]
					}, item.id))
				}),
				selectedLayer ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayerInspectorCard, {
					layer: selectedLayer,
					onLivePatch: (patch) => onLiveLayerPatch(selectedLayer.id, patch),
					onCommitDrag: endSliderDrag,
					onBeginDrag: beginSliderDrag,
					onReorder: (dir) => onReorderLayer(selectedLayer.id, dir),
					onDuplicate: () => onDuplicateLayer(selectedLayer.id),
					onDelete: () => onDeleteLayer(selectedLayer.id)
				}) : null,
				orderedLayers.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1.5 lg:space-y-2 pt-2 border-t border-hairline",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-[11px] lg:text-xs font-mono text-muted uppercase tracking-wide",
						children: [
							"Active Overlays (",
							orderedLayers.length,
							")"
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-1.5",
						children: orderedLayers.map((layer) => {
							const isSel = layer.id === selectedLayerId;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: ["flex items-center justify-between gap-2 px-2.5 py-1.5 lg:py-2 rounded-lg border text-xs", isSel ? "bg-subtle border-shutter text-ink" : "bg-surface border-hairline text-ink-secondary"].join(" "),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => onSelectLayer(layer.id),
									className: "flex-1 text-left truncate font-medium cursor-pointer",
									children: layer.kind === "sticker" ? `${layer.emoji ? `${layer.emoji} ` : ""}${layer.label}` : layer.isDateStamp ? `Date · ${layer.text}` : `Text · ${layer.text || "Empty"}`
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-1 shrink-0",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											"aria-label": "Bring forward",
											onClick: () => onReorderLayer(layer.id, "forward"),
											className: "p-1 rounded hover:bg-subtle cursor-pointer",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUp, { className: "w-3.5 h-3.5" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											"aria-label": "Send backward",
											onClick: () => onReorderLayer(layer.id, "backward"),
											className: "p-1 rounded hover:bg-subtle cursor-pointer",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDown, { className: "w-3.5 h-3.5" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											"aria-label": "Delete layer",
											onClick: () => onDeleteLayer(layer.id),
											className: "p-1 rounded text-danger hover:bg-subtle cursor-pointer",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
										})
									]
								})]
							}, layer.id);
						})
					})]
				}) : null
			]
		});
	}
	if (activeTab === "text") {
		const selectedText = selectedLayer && selectedLayer.kind === "text" ? selectedLayer : null;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-2.5 lg:space-y-5",
			"data-testid": "studio-panel-text",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "hidden lg:block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "font-display text-sm font-semibold text-ink",
						children: "Text & Date Stamps"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted",
						children: "Add captions, studio notes, or authentic quartz film date stamps."
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-2 gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "primary",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Type, { className: "w-4 h-4" }),
						onClick: onAddText,
						"data-testid": "studio-add-text-btn",
						children: "Add Text"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						size: "sm",
						variant: "secondary",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-4 h-4" }),
						onClick: () => onAddDateStamp(dateStampFormat),
						"data-testid": "studio-add-date-btn",
						children: "Date Stamp"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-xl bg-subtle border border-hairline p-2.5 lg:p-3 space-y-1.5 lg:space-y-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] lg:text-xs font-mono text-muted uppercase tracking-wide",
						children: "Date Stamp Format"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex overflow-x-auto gap-1.5 pb-0.5 no-scrollbar lg:grid lg:grid-cols-1 lg:overflow-visible lg:pb-0",
						children: DATE_STAMP_FORMATS.map((fmt) => {
							const active = (selectedText?.isDateStamp ? selectedText.dateStampFormat : dateStampFormat) === fmt.id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"aria-pressed": active,
								onClick: () => {
									setDateStampFormat(fmt.id);
									if (selectedText?.isDateStamp) onCommitLayerPatch(selectedText.id, { dateStampFormat: fmt.id });
								},
								className: ["shrink-0 lg:shrink flex items-center justify-between gap-2 px-2.5 py-1.5 lg:py-2 rounded-lg border text-xs transition-colors cursor-pointer whitespace-nowrap", active ? "bg-surface border-shutter text-ink font-medium" : "bg-surface/60 border-hairline text-ink-secondary hover:border-hairline-strong"].join(" "),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: fmt.label }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono text-[11px] text-muted",
									children: fmt.example
								})]
							}, fmt.id);
						})
					})]
				}),
				selectedText ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3 lg:space-y-4 pt-2 border-t border-hairline",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "studio-text-content",
								className: "block text-xs font-medium text-ink",
								children: selectedText.isDateStamp ? "Date Stamp Text" : "Text Content"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								id: "studio-text-content",
								"data-testid": "studio-text-input",
								rows: 2,
								maxLength: 120,
								value: selectedText.text,
								onChange: (e) => onCommitLayerPatch(selectedText.id, { text: e.target.value }),
								className: "w-full rounded-xl bg-surface border border-hairline px-3 py-1.5 lg:py-2 text-sm text-ink focus:outline-none focus:border-shutter"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-medium text-ink",
								children: "Font Family"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex overflow-x-auto gap-1.5 pb-0.5 no-scrollbar lg:grid lg:grid-cols-2 lg:overflow-visible lg:pb-0",
								children: STUDIO_FONTS.map((font) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									"aria-pressed": selectedText.fontFamily === font.id,
									onClick: () => onCommitLayerPatch(selectedText.id, { fontFamily: font.id }),
									style: { fontFamily: font.cssFamily },
									className: ["shrink-0 px-2.5 py-1.5 lg:py-2 rounded-lg border text-xs transition-colors cursor-pointer whitespace-nowrap", selectedText.fontFamily === font.id ? "bg-shutter text-shutter-ink border-shutter" : "bg-surface text-ink border-hairline hover:border-hairline-strong"].join(" "),
									children: font.label
								}, font.id))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-medium text-ink",
								children: "Text Color"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex flex-wrap gap-2",
								children: TEXT_COLOR_SWATCHES.map((sw) => {
									const active = selectedText.color.toLowerCase() === sw.hex.toLowerCase();
									return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										title: sw.label,
										"aria-label": sw.label,
										"aria-pressed": active,
										onClick: () => onCommitLayerPatch(selectedText.id, { color: sw.hex }),
										style: { backgroundColor: sw.hex },
										className: ["w-7 h-7 rounded-full border cursor-pointer transition-transform", active ? "ring-2 ring-shutter ring-offset-2 ring-offset-[var(--color-surface)] scale-110" : "border-black/20 hover:scale-105"].join(" ")
									}, sw.hex);
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-medium text-ink",
									children: "Alignment"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex items-center gap-1",
									children: [
										{
											id: "left",
											icon: TextAlignStart
										},
										{
											id: "center",
											icon: TextAlignCenter
										},
										{
											id: "right",
											icon: TextAlignEnd
										}
									].map(({ id, icon: Icon }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										"aria-label": `Align ${id}`,
										"aria-pressed": selectedText.align === id,
										onClick: () => onCommitLayerPatch(selectedText.id, { align: id }),
										className: ["flex-1 h-9 rounded-lg border flex items-center justify-center cursor-pointer", selectedText.align === id ? "bg-shutter text-shutter-ink border-shutter" : "bg-surface text-ink border-hairline"].join(" "),
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "w-4 h-4" })
									}, id))
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-medium text-ink",
									children: "Backing"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									"aria-label": "Text backing style",
									value: selectedText.backing,
									onChange: (e) => onCommitLayerPatch(selectedText.id, { backing: e.target.value }),
									className: "w-full h-9 rounded-lg bg-surface border border-hairline px-2 text-xs text-ink focus:outline-none focus:border-shutter",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "none",
											children: "None"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "darkroom",
											children: "Darkroom"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "paper",
											children: "Paper"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "shutter",
											children: "Shutter"
										})
									]
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									htmlFor: "text-size-slider",
									className: "font-medium text-ink",
									children: "Font Size"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono text-muted",
									children: [selectedText.fontSize, "px"]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								id: "text-size-slider",
								type: "range",
								min: 18,
								max: 110,
								step: 1,
								value: selectedText.fontSize,
								onPointerDown: beginSliderDrag,
								onPointerUp: endSliderDrag,
								onChange: (e) => onLiveLayerPatch(selectedText.id, { fontSize: Number(e.target.value) }),
								className: "w-full accent-[var(--color-shutter)] cursor-pointer"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayerInspectorCard, {
							layer: selectedText,
							onLivePatch: (patch) => onLiveLayerPatch(selectedText.id, patch),
							onCommitDrag: endSliderDrag,
							onBeginDrag: beginSliderDrag,
							onReorder: (dir) => onReorderLayer(selectedText.id, dir),
							onDuplicate: () => onDuplicateLayer(selectedText.id),
							onDelete: () => onDeleteLayer(selectedText.id)
						})
					]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "hidden lg:block text-xs text-muted",
					children: "Add a text or date stamp layer above, or click an existing text overlay on the canvas to customize typography."
				})
			]
		});
	}
	if (activeTab === "crop") {
		const targetW = cropTarget === "composition" ? activeLayout.canvasWidth : session.shots[cropTarget]?.localWidth ?? 1280;
		const targetH = cropTarget === "composition" ? activeLayout.canvasHeight : session.shots[cropTarget]?.localHeight ?? 720;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-2.5 lg:space-y-5",
			"data-testid": "studio-panel-crop",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "hidden lg:block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "font-display text-sm font-semibold text-ink",
								children: "Crop & Rotate"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted",
								children: "Crop the full composition or individual shots non-destructively."
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex overflow-x-auto gap-1.5 no-scrollbar flex-1 lg:hidden",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-pressed": cropTarget === "composition",
								onClick: () => onChangeCropTarget("composition"),
								className: ["shrink-0 px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer whitespace-nowrap", cropTarget === "composition" ? "bg-shutter text-shutter-ink border-shutter" : "bg-surface text-ink border-hairline"].join(" "),
								children: "Full Sheet"
							}), activeLayout.slots.map((slot) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"aria-pressed": cropTarget === slot.index,
								onClick: () => onChangeCropTarget(slot.index),
								className: ["shrink-0 px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer whitespace-nowrap", cropTarget === slot.index ? "bg-shutter text-shutter-ink border-shutter" : "bg-surface text-ink border-hairline"].join(" "),
								children: ["Shot ", slot.index + 1]
							}, slot.index))]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onResetCrop(cropTarget),
							"data-testid": "studio-crop-reset",
							className: "text-xs font-medium text-shutter hover:underline cursor-pointer shrink-0",
							children: "Reset"
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "hidden lg:block space-y-1.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-mono text-muted uppercase tracking-wide",
						children: "Crop Target"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-pressed": cropTarget === "composition",
							onClick: () => onChangeCropTarget("composition"),
							className: ["px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer", cropTarget === "composition" ? "bg-shutter text-shutter-ink border-shutter" : "bg-surface text-ink border-hairline hover:border-hairline-strong"].join(" "),
							children: "Full Sheet"
						}), activeLayout.slots.map((slot) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							"aria-pressed": cropTarget === slot.index,
							onClick: () => onChangeCropTarget(slot.index),
							className: ["px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer", cropTarget === slot.index ? "bg-shutter text-shutter-ink border-shutter" : "bg-surface text-ink border-hairline hover:border-hairline-strong"].join(" "),
							children: ["Shot ", slot.index + 1]
						}, slot.index))]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1.5 lg:space-y-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hidden lg:flex items-center justify-between text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-medium text-ink",
							children: "90° Rotation"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-mono text-muted",
							"data-testid": "studio-rotation-readout",
							children: [activeCrop.rotationDeg, "°"]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "secondary",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-4 h-4" }),
							onClick: () => onRotate90(cropTarget, "ccw"),
							"data-testid": "studio-rotate-ccw",
							children: "Rotate Left"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "secondary",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCw, { className: "w-4 h-4" }),
							onClick: () => onRotate90(cropTarget, "cw"),
							"data-testid": "studio-rotate-cw",
							children: "Rotate Right"
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1.5 lg:space-y-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "hidden lg:block text-xs font-medium text-ink",
						children: "Aspect Ratio Preset"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex overflow-x-auto gap-1.5 pb-0.5 no-scrollbar lg:grid lg:grid-cols-3 lg:overflow-visible lg:pb-0",
						children: ASPECT_PRESETS.map((preset) => {
							const active = activeCrop.aspectRatio === preset.id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-pressed": active,
								"data-testid": `studio-crop-aspect-${preset.id.replace(":", "-")}`,
								onClick: () => {
									onUpdateCrop(cropTarget, computeCropForAspectRatio(activeCrop, preset.id, targetW, targetH), true);
								},
								className: ["shrink-0 px-2.5 py-1.5 lg:py-2 rounded-lg border text-xs font-mono transition-colors cursor-pointer whitespace-nowrap", active ? "bg-shutter text-shutter-ink border-shutter" : "bg-surface text-ink border-hairline hover:border-hairline-strong"].join(" "),
								children: preset.label
							}, preset.id);
						})
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-xl bg-subtle border border-hairline p-2.5 lg:p-3 grid grid-cols-2 gap-3 lg:grid-cols-1 lg:gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between text-[11px] lg:text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "crop-width-slider",
								className: "text-ink font-medium",
								children: "Width"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono text-muted",
								children: [Math.round(activeCrop.w * 100), "%"]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: "crop-width-slider",
							type: "range",
							min: 25,
							max: 100,
							step: 1,
							value: Math.round(activeCrop.w * 100),
							onPointerDown: beginSliderDrag,
							onPointerUp: endSliderDrag,
							onChange: (e) => {
								const nw = Number(e.target.value) / 100;
								onUpdateCrop(cropTarget, {
									...activeCrop,
									w: nw,
									x: Math.min(activeCrop.x, 1 - nw),
									aspectRatio: "free"
								}, false);
							},
							className: "w-full accent-[var(--color-shutter)] cursor-pointer"
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between text-[11px] lg:text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								htmlFor: "crop-height-slider",
								className: "text-ink font-medium",
								children: "Height"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono text-muted",
								children: [Math.round(activeCrop.h * 100), "%"]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							id: "crop-height-slider",
							type: "range",
							min: 25,
							max: 100,
							step: 1,
							value: Math.round(activeCrop.h * 100),
							onPointerDown: beginSliderDrag,
							onPointerUp: endSliderDrag,
							onChange: (e) => {
								const nh = Number(e.target.value) / 100;
								onUpdateCrop(cropTarget, {
									...activeCrop,
									h: nh,
									y: Math.min(activeCrop.y, 1 - nh),
									aspectRatio: "free"
								}, false);
							},
							className: "w-full accent-[var(--color-shutter)] cursor-pointer"
						})]
					})]
				})
			]
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-2 lg:space-y-4",
		"data-testid": "studio-panel-layout",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center justify-between gap-2 lg:block",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
				className: "font-display text-xs lg:text-sm font-semibold text-ink",
				children: [
					"Layout (",
					PHOTOBOOTH_LAYOUTS.length,
					")"
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-[11px] lg:text-xs text-muted",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "lg:hidden",
					children: [session.shots.length, " shots preserved"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "hidden lg:inline",
					children: [
						"All ",
						session.shots.length,
						" original captured shots stay safely in memory when switching layouts."
					]
				})]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex overflow-x-auto gap-2 pb-1 no-scrollbar lg:grid lg:grid-cols-2 lg:gap-2.5 lg:overflow-visible lg:pb-0",
			children: PHOTOBOOTH_LAYOUTS.map((layout) => {
				const selected = layout.id === recipe.layoutId;
				const diff = session.shots.length - layout.shotCount;
				const compatNote = diff === 0 ? `${layout.shotCount}/${layout.shotCount} exact match` : diff > 0 ? `${layout.shotCount} shown · ${diff} preserved` : `${session.shots.length}/${layout.shotCount} · ${Math.abs(diff)} open`;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					"aria-pressed": selected,
					"data-testid": `studio-layout-${layout.id}`,
					onClick: () => onSwitchLayout(layout.id),
					className: ["w-[100px] shrink-0 lg:w-auto text-left rounded-xl border p-2 lg:p-2.5 transition-colors cursor-pointer flex flex-col justify-between gap-1.5 lg:gap-2", selected ? "bg-surface border-shutter ring-1 ring-shutter/30" : "bg-surface border-hairline hover:border-hairline-strong"].join(" "),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex items-center justify-center py-1 bg-subtle rounded-lg border border-hairline",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutPreviewGraphic, {
							layout,
							selected,
							className: "h-11 lg:h-12 w-auto"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-0.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-display text-[11px] lg:text-xs font-semibold text-ink leading-tight truncate lg:whitespace-normal",
							children: layout.name
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[10px] font-mono text-muted truncate",
							children: compatNote
						})]
					})]
				}, layout.id);
			})
		})]
	});
}
function LayerInspectorCard({ layer, onLivePatch, onBeginDrag, onCommitDrag, onReorder, onDuplicate, onDelete }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-xl bg-subtle border border-hairline p-3 space-y-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center justify-between gap-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs font-mono text-muted uppercase tracking-wide",
				children: "Selected Layer"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-1",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						title: "Bring forward",
						"aria-label": "Bring forward",
						onClick: () => onReorder("forward"),
						className: "p-1.5 rounded-lg bg-surface border border-hairline text-ink hover:border-shutter cursor-pointer",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUp, { className: "w-3.5 h-3.5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						title: "Send backward",
						"aria-label": "Send backward",
						onClick: () => onReorder("backward"),
						className: "p-1.5 rounded-lg bg-surface border border-hairline text-ink hover:border-shutter cursor-pointer",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDown, { className: "w-3.5 h-3.5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						title: "Duplicate layer",
						"aria-label": "Duplicate layer",
						onClick: onDuplicate,
						className: "p-1.5 rounded-lg bg-surface border border-hairline text-ink hover:border-shutter cursor-pointer",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "w-3.5 h-3.5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						title: "Delete layer",
						"aria-label": "Delete layer",
						onClick: onDelete,
						className: "p-1.5 rounded-lg bg-surface border border-hairline text-danger hover:border-danger cursor-pointer",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
					})
				]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-2.5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-between text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-ink font-medium",
							children: "Scale"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-mono text-muted",
							children: [Math.round(layer.scale * 100), "%"]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "range",
						min: 25,
						max: 300,
						step: 5,
						value: Math.round(layer.scale * 100),
						onPointerDown: onBeginDrag,
						onPointerUp: onCommitDrag,
						onChange: (e) => onLivePatch({ scale: Number(e.target.value) / 100 }),
						className: "w-full accent-[var(--color-shutter)] cursor-pointer"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-between text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-ink font-medium",
							children: "Rotation"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-mono text-muted",
							children: [layer.rotationDeg, "°"]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "range",
						min: -180,
						max: 180,
						step: 1,
						value: layer.rotationDeg,
						onPointerDown: onBeginDrag,
						onPointerUp: onCommitDrag,
						onChange: (e) => onLivePatch({ rotationDeg: Number(e.target.value) }),
						className: "w-full accent-[var(--color-shutter)] cursor-pointer"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex justify-between text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-ink font-medium",
							children: "Opacity"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-mono text-muted",
							children: [Math.round(layer.opacity * 100), "%"]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "range",
						min: 15,
						max: 100,
						step: 5,
						value: Math.round(layer.opacity * 100),
						onPointerDown: onBeginDrag,
						onPointerUp: onCommitDrag,
						onChange: (e) => onLivePatch({ opacity: Number(e.target.value) / 100 }),
						className: "w-full accent-[var(--color-shutter)] cursor-pointer"
					})]
				})
			]
		})]
	});
}
// src/lib/studio/renderer.ts
function loadImageFromBlob(blob) {
	return new Promise((resolve, reject) => {
		const objectUrl = URL.createObjectURL(blob);
		const img = new Image();
		img.onload = () => resolve({
			image: img,
			objectUrl
		});
		img.onerror = () => {
			URL.revokeObjectURL(objectUrl);
			reject(/* @__PURE__ */ new Error("Failed to decode source image blob."));
		};
		img.src = objectUrl;
	});
}
function drawCroppedRotatedCover(ctx, img, dx, dy, dw, dh, crop) {
	const safeCrop = clampCropTransform(crop);
	const srcW = img.naturalWidth || img.width;
	const srcH = img.naturalHeight || img.height;
	if (srcW <= 0 || srcH <= 0 || dw <= 0 || dh <= 0) return;
	const sx = safeCrop.x * srcW;
	const sy = safeCrop.y * srcH;
	const sw = Math.max(1, safeCrop.w * srcW);
	const sh = Math.max(1, safeCrop.h * srcH);
	const swapped = safeCrop.rotationDeg === 90 || safeCrop.rotationDeg === 270;
	const effRatio = (swapped ? sh : sw) / (swapped ? sw : sh);
	const dstRatio = dw / dh;
	let drawW = dw;
	let drawH = dh;
	if (effRatio > dstRatio) {
		drawH = dh;
		drawW = dh * effRatio;
	} else {
		drawW = dw;
		drawH = dw / effRatio;
	}
	ctx.save();
	ctx.beginPath();
	ctx.rect(dx, dy, dw, dh);
	ctx.clip();
	ctx.translate(dx + dw / 2, dy + dh / 2);
	if (safeCrop.rotationDeg !== 0) ctx.rotate(safeCrop.rotationDeg * Math.PI / 180);
	const targetW = swapped ? drawH : drawW;
	const targetH = swapped ? drawW : drawH;
	ctx.drawImage(img, sx, sy, sw, sh, -targetW / 2, -targetH / 2, targetW, targetH);
	ctx.restore();
}
function drawFourPointStar(ctx, cx, cy, outerR, fill, stroke) {
	const innerR = outerR * .28;
	ctx.save();
	ctx.beginPath();
	for (let i = 0; i < 8; i++) {
		const r = i % 2 === 0 ? outerR : innerR;
		const angle = i * Math.PI / 4 - Math.PI / 2;
		const x = cx + Math.cos(angle) * r;
		const y = cy + Math.sin(angle) * r;
		if (i === 0) ctx.moveTo(x, y);
		else ctx.lineTo(x, y);
	}
	ctx.closePath();
	ctx.fillStyle = fill;
	ctx.fill();
	if (stroke) {
		ctx.strokeStyle = stroke;
		ctx.lineWidth = Math.max(.8, outerR * .08);
		ctx.stroke();
	}
	ctx.restore();
}
function drawSakuraBlossom(ctx, cx, cy, radius) {
	ctx.save();
	ctx.translate(cx, cy);
	for (let i = 0; i < 5; i++) {
		ctx.save();
		ctx.rotate(i * Math.PI * 2 / 5);
		ctx.beginPath();
		ctx.moveTo(0, 0);
		ctx.bezierCurveTo(-radius * .45, -radius * .35, -radius * .32, -radius, 0, -radius * .88);
		ctx.bezierCurveTo(radius * .32, -radius, radius * .45, -radius * .35, 0, 0);
		ctx.fillStyle = "rgba(247, 173, 198, 0.88)";
		ctx.fill();
		ctx.strokeStyle = "rgba(229, 122, 158, 0.65)";
		ctx.lineWidth = Math.max(.75, radius * .06);
		ctx.stroke();
		ctx.restore();
	}
	ctx.beginPath();
	ctx.arc(0, 0, radius * .18, 0, Math.PI * 2);
	ctx.fillStyle = "#F7C97E";
	ctx.fill();
	ctx.restore();
}
/**
* Paints the base paper/pattern background for the output frame BEFORE photo slots are drawn.
*/
function drawFrameBackground(ctx, width, height, recipe) {
	const frame = getFramePreset(recipe.frameId);
	const scale = width / 1e3;
	ctx.fillStyle = frame.backgroundHex;
	ctx.fillRect(0, 0, width, height);
	if (recipe.frameId === "pastel_gingham") {
		const cell = Math.max(12, Math.round(28 * scale));
		ctx.save();
		ctx.fillStyle = "rgba(245, 166, 193, 0.24)";
		for (let x = 0; x < width; x += cell * 2) ctx.fillRect(x, 0, cell, height);
		for (let y = 0; y < height; y += cell * 2) ctx.fillRect(0, y, width, cell);
		ctx.fillStyle = "rgba(235, 132, 168, 0.22)";
		for (let x = 0; x < width; x += cell * 2) for (let y = 0; y < height; y += cell * 2) ctx.fillRect(x, y, cell, cell);
		ctx.restore();
		return;
	}
	if (recipe.frameId === "kawaii_checker") {
		const cell = Math.max(12, Math.round(26 * scale));
		ctx.save();
		ctx.fillStyle = "#E1D2FF";
		for (let row = 0; row * cell < height; row++) for (let col = 0; col * cell < width; col++) if ((row + col) % 2 === 0) ctx.fillRect(col * cell, row * cell, cell, cell);
		ctx.restore();
		return;
	}
	if (recipe.frameId === "y2k_sparkle") {
		ctx.save();
		const grad = ctx.createLinearGradient(0, 0, width, height);
		grad.addColorStop(0, "#FAFBFD");
		grad.addColorStop(.28, "#D2DBE9");
		grad.addColorStop(.52, "#F7FAFF");
		grad.addColorStop(.76, "#BFCBDC");
		grad.addColorStop(1, "#EFF3FA");
		ctx.fillStyle = grad;
		ctx.fillRect(0, 0, width, height);
		ctx.restore();
		return;
	}
	if (recipe.frameId === "cherry_blossom") {
		ctx.save();
		const grad = ctx.createLinearGradient(0, 0, 0, height);
		grad.addColorStop(0, "#FFF4F8");
		grad.addColorStop(1, "#FFE6EF");
		ctx.fillStyle = grad;
		ctx.fillRect(0, 0, width, height);
		ctx.restore();
		return;
	}
	if (recipe.frameId === "starry_midnight") {
		ctx.save();
		const grad = ctx.createLinearGradient(0, 0, width, height);
		grad.addColorStop(0, "#13182E");
		grad.addColorStop(.55, "#1D2445");
		grad.addColorStop(1, "#101426");
		ctx.fillStyle = grad;
		ctx.fillRect(0, 0, width, height);
		ctx.restore();
		return;
	}
	if (recipe.frameId === "strawberry_polka") {
		ctx.save();
		const grad = ctx.createLinearGradient(0, 0, 0, height);
		grad.addColorStop(0, "#FFF5F8");
		grad.addColorStop(1, "#FFE8F0");
		ctx.fillStyle = grad;
		ctx.fillRect(0, 0, width, height);
		const step = Math.max(18, Math.round(34 * scale));
		const r = Math.max(2.6, 5 * scale);
		ctx.fillStyle = "rgba(235, 108, 146, 0.38)";
		for (let row = 0; row * step < height + step; row++) {
			const offsetX = row % 2 === 0 ? 0 : step * .5;
			for (let col = -1; col * step < width + step; col++) {
				ctx.beginPath();
				ctx.arc(col * step + offsetX, row * step, r, 0, Math.PI * 2);
				ctx.fill();
			}
		}
		ctx.restore();
		return;
	}
	if (recipe.frameId === "matcha_grid") {
		ctx.save();
		ctx.fillStyle = "#F2F8ED";
		ctx.fillRect(0, 0, width, height);
		const step = Math.max(14, Math.round(24 * scale));
		ctx.strokeStyle = "rgba(122, 166, 106, 0.28)";
		ctx.lineWidth = Math.max(1, 1.2 * scale);
		ctx.beginPath();
		for (let x = 0; x <= width; x += step) {
			ctx.moveTo(x, 0);
			ctx.lineTo(x, height);
		}
		for (let y = 0; y <= height; y += step) {
			ctx.moveTo(0, y);
			ctx.lineTo(width, y);
		}
		ctx.stroke();
		ctx.restore();
		return;
	}
	if (recipe.frameId === "dreamy_cloud") {
		ctx.save();
		const grad = ctx.createLinearGradient(0, 0, 0, height);
		grad.addColorStop(0, "#D4ECFF");
		grad.addColorStop(.5, "#EDF7FF");
		grad.addColorStop(1, "#DCEEFF");
		ctx.fillStyle = grad;
		ctx.fillRect(0, 0, width, height);
		ctx.restore();
		return;
	}
	if (recipe.frameId === "prism_foil") {
		ctx.save();
		const grad = ctx.createLinearGradient(0, 0, width, height);
		grad.addColorStop(0, "#FFD4EA");
		grad.addColorStop(.24, "#FFF2C2");
		grad.addColorStop(.5, "#CCF7E8");
		grad.addColorStop(.75, "#CFE5FF");
		grad.addColorStop(1, "#EAD1FF");
		ctx.fillStyle = grad;
		ctx.fillRect(0, 0, width, height);
		const sheen = ctx.createLinearGradient(0, height * .15, width, height * .85);
		sheen.addColorStop(0, "rgba(255,255,255,0)");
		sheen.addColorStop(.46, "rgba(255,255,255,0.42)");
		sheen.addColorStop(.54, "rgba(255,255,255,0.42)");
		sheen.addColorStop(1, "rgba(255,255,255,0)");
		ctx.fillStyle = sheen;
		ctx.fillRect(0, 0, width, height);
		ctx.restore();
		return;
	}
	if (recipe.frameId === "vintage_postcard") {
		ctx.save();
		ctx.fillStyle = "#FAF3E6";
		ctx.fillRect(0, 0, width, height);
		const band = Math.max(8, Math.round(14 * scale));
		const stripeW = Math.max(12, Math.round(22 * scale));
		ctx.save();
		ctx.beginPath();
		ctx.rect(0, 0, width, height);
		ctx.rect(band, band, Math.max(0, width - band * 2), Math.max(0, height - band * 2));
		ctx.clip("evenodd");
		for (let i = -height; i < width + height; i += stripeW * 2) {
			ctx.fillStyle = "#C84B47";
			ctx.beginPath();
			ctx.moveTo(i, 0);
			ctx.lineTo(i + stripeW * .65, 0);
			ctx.lineTo(i - height + stripeW * .65, height);
			ctx.lineTo(i - height, height);
			ctx.closePath();
			ctx.fill();
			ctx.fillStyle = "#2B4872";
			ctx.beginPath();
			ctx.moveTo(i + stripeW, 0);
			ctx.lineTo(i + stripeW * 1.65, 0);
			ctx.lineTo(i - height + stripeW * 1.65, height);
			ctx.lineTo(i - height + stripeW, height);
			ctx.closePath();
			ctx.fill();
		}
		ctx.restore();
		ctx.restore();
		return;
	}
	if (recipe.frameId === "velvet_burgundy") {
		ctx.save();
		const grad = ctx.createLinearGradient(0, 0, width, height);
		grad.addColorStop(0, "#441827");
		grad.addColorStop(.5, "#2B0E18");
		grad.addColorStop(1, "#3D1523");
		ctx.fillStyle = grad;
		ctx.fillRect(0, 0, width, height);
		ctx.restore();
	}
}
function drawFrameChrome(ctx, width, height, recipe, insets, layoutName) {
	const frame = getFramePreset(recipe.frameId);
	const scale = width / 1e3;
	if (recipe.frameId === "film_sprocket") {
		const holeW = Math.max(8, insets.left * .42);
		const holeH = holeW * 1.45;
		const step = holeH * 1.75;
		const leftX = (insets.left - holeW) / 2;
		const rightX = width - insets.right + (insets.right - holeW) / 2;
		ctx.fillStyle = "#2A2930";
		for (let y = insets.top; y < height - insets.bottom - holeH * .5; y += step) {
			ctx.beginPath();
			ctx.roundRect(leftX, y, holeW, holeH, Math.max(2, holeW * .22));
			ctx.fill();
			ctx.beginPath();
			ctx.roundRect(rightX, y, holeW, holeH, Math.max(2, holeW * .22));
			ctx.fill();
		}
		ctx.save();
		ctx.fillStyle = frame.accentHex;
		ctx.font = `600 ${Math.max(10, Math.round(14 * scale))}px "JetBrains Mono", monospace`;
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";
		ctx.fillText("DUETBOOTH 400 · 35MM", width / 2, height - Math.max(10, insets.bottom * .45));
		ctx.restore();
		return;
	}
	if (recipe.frameId === "editorial_hairline") {
		const m = Math.max(6, Math.min(insets.left, insets.top) * .42);
		ctx.save();
		ctx.strokeStyle = frame.accentHex;
		ctx.lineWidth = Math.max(1, 1.5 * scale);
		ctx.strokeRect(m, m, width - m * 2, height - m * 2);
		ctx.globalAlpha = .45;
		ctx.strokeRect(m + 4 * scale, m + 4 * scale, width - (m + 4 * scale) * 2, height - (m + 4 * scale) * 2);
		ctx.restore();
	} else if (recipe.frameId === "pastel_gingham") {
		const m = Math.max(5, Math.min(insets.left, insets.top) * .36);
		ctx.save();
		ctx.strokeStyle = "#FFFFFF";
		ctx.lineWidth = Math.max(2, 3 * scale);
		ctx.strokeRect(m, m, width - m * 2, height - m * 2);
		ctx.strokeStyle = "rgba(225, 114, 152, 0.55)";
		ctx.lineWidth = Math.max(1, 1.25 * scale);
		ctx.setLineDash([5 * scale, 4 * scale]);
		ctx.strokeRect(m + 5 * scale, m + 5 * scale, width - (m + 5 * scale) * 2, height - (m + 5 * scale) * 2);
		ctx.setLineDash([]);
		ctx.restore();
	} else if (recipe.frameId === "kawaii_checker") {
		const m = Math.max(5, Math.min(insets.left, insets.top) * .35);
		ctx.save();
		ctx.strokeStyle = "#9D79E6";
		ctx.lineWidth = Math.max(1.5, 2.2 * scale);
		ctx.strokeRect(m, m, width - m * 2, height - m * 2);
		const r = Math.max(6, Math.min(insets.left, insets.top) * .34);
		drawFourPointStar(ctx, m + r * .9, m + r * .9, r, "#FFFFFF", "#9D79E6");
		drawFourPointStar(ctx, width - m - r * .9, m + r * .9, r, "#FFFFFF", "#9D79E6");
		drawFourPointStar(ctx, m + r * .9, height - m - r * .9, r, "#FFFFFF", "#9D79E6");
		drawFourPointStar(ctx, width - m - r * .9, height - m - r * .9, r, "#FFFFFF", "#9D79E6");
		ctx.restore();
	} else if (recipe.frameId === "y2k_sparkle") {
		const m = Math.max(6, Math.min(insets.left, insets.top) * .36);
		ctx.save();
		ctx.strokeStyle = "#8B9AB7";
		ctx.lineWidth = Math.max(1.2, 2 * scale);
		ctx.strokeRect(m, m, width - m * 2, height - m * 2);
		ctx.strokeStyle = "rgba(255,255,255,0.9)";
		ctx.lineWidth = Math.max(1, 1.5 * scale);
		ctx.strokeRect(m + 2.5 * scale, m + 2.5 * scale, width - (m + 2.5 * scale) * 2, height - (m + 2.5 * scale) * 2);
		const starR = Math.max(9, Math.min(insets.left, insets.top) * .44);
		drawFourPointStar(ctx, insets.left * .52, insets.top * .55, starR, "#FFFFFF", "#7B8AA8");
		drawFourPointStar(ctx, width - insets.right * .52, insets.top * .55, starR * .82, "#FFFFFF", "#7B8AA8");
		drawFourPointStar(ctx, insets.left * .52, height - insets.bottom * .48, starR * .82, "#FFFFFF", "#7B8AA8");
		drawFourPointStar(ctx, width - insets.right * .52, height - insets.bottom * .48, starR, "#FFFFFF", "#7B8AA8");
		ctx.restore();
	} else if (recipe.frameId === "scrapbook_lace") {
		const m = Math.max(6, Math.min(insets.left, insets.top) * .42);
		ctx.save();
		const beadR = Math.max(3.5, 6.5 * scale);
		const step = beadR * 2.15;
		ctx.fillStyle = "#FFFFFF";
		ctx.strokeStyle = "rgba(216, 166, 136, 0.58)";
		ctx.lineWidth = Math.max(.8, 1.1 * scale);
		for (let x = m; x <= width - m; x += step) {
			ctx.beginPath();
			ctx.arc(x, m * .6, beadR, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();
			ctx.beginPath();
			ctx.arc(x, height - m * .6, beadR, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();
		}
		for (let y = m + step; y <= height - m - step; y += step) {
			ctx.beginPath();
			ctx.arc(m * .6, y, beadR, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();
			ctx.beginPath();
			ctx.arc(width - m * .6, y, beadR, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();
		}
		ctx.strokeStyle = "rgba(186, 130, 99, 0.55)";
		ctx.lineWidth = Math.max(1, 1.4 * scale);
		ctx.setLineDash([6 * scale, 4 * scale]);
		ctx.strokeRect(m * 1.15, m * 1.15, width - m * 2.3, height - m * 2.3);
		ctx.setLineDash([]);
		ctx.restore();
	} else if (recipe.frameId === "cherry_blossom") {
		const petalR = Math.max(9, Math.min(insets.left, insets.top) * .48);
		drawSakuraBlossom(ctx, insets.left * .55, insets.top * .55, petalR);
		drawSakuraBlossom(ctx, width - insets.right * .55, insets.top * .55, petalR * .85);
		drawSakuraBlossom(ctx, insets.left * .55, height - insets.bottom * .5, petalR * .85);
		drawSakuraBlossom(ctx, width - insets.right * .55, height - insets.bottom * .5, petalR);
		ctx.save();
		ctx.fillStyle = "rgba(244, 152, 184, 0.62)";
		for (const frac of [
			.28,
			.52,
			.74
		]) {
			ctx.beginPath();
			ctx.ellipse(insets.left * .48, height * frac, petalR * .34, petalR * .2, .5, 0, Math.PI * 2);
			ctx.fill();
			ctx.beginPath();
			ctx.ellipse(width - insets.right * .48, height * frac, petalR * .34, petalR * .2, -.5, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.restore();
	} else if (recipe.frameId === "starry_midnight") {
		const m = Math.max(6, Math.min(insets.left, insets.top) * .34);
		ctx.save();
		ctx.strokeStyle = "rgba(243, 207, 122, 0.52)";
		ctx.lineWidth = Math.max(1, 1.4 * scale);
		ctx.strokeRect(m, m, width - m * 2, height - m * 2);
		const starR = Math.max(8, Math.min(insets.left, insets.top) * .42);
		drawFourPointStar(ctx, insets.left * .54, insets.top * .54, starR, "#F7DC94");
		drawFourPointStar(ctx, width - insets.right * .54, insets.top * .54, starR * .78, "#F7DC94");
		drawFourPointStar(ctx, insets.left * .54, height - insets.bottom * .5, starR * .78, "#F7DC94");
		drawFourPointStar(ctx, width - insets.right * .54, height - insets.bottom * .5, starR, "#F7DC94");
		ctx.fillStyle = "rgba(247, 220, 148, 0.75)";
		const dotR = Math.max(1.2, 2.2 * scale);
		for (const frac of [
			.22,
			.42,
			.62,
			.8
		]) {
			ctx.beginPath();
			ctx.arc(insets.left * .52, height * frac, dotR, 0, Math.PI * 2);
			ctx.fill();
			ctx.beginPath();
			ctx.arc(width - insets.right * .52, height * frac, dotR, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.restore();
	} else if (recipe.frameId === "strawberry_polka") {
		const m = Math.max(6, Math.min(insets.left, insets.top) * .42);
		ctx.save();
		ctx.strokeStyle = "#FFFFFF";
		ctx.lineWidth = Math.max(2, 3 * scale);
		ctx.strokeRect(m, m, width - m * 2, height - m * 2);
		ctx.strokeStyle = "rgba(222, 92, 132, 0.65)";
		ctx.lineWidth = Math.max(1.2, 1.5 * scale);
		ctx.setLineDash([6 * scale, 4 * scale]);
		ctx.strokeRect(m + 4 * scale, m + 4 * scale, width - (m + 4 * scale) * 2, height - (m + 4 * scale) * 2);
		ctx.setLineDash([]);
		ctx.restore();
	} else if (recipe.frameId === "matcha_grid") {
		const m = Math.max(6, Math.min(insets.left, insets.top) * .4);
		ctx.save();
		ctx.strokeStyle = "#6A9459";
		ctx.lineWidth = Math.max(1.4, 2 * scale);
		ctx.strokeRect(m, m, width - m * 2, height - m * 2);
		ctx.fillStyle = "#6A9459";
		const r = Math.max(2.5, 4 * scale);
		for (const [cx, cy] of [
			[m, m],
			[width - m, m],
			[m, height - m],
			[width - m, height - m]
		]) {
			ctx.beginPath();
			ctx.arc(cx, cy, r, 0, Math.PI * 2);
			ctx.fill();
		}
		ctx.restore();
	} else if (recipe.frameId === "dreamy_cloud") {
		const drawMiniCloud = (cx, cy, r) => {
			ctx.save();
			ctx.fillStyle = "rgba(255, 255, 255, 0.94)";
			ctx.strokeStyle = "rgba(124, 182, 232, 0.55)";
			ctx.lineWidth = Math.max(1, 1.3 * scale);
			ctx.beginPath();
			ctx.arc(cx - r * .65, cy + r * .15, r * .55, 0, Math.PI * 2);
			ctx.arc(cx, cy - r * .12, r * .72, 0, Math.PI * 2);
			ctx.arc(cx + r * .68, cy + r * .15, r * .52, 0, Math.PI * 2);
			ctx.fill();
			ctx.stroke();
			ctx.restore();
		};
		const r = Math.max(7, Math.min(insets.left, insets.top) * .42);
		drawMiniCloud(insets.left * .58, insets.top * .55, r);
		drawMiniCloud(width - insets.right * .58, insets.top * .55, r * .9);
		drawMiniCloud(insets.left * .58, height - insets.bottom * .52, r * .9);
		drawMiniCloud(width - insets.right * .58, height - insets.bottom * .52, r);
		drawFourPointStar(ctx, width * .5, insets.top * .48, r * .68, "#FFFFFF", "#7CB6E8");
	} else if (recipe.frameId === "prism_foil") {
		const m = Math.max(6, Math.min(insets.left, insets.top) * .38);
		ctx.save();
		ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
		ctx.lineWidth = Math.max(1.8, 2.6 * scale);
		ctx.strokeRect(m, m, width - m * 2, height - m * 2);
		ctx.strokeStyle = "rgba(164, 128, 224, 0.45)";
		ctx.lineWidth = Math.max(1, 1.4 * scale);
		ctx.strokeRect(m + 4 * scale, m + 4 * scale, width - (m + 4 * scale) * 2, height - (m + 4 * scale) * 2);
		const starR = Math.max(8, Math.min(insets.left, insets.top) * .42);
		drawFourPointStar(ctx, insets.left * .54, insets.top * .54, starR, "#FFFFFF", "#B292E6");
		drawFourPointStar(ctx, width - insets.right * .54, height - insets.bottom * .48, starR, "#FFFFFF", "#B292E6");
		ctx.restore();
	} else if (recipe.frameId === "vintage_postcard") {
		const m = Math.max(12, Math.round(18 * scale));
		ctx.save();
		ctx.strokeStyle = "rgba(43, 72, 114, 0.45)";
		ctx.lineWidth = Math.max(1, 1.4 * scale);
		ctx.strokeRect(m, m, width - m * 2, height - m * 2);
		ctx.restore();
	} else if (recipe.frameId === "velvet_burgundy") {
		const m = Math.max(6, Math.min(insets.left, insets.top) * .36);
		ctx.save();
		ctx.strokeStyle = "rgba(226, 195, 130, 0.72)";
		ctx.lineWidth = Math.max(1.2, 1.8 * scale);
		ctx.strokeRect(m, m, width - m * 2, height - m * 2);
		ctx.strokeStyle = "rgba(226, 195, 130, 0.34)";
		ctx.lineWidth = Math.max(1, 1.1 * scale);
		ctx.strokeRect(m + 5 * scale, m + 5 * scale, width - (m + 5 * scale) * 2, height - (m + 5 * scale) * 2);
		ctx.restore();
	} else if (recipe.frameId === "classic_matte" || recipe.frameId === "blush_paper" || recipe.frameId === "sage_gallery" || recipe.frameId === "darkroom_obsidian") {
		const m = Math.max(6, Math.min(insets.left, insets.top) * .35);
		ctx.save();
		ctx.strokeStyle = frame.accentHex;
		ctx.globalAlpha = .42;
		ctx.lineWidth = Math.max(1, 1.2 * scale);
		ctx.strokeRect(m, m, width - m * 2, height - m * 2);
		ctx.restore();
	}
	if (frame.supportsCaption && insets.bottom >= 24 * scale) {
		const caption = recipe.frameCaption.trim();
		const label = caption || `DUETBOOTH · ${layoutName.toUpperCase()}`;
		ctx.save();
		ctx.fillStyle = frame.textHex;
		ctx.globalAlpha = caption ? .92 : .72;
		ctx.font = caption ? `600 ${Math.max(13, Math.round(24 * scale))}px "Outfit", system-ui, sans-serif` : `600 ${Math.max(10, Math.round(15 * scale))}px "JetBrains Mono", monospace`;
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";
		ctx.fillText(label, width / 2, height - insets.bottom * .48, width - insets.left - insets.right);
		ctx.restore();
	}
}
function drawOverlayLayer(ctx, layer, canvasWidth, canvasHeight) {
	const cx = layer.x * canvasWidth;
	const cy = layer.y * canvasHeight;
	const refUnit = Math.min(canvasWidth, canvasHeight) / 1e3;
	ctx.save();
	ctx.globalAlpha = layer.opacity;
	ctx.translate(cx, cy);
	ctx.rotate(layer.rotationDeg * Math.PI / 180);
	if (layer.kind === "sticker") {
		const basePx = 110 * refUnit * layer.scale;
		if (layer.vectorId) {
			const s = basePx / 100;
			ctx.scale(s, s);
			drawVectorStickerOnCanvas(ctx, layer.vectorId);
		} else if (layer.emoji) {
			ctx.font = `${Math.max(16, Math.round(basePx * .88))}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
			ctx.textAlign = "center";
			ctx.textBaseline = "middle";
			ctx.fillText(layer.emoji, 0, 2 * refUnit);
		}
		ctx.restore();
		return;
	}
	const fontDef = getStudioFont(layer.fontFamily);
	const pxSize = Math.max(12, Math.round(layer.fontSize * refUnit * layer.scale));
	ctx.font = `${fontDef.weight} ${pxSize}px ${fontDef.cssFamily}`;
	ctx.textBaseline = "middle";
	ctx.textAlign = layer.align;
	const lines = (layer.text || " ").split("\n");
	const lineHeight = pxSize * 1.24;
	const measuredWidths = lines.map((line) => ctx.measureText(line).width);
	const maxWidth = Math.max(24, ...measuredWidths);
	const totalHeight = lines.length * lineHeight;
	const padX = pxSize * .45;
	const padY = pxSize * .28;
	const boxW = maxWidth + padX * 2;
	const boxH = totalHeight + padY * 2;
	const boxX = -boxW / 2;
	const boxY = -boxH / 2;
	if (layer.backing !== "none") {
		ctx.fillStyle = layer.backing === "paper" ? "rgba(250, 248, 244, 0.92)" : layer.backing === "shutter" ? "rgba(224, 83, 60, 0.94)" : "rgba(18, 17, 20, 0.84)";
		ctx.beginPath();
		ctx.roundRect(boxX, boxY, boxW, boxH, Math.max(4, pxSize * .22));
		ctx.fill();
	}
	if (layer.backing === "none") {
		ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
		ctx.shadowBlur = Math.max(2, pxSize * .14);
		ctx.shadowOffsetY = Math.max(1, pxSize * .05);
	}
	ctx.fillStyle = layer.color;
	const textDrawX = layer.align === "left" ? -maxWidth / 2 : layer.align === "right" ? maxWidth / 2 : 0;
	const startY = -((lines.length - 1) * lineHeight) / 2;
	lines.forEach((line, idx) => {
		ctx.fillText(line, textDrawX, startY + idx * lineHeight);
	});
	ctx.restore();
}
/**
* Computes exact output pixel dimensions after global composition crop & 90° rotation.
*/
function computeRenderedDimensions(baseWidth, baseHeight, compositionCrop) {
	const safe = clampCropTransform(compositionCrop);
	const swapped = safe.rotationDeg === 90 || safe.rotationDeg === 270;
	const rotW = swapped ? baseHeight : baseWidth;
	const rotH = swapped ? baseWidth : baseHeight;
	return {
		width: Math.max(64, Math.round(rotW * safe.w)),
		height: Math.max(64, Math.round(rotH * safe.h))
	};
}
/**
* Stateful browser Canvas renderer that caches decoded original immutable source Bitmaps
* and renders non-destructively at either fast preview resolution or exact full export resolution.
*/
var StudioCanvasRenderer = class {
	constructor() {
		this.decodedCache = /* @__PURE__ */ new Map();
		this.frameAssetCache = new FrameAssetCache(10);
	}
	async preloadSources(shots) {
		const activeIds = new Set(shots.map((s) => s.shotId));
		for (const [id, entry] of this.decodedCache.entries()) if (!activeIds.has(id)) {
			entry.urlsToRevoke.forEach((u) => URL.revokeObjectURL(u));
			this.decodedCache.delete(id);
		}
		await Promise.all(shots.map(async (shot) => {
			if (this.decodedCache.has(shot.shotId)) return;
			const urlsToRevoke = [];
			let localImage = null;
			let remoteImage = null;
			if (shot.localBlob) {
				const loaded = await loadImageFromBlob(shot.localBlob);
				localImage = loaded.image;
				urlsToRevoke.push(loaded.objectUrl);
			}
			if (shot.remoteBlob) {
				const loaded = await loadImageFromBlob(shot.remoteBlob);
				remoteImage = loaded.image;
				urlsToRevoke.push(loaded.objectUrl);
			}
			this.decodedCache.set(shot.shotId, {
				shotId: shot.shotId,
				localImage,
				remoteImage,
				urlsToRevoke
			});
		}));
	}
	/**
	* Renders the complete composition onto `targetCanvas`.
	* Pass `maxDimension` (~780) for fast real-time slider previews, or omit for full export resolution.
	* When `applyCompositionCrop === false` (used while interactively adjusting the crop box),
	* draws the full rotated sheet so the user sees the entire frame behind the crop handles.
	*/
	async renderToCanvas(targetCanvas, session, recipe, options) {
		await this.preloadSources(session.shots);
		const layout = getPhotoboothLayout(recipe.layoutId);
		let baseWidth = layout.canvasWidth;
		let baseHeight = layout.canvasHeight;
		if (options?.maxDimension && options.maxDimension > 0) {
			const longest = Math.max(baseWidth, baseHeight);
			if (longest > options.maxDimension) {
				const ratio = options.maxDimension / longest;
				baseWidth = Math.max(120, Math.round(baseWidth * ratio));
				baseHeight = Math.max(120, Math.round(baseHeight * ratio));
			}
		}
		const sheetCanvas = document.createElement("canvas");
		sheetCanvas.width = baseWidth;
		sheetCanvas.height = baseHeight;
		const sheetCtx = sheetCanvas.getContext("2d");
		if (!sheetCtx) throw new Error("2D Canvas context is unavailable.");
		const frame = getFramePreset(recipe.frameId);
		drawFrameBackground(sheetCtx, baseWidth, baseHeight, recipe);
		const insets = computeFrameInsets(baseWidth, baseHeight, recipe.frameId, recipe.frameThickness);
		const innerX = insets.left;
		const innerY = insets.top;
		const innerW = Math.max(32, baseWidth - insets.left - insets.right);
		const innerH = Math.max(32, baseHeight - insets.top - insets.bottom);
		const slotWorkCanvas = document.createElement("canvas");
		const slotWorkCtx = slotWorkCanvas.getContext("2d", { willReadFrequently: true });
		for (let i = 0; i < layout.slots.length; i++) {
			const slot = layout.slots[i];
			const shot = session.shots[i] ?? null;
			const decoded = shot ? this.decodedCache.get(shot.shotId) ?? null : null;
			const slotCrop = recipe.slotTransforms[i] ?? DEFAULT_CROP_TRANSFORM;
			const dx = Math.round(innerX + slot.x * innerW);
			const dy = Math.round(innerY + slot.y * innerH);
			const dw = Math.max(8, Math.round(slot.w * innerW));
			const dh = Math.max(8, Math.round(slot.h * innerH));
			let renderedSanrioPhotocard = false;
			if (decoded && (decoded.localImage || decoded.remoteImage) && slotWorkCtx) {
				const wantsSanrioFrame = Boolean(recipe.boothFrameId && recipe.boothFrameId !== "none") && !session.sourceHasBakedBoothFrame;
				const sanrioLayout = wantsSanrioFrame ? await resolveSanrioFramedSlotLayout(recipe.boothFrameId, dx, dy, dw, dh, this.frameAssetCache) : null;
				const targetX = sanrioLayout ? sanrioLayout.photoRect.dx : dx;
				const targetY = sanrioLayout ? sanrioLayout.photoRect.dy : dy;
				const targetW = sanrioLayout ? sanrioLayout.photoRect.dw : dw;
				const targetH = sanrioLayout ? sanrioLayout.photoRect.dh : dh;
				slotWorkCanvas.width = targetW;
				slotWorkCanvas.height = targetH;
				slotWorkCtx.clearRect(0, 0, targetW, targetH);
				if (decoded.localImage && decoded.remoteImage) {
					const localAspect = (decoded.localImage.naturalWidth || decoded.localImage.width || 16) / Math.max(1, decoded.localImage.naturalHeight || decoded.localImage.height || 9);
					const remoteAspect = (decoded.remoteImage.naturalWidth || decoded.remoteImage.width || 16) / Math.max(1, decoded.remoteImage.naturalHeight || decoded.remoteImage.height || 9);
					if (resolveDualSlotSplit(targetW, targetH, localAspect, remoteAspect, "auto") === "stacked") {
						const halfH = Math.floor(targetH / 2);
						drawCroppedRotatedCover(slotWorkCtx, decoded.localImage, 0, 0, targetW, halfH, slotCrop);
						drawCroppedRotatedCover(slotWorkCtx, decoded.remoteImage, 0, halfH, targetW, targetH - halfH, slotCrop);
						slotWorkCtx.fillStyle = frame.backgroundHex;
						slotWorkCtx.fillRect(0, halfH - 1, targetW, 2);
					} else {
						const halfW = Math.floor(targetW / 2);
						drawCroppedRotatedCover(slotWorkCtx, decoded.localImage, 0, 0, halfW, targetH, slotCrop);
						drawCroppedRotatedCover(slotWorkCtx, decoded.remoteImage, halfW, 0, targetW - halfW, targetH, slotCrop);
						slotWorkCtx.fillStyle = frame.backgroundHex;
						slotWorkCtx.fillRect(halfW - 1, 0, 2, targetH);
					}
				} else drawCroppedRotatedCover(slotWorkCtx, decoded.localImage ?? decoded.remoteImage, 0, 0, targetW, targetH, slotCrop);
				const imageData = slotWorkCtx.getImageData(0, 0, targetW, targetH);
				applyColorAndFilterPipeline(imageData.data, targetW, targetH, recipe.adjustments, recipe.filterId, recipe.filterIntensity);
				slotWorkCtx.putImageData(imageData, 0, 0);
				if (sanrioLayout) {
					const { frameRect, frame: sanrioDef, image, natW, natH } = sanrioLayout;
					const minCardSide = Math.min(frameRect.dw, frameRect.dh);
					sheetCtx.save();
					sheetCtx.shadowColor = "rgba(20, 18, 28, 0.14)";
					sheetCtx.shadowBlur = Math.max(4, Math.round(minCardSide * .028));
					sheetCtx.shadowOffsetX = 0;
					sheetCtx.shadowOffsetY = Math.max(2, Math.round(minCardSide * .01));
					sheetCtx.fillStyle = sanrioDef.hasSolidOuterBorder ? sanrioDef.palette.stripBg : "#FFFFFF";
					sheetCtx.fillRect(targetX, targetY, targetW, targetH);
					sheetCtx.restore();
					sheetCtx.drawImage(slotWorkCanvas, targetX, targetY);
					sheetCtx.save();
					sheetCtx.imageSmoothingEnabled = true;
					sheetCtx.imageSmoothingQuality = "high";
					sheetCtx.drawImage(image, 0, 0, natW, natH, frameRect.dx, frameRect.dy, frameRect.dw, frameRect.dh);
					sheetCtx.restore();
					if (!sanrioDef.hasSolidOuterBorder) {
						sheetCtx.save();
						sheetCtx.strokeStyle = sanrioDef.palette.stripBorder;
						sheetCtx.globalAlpha = .65;
						sheetCtx.lineWidth = Math.max(1.2, minCardSide * .005);
						sheetCtx.strokeRect(targetX, targetY, targetW, targetH);
						sheetCtx.restore();
					}
					renderedSanrioPhotocard = true;
				} else {
					sheetCtx.drawImage(slotWorkCanvas, dx, dy);
					if (wantsSanrioFrame) await renderBoothFrameOnCanvas(sheetCtx, recipe.boothFrameId, dx, dy, dw, dh, this.frameAssetCache);
				}
			} else {
				sheetCtx.fillStyle = recipe.frameId === "darkroom_obsidian" || recipe.frameId === "film_sprocket" || recipe.frameId === "starry_midnight" || recipe.frameId === "velvet_burgundy" ? "#1E1D22" : "#EAE4DA";
				sheetCtx.fillRect(dx, dy, dw, dh);
				sheetCtx.strokeStyle = frame.slotBorderHex;
				sheetCtx.lineWidth = Math.max(1, baseWidth / 600);
				sheetCtx.setLineDash([6, 6]);
				sheetCtx.strokeRect(dx + 6, dy + 6, Math.max(4, dw - 12), Math.max(4, dh - 12));
				sheetCtx.setLineDash([]);
				sheetCtx.fillStyle = frame.textHex;
				sheetCtx.font = `600 ${Math.max(11, Math.round(baseWidth / 1e3 * 18))}px "JetBrains Mono", monospace`;
				sheetCtx.textAlign = "center";
				sheetCtx.textBaseline = "middle";
				sheetCtx.fillText(`OPEN SLOT ${i + 1}`, dx + dw / 2, dy + dh / 2);
			}
			if (!renderedSanrioPhotocard) {
				sheetCtx.strokeStyle = frame.slotBorderHex;
				sheetCtx.lineWidth = Math.max(1, baseWidth / 900);
				sheetCtx.strokeRect(dx + .5, dy + .5, dw - 1, dh - 1);
			}
		}
		drawFrameChrome(sheetCtx, baseWidth, baseHeight, recipe, insets, layout.name);
		const compCrop = clampCropTransform(recipe.compositionCrop);
		const shouldCrop = options?.applyCompositionCrop !== false;
		const swapped = compCrop.rotationDeg === 90 || compCrop.rotationDeg === 270;
		const rotatedW = swapped ? baseHeight : baseWidth;
		const rotatedH = swapped ? baseWidth : baseHeight;
		let rotatedCanvas = sheetCanvas;
		if (compCrop.rotationDeg !== 0) {
			rotatedCanvas = document.createElement("canvas");
			rotatedCanvas.width = rotatedW;
			rotatedCanvas.height = rotatedH;
			const rCtx = rotatedCanvas.getContext("2d");
			if (rCtx) {
				rCtx.translate(rotatedW / 2, rotatedH / 2);
				rCtx.rotate(compCrop.rotationDeg * Math.PI / 180);
				rCtx.drawImage(sheetCanvas, -baseWidth / 2, -baseHeight / 2);
			}
		}
		const outW = shouldCrop ? Math.max(64, Math.round(rotatedW * compCrop.w)) : rotatedW;
		const outH = shouldCrop ? Math.max(64, Math.round(rotatedH * compCrop.h)) : rotatedH;
		targetCanvas.width = outW;
		targetCanvas.height = outH;
		const outCtx = targetCanvas.getContext("2d");
		if (!outCtx) throw new Error("Output 2D Canvas context is unavailable.");
		if (shouldCrop) {
			const sx = Math.round(compCrop.x * rotatedW);
			const sy = Math.round(compCrop.y * rotatedH);
			const sw = Math.max(1, Math.round(compCrop.w * rotatedW));
			const sh = Math.max(1, Math.round(compCrop.h * rotatedH));
			outCtx.drawImage(rotatedCanvas, sx, sy, sw, sh, 0, 0, outW, outH);
		} else outCtx.drawImage(rotatedCanvas, 0, 0);
		const orderedLayers = [...recipe.layers].sort((a, b) => a.zIndex - b.zIndex);
		for (const layer of orderedLayers) drawOverlayLayer(outCtx, layer, outW, outH);
		return {
			width: outW,
			height: outH,
			baseWidth,
			baseHeight
		};
	}
	/**
	* Renders at full layout resolution and encodes a real PNG, JPEG, or WebP Blob.
	*/
	async exportComposition(session, recipe, options) {
		const start = typeof performance !== "undefined" ? performance.now() : Date.now();
		const exportCanvas = document.createElement("canvas");
		const metrics = await this.renderToCanvas(exportCanvas, session, recipe, { applyCompositionCrop: true });
		const quality = options.format === "image/png" ? void 0 : Math.max(.5, Math.min(1, options.quality));
		const blob = await new Promise((resolve, reject) => {
			exportCanvas.toBlob((b) => {
				if (b) resolve(b);
				else reject(/* @__PURE__ */ new Error(`Unable to encode ${options.format} image.`));
			}, options.format, quality);
		});
		const ext = options.format === "image/jpeg" ? "jpg" : options.format === "image/webp" ? "webp" : "png";
		const filename = `${options.filenameBase.replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 48) || "duetbooth-studio"}.${ext}`;
		const objectUrl = URL.createObjectURL(blob);
		const end = typeof performance !== "undefined" ? performance.now() : Date.now();
		return {
			blob,
			objectUrl,
			width: metrics.width,
			height: metrics.height,
			byteSize: blob.size,
			format: options.format,
			filename,
			renderDurationMs: Math.max(1, Math.round(end - start))
		};
	}
	dispose() {
		for (const entry of this.decodedCache.values()) entry.urlsToRevoke.forEach((u) => URL.revokeObjectURL(u));
		this.decodedCache.clear();
		this.frameAssetCache.dispose();
	}
};
// src/lib/studio/stage-fit.ts
/**
* Computes the largest pixel rectangle with `contentWidth / contentHeight` aspect ratio
* that fits completely inside `(containerWidth, containerHeight)` without clipping or distortion.
*/
function computeFittedStageBox(containerWidth, containerHeight, contentWidth, contentHeight) {
	if (!Number.isFinite(containerWidth) || !Number.isFinite(containerHeight) || !Number.isFinite(contentWidth) || !Number.isFinite(contentHeight) || containerWidth <= 0 || containerHeight <= 0 || contentWidth <= 0 || contentHeight <= 0) return null;
	const contentAspect = contentWidth / contentHeight;
	if (containerWidth / containerHeight > contentAspect) {
		const height = Math.floor(containerHeight);
		return {
			width: Math.max(1, Math.floor(height * contentAspect)),
			height
		};
	}
	const width = Math.floor(containerWidth);
	return {
		width,
		height: Math.max(1, Math.floor(width / contentAspect))
	};
}
// src/components/studio/StudioCanvasStage.tsx
var PREVIEW_MAX_DIM = 780;
function StudioCanvasStage({ renderer, session, recipe, selectedLayerId, cropModeActive, cropTarget, onSelectLayer, onLiveUpdateLayer, onCommitLayerDrag, onDeleteLayer, onLiveUpdateCrop, onCommitCropDrag }) {
	const canvasRef = (0, import_react.useRef)(null);
	const matRef = (0, import_react.useRef)(null);
	const stageBoxRef = (0, import_react.useRef)(null);
	const rafRef = (0, import_react.useRef)(null);
	const renderTokenRef = (0, import_react.useRef)(0);
	const [canvasDims, setCanvasDims] = (0, import_react.useState)({
		width: 1200,
		height: 1280
	});
	const [matInnerDims, setMatInnerDims] = (0, import_react.useState)(null);
	const [renderError, setRenderError] = (0, import_react.useState)(null);
	const showInteractiveCrop = cropModeActive && cropTarget === "composition";
	(0, import_react.useEffect)(() => {
		const el = matRef.current;
		if (!el) return;
		const measure = () => {
			const style = window.getComputedStyle(el);
			const padX = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
			const padY = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
			const innerW = Math.max(0, el.clientWidth - padX);
			const innerH = Math.max(0, el.clientHeight - padY);
			setMatInnerDims((prev) => prev && prev.width === innerW && prev.height === innerH ? prev : {
				width: innerW,
				height: innerH
			});
		};
		measure();
		if (typeof ResizeObserver === "undefined") {
			window.addEventListener("resize", measure);
			return () => window.removeEventListener("resize", measure);
		}
		const observer = new ResizeObserver(measure);
		observer.observe(el);
		return () => observer.disconnect();
	}, []);
	(0, import_react.useEffect)(() => {
		if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
		const token = ++renderTokenRef.current;
		rafRef.current = window.requestAnimationFrame(() => {
			const canvas = canvasRef.current;
			if (!canvas) return;
			renderer.renderToCanvas(canvas, session, recipe, {
				maxDimension: PREVIEW_MAX_DIM,
				applyCompositionCrop: !showInteractiveCrop
			}).then((metrics) => {
				if (token !== renderTokenRef.current) return;
				setCanvasDims({
					width: metrics.width,
					height: metrics.height
				});
				setRenderError(null);
			}).catch((err) => {
				if (token !== renderTokenRef.current) return;
				setRenderError(err instanceof Error ? err.message : "Unable to render studio preview.");
			});
		});
		return () => {
			if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
		};
	}, [
		renderer,
		session,
		recipe,
		showInteractiveCrop
	]);
	const fittedStageBox = matInnerDims ? computeFittedStageBox(matInnerDims.width, matInnerDims.height, canvasDims.width, canvasDims.height) : null;
	const canvasAspect = `${canvasDims.width} / ${canvasDims.height}`;
	const layout = getPhotoboothLayout(recipe.layoutId);
	const fullOutputDims = computeRenderedDimensions(layout.canvasWidth, layout.canvasHeight, recipe.compositionCrop);
	const activeFilter = getFilterPreset(recipe.filterId);
	const startLayerPointerOp = (0, import_react.useCallback)((e, layer, mode) => {
		e.preventDefault();
		e.stopPropagation();
		onSelectLayer(layer.id);
		const box = stageBoxRef.current;
		if (!box) return;
		const rect = box.getBoundingClientRect();
		if (rect.width <= 0 || rect.height <= 0) return;
		const dragStartRecipe = recipe;
		const startX = e.clientX;
		const startY = e.clientY;
		const origX = layer.x;
		const origY = layer.y;
		const origScale = layer.scale;
		const origRot = layer.rotationDeg;
		const centerPxX = rect.left + layer.x * rect.width;
		const centerPxY = rect.top + layer.y * rect.height;
		const startAngle = Math.atan2(startY - centerPxY, startX - centerPxX);
		const startDist = Math.max(18, Math.hypot(startX - centerPxX, startY - centerPxY));
		const handleMove = (ev) => {
			if (mode === "move") {
				const dx = (ev.clientX - startX) / rect.width;
				const dy = (ev.clientY - startY) / rect.height;
				onLiveUpdateLayer(layer.id, {
					x: origX + dx,
					y: origY + dy
				});
			} else if (mode === "scale") {
				const ratio = Math.max(12, Math.hypot(ev.clientX - centerPxX, ev.clientY - centerPxY)) / startDist;
				onLiveUpdateLayer(layer.id, { scale: Math.round(origScale * ratio * 100) / 100 });
			} else if (mode === "rotate") {
				const deltaDeg = (Math.atan2(ev.clientY - centerPxY, ev.clientX - centerPxX) - startAngle) * 180 / Math.PI;
				let nextDeg = Math.round(origRot + deltaDeg);
				while (nextDeg > 180) nextDeg -= 360;
				while (nextDeg < -180) nextDeg += 360;
				onLiveUpdateLayer(layer.id, { rotationDeg: nextDeg });
			}
		};
		const handleUp = () => {
			window.removeEventListener("pointermove", handleMove);
			window.removeEventListener("pointerup", handleUp);
			onCommitLayerDrag(dragStartRecipe);
		};
		window.addEventListener("pointermove", handleMove);
		window.addEventListener("pointerup", handleUp);
	}, [
		recipe,
		onSelectLayer,
		onLiveUpdateLayer,
		onCommitLayerDrag
	]);
	const startCropPointerOp = (0, import_react.useCallback)((e, handle) => {
		e.preventDefault();
		e.stopPropagation();
		const box = stageBoxRef.current;
		if (!box) return;
		const rect = box.getBoundingClientRect();
		if (rect.width <= 0 || rect.height <= 0) return;
		const dragStartRecipe = recipe;
		const orig = recipe.compositionCrop;
		const startX = e.clientX;
		const startY = e.clientY;
		const handleMove = (ev) => {
			const dx = (ev.clientX - startX) / rect.width;
			const dy = (ev.clientY - startY) / rect.height;
			if (handle === "move") {
				onLiveUpdateCrop(clampCropTransform({
					...orig,
					x: Math.max(0, Math.min(1 - orig.w, orig.x + dx)),
					y: Math.max(0, Math.min(1 - orig.h, orig.y + dy))
				}));
				return;
			}
			let nx = orig.x;
			let ny = orig.y;
			let nw = orig.w;
			let nh = orig.h;
			if (handle.includes("e")) nw = Math.max(.18, Math.min(1 - orig.x, orig.w + dx));
			if (handle.includes("s")) nh = Math.max(.18, Math.min(1 - orig.y, orig.h + dy));
			if (handle.includes("w")) {
				const right = orig.x + orig.w;
				nx = Math.max(0, Math.min(right - .18, orig.x + dx));
				nw = right - nx;
			}
			if (handle.includes("n")) {
				const bottom = orig.y + orig.h;
				ny = Math.max(0, Math.min(bottom - .18, orig.y + dy));
				nh = bottom - ny;
			}
			onLiveUpdateCrop(clampCropTransform({
				...orig,
				x: nx,
				y: ny,
				w: nw,
				h: nh,
				aspectRatio: "free"
			}));
		};
		const handleUp = () => {
			window.removeEventListener("pointermove", handleMove);
			window.removeEventListener("pointerup", handleUp);
			onCommitCropDrag(dragStartRecipe);
		};
		window.addEventListener("pointermove", handleMove);
		window.addEventListener("pointerup", handleUp);
	}, [
		recipe,
		onLiveUpdateCrop,
		onCommitCropDrag
	]);
	const orderedLayers = [...recipe.layers].sort((a, b) => a.zIndex - b.zIndex);
	const compCrop = clampCropTransform(recipe.compositionCrop);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-1 lg:gap-3 h-full min-h-0 lg:h-auto",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			ref: matRef,
			onClick: () => onSelectLayer(null),
			className: "relative flex-1 min-h-0 w-full rounded-xl lg:rounded-2xl bg-subtle border border-hairline p-2 sm:p-3 lg:p-6 flex items-center justify-center lg:min-h-[540px] lg:h-[68vh] select-none overflow-hidden",
			children: renderError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-danger font-medium",
				children: renderError
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				ref: stageBoxRef,
				style: fittedStageBox ? {
					width: `${fittedStageBox.width}px`,
					height: `${fittedStageBox.height}px`
				} : { aspectRatio: canvasAspect },
				className: "relative max-h-full max-w-full shadow-md rounded-lg overflow-visible",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", {
						ref: canvasRef,
						"data-testid": "studio-preview-canvas",
						className: "block w-full h-full rounded-lg border border-hairline"
					}),
					!showInteractiveCrop ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "absolute inset-0 overflow-visible rounded-lg pointer-events-none",
						children: orderedLayers.map((layer) => {
							const selected = layer.id === selectedLayerId;
							const boxWidthPct = layer.kind === "sticker" ? Math.min(48, Math.max(12, 14 * layer.scale)) : Math.min(85, Math.max(18, (layer.text.length || 4) * layer.fontSize * layer.scale / 56));
							const boxHeightPct = layer.kind === "sticker" ? Math.min(48, Math.max(12, 14 * layer.scale)) : Math.min(40, Math.max(8, layer.fontSize * layer.scale / 7.2));
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								"data-testid": `canvas-layer-handle-${layer.id}`,
								onClick: (e) => {
									e.stopPropagation();
									onSelectLayer(layer.id);
								},
								onPointerDown: (e) => startLayerPointerOp(e, layer, "move"),
								style: {
									left: `${layer.x * 100}%`,
									top: `${layer.y * 100}%`,
									width: `${boxWidthPct}%`,
									height: `${boxHeightPct}%`,
									transform: `translate(-50%, -50%) rotate(${layer.rotationDeg}deg)`
								},
								className: ["absolute pointer-events-auto cursor-move rounded-md transition-colors min-h-[42px] min-w-[68px]", selected ? "ring-2 ring-shutter bg-shutter/5" : "hover:ring-1 hover:ring-shutter/50"].join(" "),
								children: selected ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										"aria-label": "Rotate selected layer",
										onPointerDown: (e) => startLayerPointerOp(e, layer, "rotate"),
										className: "absolute -top-8 left-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-surface border border-shutter text-shutter shadow-xs flex items-center justify-center cursor-grab active:cursor-grabbing",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCw, {
											className: "w-3.5 h-3.5",
											"aria-hidden": "true"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										"aria-label": "Delete selected layer",
										onPointerDown: (e) => e.stopPropagation(),
										onClick: (e) => {
											e.stopPropagation();
											onDeleteLayer(layer.id);
										},
										className: "absolute -top-3.5 -right-3.5 w-7 h-7 rounded-full bg-danger text-white shadow-xs flex items-center justify-center cursor-pointer",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, {
											className: "w-3.5 h-3.5",
											"aria-hidden": "true"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										"aria-label": "Resize selected layer",
										onPointerDown: (e) => startLayerPointerOp(e, layer, "scale"),
										className: "absolute -bottom-3 -right-3 w-7 h-7 rounded-full bg-shutter text-shutter-ink shadow-xs flex items-center justify-center cursor-nwse-resize",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Move, {
											className: "w-3.5 h-3.5",
											"aria-hidden": "true"
										})
									})
								] }) : null
							}, layer.id);
						})
					}) : null,
					showInteractiveCrop ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "absolute inset-0 rounded-lg overflow-hidden",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "absolute inset-0 bg-black/45 pointer-events-none",
							style: { clipPath: `polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% ${compCrop.y * 100}%, ${compCrop.x * 100}% ${compCrop.y * 100}%, ${compCrop.x * 100}% ${(compCrop.y + compCrop.h) * 100}%, ${(compCrop.x + compCrop.w) * 100}% ${(compCrop.y + compCrop.h) * 100}%, ${(compCrop.x + compCrop.w) * 100}% ${compCrop.y * 100}%, 0% ${compCrop.y * 100}%)` }
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							"data-testid": "studio-crop-overlay-box",
							onPointerDown: (e) => startCropPointerOp(e, "move"),
							style: {
								left: `${compCrop.x * 100}%`,
								top: `${compCrop.y * 100}%`,
								width: `${compCrop.w * 100}%`,
								height: `${compCrop.h * 100}%`
							},
							className: "absolute border-2 border-white shadow-sm cursor-move",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "absolute inset-0 grid grid-cols-3 grid-rows-3 pointer-events-none",
								children: Array.from({ length: 9 }).map((_, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "border border-white/25" }, idx))
							}), [
								"nw",
								"ne",
								"sw",
								"se"
							].map((corner) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-label": `Resize crop ${corner}`,
								onPointerDown: (e) => startCropPointerOp(e, corner),
								className: [
									"absolute w-5 h-5 rounded-full bg-shutter border-2 border-white shadow cursor-pointer",
									corner === "nw" ? "-top-2.5 -left-2.5 cursor-nwse-resize" : "",
									corner === "ne" ? "-top-2.5 -right-2.5 cursor-nesw-resize" : "",
									corner === "sw" ? "-bottom-2.5 -left-2.5 cursor-nesw-resize" : "",
									corner === "se" ? "-bottom-2.5 -right-2.5 cursor-nwse-resize" : ""
								].join(" ")
							}, corner))]
						})]
					}) : null
				]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "shrink-0 flex items-center justify-between gap-2 px-1 text-[10px] lg:text-xs font-mono text-muted",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "truncate",
				children: [
					layout.name,
					" · ",
					fullOutputDims.width,
					"×",
					fullOutputDims.height,
					recipe.compositionCrop.rotationDeg !== 0 ? ` · ${recipe.compositionCrop.rotationDeg}°` : ""
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "truncate shrink-0",
				children: [
					activeFilter.name,
					recipe.filterId !== "original" ? ` ${recipe.filterIntensity}%` : "",
					recipe.layers.length > 0 ? ` · ${recipe.layers.length} ${recipe.layers.length === 1 ? "layer" : "layers"}` : ""
				]
			})]
		})]
	});
}
// src/components/studio/ExportPreviewModal.tsx
var FORMAT_OPTIONS = [
	{
		id: "image/png",
		label: "PNG",
		note: "Lossless archival quality"
	},
	{
		id: "image/jpeg",
		label: "JPEG",
		note: "Compact universal sharing"
	},
	{
		id: "image/webp",
		label: "WebP",
		note: "Crisp modern compression"
	}
];
function formatBytes(bytes) {
	if (bytes < 1024) return `${bytes} B`;
	const kb = bytes / 1024;
	if (kb < 1024) return `${kb.toFixed(1)} KB`;
	return `${(kb / 1024).toFixed(2)} MB`;
}
function ExportPreviewModal({ open, renderer, session, recipe, onClose }) {
	const [format, setFormat] = (0, import_react.useState)("image/png");
	const [quality, setQuality] = (0, import_react.useState)(92);
	const [filenameBase, setFilenameBase] = (0, import_react.useState)(() => `duetbooth-${recipe.layoutId.replace(/_/g, "-")}`);
	const [rendering, setRendering] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const [result, setResult] = (0, import_react.useState)(null);
	const [downloadedOnce, setDownloadedOnce] = (0, import_react.useState)(false);
	const activeUrlRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		setFilenameBase(`duetbooth-${recipe.layoutId.replace(/_/g, "-")}`);
		setDownloadedOnce(false);
	}, [open, recipe.layoutId]);
	(0, import_react.useEffect)(() => {
		if (!open) {
			if (activeUrlRef.current) {
				URL.revokeObjectURL(activeUrlRef.current);
				activeUrlRef.current = null;
			}
			setResult(null);
			setError(null);
			return;
		}
		let cancelled = false;
		setRendering(true);
		setError(null);
		const timer = window.setTimeout(async () => {
			try {
				const exported = await renderer.exportComposition(session, recipe, {
					format,
					quality: quality / 100,
					filenameBase
				});
				if (cancelled) {
					URL.revokeObjectURL(exported.objectUrl);
					return;
				}
				if (activeUrlRef.current) URL.revokeObjectURL(activeUrlRef.current);
				activeUrlRef.current = exported.objectUrl;
				setResult(exported);
			} catch (err) {
				if (!cancelled) setError(err instanceof Error ? err.message : "Unable to render export preview.");
			} finally {
				if (!cancelled) setRendering(false);
			}
		}, 60);
		return () => {
			cancelled = true;
			window.clearTimeout(timer);
		};
	}, [
		open,
		renderer,
		session,
		recipe,
		format,
		quality,
		filenameBase
	]);
	(0, import_react.useEffect)(() => {
		return () => {
			if (activeUrlRef.current) {
				URL.revokeObjectURL(activeUrlRef.current);
				activeUrlRef.current = null;
			}
		};
	}, []);
	if (!open) return null;
	const handleDownload = () => {
		if (!result) return;
		const anchor = document.createElement("a");
		anchor.href = result.objectUrl;
		anchor.download = result.filename;
		document.body.appendChild(anchor);
		anchor.click();
		document.body.removeChild(anchor);
		setDownloadedOnce(true);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		role: "dialog",
		"aria-modal": "true",
		"aria-labelledby": "studio-export-heading",
		"data-testid": "studio-export-modal",
		className: "fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl bg-surface border border-hairline shadow-xl",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-3 px-5 py-4 border-b border-hairline",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2.5 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileImage, {
						className: "w-5 h-5 text-shutter shrink-0",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							id: "studio-export-heading",
							className: "font-display text-lg font-semibold text-ink truncate",
							children: "Export Full-Resolution Preview"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted",
							children: "Rendered non-destructively from your original captured frames"
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-label": "Close export preview",
					onClick: onClose,
					className: "w-9 h-9 rounded-lg inline-flex items-center justify-center text-muted hover:text-ink hover:bg-subtle transition-colors cursor-pointer",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" })
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-12 gap-6 p-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "lg:col-span-7 flex flex-col items-center justify-center rounded-xl bg-subtle border border-hairline p-4 min-h-[320px]",
					children: error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
						tone: "danger",
						title: "Export render failed",
						children: error
					}) : rendering && !result ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col items-center gap-2.5 text-muted",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, {
							className: "w-6 h-6 animate-spin text-shutter",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-mono",
							children: "Rendering full-resolution export..."
						})]
					}) : result ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative flex flex-col items-center gap-3 w-full",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: result.objectUrl,
							alt: "Full-resolution exported photobooth composition",
							"data-testid": "studio-export-image",
							className: "max-h-[460px] w-auto max-w-full rounded-lg shadow-sm border border-hairline object-contain"
						}), rendering ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs font-mono text-muted",
							children: "Updating format preview..."
						}) : null]
					}) : null
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "lg:col-span-5 flex flex-col justify-between gap-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-mono text-muted uppercase tracking-wide",
									children: "Output Format"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-3 gap-2",
									role: "group",
									"aria-label": "Export file format",
									children: FORMAT_OPTIONS.map((opt) => {
										const active = format === opt.id;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											"aria-pressed": active,
											"data-testid": `export-format-${opt.label.toLowerCase()}`,
											onClick: () => setFormat(opt.id),
											className: ["px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer", active ? "bg-shutter text-shutter-ink border-shutter" : "bg-surface text-ink border-hairline hover:border-hairline-strong"].join(" "),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-mono text-xs font-semibold",
												children: opt.label
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: `text-[10px] mt-0.5 leading-tight ${active ? "text-shutter-ink/85" : "text-muted"}`,
												children: opt.note
											})]
										}, opt.id);
									})
								})]
							}),
							format !== "image/png" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										htmlFor: "export-quality-slider",
										className: "font-medium text-ink",
										children: "Compression Quality"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono text-muted",
										children: [quality, "%"]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									id: "export-quality-slider",
									type: "range",
									min: 50,
									max: 100,
									step: 1,
									value: quality,
									onChange: (e) => setQuality(Number(e.target.value)),
									className: "w-full accent-[var(--color-shutter)] cursor-pointer"
								})]
							}) : null,
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									htmlFor: "export-filename-input",
									className: "block text-xs font-mono text-muted uppercase tracking-wide",
									children: "File Name"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center rounded-xl border border-hairline bg-surface px-3 h-10 focus-within:border-shutter",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										id: "export-filename-input",
										type: "text",
										value: filenameBase,
										onChange: (e) => setFilenameBase(e.target.value),
										maxLength: 48,
										className: "w-full bg-transparent text-sm text-ink focus:outline-none"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-xs font-mono text-muted shrink-0",
										children: [".", format === "image/jpeg" ? "jpg" : format === "image/webp" ? "webp" : "png"]
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl bg-subtle border border-hairline p-3.5 space-y-2 text-xs",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-muted",
											children: "Dimensions"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono font-medium text-ink",
											"data-testid": "export-dimensions-readout",
											children: result ? `${result.width} × ${result.height} px` : "Calculating..."
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-muted",
											children: "Actual File Size"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono font-medium text-ink",
											"data-testid": "export-filesize-readout",
											children: result ? formatBytes(result.byteSize) : "—"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-muted",
											children: "MIME Type"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono text-muted",
											children: result?.format ?? format
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted leading-relaxed",
								children: "Exports download directly to your device. Use Save to Gallery in Creative Studio to archive privately or share with explicit mutual consent."
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2.5 pt-2 border-t border-hairline",
						children: [downloadedOnce ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-success flex items-center gap-1.5 font-medium",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, {
								className: "w-4 h-4 shrink-0",
								"aria-hidden": "true"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
								"Downloaded ",
								result?.filename,
								" to your device."
							] })]
						}) : null, /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: "primary",
								className: "flex-1",
								disabled: !result || rendering,
								loading: rendering,
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "w-4 h-4" }),
								onClick: handleDownload,
								"data-testid": "studio-export-download-btn",
								children: ["Download ", format === "image/jpeg" ? "JPEG" : format === "image/webp" ? "WebP" : "PNG"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "secondary",
								onClick: onClose,
								children: "Close"
							})]
						})]
					})]
				})]
			})]
		})
	});
}
function createHistoryState(initial, maxSteps = 50) {
	return {
		past: [],
		present: initial,
		future: [],
		maxSteps: Math.max(30, Math.floor(maxSteps))
	};
}
function canUndo(history) {
	return history.past.length > 0;
}
function canRedo(history) {
	return history.future.length > 0;
}
/**
* Pushes a new committed state onto the history stack.
* Clears any redo future (branching behavior) and trims oldest entries beyond maxSteps.
*/
function pushHistoryState(history, nextPresent, isEqual) {
	if (isEqual && isEqual(history.present, nextPresent)) return history;
	const nextPast = [...history.past, history.present];
	const overflow = nextPast.length - history.maxSteps;
	return {
		past: overflow > 0 ? nextPast.slice(overflow) : nextPast,
		present: nextPresent,
		future: [],
		maxSteps: history.maxSteps
	};
}
/**
* Updates the present state WITHOUT creating a history entry.
* Used during live slider dragging or layer dragging; commit once on pointer-up via commitLivePreview.
*/
function replacePresentWithoutHistory(history, nextPresent) {
	return {
		...history,
		present: nextPresent
	};
}
/**
* Commits a live-dragged change using the baseline snapshot captured when the drag began.
*/
function commitDraggedState(history, dragStartBaseline, finalPresent, isEqual) {
	if (isEqual && isEqual(dragStartBaseline, finalPresent)) return {
		...history,
		present: finalPresent
	};
	const nextPast = [...history.past, dragStartBaseline];
	const overflow = nextPast.length - history.maxSteps;
	return {
		past: overflow > 0 ? nextPast.slice(overflow) : nextPast,
		present: finalPresent,
		future: [],
		maxSteps: history.maxSteps
	};
}
function undoHistory(history) {
	if (history.past.length === 0) return history;
	const previous = history.past[history.past.length - 1];
	return {
		past: history.past.slice(0, -1),
		present: previous,
		future: [history.present, ...history.future],
		maxSteps: history.maxSteps
	};
}
function redoHistory(history) {
	if (history.future.length === 0) return history;
	const [next, ...restFuture] = history.future;
	const nextPast = [...history.past, history.present];
	const overflow = nextPast.length - history.maxSteps;
	return {
		past: overflow > 0 ? nextPast.slice(overflow) : nextPast,
		present: next,
		future: restFuture,
		maxSteps: history.maxSteps
	};
}
function resetHistoryToBaseline(history, baseline, isEqual) {
	return pushHistoryState(history, baseline, isEqual);
}
// src/pages/StudioPage.tsx
var UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function describeSourceOrigin(session) {
	switch (session.sourceOrigin) {
		case "phase5_dual_session": return session.peerDisplayName ? `With ${session.peerDisplayName}` : "Dual Booth";
		case "phase5_solo_booth": return "Solo Booth";
		case "local_upload": return `Uploaded (${session.shots.length} ${session.shots.length === 1 ? "photo" : "photos"})`;
		case "sample_sheet": return "Sample Photos";
		case "saved_gallery_photo": return session.peerDisplayName ? `Saved Photo · with ${session.peerDisplayName}` : "Saved Photo";
	}
}
function StudioPage({ photoSessionId }) {
	const { navigate } = useRouter();
	const { isDarkroom, toggleTheme } = useTheme();
	const { apiFetch } = useAuth();
	const { pushToast } = useToast();
	const rendererRef = (0, import_react.useRef)(null);
	if (!rendererRef.current) rendererRef.current = new StudioCanvasRenderer();
	const fileInputRef = (0, import_react.useRef)(null);
	const [session, setSession] = (0, import_react.useState)(() => {
		const exact = getStudioHandoffSession(photoSessionId);
		if (exact) return exact;
		if (photoSessionId === "preview") return getLatestStudioHandoffSession();
		return null;
	});
	const [baselineRecipe, setBaselineRecipe] = (0, import_react.useState)(() => {
		return {
			...createInitialRecipe(session?.initialLayoutId ?? "four_photo_grid", session?.darkroomDefault ?? isDarkroom),
			boothFilterId: session?.boothFilterId,
			boothFrameId: session?.boothFrameId ?? "none"
		};
	});
	const [history, setHistory] = (0, import_react.useState)(() => createHistoryState(baselineRecipe, 50));
	const [activeTab, setActiveTab] = (0, import_react.useState)("filters");
	const [selectedLayerId, setSelectedLayerId] = (0, import_react.useState)(null);
	const [cropTarget, setCropTarget] = (0, import_react.useState)("composition");
	const [layoutWarning, setLayoutWarning] = (0, import_react.useState)(null);
	const [confirmResetOpen, setConfirmResetOpen] = (0, import_react.useState)(false);
	const [exportModalOpen, setExportModalOpen] = (0, import_react.useState)(false);
	const [savePayload, setSavePayload] = (0, import_react.useState)(null);
	const [moreMenuOpen, setMoreMenuOpen] = (0, import_react.useState)(false);
	const moreMenuRef = (0, import_react.useRef)(null);
	const [loadingSample, setLoadingSample] = (0, import_react.useState)(false);
	const [loadingSavedPhoto, setLoadingSavedPhoto] = (0, import_react.useState)(false);
	const [uploadError, setUploadError] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		if (!moreMenuOpen) return;
		const handlePointerDown = (event) => {
			if (moreMenuRef.current && !moreMenuRef.current.contains(event.target)) setMoreMenuOpen(false);
		};
		const handleKey = (event) => {
			if (event.key === "Escape") setMoreMenuOpen(false);
		};
		document.addEventListener("mousedown", handlePointerDown);
		document.addEventListener("keydown", handleKey);
		return () => {
			document.removeEventListener("mousedown", handlePointerDown);
			document.removeEventListener("keydown", handleKey);
		};
	}, [moreMenuOpen]);
	(0, import_react.useEffect)(() => {
		const found = getStudioHandoffSession(photoSessionId) ?? (photoSessionId === "preview" ? getLatestStudioHandoffSession() : null);
		if (found && found.photoSessionId !== session?.photoSessionId) {
			const defaultBase = createInitialRecipe(found.initialLayoutId, found.darkroomDefault);
			const nextBase = found.savedRecipe ? {
				...defaultBase,
				...found.savedRecipe
			} : {
				...defaultBase,
				boothFilterId: found.boothFilterId,
				boothFrameId: found.boothFrameId ?? "none"
			};
			setSession(found);
			setBaselineRecipe(nextBase);
			setHistory(createHistoryState(nextBase, 50));
			setSelectedLayerId(null);
			setLayoutWarning(null);
			setCropTarget("composition");
			return;
		}
		if (!found && UUID_RE.test(photoSessionId) && session?.savedPhotoId !== photoSessionId) {
			let active = true;
			setLoadingSavedPhoto(true);
			setUploadError(null);
			(async () => {
				try {
					const { photo } = await apiFetch(`/api/photos/${encodeURIComponent(photoSessionId)}`);
					if (!active) return;
					const assetsToLoad = photo.sourceAssets.length > 0 ? photo.sourceAssets : [photo.primaryAsset];
					const loadedBlobs = await Promise.all(assetsToLoad.map(async (asset, idx) => {
						const { blob } = await fetchAuthenticatedMediaBlob(asset.id);
						return {
							shotId: asset.id,
							shotIndex: idx,
							capturedAt: photo.createdAt,
							localBlob: blob,
							remoteBlob: null,
							localWidth: asset.width,
							localHeight: asset.height,
							mirrored: false,
							sourceLabel: `Saved Frame ${idx + 1}`
						};
					}));
					if (!active) return;
					const savedRecipe = photo.editRecipe && typeof photo.editRecipe === "object" && photo.editRecipe.version === 1 ? photo.editRecipe : null;
					const initialLayoutId = savedRecipe?.layoutId ?? photo.layoutId ?? "four_photo_grid";
					const hydrated = {
						photoSessionId: photo.id,
						savedPhotoId: photo.id,
						mode: photo.captureMode === "dual" ? "dual" : photo.captureMode === "upload" ? "upload" : "solo",
						sourceOrigin: "saved_gallery_photo",
						initialLayoutId,
						peerDisplayName: photo.coParticipant?.displayName,
						sessionId: photo.sessionId ?? void 0,
						coParticipantUserId: photo.coParticipant?.userId,
						savedRecipe,
						createdAt: photo.createdAt,
						darkroomDefault: isDarkroom,
						sourceHasBakedBoothFrame: photo.sourceAssets.length === 0 && Boolean(savedRecipe?.boothFrameId && savedRecipe.boothFrameId !== "none"),
						shots: loadedBlobs
					};
					const defaultBase = createInitialRecipe(initialLayoutId, isDarkroom);
					const nextBase = savedRecipe ? {
						...defaultBase,
						...savedRecipe
					} : defaultBase;
					setSession(hydrated);
					setBaselineRecipe(nextBase);
					setHistory(createHistoryState(nextBase, 50));
					setSelectedLayerId(null);
					setLayoutWarning(null);
					setCropTarget("composition");
				} catch (err) {
					if (!active) return;
					setUploadError(err instanceof Error ? err.message : "Unable to open saved gallery photo in Studio.");
				} finally {
					if (active) setLoadingSavedPhoto(false);
				}
			})();
			return () => {
				active = false;
			};
		}
	}, [
		photoSessionId,
		session?.photoSessionId,
		session?.savedPhotoId,
		apiFetch,
		isDarkroom
	]);
	(0, import_react.useEffect)(() => {
		const renderer = rendererRef.current;
		return () => {
			renderer?.dispose();
		};
	}, []);
	const recipe = history.present;
	const commitRecipe = (0, import_react.useCallback)((next) => {
		setHistory((prev) => pushHistoryState(prev, next, areRecipesEqual));
	}, []);
	const liveUpdateRecipe = (0, import_react.useCallback)((updater) => {
		setHistory((prev) => replacePresentWithoutHistory(prev, updater(prev.present)));
	}, []);
	const commitDraggedRecipe = (0, import_react.useCallback)((dragStartBaseline) => {
		setHistory((prev) => commitDraggedState(prev, dragStartBaseline, prev.present, areRecipesEqual));
	}, []);
	const handleUndo = (0, import_react.useCallback)(() => {
		setHistory((prev) => undoHistory(prev));
	}, []);
	const handleRedo = (0, import_react.useCallback)(() => {
		setHistory((prev) => redoHistory(prev));
	}, []);
	(0, import_react.useEffect)(() => {
		if (!session) return;
		const handleKeyDown = (e) => {
			const target = e.target;
			const isEditable = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);
			if ((e.metaKey || e.ctrlKey) && !isEditable) {
				const key = e.key.toLowerCase();
				if (key === "z" && !e.shiftKey) {
					e.preventDefault();
					handleUndo();
					return;
				}
				if (key === "z" && e.shiftKey || key === "y") {
					e.preventDefault();
					handleRedo();
					return;
				}
			}
			if ((e.key === "Delete" || e.key === "Backspace") && !isEditable && selectedLayerId) {
				e.preventDefault();
				setHistory((prev) => pushHistoryState(prev, deleteLayer(prev.present, selectedLayerId), areRecipesEqual));
				setSelectedLayerId(null);
			}
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [
		session,
		handleUndo,
		handleRedo,
		selectedLayerId
	]);
	const loadNewSessionPayload = (0, import_react.useCallback)((payload) => {
		const nextBase = createInitialRecipe(payload.initialLayoutId, payload.darkroomDefault);
		setSession(payload);
		setBaselineRecipe(nextBase);
		setHistory(createHistoryState(nextBase, 50));
		setSelectedLayerId(null);
		setLayoutWarning(null);
		setCropTarget("composition");
		setUploadError(null);
	}, []);
	const handleLoadSampleSheet = async () => {
		setLoadingSample(true);
		setUploadError(null);
		try {
			const sample = await createLocalSampleStudioSession(isDarkroom);
			loadNewSessionPayload(sample);
			pushToast({
				tone: "info",
				title: "Loaded local sample contact sheet",
				description: "4 sample frames ready for non-destructive filter, frame, overlay, and export testing."
			});
		} catch (err) {
			setUploadError(err instanceof Error ? err.message : "Unable to generate sample contact sheet.");
		} finally {
			setLoadingSample(false);
		}
	};
	const handleUploadFiles = async (fileList) => {
		if (!fileList || fileList.length === 0) return;
		setUploadError(null);
		try {
			const payload = await createStudioPayloadFromFiles(Array.from(fileList), "four_photo_grid", isDarkroom);
			loadNewSessionPayload(payload);
			pushToast({
				tone: "success",
				title: `Loaded ${payload.shots.length} local ${payload.shots.length === 1 ? "photo" : "photos"}`,
				description: "Your original photos stay locally in browser memory."
			});
		} catch (err) {
			setUploadError(err instanceof Error ? err.message : "Could not load selected image files.");
		} finally {
			if (fileInputRef.current) fileInputRef.current.value = "";
		}
	};
	const handleResetAllConfirmed = () => {
		setHistory((prev) => resetHistoryToBaseline(prev, baselineRecipe, areRecipesEqual));
		setSelectedLayerId(null);
		setLayoutWarning(null);
		setCropTarget("composition");
		setConfirmResetOpen(false);
		pushToast({
			tone: "info",
			title: "All edits reset",
			description: "Restored original captured frames. Press Undo if you want them back."
		});
	};
	const handleSelectFilter = (id) => {
		commitRecipe(applyFilterPreset(recipe, id));
	};
	const handleLiveFilterIntensity = (intensity) => {
		liveUpdateRecipe((curr) => setFilterIntensity(curr, intensity));
	};
	const handleLiveAdjustment = (key, value) => {
		liveUpdateRecipe((curr) => updateAdjustment(curr, key, value));
	};
	const handleResetSingleAdjustment = (key) => {
		commitRecipe(updateAdjustment(recipe, key, 0));
	};
	const handleResetAllAdjustments = () => {
		commitRecipe(resetAllAdjustments(recipe));
	};
	const handleSelectFrame = (id) => {
		commitRecipe(updateFrameStyle(recipe, id));
	};
	const handleSelectBoothFrame = (id) => {
		commitRecipe(updateBoothFrame(recipe, id));
	};
	const handleLiveFrameThickness = (thickness) => {
		liveUpdateRecipe((curr) => updateFrameThickness(curr, thickness));
	};
	const handleUpdateFrameCaption = (caption) => {
		commitRecipe(updateFrameCaption(recipe, caption));
	};
	const handleAddSticker = (item) => {
		const res = addStickerLayer(recipe, item);
		commitRecipe(res.recipe);
		setSelectedLayerId(res.layerId);
	};
	const handleAddText = () => {
		const res = addTextLayer(recipe);
		commitRecipe(res.recipe);
		setSelectedLayerId(res.layerId);
	};
	const handleAddDateStamp = (format) => {
		const res = addDateStampLayer(recipe, format, session?.createdAt);
		commitRecipe(res.recipe);
		setSelectedLayerId(res.layerId);
	};
	const handleCommitLayerPatch = (id, patch) => {
		commitRecipe(updateLayer(recipe, id, patch));
	};
	const handleLiveLayerPatch = (id, patch) => {
		liveUpdateRecipe((curr) => updateLayer(curr, id, patch));
	};
	const handleDeleteLayer = (id) => {
		commitRecipe(deleteLayer(recipe, id));
		if (selectedLayerId === id) setSelectedLayerId(null);
	};
	const handleDuplicateLayer = (id) => {
		const res = duplicateLayer(recipe, id);
		if (res.newLayerId) {
			commitRecipe(res.recipe);
			setSelectedLayerId(res.newLayerId);
		}
	};
	const handleReorderLayer = (id, dir) => {
		commitRecipe(reorderLayer(recipe, id, dir));
	};
	const handleUpdateCrop = (target, nextCrop, commit) => {
		if (commit) commitRecipe(updateCropTransform(recipe, target, nextCrop));
		else liveUpdateRecipe((curr) => updateCropTransform(curr, target, nextCrop));
	};
	const handleRotate90 = (target, dir) => {
		commitRecipe(rotateTargetBy90(recipe, target, dir));
	};
	const handleResetCrop = (target) => {
		commitRecipe(resetCropTransform(recipe, target));
	};
	const handleSwitchLayout = (layoutId) => {
		if (!session) return;
		const result = switchStudioLayout(recipe, layoutId, session.shots.length);
		commitRecipe(result.recipe);
		setLayoutWarning(result.warning);
		setCropTarget("composition");
	};
	const hiddenFileInput = /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
		ref: fileInputRef,
		type: "file",
		accept: "image/png,image/jpeg,image/webp",
		multiple: true,
		className: "hidden",
		onChange: (e) => void handleUploadFiles(e.target.files)
	});
	const handleOpenSaveModal = () => {
		const renderer = rendererRef.current;
		if (!renderer || !session) return;
		const sourceBlobs = session.shots.map((s) => s.localBlob ?? s.remoteBlob).filter((b) => Boolean(b));
		setSavePayload({
			getPrimaryBlob: async () => {
				const exported = await renderer.exportComposition(session, recipe, {
					format: "image/png",
					quality: .94,
					filenameBase: `duetbooth-${recipe.layoutId}`
				});
				URL.revokeObjectURL(exported.objectUrl);
				return exported.blob;
			},
			sourceBlobs,
			layoutId: recipe.layoutId,
			captureMode: session.mode === "dual" ? "dual" : session.mode === "upload" ? "upload" : session.mode === "sample" ? "sample" : "solo",
			mediaCategory: "edited_composition",
			sessionId: session.sessionId ?? null,
			coParticipantUserId: session.coParticipantUserId ?? null,
			peerDisplayName: session.peerDisplayName,
			editRecipe: recipe
		});
	};
	if (!session) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4 lg:space-y-6 py-1 lg:py-0",
		"data-testid": "studio-empty-launcher",
		children: [
			hiddenFileInput,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-3 border-b border-hairline pb-3 lg:pb-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2.5 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => navigate("/booth"),
							"aria-label": "Back to Photobooth",
							className: "lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface border border-hairline text-ink hover:bg-subtle cursor-pointer shrink-0",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, {
								className: "w-4 h-4",
								"aria-hidden": "true"
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 space-y-0.5 lg:space-y-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "font-display text-lg sm:text-2xl lg:text-3xl font-semibold text-ink tracking-tight truncate",
								children: "Creative Studio"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs sm:text-sm text-muted max-w-xl line-clamp-1 lg:line-clamp-none",
								children: "Add filters, frames, stickers, and layouts to your photobooth strips or your own photos."
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: toggleTheme,
						"aria-label": isDarkroom ? "Switch to Studio Light" : "Switch to Darkroom Mode",
						className: "sm:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface border border-hairline text-ink hover:bg-subtle cursor-pointer shrink-0",
						children: isDarkroom ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, {
							className: "w-4 h-4 text-warning",
							"aria-hidden": "true"
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, {
							className: "w-4 h-4",
							"aria-hidden": "true"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "hidden sm:block shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "secondary",
							icon: isDarkroom ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, { className: "w-4 h-4" }),
							onClick: toggleTheme,
							children: isDarkroom ? "Light Mode" : "Darkroom"
						})
					})
				]
			}),
			loadingSavedPhoto ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "info",
				title: "Opening photo from your gallery",
				children: "Loading your saved photo and edits..."
			}) : null,
			uploadError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
				tone: "danger",
				title: "Could not open photos",
				children: uploadError
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 md:grid-cols-3 gap-3 lg:gap-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
						padding: "sm",
						className: "md:p-6 flex flex-col justify-between gap-3 md:gap-5 border-hairline-strong",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-3 md:block md:space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-10 h-10 rounded-xl bg-subtle text-shutter flex items-center justify-center shrink-0",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, {
									className: "w-5 h-5",
									"aria-hidden": "true"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-0.5 md:space-y-1.5 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-display text-base md:text-lg font-semibold text-ink",
									children: "Take Photos"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs md:text-sm text-muted leading-snug md:leading-relaxed",
									children: "Snap a strip solo or with a friend, then open it right here to style and save."
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 md:flex md:flex-wrap gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "primary",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-4 h-4" }),
								onClick: () => navigate("/booth/live"),
								children: "Solo Booth"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "secondary",
								onClick: () => navigate("/session/preview"),
								children: "With a Friend"
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
						padding: "sm",
						className: "md:p-6 flex flex-col justify-between gap-3 md:gap-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-3 md:block md:space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-10 h-10 rounded-xl bg-subtle text-ink flex items-center justify-center shrink-0",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlus, {
									className: "w-5 h-5",
									"aria-hidden": "true"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-0.5 md:space-y-1.5 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-display text-base md:text-lg font-semibold text-ink",
									children: "Upload Photos"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs md:text-sm text-muted leading-snug md:leading-relaxed",
									children: "Pick 1 to 6 photos from your device to arrange in a strip and edit privately."
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "secondary",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlus, { className: "w-4 h-4" }),
							onClick: () => fileInputRef.current?.click(),
							children: "Choose Photos"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Surface, {
						padding: "sm",
						className: "md:p-6 flex flex-col justify-between gap-3 md:gap-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-3 md:block md:space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-10 h-10 rounded-xl bg-subtle text-ink flex items-center justify-center shrink-0",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, {
									className: "w-5 h-5",
									"aria-hidden": "true"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-0.5 md:space-y-1.5 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "font-display text-base md:text-lg font-semibold text-ink",
									children: "Try Sample Photos"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs md:text-sm text-muted leading-snug md:leading-relaxed",
									children: "Load a sample 4-photo strip to try out filters, frames, and stickers right away."
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "secondary",
							loading: loadingSample,
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-4 h-4" }),
							onClick: () => void handleLoadSampleSheet(),
							"data-testid": "studio-load-sample-btn",
							children: "Load Sample"
						})]
					})
				]
			})
		]
	});
	const isDirty = !areRecipesEqual(recipe, baselineRecipe);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "h-[calc(100dvh-3.5rem-0.75rem-env(safe-area-inset-bottom))] flex flex-col gap-1.5 overflow-hidden lg:h-auto lg:block lg:overflow-visible lg:space-y-5",
		"data-testid": "studio-workspace",
		children: [
			hiddenFileInput,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "shrink-0 flex flex-col gap-2 lg:gap-3 border-b border-hairline pb-1.5 lg:pb-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2 lg:gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 lg:gap-3 min-w-0",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => navigate("/booth/live"),
										"aria-label": "Back to Photobooth",
										className: "lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface border border-hairline text-ink hover:bg-subtle cursor-pointer shrink-0",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, {
											className: "w-4 h-4",
											"aria-hidden": "true"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "hidden lg:block shrink-0",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											size: "sm",
											variant: "ghost",
											icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "w-4 h-4" }),
											onClick: () => navigate("/booth/live"),
											children: "Booth"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h1", {
											className: "font-display text-sm sm:text-base lg:text-xl font-semibold text-ink leading-tight truncate",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "lg:hidden",
												children: "Studio"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "hidden lg:inline",
												children: "Creative Studio"
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[10px] lg:text-xs font-mono text-muted truncate",
											"data-testid": "studio-source-origin",
											children: describeSourceOrigin(session)
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex lg:hidden items-center gap-1.5 shrink-0",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: !canUndo(history),
										onClick: handleUndo,
										"aria-label": "Undo",
										title: "Undo",
										"data-testid": "studio-mobile-undo-btn",
										className: "inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface border border-hairline text-ink disabled:opacity-40 cursor-pointer",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Undo2, {
											className: "w-4 h-4",
											"aria-hidden": "true"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: !canRedo(history),
										onClick: handleRedo,
										"aria-label": "Redo",
										title: "Redo",
										"data-testid": "studio-mobile-redo-btn",
										className: "inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface border border-hairline text-ink disabled:opacity-40 cursor-pointer",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Redo2, {
											className: "w-4 h-4",
											"aria-hidden": "true"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative",
										ref: moreMenuRef,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setMoreMenuOpen((v) => !v),
											"aria-label": "More studio actions",
											"aria-expanded": moreMenuOpen,
											"data-testid": "studio-mobile-more-btn",
											className: "inline-flex items-center justify-center w-10 h-10 rounded-xl bg-surface border border-hairline text-ink cursor-pointer",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ellipsis, {
												className: "w-4 h-4",
												"aria-hidden": "true"
											})
										}), moreMenuOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											role: "menu",
											"aria-label": "Studio actions",
											className: "absolute right-0 mt-1.5 w-48 rounded-2xl bg-surface border border-hairline shadow-overlay p-1.5 z-40 space-y-0.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													role: "menuitem",
													onClick: () => {
														setMoreMenuOpen(false);
														setExportModalOpen(true);
													},
													className: "w-full min-h-[42px] px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs font-medium text-ink hover:bg-subtle cursor-pointer",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
														className: "w-4 h-4 text-muted",
														"aria-hidden": "true"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Export / Download" })]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													role: "menuitem",
													onClick: () => {
														setMoreMenuOpen(false);
														fileInputRef.current?.click();
													},
													className: "w-full min-h-[42px] px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs font-medium text-ink hover:bg-subtle cursor-pointer",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlus, {
														className: "w-4 h-4 text-muted",
														"aria-hidden": "true"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Swap Photos" })]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													role: "menuitem",
													onClick: () => {
														setMoreMenuOpen(false);
														toggleTheme();
													},
													className: "w-full min-h-[42px] px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs font-medium text-ink hover:bg-subtle cursor-pointer",
													children: [isDarkroom ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, {
														className: "w-4 h-4 text-warning",
														"aria-hidden": "true"
													}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, {
														className: "w-4 h-4 text-muted",
														"aria-hidden": "true"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isDarkroom ? "Studio Light" : "Darkroom Mode" })]
												}),
												isDirty ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
													type: "button",
													role: "menuitem",
													onClick: () => {
														setMoreMenuOpen(false);
														setConfirmResetOpen(true);
													},
													className: "w-full min-h-[42px] px-3 py-2 rounded-xl flex items-center gap-2.5 text-xs font-medium text-danger hover:bg-subtle cursor-pointer",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, {
														className: "w-4 h-4",
														"aria-hidden": "true"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Reset All Edits" })]
												}) : null
											]
										}) : null]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: handleOpenSaveModal,
										"data-testid": "studio-mobile-save-btn",
										className: "inline-flex items-center justify-center gap-1.5 h-10 px-3 rounded-xl bg-shutter text-shutter-ink text-xs font-semibold cursor-pointer whitespace-nowrap",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudUpload, {
											className: "w-4 h-4",
											"aria-hidden": "true"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Save" })]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "hidden lg:flex flex-wrap items-center gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										size: "sm",
										variant: "secondary",
										disabled: !canUndo(history),
										icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Undo2, { className: "w-4 h-4" }),
										onClick: handleUndo,
										title: "Undo (Ctrl/Cmd+Z)",
										"data-testid": "studio-undo-btn",
										children: "Undo"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										size: "sm",
										variant: "secondary",
										disabled: !canRedo(history),
										icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Redo2, { className: "w-4 h-4" }),
										onClick: handleRedo,
										title: "Redo (Ctrl/Cmd+Shift+Z)",
										"data-testid": "studio-redo-btn",
										children: "Redo"
									}),
									isDirty ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										size: "sm",
										variant: "ghost",
										icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-4 h-4" }),
										onClick: () => setConfirmResetOpen(true),
										"data-testid": "studio-reset-btn",
										children: "Reset"
									}) : null,
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										size: "sm",
										variant: "ghost",
										icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlus, { className: "w-4 h-4" }),
										onClick: () => fileInputRef.current?.click(),
										children: "Swap Photos"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										size: "sm",
										variant: "ghost",
										"aria-label": isDarkroom ? "Switch to Studio Light" : "Switch to Darkroom Mode",
										icon: isDarkroom ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, { className: "w-4 h-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, { className: "w-4 h-4" }),
										onClick: toggleTheme
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										size: "sm",
										variant: "secondary",
										icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "w-4 h-4" }),
										onClick: () => setExportModalOpen(true),
										"data-testid": "studio-open-export-btn",
										children: "Export"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										size: "sm",
										variant: "primary",
										icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudUpload, { className: "w-4 h-4" }),
										onClick: handleOpenSaveModal,
										"data-testid": "studio-save-gallery-btn",
										children: "Save to Gallery"
									})
								]
							})
						]
					}),
					confirmResetOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
						tone: "warning",
						title: "Reset all editing changes?",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs sm:text-sm",
								children: "Restores your original frames and removes overlays. You can Undo right after."
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "destructive",
									onClick: handleResetAllConfirmed,
									"data-testid": "studio-confirm-reset-btn",
									children: "Confirm Reset"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "secondary",
									onClick: () => setConfirmResetOpen(false),
									children: "Keep Edits"
								})]
							})]
						})
					}) : null,
					layoutWarning ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-subtle border border-hairline text-xs text-ink",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "truncate",
							"data-testid": "studio-layout-warning",
							children: layoutWarning
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setLayoutWarning(null),
							className: "text-xs font-medium text-shutter underline cursor-pointer shrink-0",
							children: "Dismiss"
						})]
					}) : null,
					uploadError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Alert, {
						tone: "danger",
						title: "Upload error",
						children: uploadError
					}) : null
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex-1 min-h-0 flex flex-col gap-1.5 lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex-1 min-h-0 lg:col-span-7 xl:col-span-8",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StudioCanvasStage, {
						renderer: rendererRef.current,
						session,
						recipe,
						selectedLayerId,
						cropModeActive: activeTab === "crop",
						cropTarget,
						onSelectLayer: setSelectedLayerId,
						onLiveUpdateLayer: handleLiveLayerPatch,
						onCommitLayerDrag: commitDraggedRecipe,
						onDeleteLayer: handleDeleteLayer,
						onLiveUpdateCrop: (nextCrop) => handleUpdateCrop("composition", nextCrop, false),
						onCommitCropDrag: commitDraggedRecipe
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "shrink-0 flex flex-col gap-1.5 lg:col-span-5 xl:col-span-4 lg:space-y-3 lg:gap-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
						"aria-label": "Creative Studio editing tools",
						className: "flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 lg:grid lg:grid-cols-4 lg:gap-1.5 lg:overflow-visible lg:pb-0",
						children: STUDIO_TOOL_TABS.map((tab) => {
							const Icon = tab.icon;
							const active = activeTab === tab.id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"aria-pressed": active,
								"data-testid": `studio-tab-${tab.id}`,
								onClick: () => setActiveTab(tab.id),
								className: ["shrink-0 min-h-[38px] lg:min-h-[44px] px-2.5 py-1.5 lg:px-2 lg:py-2 rounded-xl border text-xs font-medium flex flex-row lg:flex-col items-center justify-center gap-1.5 lg:gap-1 transition-colors cursor-pointer whitespace-nowrap", active ? "bg-shutter text-shutter-ink border-shutter" : "bg-surface text-ink-secondary border-hairline hover:border-hairline-strong hover:text-ink"].join(" "),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, {
									className: "w-3.5 h-3.5 lg:w-4 lg:h-4 shrink-0",
									"aria-hidden": "true"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "leading-none",
									children: tab.label
								})]
							}, tab.id);
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Surface, {
						padding: "none",
						className: "px-3 py-2.5 h-[176px] sm:h-[192px] overflow-y-auto overscroll-contain lg:p-5 lg:h-auto lg:max-h-[68vh]",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StudioToolPanels, {
							activeTab,
							session,
							recipe,
							selectedLayerId,
							cropTarget,
							onChangeCropTarget: setCropTarget,
							onSelectFilter: handleSelectFilter,
							onLiveFilterIntensity: handleLiveFilterIntensity,
							onCommitSliderDrag: commitDraggedRecipe,
							onLiveAdjustment: handleLiveAdjustment,
							onResetSingleAdjustment: handleResetSingleAdjustment,
							onResetAllAdjustments: handleResetAllAdjustments,
							onSelectFrame: handleSelectFrame,
							onSelectBoothFrame: handleSelectBoothFrame,
							onLiveFrameThickness: handleLiveFrameThickness,
							onUpdateFrameCaption: handleUpdateFrameCaption,
							onAddSticker: handleAddSticker,
							onAddText: handleAddText,
							onAddDateStamp: handleAddDateStamp,
							onSelectLayer: setSelectedLayerId,
							onCommitLayerPatch: handleCommitLayerPatch,
							onLiveLayerPatch: handleLiveLayerPatch,
							onDeleteLayer: handleDeleteLayer,
							onDuplicateLayer: handleDuplicateLayer,
							onReorderLayer: handleReorderLayer,
							onUpdateCrop: handleUpdateCrop,
							onRotate90: handleRotate90,
							onResetCrop: handleResetCrop,
							onSwitchLayout: handleSwitchLayout
						})
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExportPreviewModal, {
				open: exportModalOpen,
				renderer: rendererRef.current,
				session,
				recipe,
				onClose: () => setExportModalOpen(false)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SaveToGalleryModal, {
				open: Boolean(savePayload),
				payload: savePayload,
				onClose: () => setSavePayload(null)
			})
		]
	});
}
export { StudioPage };
