// A compound path can still be antialiased by Chromium at fractional sizes
// even with crispEdges. Each horizontal run must be its own rectangle.
export function runs(fill,d) {
  if (!/^(?:M\d+ \d+h\d+v\d+H\d+Z)+$/.test(d)) throw new Error('Invalid pixel geometry');
  if (d.indexOf('M',1)<0) return '<path fill="'+fill+'" d="'+d+'"/>';
  return '<g fill="'+fill+'"><path d="'+d.replaceAll('ZM','Z"/><path d="M')+'"/></g>';
}
