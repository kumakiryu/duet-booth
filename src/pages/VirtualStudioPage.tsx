import { PhotoboothLivePage } from './PhotoboothPages';

/**
 * Legacy /booth/virtual entry point preserved for route and bookmark compatibility.
 * Renders the simplified filter-first Photobooth experience without virtual rooms,
 * props, or lighting panels.
 */
export function VirtualStudioPage() {
  return <PhotoboothLivePage />;
}
