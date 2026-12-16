export function watchMedia(media,fn){if(media.addEventListener)media.addEventListener('change',fn);else if(media.addListener)media.addListener(fn)}
