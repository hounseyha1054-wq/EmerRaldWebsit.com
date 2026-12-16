/**
 * Ask Cloudinary for a resized, compressed copy of an uploaded image.
 *
 * Uploaded originals can be several megabytes. Adding a transformation to the
 * URL makes Cloudinary deliver a copy at the requested width, in the best
 * format the browser supports (AVIF/WebP), at automatic quality.
 *
 * URLs that are not Cloudinary uploads, or already carry a transformation,
 * are returned unchanged.
 */
const UPLOAD_MARKER = '/image/upload/';

export const optimizeImage = (url, width = 600) => {
  if (typeof url !== 'string' || !url.includes('res.cloudinary.com')) return url;
  const at = url.indexOf(UPLOAD_MARKER);
  if (at === -1) return url;

  const head = url.slice(0, at + UPLOAD_MARKER.length);
  const rest = url.slice(at + UPLOAD_MARKER.length);
  // A version ("v123/") or a plain public id follows when nothing is applied yet.
  if (!/^v\d+\//.test(rest) && rest.includes(',')) return url;

  return `${head}f_auto,q_auto,c_limit,w_${width}/${rest}`;
};
